"""Offline 360px authentication regression suite. Requires Playwright and Chrome.
Use a synthetic SDK so no email, account change or live credential is involved.
"""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / '.preview'
MIME = {'.html':'text/html', '.js':'application/javascript', '.css':'text/css',
        '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png',
        '.webmanifest':'application/manifest+json'}

mock = """
export function createClient(){
 const user={id:'fake',email:'learner@example.org'};
 let session=location.hash.includes('access_token=valid')?{access_token:'valid',user}:null;
 const callbacks=[];
 const emit=e=>callbacks.forEach(f=>f(e,session));
 return {
   from:()=>({select(){return this},order(){return this},eq(){return this},range:async()=>({data:[]})}),
   rpc:async name=>name==='pypath_verify'
     ? (window.certMode==='quota'?{error:{code:'PT429'}}:{data:window.certMode==='private'?null:'2026-01-01'})
     : name==='pypath_basis'
     ? (window.certMode==='basis-limit'?{error:{code:'PT429'}}:{data:'assessed'})
     : ({data:name==='pypath_results'?{
     passed:[],legacy:[],certificates:[{id:'00000000-0000-4000-8000-000000000001',recipient:'Test Learner',basis:'legacy self-reported',issued:'2025-01-01'}]
   }:false}),
   auth:{
    onAuthStateChange(cb){callbacks.push(cb);setTimeout(()=>cb('INITIAL_SESSION',session),5)},
    async getSession(){return {data:{session}}},
    async exchangeCodeForSession(code){
      window.exchanges=(window.exchanges||0)+1;
      if(location.search.includes('slow')){
        sessionStorage.auditCount=String(Number(sessionStorage.auditCount||0)+1);
        await new Promise(resolve=>window.releaseExchange=resolve);
      }
      if(code==='missing')return {error:{code:'bad_code_verifier',status:400}};
      if(code==='legacy')return {error:{message:'Missing code verifier',status:400}};
      if(code==='lost')return {error:{code:'flow_state_not_found',status:400}};
      if(code==='malformed')return {error:{status:400}};
      if(code==='limited')return {error:{status:429}};
      if(code==='bad')return {error:{code:'flow_state_expired',status:400}};
      session={user};
      if(code==='late')setTimeout(()=>emit('PASSWORD_RECOVERY'),80);
      if(code==='other')callbacks.forEach(cb=>cb('PASSWORD_RECOVERY',{user:{id:'other'}}));
      return {data:{session,redirectType:code==='reset'?'recovery':null}};
    },
    async getUser(){
      window.reads=(window.reads||0)+1;
      if(location.search.includes('offline') || (location.search.includes('retry') && window.reads===1))
        return {error:{status:503}};
      if(location.search.includes('changed'))return {data:{user:{id:'other'}}};
      return {data:{user}}
    },
    async updateUser(){window.updates=(window.updates||0)+1;return {data:{user}}},
    async signInWithOAuth({provider,options}){window.oauth=[provider,options.redirectTo];return {}},
    async signOut(options){window.logoutScope=options?.scope;session=null;emit('SIGNED_OUT');return {}},
    async signInWithPassword(){if(window.authFailure)return {error:window.authFailure};session={user};emit('SIGNED_IN');return {data:{session}}},
    async resend({type,email,options}){
      window.resends=(window.resends||0)+1;
      window.correctResend=type==='signup' && email===document.querySelector('#auth-form [name=email]').value && options.emailRedirectTo===window.signupURL;
      return new Promise(resolve=>window.finishResend=error=>resolve({error}));
    },
    async signUp({options}){if(window.authFailure)return {error:window.authFailure};window.signupURL=options.emailRedirectTo;return {data:{session:null}}},
    async resetPasswordForEmail(email,options){window.resetURL=options.redirectTo;return email.startsWith('limit')?{error:{status:429}}:{}}
   }
 };
}
"""
with sync_playwright() as playwright:
    # Route every request in memory. Deny DNS and background network access too.
    browser=playwright.chromium.launch(channel="chrome",args=[
        "--disable-background-networking", "--disable-component-update",
        "--host-resolver-rules=MAP * ~NOTFOUND", "--disable-quic",
        "--proxy-server=http://127.0.0.1:0",
    ])
    page=browser.new_page(offline=True, service_workers="block", viewport={"width":360,"height":800})
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    clean_root=False
    def route(r):
        if urlsplit(r.request.url).path == '/auth/v1/settings':
            r.fulfill(json={'external':{'google':True}},headers={'Access-Control-Allow-Origin':'*'})
            return
        if 'supabase-js@' in r.request.url:
            r.fulfill(status=200,content_type='application/javascript',body=mock,headers={'Access-Control-Allow-Origin':'*'})
        elif r.request.url.startswith('http://127.0.0.1:8791/'):
            relative = urlsplit(r.request.url).path.lstrip('/') or 'index.html'
            asset = (ROOT / relative).resolve()
            if asset.is_relative_to(ROOT) and asset.suffix in MIME and asset.is_file():
                body=asset.read_bytes()
                if clean_root and relative=='config.js':
                    body=body.replace(b'CLEAN_URLS = false',b'CLEAN_URLS = true')
                r.fulfill(body=body, content_type=MIME[asset.suffix]+'; charset=utf-8')
            else:
                r.abort()
        else:
            r.abort()
    page.context.route('**/*',route)
    def go(path):
        page.goto('about:blank')
        page.goto('http://127.0.0.1:8791/'+path)
        page.wait_for_function("document.querySelector('#auth-form:not([hidden]),#signed-in:not([hidden]),#verification-progress[open],#recovery-dialog[open]') !== null")
        if 'slow' not in path:
            page.wait_for_selector('#verification-progress',state='hidden')
    # Only the app's configured root should be passed to the SDK.
    for clean_root, suffix in [(True,''),(False,'index.html')]:
        go('?next=study&lang=en#account')
        target='http://127.0.0.1:8791/'+suffix
        page.click('#google-login')
        page.wait_for_function('!!window.oauth')
        assert page.evaluate('window.oauth') == ['google',target]
        page.evaluate("sessionStorage.removeItem('pypath.google.started')")
        page.click('[data-mode=signup]')
        page.fill('[name=full_name]','Preview Learner')
        page.fill('#auth-form [name=email]','preview@example.invalid')
        page.fill('#account-password','test-only')
        page.click('#auth-submit')
        page.wait_for_function('!!window.signupURL')
        page.click('[data-mode=login]')
        page.click('#forgot-password')
        page.fill('#reset-email','preview@example.invalid')
        page.click('#send-reset')
        page.wait_for_selector('#reset-notice')
        assert page.evaluate('[signupURL,resetURL]') == [target,target]
        page.evaluate("sessionStorage.clear()")
    go('#account')
    for width, motion, expected in [(1440, 'no-preference', 'account-enter'),
                                    (360, 'no-preference', 'account-fade'),
                                    (360, 'reduce', 'none')]:
        page.set_viewport_size({'width':width,'height':800})
        page.emulate_media(reduced_motion=motion)
        page.click('[data-mode=signup]')
        assert page.locator('#name-label').evaluate('el=>getComputedStyle(el).animationName') == expected
        page.fill('#auth-form [name=email]', 'learner@example.org')
        theme = page.locator('#topbar [data-theme-switch]').first
        before = page.evaluate('document.documentElement.dataset.theme')
        theme.click()
        assert page.evaluate('document.documentElement.dataset.theme') != before
        assert page.input_value('#auth-form [name=email]') == 'learner@example.org'
        if motion == 'reduce':
            assert theme.evaluate('el=>getComputedStyle(el).transitionDuration') == '0s'
        theme.click()
        page.click('[data-mode=login]')
        assert not page.is_visible('#name-label')
    page.emulate_media(reduced_motion='no-preference')
    page.fill('#auth-form [name=email]', '')
    page.click('.study-menu summary')
    assert 'saved on this device only' in page.inner_text('#planner-nav')
    page.click('.study-menu summary')
    page.click('[data-mode=signup]')
    assert not page.is_visible('#forgot-password')
    page.fill('[name=full_name]','Test Learner')
    page.fill('#auth-form [name=email]','learner@example.org')
    page.fill('#account-password','test-only')
    page.click('#password-toggle')
    assert page.get_attribute('#account-password','type')=='text'
    def check_failure(details, expected):
        page.evaluate('e=>{window.authFailure=e}', {'message':'internal detail',**details})
        page.click('#auth-submit')
        page.wait_for_function("word=>document.querySelector('#auth-status').textContent.includes(word)",arg=expected)
        assert 'internal detail' not in page.inner_text('#auth-status')
        assert page.is_enabled('#auth-submit')
        assert page.evaluate('document.documentElement.scrollWidth<=360')
        page.evaluate('delete window.authFailure')
    check_failure({'status':500,'message':'Error sending confirmation email: internal detail'},'could not send')
    check_failure({'status':500},'could not confirm signup')
    check_failure({'code':'over_email_send_rate_limit'},'Too many emails')
    check_failure({'status':429},'Too many attempts')
    check_failure({'status':0},'Check your connection')
    check_failure({'status':400},'Could not create')
    page.click('#auth-submit')
    assert 'Check your email' in page.inner_text('#auth-status')
    resend=page.locator('#resend-confirmation')
    assert resend.is_visible() and resend.is_disabled()
    assert page.evaluate('!window.resends && document.documentElement.scrollWidth<=360')
    page.click('[data-mode=login]')
    page.click('#forgot-password')
    assert page.is_visible('#reset-browser-help')
    assert 'same browser and profile' in page.inner_text('#reset-browser-help')
    assert page.get_attribute('#reset-email','aria-describedby')=='reset-browser-help'
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    assert page.input_value('#reset-email')=='learner@example.org'
    page.fill('#reset-email','limit@example.org')
    page.click('#send-reset')
    assert 'Too many' in page.inner_text('#reset-error')
    page.fill('#reset-email','learner@example.org')
    page.click('#send-reset')
    page.wait_for_selector('#reset-notice')
    # Supabase accepts both addresses without disclosing membership.
    notice = page.inner_text('#reset-notice')
    assert notice == 'If an account exists for this email, you may receive a password reset link shortly. Please check your inbox and spam folder.'
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    # Simulate a completed cooldown only in this offline test.
    page.evaluate("sessionStorage.removeItem('pypath.reset.sent')")
    page.fill('#reset-email','unknown@example.org')
    page.click('#send-reset')
    page.wait_for_selector('#reset-notice')
    assert page.inner_text('#reset-notice') == notice
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    assert page.evaluate("signupURL===resetURL && resetURL===new URL('index.html',location.href).href")
    page.click('#back-login')
    page.fill('#account-password','test-only')
    check_failure({'code':'email_not_confirmed'},'spam folder')
    assert resend.is_visible() and resend.is_disabled()
    # Advance the test clock across the cooldown without sending real email.
    page.evaluate('''() => {const now=Date.now; Date.now=()=>now()+61000}''')
    page.wait_for_selector('#resend-confirmation:enabled')
    resend.click()
    assert resend.is_disabled() and resend.get_attribute('aria-busy')=='true'
    page.evaluate("document.querySelector('#resend-confirmation').click()")
    assert page.evaluate('window.resends===1 && window.correctResend')
    page.evaluate('finishResend(null)')
    page.wait_for_function("document.querySelector('#auth-status').textContent.includes('If confirmation is needed')")
    assert resend.is_disabled() and page.evaluate('document.documentElement.scrollWidth<=360')
    page.evaluate("sessionStorage.removeItem('pypath.confirmation.sent')")
    page.wait_for_selector('#resend-confirmation:enabled')
    resend.click()
    page.evaluate('finishResend({status:429})')
    page.wait_for_function("document.querySelector('#auth-status').textContent.includes('Too many')")
    assert resend.is_disabled() and page.evaluate('window.resends===2')
    check_failure({'code':'invalid_credentials'},'incorrect')
    assert not resend.is_visible()
    check_failure({'status':500},'Could not sign in')
    assert not page.locator('#signinPanel.login-success').count()
    page.evaluate("""() => document.addEventListener('animationstart', e=>{
        if (e.animationName==='login-portal') window.portalShown=true;
    })""")
    page.click('#auth-submit')
    page.wait_for_selector('#logout')
    page.wait_for_function('window.portalShown === true')
    assert not page.is_visible('.login-orbit')
    assert not page.is_visible('#local-plan')
    assert 'student=1' in page.get_attribute('#planner-nav','href')
    page.click('#history button')
    assert 'legacy self-reported' in page.inner_text('#basis')
    assert page.is_visible('#print-award')
    page.click('#dismiss-award')
    assert page.inner_text('#xp')=='0 XP'
    page.click('#logout')
    assert page.evaluate('window.logoutScope') == 'local'
    page.wait_for_selector('#auth-form')
    for path in ['?code=signup&type=recovery','?code=signup','#access_token=valid&type=signup','#access_token=valid']:
        go(path)
        assert not page.is_visible('#recovery-dialog'),path
    for path in ['#type=recovery&error_code=otp_expired','?code=bad&type=recovery']:
        go(path)
        assert page.is_visible('#recovery-dialog') and not page.is_visible('#recovery-form')
        assert 'Set New Password' not in page.inner_text('#recovery-title')
    for code,word in [('bad','expired'),('limited','Too many'),('missing','same browser')]:
        go('?code='+code)
        assert word in page.inner_text('#auth-status')
        assert page.evaluate('window.exchanges===1')
    # Explicit expiry must win over stale Google state, without replay or resend.
    google_marker="sessionStorage.setItem('pypath.google.started',String(Date.now()))"
    for field,word in [('otp_expired','already used'), ('flow_state_expired','verification session expired')]:
        page.evaluate(google_marker)
        go('#error=access_denied&error_code='+field)
        assert word in page.inner_text('#auth-status')
        assert not page.is_visible('#recovery-form')
        assert page.evaluate('!window.exchanges && document.documentElement.scrollWidth<=360')
    page.evaluate(google_marker)
    go('#error=access_denied')
    assert 'Google sign-in' in page.inner_text('#auth-status')
    go('?type=recovery&error_code=flow_state_expired')
    page.wait_for_selector('#restart-reset:enabled')
    assert 'verification session expired' in page.inner_text('#recovery-result')
    assert 'Request another reset link' in page.inner_text('#restart-reset')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    page.click('#restart-reset')
    page.wait_for_selector('#reset-form')
    assert page.evaluate('!window.resetURL && !window.exchanges')
    for scenario,word in [('legacy','same browser'),('lost','session is no longer'),
                          ('malformed','complete link')]:
        go('?code='+scenario+'&type=recovery')
        message=page.inner_text('#recovery-result')
        assert word in message and not page.is_visible('#recovery-form')
        if scenario=='malformed':
            assert 'same browser' not in message
        assert page.evaluate('window.exchanges===1 && document.documentElement.scrollWidth<=360')
    go('#type=recovery&error_code=validation_failed')
    assert 'complete link' in page.inner_text('#recovery-result')
    assert not page.is_visible('#recovery-form')
    assert page.evaluate('!window.exchanges && document.documentElement.scrollWidth<=360')
    for mode,word in [('offline','connection'),('changed','account changed')]:
        go('?code=reset&mode='+mode)
        page.wait_for_selector('#recovery-dialog[open]')
        assert word in page.inner_text('#recovery-result')
        assert 'expired' not in page.inner_text('#recovery-result')
        assert not page.is_visible('#recovery-form')
    # A user-controlled hint alone cannot unlock password entry.
    for suffix in ['', '&type=recovery']:
        go('?code=ambiguous'+suffix)
        page.wait_for_function("document.querySelector('#auth-status').textContent.includes('Forgot password?')")
        assert not page.is_visible('#recovery-form')
        assert page.evaluate('window.exchanges===1 && document.documentElement.scrollWidth<=360')
        assert page.evaluate("!sessionStorage.getItem('pypath.reset.incomplete')")
    for suffix in ['&type=signup', '&type=invite']:
        go('?code=signup'+suffix)
        assert 'Forgot password?' not in page.inner_text('#auth-status')
        assert not page.is_visible('#recovery-form')
    page.evaluate("sessionStorage.setItem('pypath.google.started',String(Date.now()))")
    go('?code=google')
    assert 'Forgot password?' not in page.inner_text('#auth-status')
    assert not page.is_visible('#recovery-form')
    page.evaluate("sessionStorage.removeItem('pypath.google.started')")
    go('?code=other&type=recovery')
    assert 'account changed' in page.inner_text('#recovery-result')
    assert not page.is_visible('#recovery-form')
    go('?code=late&type=recovery')
    page.wait_for_selector('#recovery-form')
    assert page.evaluate('window.exchanges===1')
    page.click('#cancel-recovery')
    # Hold the mock exchange across a reload. Never persist callback material.
    go('?code=reset&type=recovery&mode=slow')
    page.wait_for_function('!!window.releaseExchange')
    assert 'Verifying your reset link' in page.inner_text('#verification-label')
    assert page.is_visible('#verification-progress') and not page.is_visible('#recovery-form')
    assert page.evaluate('!new URLSearchParams(location.search).has("code")')
    assert page.evaluate('document.documentElement.scrollWidth <= 360')
    page.reload()
    page.wait_for_selector('#restart-reset:enabled')
    assert 'interrupted' in page.inner_text('#recovery-title')
    assert not page.is_visible('#recovery-form')
    assert page.evaluate('sessionStorage.auditCount==="1" && !window.exchanges')
    assert page.evaluate('document.documentElement.scrollWidth <= 360')
    page.click('#restart-reset')
    page.wait_for_selector('#reset-form')
    assert not page.is_visible('#recovery-dialog')
    go('?code=reset&mode=slow')
    page.wait_for_function('!!window.releaseExchange')
    page.evaluate('releaseExchange()')
    page.wait_for_selector('#recovery-form')
    assert not page.is_visible('#verification-progress')
    assert page.evaluate('window.exchanges===1')
    page.click('#cancel-recovery')
    go('?code=reset&mode=retry')
    page.wait_for_selector('#recovery-form')
    assert page.evaluate('window.exchanges===1 && window.reads===2')
    page.reload()
    page.wait_for_selector('#restart-reset:enabled')
    assert not page.is_visible('#recovery-form')
    assert 'interrupted' in page.inner_text('#auth-status')
    for path in ['?code=reset','#type=recovery&access_token=valid']:
        go(path)
        page.fill('#new-password','test-only')
        page.fill('#confirm-password','wrong-test')
        page.click('#update-password')
        assert 'match' in page.inner_text('#recovery-result')
        assert page.evaluate('!window.updates')
        page.fill('#confirm-password','test-only')
        page.click('#update-password')
        assert 'updated' in page.inner_text('#recovery-result')
        assert page.evaluate("window.updates===1 && !sessionStorage.getItem('pypath.reset.incomplete')")
        assert not page.is_visible('#recovery-form')
    go('#account')
    page.locator('#verification summary').click()
    page.fill('#verify [name=serial]', '11111111-2222-4333-8444-555555555555')
    page.fill('#verify [name=holder]', 'Example Learner')
    for mode, expected in [('private','private or unavailable'),('quota','next minute'),
                           ('basis-limit','next minute'),('shared','Verified · assessed')]:
        page.evaluate('mode=>window.certMode=mode',mode)
        page.click('#verify button')
        page.wait_for_function("s=>document.querySelector('#verified').textContent.includes(s)",arg=expected)
    assert not errors,errors
    print('Synthetic authentication and callback checks passed.')
    browser.close()
