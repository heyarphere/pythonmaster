"""Run against python -m http.server 8791. Requires Playwright and Chrome.
Use a synthetic SDK so no email, account change or live credential is involved.
"""
from playwright.sync_api import sync_playwright

mock = """
export function createClient(){
 const user={id:'fake',email:'learner@example.org'};
 let session=location.hash.includes('access_token=valid')?{access_token:'valid',user}:null;
 const callbacks=[];
 const emit=e=>callbacks.forEach(f=>f(e,session));
 return {
   from:()=>({select(){return this},order(){return this},eq(){return this},range:async()=>({data:[]})}),
   rpc:async name=>({data:name==='pypath_results'?{
     passed:[],legacy:[],certificates:[{id:'00000000-0000-4000-8000-000000000001',recipient:'Test Learner',basis:'legacy self-reported',issued:'2025-01-01'}]
   }:false}),
   auth:{
    onAuthStateChange(cb){callbacks.push(cb);setTimeout(()=>cb('INITIAL_SESSION',session),5)},
    async getSession(){return {data:{session}}},
    async exchangeCodeForSession(code){
      window.exchanges=(window.exchanges||0)+1;
      if(code==='missing')return {error:{code:'bad_code_verifier',status:400}};
      if(code==='limited')return {error:{status:429}};
      if(code==='bad')return {error:{code:'flow_state_expired',status:400}};
      session={user};return {data:{session,redirectType:code==='reset'?'recovery':null}};
    },
    async getUser(){
      window.reads=(window.reads||0)+1;
      if(location.search.includes('offline') || (location.search.includes('retry') && window.reads===1))
        return {error:{status:503}};
      if(location.search.includes('changed'))return {data:{user:{id:'other'}}};
      return {data:{user}}
    },
    async updateUser(){return {data:{user}}},
    async signOut(){session=null;emit('SIGNED_OUT');return {}},
    async signInWithPassword(){session={user};emit('SIGNED_IN');return {data:{session}}},
    async signUp({options}){window.signupURL=options.emailRedirectTo;return {data:{session:null}}},
    async resetPasswordForEmail(email,options){window.resetURL=options.redirectTo;return email.startsWith('limit')?{error:{status:429}}:{}}
   }
 };
}
"""
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(channel="chrome")
    page=browser.new_page(service_workers="block", viewport={"width":360,"height":800})
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        if 'supabase-js@' in r.request.url:
            r.fulfill(status=200,content_type='application/javascript',body=mock,headers={'Access-Control-Allow-Origin':'*'})
        elif r.request.url.startswith('http://127.0.0.1:8791/'):
            r.continue_()
        else:
            r.abort()
    page.route('**/*',route)
    def go(path):
        page.goto('about:blank')
        page.goto('http://127.0.0.1:8791/'+path)
        page.wait_for_timeout(300)
    go('#account')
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
    page.click('#auth-submit')
    assert 'Check your email' in page.inner_text('#auth-status')
    page.click('[data-mode=login]')
    page.click('#forgot-password')
    assert page.input_value('#reset-email')=='learner@example.org'
    page.fill('#reset-email','limit@example.org')
    page.click('#send-reset')
    assert 'Too many' in page.inner_text('#reset-error')
    page.fill('#reset-email','learner@example.org')
    page.click('#send-reset')
    page.wait_for_selector('#reset-notice')
    assert page.evaluate("signupURL===resetURL && resetURL===new URL('index.html',location.href).href")
    page.click('#back-login')
    page.fill('#account-password','test-only')
    page.click('#auth-submit')
    page.wait_for_selector('#logout')
    assert not page.is_visible('#local-plan')
    assert 'student=1' in page.get_attribute('#planner-nav','href')
    page.click('#history button')
    assert 'legacy self-reported' in page.inner_text('#basis')
    assert page.is_visible('#print-award')
    page.click('#dismiss-award')
    assert page.inner_text('#xp')=='0 XP'
    page.click('#logout')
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
    for mode,word in [('offline','connection'),('changed','account changed')]:
        go('?code=reset&mode='+mode)
        page.wait_for_selector('#recovery-dialog[open]')
        assert word in page.inner_text('#recovery-result')
        assert not page.is_visible('#recovery-form')
    go('?code=reset&mode=retry')
    page.wait_for_selector('#recovery-form')
    assert page.evaluate('window.exchanges===1 && window.reads===2')
    page.reload()
    page.wait_for_timeout(350)
    assert not page.is_visible('#recovery-form')
    assert 'interrupted' in page.inner_text('#auth-status')
    for path in ['?code=reset','#type=recovery&access_token=valid']:
        go(path)
        page.fill('#new-password','test-only')
        page.fill('#confirm-password','wrong-test')
        page.click('#update-password')
        assert 'match' in page.inner_text('#recovery-result')
        page.fill('#confirm-password','test-only')
        page.click('#update-password')
        assert 'updated' in page.inner_text('#recovery-result')
    assert not errors,errors
    print('Synthetic authentication and callback checks passed.')
    browser.close()
