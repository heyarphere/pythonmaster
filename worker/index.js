const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
const maxStudyBytes = 1_700_000;
const signInUrl = "/signin-with-chatgpt?return_to=%2F";
const signOutUrl = "/signout-with-chatgpt?return_to=%2F";

function json(value, status = 200, extraHeaders = {}) {
  return Response.json(value, { status, headers: { ...headers, ...extraHeaders } });
}

function readName(request) {
  let name = request.headers.get("oai-authenticated-user-full-name") || "";
  if (request.headers.get("oai-authenticated-user-full-name-encoding") === "percent-encoded-utf-8") {
    try {
      name = decodeURIComponent(name);
    } catch {
      name = "";
    }
  }
  return name.trim().slice(0, 120) || "Learner";
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isStudyPlan(plan) {
  return isRecord(plan) && plan.version === 1 &&
    /^\d{4}-\d{2}-\d{2}$/.test(plan.created) &&
    [plan.done, plan.plans, plan.links, plan.answers].every(isRecord) &&
    [plan.logs, plan.notes, plan.attempts, plan.goals].every(Array.isArray) &&
    plan.goals.length === 7 &&
    plan.goals.every(minutes => Number.isInteger(minutes) && minutes >= 0 && minutes <= 1440);
}

async function readJson(request) {
  if (!request.body) return { status: 400 };

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxStudyBytes) {
        await reader.cancel();
        return { status: 413 };
      }
      raw += decoder.decode(value, { stream: true });
    }
    return { status: 200, value: JSON.parse(raw + decoder.decode()) };
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
}

async function study(request, db, learner, url) {
  if (!learner) {
    return json({ error: "Sign in to access your study plan.", signInUrl }, 401);
  }

  if (request.method === "GET") {
    const row = await db.prepare("SELECT revision, payload FROM study WHERE learner = ?")
      .bind(learner).first();
    return json({
      account: learner,
      name: readName(request),
      revision: row?.revision ?? 0,
      data: row ? JSON.parse(row.payload) : null,
    });
  }

  if (request.method !== "PUT") {
    return json({ error: "Method not allowed." }, 405, { Allow: "GET, PUT" });
  }

  const origin = request.headers.get("Origin");
  if ((origin && origin !== url.origin) || request.headers.get("Sec-Fetch-Site") === "cross-site") {
    return json({ error: "Open PyPath directly to save your plan." }, 403);
  }

  const type = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") {
    return json({ error: "Expected JSON." }, 415);
  }

  const body = await readJson(request);
  if (body.status === 413) {
    return json({ error: "Storage full. Export your data and shorten a few notes." }, 413);
  }
  if (body.status !== 200 || !isRecord(body.value)) {
    return json({ error: "Invalid study data." }, 400);
  }

  const { account, revision, data } = body.value;
  if (account !== learner) {
    return json({ error: "Your account changed. Export any unsaved changes, then reopen PyPath." }, 409);
  }
  if (!Number.isSafeInteger(revision) || revision < 0 || !isStudyPlan(data)) {
    return json({ error: "Invalid study data." }, 400);
  }

  const payload = JSON.stringify(data);
  const row = revision === 0
    ? await db.prepare("INSERT INTO study (learner, revision, payload) VALUES (?, 1, ?) ON CONFLICT (learner) DO NOTHING RETURNING revision")
        .bind(learner, payload).first()
    : await db.prepare("UPDATE study SET revision = revision + 1, payload = ? WHERE learner = ? AND revision = ? RETURNING revision")
        .bind(payload, learner, revision).first();
  return row
    ? json({ revision: row.revision })
    : json({ error: "Your plan changed on another device or tab. Export any unsaved changes before reloading." }, 409);
}

const server = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const learner = request.headers.get("oai-authenticated-user-id");
    if (url.pathname === "/" && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(request.method === "HEAD" ? null : (learner ? page : signInPage), {
        headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
      });
    }

    if (url.pathname === "/api/study") {
      try {
        return await study(request, env.DB, learner, url);
      } catch {
        return json({ error: "Your study plan is temporarily unavailable. Try again shortly." }, 503);
      }
    }

    return new Response("Not found", { status: 404, headers });
  },
};
const signInPage = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Learn Python backend development with PyPath. Sign in to save your personal roadmap, projects, notes, and study history.">
<title>Sign in · PyPath</title>
<style>
* { box-sizing: border-box; }
body {
  background: radial-gradient(ellipse at top, #e8efff, #f6f8fc 68%);
  color: #162341;
  display: grid;
  font: 1rem/1.55 "Segoe UI", system-ui, sans-serif;
  margin: 0;
  min-height: 100dvh;
  padding: 28px 18px;
  place-items: center;
}
main {
  background: white;
  border: 1px solid #dbe4f3;
  border-radius: 20px;
  box-shadow: 0 18px 48px #10285714;
  max-width: 470px;
  padding: clamp(24px, 6vw, 40px);
  width: 100%;
}
.brand { align-items: center; display: flex; font-size: 1.22rem; font-weight: 720; gap: 11px; }
.mark { background: #285ee9; border-radius: 10px; color: white; font: bold 1.1rem monospace; padding: 10px; }
h1 { font-size: clamp(1.75rem, 5vw, 2.2rem); letter-spacing: -.04em; line-height: 1.18; margin: 23px 0 12px; }
p { color: #536581; margin: 0; }
a {
  background: #285ee9;
  border-radius: 10px;
  color: white;
  display: block;
  font-weight: 650;
  margin: 23px 0 18px;
  padding: 13px 18px;
  text-align: center;
  text-decoration: none;
}
a:hover { background: #154ace; }
a:focus-visible, summary:focus-visible { outline: 3px solid #6999fc; outline-offset: 4px; }
details { border-top: 1px solid #e1e6f0; margin-top: 20px; padding-top: 14px; }
details p { padding-top: 9px; }
summary { color: #425575; cursor: pointer; font-weight: 600; }
</style>
</head>
<body>
<main>
  <div class="brand"><span class="mark" aria-hidden="true">&gt;_</span>PyPath</div>
  <h1>Your Python backend study dashboard</h1>
  <p>Work through the roadmap, build projects, and save your study plan, notes, and progress in one place.</p>
  <a href="${signInUrl}" target="_top">Sign in with ChatGPT</a>
  <p>New learners can create a ChatGPT account during sign-in.</p>
  <details>
    <summary>How your data is used</summary>
    <p>PyPath uses your ChatGPT account ID to load your saved work and shows your display name when available. Your study plan, notes, progress, and results are stored under your account. Other learners can only open their own dashboard.</p>
  </details>
</main>
</body>
</html>`;

const page=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Plan your Python backend studies, follow a roadmap and track lessons, projects, quizzes and interviews."><title>PyPath • Python Backend Development</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 36'%3E%3Crect width='36' height='36' rx='9' fill='%23285ee9'/%3E%3Cpath d='M8 10l8 8-8 8M19 26h9' stroke='white' stroke-width='3' fill='none'/%3E%3C/svg%3E"><style>*{box-sizing:border-box}
:root{--bg:#f6f8fc;--ink:#162341;--dim:#62708a;--line:#e1e6f0;--blue:#285ee9;--soft:#eaf1ff;--gap:22px;--nav:236px;color:var(--ink);font-family:"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,sans-serif;line-height:1.5;font-size:100%;-webkit-font-smoothing:antialiased}
body{background:var(--bg);margin:0}
button,a,input,textarea,select{font:inherit;color:inherit}
button,a{cursor:pointer;-webkit-tap-highlight-color:transparent}
button{padding:0;background:none;border:0;text-align:left}
a{text-decoration:none}
button,summary,a{transition:background-color .15s,color .15s,border-color .15s,box-shadow .15s}
button:focus-visible,a:focus-visible,summary:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #89acff;outline-offset:3px}
svg{flex-shrink:0;vertical-align:middle}
[hidden]{display:none!important}
h1,h2,h3,p{margin:0;overflow-wrap:anywhere}
h1{font-size:1.85rem;line-height:1.25;letter-spacing:-.04em;font-weight:720}
h2{font-size:1.22rem;letter-spacing:-.025em;line-height:1.35;font-weight:680}
h3{font-size:1.04rem;line-height:1.55;margin:16px 0 6px}
p{color:#4e5e78;line-height:1.6}
small,.muted,.time{color:var(--dim);font-size:.875rem;font-weight:450}
small{display:block;font-size:.8125rem}
b,strong{font-weight:650}
.flex,.between,.today,header,.stat,.item,.task,.phaseRow,.legend,.choice{display:flex;align-items:center;gap:12px}
.tight{gap:3px}.wrap{flex-wrap:wrap}
.between,header{justify-content:space-between}.grow{flex:1;min-width:0;overflow-wrap:anywhere}
.primary,.light,.link,.danger,.icon,.art,.badge{display:inline-flex;justify-content:center;align-items:center;gap:8px;flex-shrink:0;font-size:.9rem;line-height:1.25;font-weight:600}
.primary,.light,.danger{border-radius:9px;padding:11px 17px;border:1px solid transparent;min-height:42px}
.primary{background:var(--blue);border-color:#2059e7;color:white;box-shadow:0 2px 4px #1847c116}
.primary:hover{background:#154ace}
.light{border-color:#d5deed;background:white;color:#293a57}
.light:hover,.icon:hover,.choice:hover,.week button:hover,.range:hover{background:#f0f5ff;color:#184ecd;border-color:#bacefb}
.link{color:#2459df;font-size:.875rem;gap:5px;padding:4px 0}
.link:hover{text-decoration:underline}.danger{color:#bb3043;background:#fff0f0}
.icon{width:32px;height:32px;border-radius:8px;color:#64738c}
aside{background:#fff;position:fixed;inset:0 auto 0 0;width:var(--nav);display:flex;flex-direction:column;border-right:1px solid var(--line);padding:28px 16px 18px;overflow:auto;z-index:8}
.brand{display:flex;align-items:center;gap:11px;margin:0 11px 12px}
.mark{display:grid;place-items:center;flex-shrink:0;height:40px;width:40px;border-radius:12px;background:#255ee8;box-shadow:0 3px 6px #2458c220}
.brand b{font-size:1.4rem;letter-spacing:-.05em;line-height:1.2;display:block;font-weight:750}
.brand small{font-size:.78rem;margin-top:2px}
nav{flex:1}
nav small{font-size:.75rem;color:#79869e;font-weight:650;letter-spacing:.09em;text-transform:uppercase;margin:27px 14px 9px}
nav a{display:flex;gap:13px;align-items:center;font-size:.94rem;line-height:1.35;padding:12px 14px;margin:3px 0;font-weight:525;border-radius:9px;color:#485773}
nav a:hover{background:#f5f7fb}
nav a[aria-current]{background:#eaf1ff;color:#245ae3;font-weight:650}
.profile{border-top:1px solid var(--line);padding:19px 5px 0;margin-top:28px;gap:10px;font-size:.91rem}
.avatar{display:grid;place-items:center;width:37px;height:37px;color:#3358bc;border-radius:50%;background:#e0eaff;font-weight:700;font-size:.84rem}
.profile small{font-size:.78rem}
main{margin-left:var(--nav);padding:30px clamp(24px,3.3vw,64px) 54px}
#main{max-width:1250px;margin:auto;display:flex;flex-direction:column;gap:var(--gap)}
header{margin-bottom:5px}
header .icon,.shade{display:none}
.topRight{gap:23px}.today{font-size:.92rem;color:#596982;gap:9px;font-weight:500}
.card,.hero{border:1px solid var(--line);background:white;border-radius:16px;box-shadow:0 2px 4px #13295004,0 1px 2px #13295003;min-width:0}
.hero{display:flex;align-items:center;isolation:isolate;overflow:hidden;position:relative;background:linear-gradient(109deg,#e7efff,#e1ecff 55%,#dbe8ff);border-color:#d1e0fc;min-height:238px;padding:30px 3.4%}
.hero:before{content:'';position:absolute;inset:0;z-index:-2;background-image:linear-gradient(#87aaf82b 1px,transparent 1px),linear-gradient(90deg,#87aaf82b 1px,transparent 1px);background-size:29px 29px;mask-image:linear-gradient(90deg,transparent 28%,#000 100%)}
.illustration{height:102%;width:49%;position:absolute;right:2%;bottom:0;z-index:-1}
.intro{max-width:52%}
.kicker{display:flex;align-items:center;gap:8px;color:#2457cf;font-size:.8125rem;font-weight:700;letter-spacing:.065em}
.hero h2{font-size:clamp(1.8rem,2.45vw,2.55rem);line-height:1.22;margin:11px 0 7px;font-weight:735;letter-spacing:-.04em}
.hero p{font-size:1rem;font-weight:480;color:#465979}
.hero p span{margin:0 4px;color:#6c83b2}
.hero .flex{margin-top:25px}.hero .light{background:#ffffffdf;border-color:#cedbf2;color:#253d6b}.hero .light:hover{background:white;border-color:#8daefa}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,1.45vw,22px)}
.stat{padding:20px clamp(12px,1.45vw,25px);gap:clamp(10px,1vw,18px)}
.stat:hover,.resource:hover,.noteTile:hover{border-color:#b5cbf8;box-shadow:0 3px 12px #1648a410}
.stat strong{display:block;line-height:1.22;font-size:1.57rem;letter-spacing:-.035em;margin-top:3px;font-weight:705}
.stat small{display:inline;color:#68748b;font-size:1.05rem}
.art{height:46px;width:46px;border-radius:13px}
.blue{color:#285fea;background:#eaf1ff}.orange{color:#de671c;background:#fff0df}.purple{color:#7c48dc;background:#f1ebff}.green{color:#12946e;background:#dcf8ee}
.badge{font-size:.775rem;font-weight:600;padding:5px 9px;border-radius:6px;letter-spacing:.005em}
.badge.orange{color:#a34f0a}.badge.green{color:#087651}.badge.purple{color:#7144bd}.badge.blue{color:#2457c8}
.split{display:grid;grid-template-columns:minmax(0,1.37fr) minmax(0,1fr);gap:var(--gap)}
.pad,.plan,.chart,.phase,.inside,.dialogTitle{padding:23px 25px}
.plan,.chart{display:flex;flex-direction:column;min-height:302px}
.plan{padding-bottom:17px}
.taskList{margin:12px 0;flex:1}
.task,.item{padding:14px 0;min-height:57px;border-top:1px solid #eaf0f6;gap:12px}
.task{padding:12px 0}
.task:first-child,.item:first-child{border:0}
.task .icon{width:24px;margin:0 -5px 0 -4px}
.taskName{font-size:.948rem;font-weight:520;line-height:1.45;flex:1;overflow-wrap:anywhere}
.taskName:hover{color:var(--blue)}
.time{min-width:50px;text-align:right;font-size:.83rem;white-space:nowrap}
.check{appearance:none;width:19px;height:19px;flex:none;border:1.6px solid #b8c4d7;border-radius:5px;background:white;cursor:pointer;margin:0}
.check:checked{background:var(--blue);border-color:var(--blue)}
.check:checked:after{display:block;content:"";width:5px;height:10px;border:solid white;border-width:0 2px 2px 0;transform:translate(5px,1px) rotate(45deg)}
.check:hover{border-color:var(--blue)}
.finished .taskName,.item .check:checked+span,.item .check:checked+.taskName{color:#758197;text-decoration:line-through}
.foot{border-top:1px solid var(--line);padding-top:14px}
.chart{padding-bottom:17px}
.range{padding:5px 4px;font-size:.8rem;color:#52627c;font-weight:530;border-radius:6px}
.chart .icon{width:24px;height:27px}
.weekly{margin:13px 0 0;font-size:.94rem}
.weekly strong{font-size:1.42rem;letter-spacing:-.03em;margin-right:3px}
.plot{display:flex;align-items:stretch;position:relative;margin:20px 0 37px 27px;min-height:100px;flex:1}
.bar{position:relative;flex:1;display:flex;align-items:flex-end;justify-content:center}
.bar i,.bar em{position:absolute;width:54%;max-width:33px;border-radius:5px 5px 0 0;bottom:0;background:#dbe6ff}
.bar em{background:var(--blue)}
.bar span,.gridline span{position:absolute;bottom:-25px;font-size:.775rem;color:var(--dim)}
.bar.now span{color:var(--blue);font-weight:650}
.bar:hover i{background:#bcd3ff}
.gridline{position:absolute;left:0;right:0;border-top:1px dashed #dfe5f0}
.gridline span{left:-29px;bottom:-8px}
.legend{font-size:.8rem;color:var(--dim);margin-top:4px;gap:16px}
.legend span:before{content:'';display:inline-block;width:10px;height:10px;background:var(--blue);border-radius:3px;margin-right:6px}
.legend span+span:before{background:#dbe6ff}.legend button{margin-left:auto}
.roadPreview .between{margin-bottom:10px}
.phaseRow{width:100%;padding:16px 0;gap:16px;border-bottom:1px solid var(--line)}
.phaseRow:last-child{border-bottom:0;padding-bottom:0}
.phaseRow:hover strong{color:var(--blue)}
.phaseRow strong{display:block;margin-top:3px}
.phaseRow .art{width:40px;height:40px;border-radius:11px}
.phaseRow>svg{color:var(--dim)}
.phaseMeter{width:22%}
.meter{height:7px;background:#e9edf6;overflow:hidden;border-radius:10px}
.meter div{height:100%;background:var(--blue);border-radius:10px;transition:width .3s}
.sub p{margin-bottom:8px}.sub .meter{margin-top:18px}
.phaseRow:first-child{padding-top:0}
.phase{scroll-margin-top:20px}
.stack{display:grid;gap:14px}
.details p{margin:15px 0}
.details .item{padding:10px 0;min-height:48px}
.tools{margin-top:20px}
#sync{position:sticky;top:0;background:#fff3db;color:#743500;padding:12px;z-index:2}
#toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:12;background:var(--ink);color:white;border-radius:12px;padding:12px 20px;box-shadow:0 3px 12px #1232}
dialog{width:min(92vw,510px);max-width:94vw;max-height:89dvh;border:0;border-radius:18px;padding:0;box-shadow:0 25px 90px #0f225834;color:var(--ink);overscroll-behavior:contain}
dialog.wide{width:min(94vw,670px)}
dialog::backdrop{background:#11214065;backdrop-filter:blur(3px)}
body:has(dialog[open]){overflow:hidden}
.dialogTitle{position:sticky;top:0;background:white;border-bottom:1px solid var(--line);z-index:2;padding-block:17px}
.dialogTitle h2{font-size:1.33rem}
.inside p{margin:10px 0 15px}
.field{display:flex;flex-direction:column;gap:6px;font-size:.9rem;font-weight:600;margin:0 0 16px}
.field input,.field textarea,.field select,.search{font:inherit;font-size:1rem;font-weight:400;border-radius:9px;padding:10px 12px;width:100%;min-width:0;border:1px solid #cfd8e7;background:white;color:var(--ink)}
.field select{appearance:none;background:white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='%23556677' stroke-width='2' viewBox='0 0 20 20'%3E%3Cpath d='M5 8l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 12px center/18px;padding-right:36px}
textarea{resize:vertical}
textarea.monospace,pre{font: .89rem/1.65 Consolas,"SFMono-Regular",monospace}
pre{border-radius:10px;color:#dcebff;background:#152542;padding:17px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
.duo,.goalGrid,.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 15px}
.goalGrid{grid-template-columns:repeat(3,minmax(0,1fr))}
.week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;margin:22px 0}
.week button{padding:12px 0;border:1px solid var(--line);border-radius:10px;text-align:center;font-size:.9rem;color:var(--dim)}
.week strong{display:block;font-size:1.45rem;font-weight:650;color:var(--ink)}
.week .chosen{background:var(--soft);border-color:#6994ff}
.week .chosen *{color:var(--blue)}
.empty{text-align:center;padding:30px 0;color:var(--dim)}
.empty h2{margin:12px auto 0}
.empty p{margin:7px auto 16px}
.tiles{gap:var(--gap)}
.tile,.noteTile,.resource{display:flex;flex-direction:column;gap:14px;align-items:flex-start}
.tile>p,.resource>p{flex:1}
.tile .meter{width:100%}
.tile small{font-size:.875rem}
.search{width:min(360px,58%)}
.noteTile{justify-content:flex-start;max-width:100%;gap:9px}
.noteTile p{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap;max-width:100%}
.resource h2,.noteTile h2,.pad>small+h2{font-size:1.17rem}
.pad>small+h2{margin-top:7px}
details{margin:15px 0;background:#f4f7fd;padding:12px 14px;border-radius:10px}
details p{margin-top:10px}summary{cursor:pointer;color:#2455c9;font-weight:550}
fieldset{border:none;padding:0 0 18px;margin:0;min-width:0}
legend{font-weight:650;margin-bottom:8px}
.choice{border:1px solid var(--line);border-radius:10px;padding:11px;margin:7px 0;cursor:pointer}
.choice:has(input:checked){background:var(--soft);border-color:#99baff}
.choice input{accent-color:var(--blue);width:17px;height:17px;margin:0}
.response{padding:15px 0;border-bottom:1px solid var(--line)}
.response h3{margin:5px 0}
label.item{cursor:pointer}
#main>.card.pad>p{margin:12px 0}
.loading{padding:30px}
@media(min-width:1500px){:root{--nav:258px}.hero{min-height:261px}.stat{padding:23px}.plan,.chart{min-height:325px}.task{min-height:64px}}
@media(max-height:800px){aside{padding-top:21px}nav small{margin-top:18px}nav a{padding-block:10px}.profile{margin-top:18px}}
@media(max-width:1240px){:root{--nav:212px;--gap:18px}main{padding:24px}aside{padding-inline:12px}.pad,.plan,.chart,.phase{padding:20px}.stat{padding:17px 13px}.stat .art{width:40px;height:40px}.stat .muted{font-size:.82rem}.split{grid-template-columns:1.2fr 1fr}.task{gap:9px}.hero{min-height:214px}.illustration{width:48%;right:1%}.intro{max-width:54%}}
@media(max-width:1100px){:root{--nav:202px;--gap:16px}.split{grid-template-columns:1.17fr 1fr}.pad,.plan,.chart,.phase{padding:17px}.hero{padding:24px}.stat{gap:9px;padding:13px 11px}.stat .art{width:35px;height:35px;border-radius:10px}.stat .art svg{width:20px}.stat strong{font-size:1.36rem}.chart .between{gap:2px}.task .badge{display:none}.hero .primary,.hero .light{padding-inline:13px}.hero p{font-size:.93rem}.hero h2{font-size:1.8rem}.legend{gap:8px}.stat .muted{font-size:.8rem}h2{font-size:1.12rem}.primary,.light{padding-inline:13px}}
@media(max-width:980px){aside{transform:translateX(-102%);width:240px;transition:transform .18s ease}body.open aside{transform:none}body.open .shade{display:block;position:fixed;inset:0;background:#18244159;z-index:6;width:100%}header .icon{display:inline-flex;color:var(--ink)}header .icon svg{width:22px;height:22px}header>.flex:first-child{gap:7px;margin-left:-5px}main{margin:0}.topRight{gap:16px}.stat .muted{font-size:.84rem}.stat{padding:16px 12px}.hero{min-height:210px}.illustration{width:47%}}
@media(max-width:810px){main{padding:18px}.split{grid-template-columns:1fr}.task .badge{display:inline-flex}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.stat{padding:15px 19px;gap:15px}.stat .art{width:42px;height:42px}.stat .art svg{width:22px}.chart,.plan{min-height:270px}.today{display:none}.intro{max-width:61%}.hero .flex{gap:8px}.hero .light,.hero .primary{padding:10px;font-size:.84rem}.illustration{width:43%;right:0}.tiles{grid-template-columns:1fr}.week{gap:5px}.week button{font-size:.8rem}.week small{font-size:.75rem}.phaseMeter{width:15%}.legend{gap:18px}}
@media(max-width:615px){:root{--gap:14px}main{padding:16px 14px 34px}h1{font-size:1.38rem}header{gap:6px;margin-bottom:2px}.topRight .primary{padding:9px 11px;min-height:37px;gap:4px;font-size:.84rem}.hero{padding:20px;display:block;min-height:0}.hero .intro{max-width:100%}.hero h2{font-size:1.55rem;margin-top:10px;max-width:68%}.hero p{font-size:.87rem;line-height:1.4;max-width:65%}.hero .flex{margin-top:20px}.hero .light,.hero .primary{min-height:38px;padding-inline:13px}.hero .kicker{font-size:.75rem}.illustration{top:4%;right:-6%;height:70%;width:47%}.stats{gap:10px}.stat{padding:13px 11px;gap:10px}.stat strong{font-size:1.26rem}.stat .art{width:34px;height:36px}.stat .muted{font-size:.77rem}.stat small{font-size:.9rem}.stat .art svg{width:19px}.task{gap:10px}.task .badge{display:none}.taskName{font-size:.9rem}.task .time{font-size:.8rem}.link{font-size:.83rem}.muted{font-size:.82rem}.phaseRow{gap:10px}.phaseRow .art{width:34px;height:34px;border-radius:9px}.phaseRow small{font-size:.75rem}.phaseRow strong{font-size:.94rem}.phaseMeter{display:none}.phaseRow>.muted{font-size:.77rem}.week{gap:3px}.week button{border-radius:8px;font-size:.77rem}.week strong{font-size:1.1rem}.week small{font-size:.75rem;line-height:1.22}.inside,.dialogTitle{padding:17px}.duo{grid-template-columns:1fr}.goalGrid{grid-template-columns:1fr 1fr}.tile{gap:11px}.filters{gap:6px}.filters button{font-size:.83rem;padding:8px;min-height:36px}.card{border-radius:13px}.wrap{gap:9px}.today{display:none}header h1{letter-spacing:-.035em}.details .link{font-size:.78rem}.chart .range{font-size:.78rem}}
@media(max-width:390px){.stat{padding:12px 9px;gap:7px}.stat .muted{font-size:.75rem}.stat .art{width:30px;height:32px}.hero{padding:17px}.hero .primary,.hero .light{padding:8px 10px}.chart .icon{width:20px}h2{font-size:1.03rem}.pad,.plan,.chart{padding:14px}.chart .between{flex-wrap:wrap}.legend{gap:10px}.topRight .primary{padding:8px}.goalGrid{gap:8px}.stat strong{margin-top:1px}.stat{align-items:center}.week small{display:none}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
@media(max-width:520px){.topRight .primary{white-space:nowrap}.stat .muted{display:block;line-height:1.25}.stat{min-height:78px}.taskName{word-break:normal}.intro h2{overflow-wrap:normal}.intro .primary,.intro .light{font-size:.8125rem}.week{margin:15px 0}.week strong{line-height:1.45}.task .time{font-size:.78rem}.hero .illustration{pointer-events:none}}
@media(max-width:350px){.stat .art{display:none}.stat{padding:12px}.hero .illustration{display:none}.hero h2,.hero p{max-width:100%}.primary,.light{font-size:.82rem}.flex.tools{flex-wrap:wrap}}</style></head>
<body>
<button class="shade" data-act="menu" aria-label="Close navigation"></button>
<aside><a class="brand" href="#dashboard"><span class="mark"><svg width="30" height="30" viewBox="0 0 32 32" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8l8 8-8 8" stroke="white"/><path d="M18 24h8" stroke="#ffda54"/></svg></span><span><b>PyPath</b><small>Python Backend</small></span></a>
<nav id="nav" aria-label="Study navigation"></nav>
<div class="profile flex"><div class="avatar" id="profileInitials">PL</div><div class="grow"><b id="profileName">Learner</b><small>Python learner</small></div><button type="button" class="icon" data-act="settings" aria-label="Study settings"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l1-2h4l1 2 2 1 2 .2 2 3-1 2v2l1 2-2 3-2 .2-2 1-1 2h-4l-1-2-2-1-2-.2-2-3 1-2v-2l-1-2 2-3L7 6z M15.5 12a3.5 3.5 0 11-7 0 3.5 3.5 0 117 0"/></svg></button></div></aside>
<main><div id="sync" role="alert" hidden></div><div id="main"><p class="loading">Loading your dashboard…</p></div></main>
<dialog aria-label="Study details"></dialog><div id="toast" role="status" hidden></div>
<script>const illustration="<svg class=\\"illustration\\" viewBox=\\"0 0 510 260\\" aria-hidden=\\"true\\" fill=\\"none\\" stroke-linecap=\\"round\\" stroke-linejoin=\\"round\\">\\n<defs><linearGradient id=\\"display\\" x2=\\"1\\" y2=\\"1\\"><stop stop-color=\\"#223d79\\"/><stop offset=\\"1\\" stop-color=\\"#11234f\\"/></linearGradient>\\n<linearGradient id=\\"bl\\" x1=\\"0\\" y1=\\"0\\" x2=\\".9\\" y2=\\"1\\"><stop stop-color=\\"#52a6ff\\"/><stop offset=\\"1\\" stop-color=\\"#1259dc\\"/></linearGradient>\\n<linearGradient id=\\"yl\\" x2=\\".8\\" y2=\\"1\\"><stop stop-color=\\"#ffec7a\\"/><stop offset=\\"1\\" stop-color=\\"#ffc134\\"/></linearGradient>\\n<path id=\\"snake\\" d=\\"M26 33V21Q26 7 51 7T76 21V46Q76 54 66 54H38Q24 54 24 68V77H16Q4 77 4 56T16 35H52V31H26Z\\"/>\\n<path id=\\"keyrow\\" d=\\"M0 0h9m5 0h9m5 0h9m5 0h9m5 0h9m5 0h9m5 0h9m5 0h9m5 0h9m5 0h9m5 0h9\\"/></defs>\\n<ellipse cx=\\"259\\" cy=\\"220\\" rx=\\"193\\" ry=\\"16\\" fill=\\"#bed5ff\\" opacity=\\".67\\"/>\\n<path d=\\"M34 165C-9 154 15 114 44 124S55 151 38 129C8 85 46 65 97 83M368 55C419 4 508 37 477 74S434 48 475 57Q507 65 489 99\\" stroke=\\"#749bef\\" stroke-width=\\"1.8\\" stroke-dasharray=\\"5 6\\"/>\\n<g stroke=\\"#203f78\\" stroke-width=\\"2.7\\">\\n<g transform=\\"translate(26 12)\\"><path fill=\\"#44b6a0\\" d=\\"M74 157Q34 130 42 107Q71 111 74 157Z\\"/><path fill=\\"#52cf9e\\" d=\\"M75 158Q94 123 69 83Q55 111 75 158Z\\"/><path fill=\\"#40b692\\" d=\\"M75 158Q79 125 104 119Q106 144 75 158Z\\"/><path d=\\"M75 162l-2-45m-6 34-12-26m20 31 16-20\\" stroke-width=\\"1.8\\"/>\\n<path fill=\\"#f9fbff\\" d=\\"M50 154h51l-7 46q-18 5-37 0z\\"/><path fill=\\"#bfd4ff\\" stroke=\\"none\\" d=\\"M82 162l-5 39 16-2 5-37z\\"/><rect x=\\"46\\" y=\\"150\\" width=\\"58\\" height=\\"12\\" rx=\\"4\\" fill=\\"#fff\\"/><path d=\\"M63 172l2 13\\" stroke=\\"#b8cdfb\\"/></g>\\n<path d=\\"M183 42Q185 34 196 34H379Q395 35 392 49L365 193H150z\\" fill=\\"#477bea\\"/>\\n<g transform=\\"matrix(1 0 -.19 1 184 34)\\">\\n<rect width=\\"204\\" height=\\"154\\" rx=\\"11\\" fill=\\"#92b8ff\\"/><rect x=\\"8\\" y=\\"9\\" width=\\"188\\" height=\\"135\\" rx=\\"6\\" fill=\\"url(#display)\\"/>\\n<path d=\\"M9 29h186\\" stroke=\\"#405989\\" stroke-width=\\"1.7\\"/>\\n<g stroke=\\"none\\"><circle cx=\\"21\\" cy=\\"19\\" r=\\"3.4\\" fill=\\"#ff8078\\"/><circle cx=\\"32\\" cy=\\"19\\" r=\\"3.4\\" fill=\\"#ffdb58\\"/><circle cx=\\"43\\" cy=\\"19\\" r=\\"3.4\\" fill=\\"#60d6b4\\"/></g>\\n<g stroke-width=\\"5.5\\"><path stroke=\\"#79a9ff\\" d=\\"M30 46h22m20 14h36m-61 27h25m35 0h20m-95 28h37\\"/><path stroke=\\"#ffcf4d\\" d=\\"M62 46h38m-53 14h14m10 14h32m-19 13h13m-31 14h20m12 14h19\\"/><path stroke=\\"#f18dbe\\" d=\\"M111 46h18M47 74h13m-14 27h10m23 14h9\\"/><path stroke=\\"#72dac7\\" d=\\"M119 60h31m-36 14h26m-44 27h30m-95 27h24\\"/></g></g>\\n<path fill=\\"#4677de\\" d=\\"M83 209l69-21h213v9l-49 25q-6 3-15 3H111q-24 0-28-16z\\"/>\\n<path fill=\\"#bad3ff\\" d=\\"M151 186h214l-55 27q-5 2-13 2H95q-18-1-10-6z\\"/>\\n<g transform=\\"matrix(1.18 0 -1.65 .55 163 192)\\" stroke=\\"#446cc1\\" stroke-width=\\"4.5\\"><use href=\\"#keyrow\\"/><use href=\\"#keyrow\\" y=\\"8\\"/><use href=\\"#keyrow\\" y=\\"16\\"/></g>\\n<path d=\\"M169 205h54l-13 7h-57z\\" stroke=\\"#6890df\\" stroke-width=\\"1.5\\" fill=\\"#daeaff\\"/>\\n<g transform=\\"translate(348 174)\\"><path d=\\"M5 22h92q10 0 10 12t-10 12H5q6-12 0-24\\" fill=\\"#faffff\\"/><path d=\\"M6 22h94q10 0 10 12t-10 12H6\\" stroke=\\"#244991\\" stroke-width=\\"7\\"/><path d=\\"M6 22h94q10 0 10 12t-10 12H6\\" stroke=\\"#639bfd\\" stroke-width=\\"3.5\\"/><path d=\\"M17 34h72\\" stroke=\\"#bad1ff\\" stroke-width=\\"2\\"/>\\n<path d=\\"M100-2H12Q0-2 0 10t12 12h88q-5-12 0-24z\\" fill=\\"#fff9e4\\"/><path d=\\"M101-2H12Q0-2 0 10t12 12h89\\" stroke-width=\\"7\\" stroke=\\"#543e29\\"/><path d=\\"M101-2H12Q0-2 0 10t12 12h89\\" stroke-width=\\"3.5\\" stroke=\\"#ffc441\\"/><path d=\\"M18 10h68\\" stroke=\\"#f0ca75\\" stroke-width=\\"2\\"/><path fill=\\"#ff8877\\" d=\\"M70 9h13v20l-6-4-7 4z\\" stroke-width=\\"1.6\\"/></g>\\n</g>\\n<g transform=\\"translate(316 43) rotate(9 57 57) scale(1.15)\\" stroke=\\"#1c3976\\" stroke-width=\\"2.25\\">\\n<g transform=\\"translate(2 4)\\" stroke-width=\\"3.5\\" stroke=\\"#18366e\\" fill=\\"#18366e\\"><use href=\\"#snake\\"/><use href=\\"#snake\\" transform=\\"rotate(180 55 56)\\"/></g>\\n<use href=\\"#snake\\" fill=\\"url(#bl)\\"/><use href=\\"#snake\\" transform=\\"rotate(180 55 56)\\" fill=\\"url(#yl)\\"/>\\n<circle cx=\\"39\\" cy=\\"20\\" r=\\"4.5\\" stroke=\\"none\\" fill=\\"white\\"/><circle cx=\\"71\\" cy=\\"92\\" r=\\"4.5\\" stroke=\\"none\\" fill=\\"white\\"/>\\n</g>\\n<g fill=\\"#ffcd40\\" stroke=\\"#2c4379\\" stroke-width=\\"1.8\\"><path d=\\"M104 25q0 15 13 15-13 0-13 15 0-15-13-15 13 0 13-15zM468 112q0 12 11 12-11 0-11 12 0-12-11-12 11 0 11-12zM53 188q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9z\\"/></g>\\n<path stroke=\\"#417beb\\" stroke-width=\\"3.5\\" d=\\"M129 76l-10 8 10 8m18-16 9 8-9 8m-6-21-7 26M405 22v11m-5-6h10m-356 28v10m-5-5h10M472 183v9m-5-5h10\\"/>\\n</svg>";
function learningData(){
const resources=[
['Python','CS50’s Introduction to Programming with Python','Watch the first lecture and work through the problem sets.','https://cs50.harvard.edu/python/'],
['Python','The Python Tutorial','Look up syntax, data structures, functions and exceptions.','https://docs.python.org/3/tutorial/'],
['Python','Exercism • Python track','Solve small coding problems and compare approaches.','https://exercism.org/tracks/python'],
['GitHub','GitHub • Hello World','Create a branch, make a commit and open a pull request.','https://docs.github.com/en/get-started/using-github/hello-world'],
['GitHub','Pro Git','Read chapters 1–3 for local history, remotes and branching.','https://git-scm.com/book/en/v2'],
['Backend','MDN • Server-side introduction','Trace what a server does when a page needs data.','https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Introduction'],
['APIs','MDN • Overview of HTTP','Study requests, responses, headers and status codes.','https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview'],
['FastAPI','FastAPI tutorial','Build a small API, from your first route to request validation.','https://fastapi.tiangolo.com/tutorial/'],
['Databases','PostgreSQL tutorial','Practise creating tables, joins, aggregates and transactions.','https://www.postgresql.org/docs/current/tutorial.html'],
['Databases','SQLAlchemy Unified Tutorial','Map Python objects to tables and manage sessions.','https://docs.sqlalchemy.org/en/20/tutorial/'],
['Testing','pytest • Get started','Write your first assertions and test expected exceptions.','https://docs.pytest.org/en/stable/getting-started.html'],
['FastAPI','FastAPI • Testing','Send requests to your app with TestClient.','https://fastapi.tiangolo.com/tutorial/testing/'],
['APIs','FastAPI • OAuth2 and JWT','Work through password hashing, token expiry and user lookup.','https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/'],
['Deployment','Docker • Get started','Package an app and understand ports, images and volumes.','https://docs.docker.com/learn/'],
['Deployment','FastAPI • Deployment','Study workers, startup, HTTPS and restarts.','https://fastapi.tiangolo.com/deployment/'],
['GitHub','GitHub Actions','Build a test workflow for pull requests.','https://docs.github.com/en/actions'],
['Deployment','Render • Deploy FastAPI','Follow the steps to take a FastAPI project online. Check plan costs before deploying.','https://render.com/docs/deploy-fastapi'],
['Python','Python • asyncio','Compare coroutines, tasks and timeouts.','https://docs.python.org/3/library/asyncio.html'],
['Projects','Backend project ideas','Choose a project brief and define your own acceptance tests.','https://roadmap.sh/backend/projects'],
['Backend','Backend developer roadmap','Check which advanced topics to explore next.','https://roadmap.sh/backend']
];
const phases=[
{title:"Python Foundations",level:"Beginner",weeks:3,icon:"code",refs:[0,1,2],goal:"Write small programs and explain each step from input to output.",topics:[
["Variables and data types","A name refers to a value. Its type determines what operations mean. Adding integers performs arithmetic, while adding strings joins text. Even if someone types digits, input() returns a string.","age = '21'\\nprint(age + '1')       # 211\\nprint(int(age) + 1)    # 22","Install Python 3 if needed. Save the example as first.py and run python first.py in a terminal. Replace '21' with input('Age? '). What would happen with 'twenty'?"],
["Conditions and comparisons","A comparison produces True or False. An if chain chooses the first matching branch, so check a more specific condition before a general one.","score = 80\\nif score >= 80:\\n    print('Great')\\nelif score >= 50:\\n    print('Pass')\\nelse:\\n    print('Try again')","Predict the result for 49, 50 and 80. Swap the first two conditions and explain the change."],
["Loops and iteration","A for loop takes one item at a time. An accumulator holds the answer so far. A while loop needs a condition that will eventually become false.","total = 0\\nfor price in [40, 60, 20]:\\n    total += price\\nprint(total)  # 120","Trace total on paper. Change the loop so it skips prices under 30."],
["Lists, dictionaries and sets","A list records order, a dictionary connects keys to values and a set stores unique items. Choose the structure that makes your most common operation simple.","tags = ['api', 'sql', 'api']\\ncounts = {}\\nfor tag in tags:\\n    counts[tag] = counts.get(tag, 0) + 1\\nprint(counts)","How many unique tags are there? Add another tag and print the most frequent one."],
["Functions and scope","A function gives a name to reusable work. Parameters bind inputs locally. Returning a result lets another part of the program use it, while printing only displays it.","def minutes(hours):\\n    return hours * 60\\n\\nweekly = minutes(2) * 5\\nprint(weekly)","Rewrite minutes to accept hours and extra minutes. Test zero hours and 25 extra minutes."],
["Errors and debugging","An exception interrupts normal control flow. Read the last line of the traceback for the type and message, then trace it back to your code. Catch the specific failure you can handle.","try:\\n    minutes = int('oops')\\nexcept ValueError:\\n    print('Enter a whole number')","Ask for a positive integer until the input is valid. Test a blank input, zero and 12."]],
project:["Study time calculator","Build a command-line tool that totals study minutes by subject.",["Read subject names and durations","Reject invalid durations","Show totals in hours and minutes","Try empty and repeated entries"]],
exercise:["Build a tip calculator","Given a bill of 500 and a tip rate of 10 percent, print a total of 550. Accept both inputs as text and convert them. Try a zero rate too.","Divide the percentage by 100 before multiplying.","bill = float(input('Bill: '))\\nrate = float(input('Tip %: '))\\nprint(round(bill * (1 + rate / 100), 2))"],
quiz:[["What does '3' + '4' produce?",["7","'34'","A decimal"],1,"Both operands are strings. The plus operator joins their text."],["Which structure maps a subject name to minutes?",["Dictionary","List index only","Boolean"],0,"A dictionary associates a key such as 'Python' with a value such as 60."],["A function prints 7 and has no return statement. What value does its caller receive?",["7","0","None"],2,"Printing has a side effect. A function without an explicit return value returns None."]],
interview:["When would you choose a set over a list?","Use a set for uniqueness or frequent membership checks on hashable items. A list keeps order and duplicates. A set has average constant-time membership, while scanning a list takes linear time. Give an example such as collecting unique course IDs."]},
{title:"Python Tools & Git",level:"Beginner",weeks:2,icon:"branch",refs:[1,3,4,10],goal:"Organize code, manage dependencies and work with GitHub.",topics:[
["Modules and packages","A module is an importable unit of Python. Keeping calculations separate from input and output makes it easier to test them or reuse them in a web app.","# units.py\\ndef seconds(m):\\n    return 60 * m\\n\\n# main.py\\nfrom units import seconds\\nprint(seconds(3))","Save the two files. Run main.py, then import seconds from another script."],
["Virtual environments and pip","Each project can have its own interpreter environment and installed packages. Using python -m pip ties the installer to the interpreter you selected.","python -m venv .venv\\n# Windows PowerShell\\n.\\\\.venv\\\\Scripts\\\\Activate.ps1\\n# macOS or Linux instead: source .venv/bin/activate\\npython -m pip install pytest","Print sys.executable before and after activation. Save your dependencies and ignore .venv in Git."],
["Files and JSON","A JSON document stores structured data as text. Loads parses a string and dumps produces one. A with block closes a file even if reading fails.","import json\\nfrom pathlib import Path\\np = Path('log.json')\\np.write_text(json.dumps({'minutes': 15}))\\nprint(json.loads(p.read_text())['minutes'])","Save a list of sessions. Reload it and handle the case where the file is missing."],
["Classes and type hints","An instance bundles state and behavior. A dataclass creates an initializer from declared fields. Type hints describe intent but Python does not generally enforce them at runtime.","from dataclasses import dataclass\\n\\n@dataclass\\nclass Session:\\n    minutes: int\\n    def hours(self) -> float:\\n        return self.minutes / 60","Create two sessions. Change the first and verify the second is independent."],
["Git commits and branches","Git records snapshots. Staging selects changes for the next commit, while a branch gives a movable name to a line of work.","git init\\ngit status\\ngit add main.py units.py\\ngit commit -m \\"Convert study minutes to seconds\\"\\ngit switch -c add-tests","In a new practice folder, commit the files from the modules lesson. Add a test in the branch and inspect git diff."],
["GitHub and pull requests","A remote hosts a copy of your repository. A pull request lets others compare a branch to a target branch, discuss changes and run checks before a merge.","git remote -v\\ngit push -u origin add-tests","Follow GitHub Hello World to create a repository. Add a README on a branch, open a pull request and review the diff."]],
project:["Expense tracker CLI","Build a GitHub project that saves expenses between runs.",["Model an expense with a dataclass","Read and write a JSON file","Add a summary command and tests","Document setup in a pull request"]],
exercise:["Count saved sessions","Parse the JSON text [15, 20, 25] and return the total minutes. Empty input as [] should give zero.","Use json.loads and sum.","import json\\ndef total(text):\\n    return sum(json.loads(text))\\nassert total('[15, 20, 25]') == 60\\nassert total('[]') == 0"],
quiz:[["What does git add do?",["Uploads to GitHub","Stages changes","Deletes a branch"],1,"The staging area selects changes for the next commit."],["Why use a virtual environment?",["To isolate dependencies","To host a database","To encrypt source code"],0,"Separate environments can use different versions of a library."],["What parses JSON text into Python values?",["json.dumps","print","json.loads"],2,"Loads reads a string. Dumps serializes a Python value."]],
interview:["How would you submit a feature for review?","Create a focused branch, make small commits and add tests. Push the branch, open a pull request with the problem and test evidence, respond to review, then merge once checks pass."]},
{title:"Backend & HTTP",level:"Beginner",weeks:2,icon:"globe",refs:[5,6,19],goal:"Trace a request through the server and design a predictable API.",topics:[
["Clients, servers and databases","A client asks for something. A server runs the rules and returns a response. A database keeps durable records. For a task list, the server checks who can read the tasks before querying them.","Browser  →  GET /tasks  →  Server\\nServer   →  SELECT ...  →  Database\\nBrowser  ←  200 + JSON  ←  Server","Draw the round trip for saving a note. Where would you enforce a title length limit?"],
["URLs, DNS and HTTPS","A URL names a resource. DNS resolves a host to network addresses. With HTTPS the client sets up an encrypted connection and checks the server identity before sending HTTP data.","https://example.org/tasks?done=true\\nHost: example.org\\nPath: /tasks\\nQuery: done=true","Split a URL from your browser into scheme, host, path and query."],
["Anatomy of an HTTP request","A request includes a method, a target and headers. Some requests include a body. The status code describes the outcome and the response body carries the representation.","GET /tasks/4 HTTP/1.1\\nHost: example.org\\nAccept: application/json\\n\\nHTTP/1.1 200 OK\\nContent-Type: application/json\\n\\n{\\"id\\": 4, \\"done\\": false}","Use the Network panel on a page you own. Identify one request method, status and content type."],
["REST and CRUD operations","An API is a contract between programs. REST-style HTTP APIs use resource URLs and method semantics. CRUD means create, read, update and delete.","POST   /tasks     Create\\nGET    /tasks/7   Read\\nPATCH  /tasks/7   Update selected fields\\nDELETE /tasks/7   Delete","Design URLs for a book collection. Explain what repeating a create request might do."],
["Status codes and errors","2xx codes indicate success. A 4xx response points to a request issue. A 5xx response means a server-side failure. A useful error includes a stable code and an actionable message.","201 Created     New task stored\\n404 Not Found   Unknown task ID\\n409 Conflict    Duplicate unique field\\n500             Unexpected server failure","Choose a response for an empty collection and compare it to a missing record."],
["Pagination and filtering","Filters select a subset. Pagination divides it into pages. A stable ordering with a unique tie breaker helps prevent ambiguous page boundaries.","GET /tasks?done=false&limit=10&offset=20\\nORDER BY created_at, id LIMIT 10 OFFSET 20","Describe what happens if someone inserts a row before page two while you are reading page one."]],
project:["Reading list API design","Write a small API contract before implementing it.",["Define book fields and constraints","Describe four CRUD routes","Include success and error examples","Document pagination in a README"]],
exercise:["Design a create request","Write a JSON request for creating a task named Read and a response that includes the new ID.","Use the collection URL and return a creation status.","POST /tasks\\nContent-Type: application/json\\n\\n{\\"title\\": \\"Read\\"}\\n\\n201 Created\\nLocation: /tasks/9\\n\\n{\\"id\\": 9, \\"title\\": \\"Read\\"}"],
quiz:[["Which method reads a resource?",["GET","POST","PATCH"],0,"GET requests a representation without asking for a state change."],["Which status fits a newly created resource?",["404","500","201"],2,"201 indicates successful creation."],["Which component applies business rules?",["DNS","Backend service","CSS stylesheet"],1,"The backend authorizes the operation, validates inputs and coordinates storage."]],
interview:["What happens when a user signs in?","The client submits credentials over HTTPS. The server validates input, looks up the account and verifies the password using its stored hash. On success it issues a session or a signed token. Later requests identify the user, and the server checks permission for each action."]},
{title:"FastAPI Development",level:"Intermediate",weeks:3,icon:"bolt",refs:[7,11,12],goal:"Build a web API with typed inputs and documented responses.",topics:[
["Your first FastAPI route","A decorator registers a function for a method and path. The server calls that function for matching requests. FastAPI turns the returned dictionary into a JSON response.","# python -m pip install \\"fastapi[standard]\\"\\n# main.py\\nfrom fastapi import FastAPI\\napp = FastAPI()\\n\\n@app.get('/health')\\ndef health():\\n    return {'ok': True}","Run fastapi dev main.py. Visit /health and /docs on the local address it prints."],
["Path and query parameters","A parameter named in the path selects a resource. Other simple parameters can supply query options. A type declaration lets FastAPI parse and validate input.","@app.get('/books/{book_id}')\\ndef book(book_id: int, short: bool = False):\\n    return {'id': book_id, 'short': short}","Call /books/4?short=true and /books/abc. Compare the responses."],
["Request models and validation","A Pydantic model defines the expected body shape. Validation creates typed Python values before the route runs. Length or range constraints reject implausible inputs.","from pydantic import BaseModel, Field\\nclass Task(BaseModel):\\n    title: str = Field(min_length=1, max_length=100)\\n\\n@app.post('/tasks', status_code=201)\\ndef create(task: Task):\\n    return task","Try an empty title in the interactive docs. Read the validation error location."],
["Response models and errors","A response model limits the fields returned by a route. Raising HTTPException stops the normal path and sends a specific HTTP error.","from fastapi import HTTPException\\n@app.get('/tasks/{task_id}', response_model=Task)\\ndef read(task_id: int):\\n    if task_id != 1:\\n        raise HTTPException(404, 'Task not found')\\n    return {'title': 'Read', 'internal': 5}","Try two IDs. Explain why the internal value is absent from the success response."],
["Routers and dependencies","An APIRouter groups endpoints. Depends asks FastAPI to supply a value, so shared logic such as reading pagination options can be tested separately.","from fastapi import APIRouter, Depends\\nrouter = APIRouter(prefix='/items')\\ndef page(limit: int = 10):\\n    return limit\\n@router.get('/')\\ndef items(n: int = Depends(page)):\\n    return {'limit': n}\\napp.include_router(router)","Add a second endpoint using the same dependency. Limit the maximum page size."],
["OpenAPI and API contracts","OpenAPI describes paths, inputs and responses in machine-readable form. FastAPI derives the schema from your declarations. Clients can use it to discover your API.","GET /openapi.json\\nGET /docs\\nGET /redoc","Compare the generated schema to your reading list design. Find one constraint that needs clearer documentation."]],
project:["Task manager API","Implement a small in-memory CRUD API with FastAPI.",["Create a validated task model","Add create, read, update and delete routes","Handle missing tasks and invalid input","Test every endpoint in the API docs"]],
exercise:["Validate a course rating","Create a Pydantic model for a score between 1 and 5 inclusive. Test 0, 5 and 6.","Use ge and le on a Field.","from pydantic import BaseModel, Field\\nclass Rating(BaseModel):\\n    score: int = Field(ge=1, le=5)\\n\\nprint(Rating(score=5))"],
quiz:[["Where is FastAPI’s default Swagger UI?",["/ui","/docs","/schema"],1,"FastAPI normally serves its interactive Swagger UI at /docs."],["What does a response model control?",["Allowed output shape","DNS lookups","Worker count"],0,"Returned values are validated and filtered to that output model."],["What happens by default when an integer path parameter gets abc?",["It becomes zero","It is ignored","A validation error returns 422"],2,"FastAPI rejects the unparseable value before calling the handler."]],
interview:["Why use separate request and response models?","Creation may require a password or other private fields. The public response should contain only safe fields. Separate models also allow generated IDs in output and stricter requirements for input."]},
{title:"SQL & Databases",level:"Intermediate",weeks:3,icon:"db",refs:[8,9],goal:"Design relational data and query it from a Python service.",topics:[
["Tables and keys","Each row represents one record. A primary key identifies it uniquely. Foreign keys prevent references to records that do not exist.","CREATE TABLE users (id SERIAL PRIMARY KEY, name TEXT NOT NULL);\\nCREATE TABLE tasks (\\n id SERIAL PRIMARY KEY,\\n owner_id INTEGER REFERENCES users(id),\\n title TEXT NOT NULL\\n);","Insert a user and one task. Predict the result of a task with a missing owner ID."],
["SQL queries and updates","WHERE narrows the rows affected by a statement. Preview the matching rows with SELECT before changing them. Bind external values as parameters in application code.","SELECT id, title FROM tasks WHERE owner_id = 1;\\nUPDATE tasks SET title = 'Study' WHERE id = 2;","In your practice database, fetch tasks alphabetically and rename just one."],
["Joins and aggregates","A join pairs related rows. A left join keeps unmatched rows on the left. COUNT(column) ignores NULL, so a user without tasks can have a count of zero.","SELECT u.id, COUNT(t.id)\\nFROM users u LEFT JOIN tasks t ON u.id = t.owner_id\\nGROUP BY u.id;","Replace LEFT JOIN with JOIN. Which users disappeared and why?"],
["Transactions","A transaction groups related writes into a single unit. A commit makes the changes permanent. A rollback discards the pending changes.","BEGIN;\\nUPDATE tasks SET owner_id = 2 WHERE id = 7;\\nROLLBACK;","Run this against sample records. Check the owner before and after rollback."],
["Indexes and query plans","An index helps locate rows without scanning the entire table. Maintaining it consumes space and slows writes. A database may still prefer a scan for a small table.","CREATE INDEX tasks_owner_idx ON tasks(owner_id);\\nEXPLAIN SELECT * FROM tasks WHERE owner_id = 2;","Compare plans before and after building an index with more sample rows."],
["SQLAlchemy and migrations","An ORM maps Python objects to rows. A session tracks changes within a unit of work. A migration records a reproducible schema change so different environments stay aligned.","from sqlalchemy import select\\nfrom sqlalchemy.orm import Session\\n# With a configured engine and mapped Task class\\nwith Session(engine) as session:\\n    rows = session.scalars(select(Task)).all()","Map the task table using the SQLAlchemy tutorial. Plan a migration that adds a completed flag to existing rows."]],
project:["PostgreSQL reading list","Connect your API to durable relational storage.",["Create user and book tables","Add a migration and sample data","Replace in-memory records with database queries","Test persistence after a restart"]],
exercise:["Find readers with no books","Given users(id) and books(id, user_id), return IDs for users with no book records.","Keep every user with a left join. Which book IDs will be missing?","SELECT u.id FROM users u\\nLEFT JOIN books b ON u.id = b.user_id\\nWHERE b.id IS NULL;"],
quiz:[["Which key links to a record in another table?",["Primary only","Foreign","Sort"],1,"A foreign key can enforce a relationship between two tables."],["Which operation undoes an uncommitted transaction?",["ROLLBACK","SELECT","COMMIT"],0,"Rollback discards pending changes in the transaction."],["What can speed up frequent selective lookups?",["A longer column name","A larger response","A relevant index"],2,"An index can narrow the rows examined, at a cost to writes."]],
interview:["What is the N+1 query problem?","One query retrieves N parent rows, then the program issues a query per parent to fetch related data. Inspect SQL logs and batch the related query or eager-load the relationship. Measure query count and latency before and after."]},
{title:"Authentication & Testing",level:"Intermediate",weeks:3,icon:"shield",refs:[10,11,12],goal:"Protect user data and test both successful and rejected requests.",topics:[
["Identity and permissions","Authentication establishes who is calling. Authorization checks whether that identity may act on a particular record. Always check ownership on the server.","# Scope the query to the current user\\nselect(Task).where(Task.owner_id == current_user.id)","Explain why hiding an edit button cannot protect another user’s task."],
["Password verification","Registration stores a password hash using a password hashing library. During sign-in, verification checks the supplied password against the stored hash. A unique salt helps identical passwords produce different stored values.","# With pwdlib and its Argon2 dependency installed\\nfrom pwdlib import PasswordHash\\nhasher = PasswordHash.recommended()\\nencoded = hasher.hash('sample only')\\nprint(hasher.verify('sample only', encoded))","Use sample text only. Hash it twice and compare the results. Verify both hashes."],
["Sessions and tokens","A session ID refers to server-side state. A signed token carries claims. A valid signature protects integrity, while expiry limits lifetime. Signed JWT payloads can be read, so leave private data out.","Example claims\\nsub = user identifier\\nexp = expiry time\\naud = intended recipient","Describe how a user signs out. Compare deleting a server session with revoking a token."],
["Unit tests with pytest","A unit test isolates one behavior. Arrange the input, act by calling the function and assert the result. Boundary values often expose errors that normal examples miss.","def seconds(m):\\n    return m * 60\\n\\ndef test_zero_minutes():\\n    assert seconds(0) == 0","Save as test_time.py, run python -m pytest and add a second test."],
["API integration tests","An integration test checks how routing, validation and persistence work together. TestClient sends simulated requests. Isolate test records from production data.","from fastapi.testclient import TestClient\\nfrom main import app\\nclient = TestClient(app)\\n\\ndef test_health():\\n    assert client.get('/health').json() == {'ok': True}","Add tests for an invalid body and a missing resource. Check both the status and response body."],
["Fixtures and dependency overrides","A fixture supplies reusable test setup and cleanup. FastAPI dependency overrides let you supply a controlled dependency for a test and restore normal behavior afterwards.","app.dependency_overrides[get_db] = get_test_db\\ntry:\\n    response = client.get('/tasks')\\nfinally:\\n    app.dependency_overrides.clear()","Prepare two sample accounts and verify that one cannot edit the other’s resources."]],
project:["Private notes API","Build and test a service with per-user notes.",["Implement registration and sign-in","Scope reads and updates by owner","Test rejection of unauthorized requests","Run isolated tests with pytest"]],
exercise:["Test the duration boundary","Write a parametrized test for a function valid(m) which accepts whole minutes from 1 to 60 inclusive. Check 0, 1, 60 and 61.","Pass an input and expected value to each case.","import pytest\\n@pytest.mark.parametrize('m, expected', [(0, False), (1, True), (60, True), (61, False)])\\ndef test_minutes(m, expected):\\n    assert valid(m) is expected"],
quiz:[["What checks ownership?",["Serialization","Authorization","Pagination"],1,"Authorization decides which actions the identified caller may take."],["Where should a test write records?",["A live customer database","A production log","An isolated test database"],2,"Isolation makes tests repeatable and avoids changing real data."],["What should you persist for password verification?",["A salted password hash","The raw password","An email containing the password"],0,"Use a dedicated password hashing library to hash and verify credentials."]],
interview:["How would you test a private notes endpoint?","Check access as the owner, an anonymous user and a different signed-in user. Verify status, body and database changes. Include invalid fields, a missing note and an expired session. Use a separate database and clean up after the test."]},
{title:"Deployment & DevOps",level:"Advanced",weeks:2,icon:"cloud",refs:[13,14,15,16],goal:"Ship a tested API and keep it running reliably.",topics:[
["Configuration and secrets","Configuration changes between environments. Read private settings at runtime and keep real credentials out of source control. Fail at startup when a required setting is missing.","import os\\ndatabase_url = os.environ['DATABASE_URL']","Write an example environment file with placeholder names only. Ignore your local .env in Git."],
["Containers and images","A Dockerfile describes a reusable image. A container is an instance of that image. Put durable application records in a database or volume so replacing the container preserves them.","FROM python:3.13-slim\\nWORKDIR /app\\nCOPY requirements.txt .\\nRUN pip install --no-cache-dir -r requirements.txt\\nCOPY main.py .\\nCMD [\\"fastapi\\", \\"run\\", \\"main.py\\", \\"--port\\", \\"8000\\"]","Add fastapi[standard] to requirements.txt. Build your image with docker build -t study-api . and map the port when running it."],
["Continuous integration","CI runs checks on a clean machine for each change. This exposes missing dependencies and failing tests before the change is merged.","# Example steps after checkout and Python setup\\n- run: python -m pip install -r requirements.txt\\n- run: python -m pytest","Use the GitHub Actions guide to add a workflow for pull requests. Confirm a deliberately failing test blocks the check."],
["Hosting an API","The host needs dependencies, a start command and a port. Listen on the address the host expects. Set runtime configuration in the host settings.","uvicorn main:app --host 0.0.0.0 --port $PORT","Follow the deployment guide. Verify /health over HTTPS and test one real API request."],
["Logs and monitoring","Logs describe individual events. Metrics aggregate patterns like error rate and latency. A request ID connects related log lines without logging private content.","request_id=42 route=/tasks status=200 duration_ms=28","Measure one route and record the method, status and elapsed time. Leave passwords and tokens out."],
["Backups and rollback","A previous code release must still understand the database schema after a rollback. Add compatible fields first, move readers and writers, then retire obsolete fields later.","1. Add a nullable field\\n2. Deploy compatible code\\n3. Fill missing values\\n4. Verify before removing old fields","Write a release checklist. Practise restoring a sample database into a separate test database."]],
project:["Deployed portfolio API","Publish a working version of your best API.",["Build a Docker image","Run tests with GitHub Actions","Configure hosting and verify HTTPS","Publish a demo link and recovery guide"]],
exercise:["Plan a release check","Write a smoke test for the /health route that fails on bad status, a false ok result or a timeout.","Use a short timeout and check both the transport and the JSON response.","import httpx\\nr = httpx.get(base_url + '/health', timeout=5)\\nr.raise_for_status()\\nassert r.json()['ok'] is True"],
quiz:[["What is a container image?",["A log","A running process","A template used to start containers"],2,"The image packages code and dependencies."],["What should run before a merge?",["Automated checks","Deletion of logs","Publication of secrets"],0,"CI catches regressions in a repeatable environment."],["Which measurement indicates response speed?",["Branch count","Latency","Table name"],1,"Latency measures elapsed time handling or receiving a response."]],
interview:["An API fails after deployment. What do you check first?","Check user impact, health status, recent changes, startup logs, environment configuration, database connectivity and migrations. Roll back if a known good release is compatible. Reproduce the failure and add a regression test."]},
{title:"Advanced Backend & System Design",level:"Advanced",weeks:4,icon:"layers",refs:[17,18,19],goal:"Reason about trade-offs, performance and a production-style capstone.",topics:[
["Async Python","An async function can yield control at an await point. Other tasks can then progress during I/O. Blocking calls inside it can still stall the event loop.","import asyncio\\nasync def demo():\\n    await asyncio.gather(asyncio.sleep(1), asyncio.sleep(1))\\nasyncio.run(demo())","Measure elapsed time for concurrent and sequential waits. Why would this work differently with CPU-heavy loops?"],
["Complexity and data structures","Big O describes how work grows with input size. A nested scan over two long lists can grow quadratically. Building a set once can turn repeated membership checks into average constant-time lookups.","allowed = set(user_ids)\\nvisible = [task for task in tasks if task.owner_id in allowed]","Compare the set approach with checking a list. Explain the trade-off in memory."],
["Caching and invalidation","A cache reuses expensive results. Cache keys must include all factors that affect a result, including user scope. Expiry bounds staleness, while invalidation can remove outdated values after a write.","Key: user:42:tasks:page:1\\nOn miss: query database, store for 60 seconds\\nOn update: invalidate affected pages","Design a cache for public book details. Describe what readers see immediately after an edit."],
["Queues and background jobs","Queues separate request latency from slow work. Workers may receive a job more than once. Idempotent processing uses a stable job identifier to avoid repeating the effect.","API accepts export request → 202 + job ID\\nWorker generates file → saves result\\nClient checks job status → download link","Draw states for a failed report export. Decide which failures are worth retrying."],
["Reliability and scaling","Timeouts limit how long one dependency can occupy resources. Bounded retries help with transient failures. Replicas can share work when request state lives outside a single process.","Client → Load balancer → API instances → Database\\n                                      → Queue → Workers","Find a bottleneck if the database allows 20 connections and each of four instances requests 10."],
["System design walkthrough","Start with user actions and constraints. Estimate load, choose a schema and API, then walk through reads, writes and failure modes. Justify each added component with a measured need.","Example: 10,000 learners × 6 writes/day\\n= 60,000 writes/day ≈ 0.69 writes/second on average","Design a study tracker. Estimate peak load, explain consistency needs and outline a recovery plan."]],
project:["Capstone • Learning platform","Combine a user-owned study planner, analytics and background exports.",["Write requirements and a schema diagram","Build authenticated CRUD and progress queries","Test job retries, ownership and failure paths","Deploy and document performance trade-offs"]],
exercise:["Deduplicate a job queue","Keep the first occurrence of each job ID in order. For [4, 2, 4, 3, 2] return [4, 2, 3].","Track seen IDs separately from the ordered result.","def unique(ids):\\n    seen, result = set(), []\\n    for key in ids:\\n        if key not in seen:\\n            seen.add(key)\\n            result.append(key)\\n    return result"],
quiz:[["When is async especially helpful?",["Waiting for network I/O","A single arithmetic operation","Renaming a file in Git"],0,"Awaiting I/O can free the event loop for other tasks."],["What can limit stale cache entries?",["Longer variable names","Extra print calls","An expiry time"],2,"Expiry bounds how long a cached result lives."],["Why make a background job idempotent?",["To compress the database","To handle duplicate delivery safely","To prevent all network failures"],1,"Repeated processing can then have the same effect as processing once."]],
interview:["Design a URL shortener.","Clarify traffic, retention and privacy. Map unique short codes to long URLs with a database uniqueness constraint. Specify create and redirect endpoints, handle missing codes and measure the read load. Add caching for hot redirects with an invalidation strategy. Discuss abuse controls and failure recovery."]}
];
const finalTest=[
["What is the result of int('8') + 2?",["'82'","10","A list"],1,"Converting the text first makes this integer addition."],
["Which file should normally stay out of Git?",["README.md","main.py",".env with real secrets"],2,"Keep private runtime settings outside source control."],
["What fits a request for an unknown task ID?",["404","201","200 with an unrelated task"],0,"A missing individual resource generally returns 404."],
["How can you share pagination rules across FastAPI routes?",["Duplicate each route","Use a dependency","Hardcode a response"],1,"A reusable dependency centralizes validation and parsing."],
["Which SQL construct preserves users with zero matching tasks?",["INNER JOIN","WHERE tasks.id > 0","LEFT JOIN from users"],2,"A left join retains unmatched rows from its left table."],
["A signed-in user asks for another user’s private record. What should the API do?",["Check ownership and deny access","Return it because login succeeded","Trust a client-side filter"],0,"Authentication does not grant access to every record."],
["A release breaks startup. Which action helps recovery?",["Ignore the health check","Restore a compatible known-good version","Remove the tests"],1,"A tested rollback reduces impact while you diagnose the problem."],
["Which operation belongs in a queue if it takes several minutes?",["Checking that a name is present","Parsing a short ID","Generating a large report"],2,"Return a job ID and let a worker generate the report asynchronously."]];
const ready=[
["Core skills",["Write and debug a Python program without following a tutorial","Explain the full HTTP request and sign-in flow","Design a normalized schema and write a join","Build a typed FastAPI route and explain its validation"]],
["Portfolio",["Finish two original API projects with meaningful Git history","Include setup steps, example requests and an architecture diagram","Demonstrate permissions and passing tests with isolated data","Deploy an API and verify its health endpoint","Pin your strongest repositories on GitHub"]],
["Interviews and applications",["Solve a timed Python problem and explain its complexity","Walk through a system design and defend a trade-off","Practise a two-minute project demo and a debugging story","Review mistakes from the final test","Prepare a one-page résumé with working GitHub and project links","Tailor an application to a junior backend role"]]];
return {resources,phases,finalTest,ready}
}

const paths={
 grid:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
 map:"M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6 2V5",
 date:"M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2 M3 10h18M8 3v4m8-4v4M7 14h1m4 0h1m4 0h.1M7 17h1m4 0h1",
 folder:"M3 7V5a2 2 0 012-2h5l2.5 3H19a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z M3 10h18",
 note:"M5 3h14a2 2 0 012 2v10l-6 6H5a2 2 0 01-2-2V5a2 2 0 012-2 M14 21v-6h7M7 8h10M7 12h5",
 code:"M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
 quiz:"M9 5H5v16h14V5h-4M9 3h6v4H9zM8.5 14l2 2 5-5",
 books:"M3 4v16m4-15v15m4-17v17m4-15 5 14",
 talk:"M21 11a9 8.5 0 01-12 8l-6 2 1.5-5A9 8.5 0 1121 11 M8 10h8M8 14h4",
 bag:"M5 7h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V9q0-2 2-2 M8 7V5q0-2 2-2h4q2 0 2 2v2M3 12a21 21 0 0018 0M12 12v3",
 target:"M22 12a10 10 0 11-20 0 10 10 0 1120 0 M18 12a6 6 0 11-12 0 6 6 0 1112 0 M14 12a2 2 0 11-4 0 2 2 0 114 0",
 clock:"M21 12a9 9 0 11-18 0 9 9 0 1118 0 M12 7v5l3 2",
 flame:"M12 22a8 8 0 01-8-8c0-3 1-5 3-7 0 3 2 4 2 4 2-2 4-5 3-9 6 4 8 8 8 12a8 8 0 01-8 8z M12 22c-5-2-2-6 1-9 0 3 5 6-1 9z",
 graph:"M4 20V10m5 10V4m5 16v-7m5 7V7",
 plus:"M12 5v14M5 12h14",close:"M6 6l12 12M18 6L6 18",check:"M4 12l5 5L20 6",right:"M9 6l6 6-6 6",left:"M15 6l-6 6 6 6",down:"M6 9l6 6 6-6",
 play:"M6 4l13 8-13 8z",menu:"M3 6h18M3 12h18M3 18h18",
 gear:"M9 5l1-2h4l1 2 2 1 2 .2 2 3-1 2v2l1 2-2 3-2 .2-2 1-1 2h-4l-1-2-2-1-2-.2-2-3 1-2v-2l-1-2 2-3L7 6z M15.5 12a3.5 3.5 0 11-7 0 3.5 3.5 0 117 0",
 book:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14",
 layers:"M12 3l10 5-10 5L2 8z M2 12l10 5 10-5M2 16l10 5 10-5",
 branch:"M6 3v12m3 3a3 3 0 11-6 0 3 3 0 116 0M21 6a3 3 0 11-6 0 3 3 0 116 0M18 9q0 8-9 9",
 globe:"M22 12a10 10 0 11-20 0 10 10 0 1120 0 M2 12h20M12 2a16 16 0 000 20 16 16 0 000-20",
 bolt:"M14 2L4 14h7l-1 8 10-12h-7z",
 db:"M20 6a8 3 0 11-16 0 8 3 0 1116 0M4 6v12a8 3 0 0016 0V6M4 12a8 3 0 0016 0",
 shield:"M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6",
 cloud:"M6 18a5 5 0 010-10 7 7 0 0113 2 4 4 0 010 8z",
 edit:"M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",
 bin:"M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7",
 tickbox:"M20 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h10M8 11l4 4 9-11",
 more:"M5 12h.2M12 12h.2M19 12h.2"
}
function ic(name,size=20){return \`<svg aria-hidden="true" width="\${size}" height="\${size}" viewBox="0 0 24 24" fill="\${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="\${name==='more'?3.8:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="\${paths[name]}"/></svg>\`}


const {phases:P,resources:R,finalTest,ready}=learningData()
const nav={
 dashboard:['Dashboard','grid'],roadmap:['Roadmap','map'],planner:['Study planner','date'],projects:['Projects','folder'],notes:['Notes','note'],
 practice:['Practice','code'],quizzes:['Quizzes & tests','quiz'],resources:['Resources','books'],
 interview:['Interview prep','talk'],job:['Job readiness','bag']
}
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(cmd,label,cl="light",icon="")=>\`<button type="button" class="\${cl}" data-act="\${cmd}">\${icon?ic(icon,17):''}\${label}</button>\`
const ib=(cmd,label,icon)=>\`<button type="button" class="icon" data-act="\${cmd}" aria-label="\${esc(label)}" title="\${esc(label)}">\${ic(icon,18)}</button>\`
const badge=(t,c='blue')=>\`<span class="badge \${c}">\${esc(t)}</span>\`
const meter=n=>\`<div class="meter"><div style="width:\${n}%"></div></div>\`
const box=(key,text,on=!!S.done[key])=>\`<input class="check" type="checkbox" data-toggle="\${key}" aria-label="\${esc(text)}" \${on?'checked':''}>\`
const row=(key,t)=>\`<label class="item">\${box(key,t)}<span>\${esc(t)}</span></label>\`
const stamp=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date())
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
const fmt=(d,options={day:'numeric',month:'short'})=>new Date(d+'T12:00:00Z').toLocaleDateString("en-GB",{...options,timeZone:'UTC'})
const monday=d=>shift(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))
const days=d=>Array.from({length:7},(_,i)=>shift(monday(d),i))
const duration=m=>m<60?\`\${m} min\`:\`\${Math.floor(m/60)}h\${m%60?' '+m%60+'m':''}\`
const uid=()=>crypto.randomUUID()
const calc=(a,fn=x=>x.m)=>a.reduce((s,x)=>s+fn(x),0)
const pct=(n,total)=>Math.round(100*n/total)
const dayLogs=d=>S.logs.filter(l=>l.date===d)
const topicKeys=P.flatMap((p,i)=>p.topics.map((_,j)=>\`t\${i}-\${j}\`))
const first=()=>topicKeys.findIndex(k=>!S.done[k])
const phaseNum=()=>first()<0?7:Math.floor(first()/6)
const complete=keys=>keys.filter(k=>S.done[k]).length
const phaseCount=i=>complete(topicKeys.slice(i*6,i*6+6))
const projectCount=i=>complete(P[i].project[2].map((_,j)=>\`p\${i}-\${j}\`))

const colors=['blue','purple','green','orange','blue','purple','green','orange']
const signInPath = ${JSON.stringify(signInUrl)};
const signOutPath = ${JSON.stringify(signOutUrl)};
let account = "";
let needsSignIn = false;

function accountLink(path, label) {
  return '<a class="light" href="' + path + '" target="_top">' + label + '</a>';
}

function showProfile(name) {
  $('#profileName').textContent = name;
  const initials = name.split(/\\s+/u).slice(0, 2).map(part => Array.from(part)[0]).join('');
  $('#profileInitials').textContent = initials.toLocaleUpperCase();
}

let today=stamp(),day=today,chartDay=today,phaseOpen=0,S,rev=0,dirty=false,writing=false,saveError='',localMode=location.protocol==='file:',toastId,resourceType='All',quiz,dialog=$('dialog')
let route=()=>Object.hasOwn(nav,location.hash.slice(1))?location.hash.slice(1):'dashboard'
function toast(t){clearTimeout(toastId);$('#toast').textContent=t;$('#toast').hidden=false;toastId=setTimeout(()=>$('#toast').hidden=true,2600)}
function modal(title,body,cl=''){
 dialog.className=cl;dialog.innerHTML=\`<div class="between dialogTitle"><h2>\${esc(title)}</h2>\${ib('close','Close','close')}</div><div class="inside">\${body}</div>\`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function go(page){dialog.close();document.body.classList.remove('open');if(route()===page){render();window.scrollTo(0,0)}else location.hash=page}
window.addEventListener('hashchange',()=>{if(!S)return;dialog.close();render();window.scrollTo(0,0)})
function initial(){return {version:1,done:{},notes:[],logs:[],plans:{},links:{},answers:{},attempts:[],goals:[60,60,60,60,60,90,60],created:today}}
function suggestions(d){
 const idx=first()
 if(d<today||idx<0)return []
 let off=0
 if(!S.goals.some(Boolean))return []
 for(let w=today;w<d&&off<48;w=shift(w,1))if(S.goals[days(w).indexOf(w)]>0)off++
 const k=topicKeys.map((key,n)=>S.done[key]?-1:n).filter(n=>n!==-1)[off]
 if(k===undefined)return []
 const i=Math.floor(k/6),j=k%6,p=P[i]
 const mins=S.goals[days(d).indexOf(d)]
 if(!mins)return []
 const actions=[
 [p.topics[j][0],\`lesson:\${i}:\${j}\`,'Lesson'],
 j===0?[p.exercise[0],\`exercise:\${i}\`,'Practice']:[\`Try it • \${p.topics[j][0]}\`,\`lesson:\${i}:\${j}\`,'Practice'],
 j===0||j===5?[\`\${i===0?'Python basics':p.title} quiz\`,\`quiz:\${i}\`,'Quiz']:j%2?[p.project[0],\`project:\${i}\`,'Project']:['Write a short summary',\`note:new:\${i}:\${j}\`,'Notes']]
 const a=Math.ceil(mins*.5),b=Math.min(mins-a,Math.ceil(mins/3));
 return actions.map(([title,act,kind],q)=>({title,act,kind,id:\`auto-\${d}-\${q}\`,m:[a,b,mins-a-b][q],done:false})).filter(x=>x.m>0)
}
function tasks(d){return S.plans[d]??suggestions(d)}
function freeze(d){return S.plans[d]??=suggestions(d)}
function syncbar(){
 let el=$('#sync')
 el.hidden=!saveError;el.innerHTML=saveError?\`\${esc(saveError)} \${needsSignIn ? accountLink(signInPath, 'Sign in') : btn('retry','Retry','link')} \${btn('export','Export data','link')}\`:''
}
async function save(){
 dirty=true
 if(writing)return
 writing=true
 while(dirty){
 dirty=false
 try{
 if(localMode)localStorage.setItem('pypath1',JSON.stringify(S))
 else{
 const r=await fetch('/api/study',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({account,revision:rev,data:S}),keepalive:JSON.stringify(S).length<24000})
 needsSignIn = r.status === 401 || r.redirected;
 if(needsSignIn)throw Error('Your session expired. Export your changes before signing in again.')
 const v=await r.json()
 if(!r.ok)throw Error(v.error||'Unable to save.')
 rev=v.revision
 }
 saveError='';syncbar()
 }catch(e){dirty=true;saveError=localMode?"Browser storage unavailable. Export a backup before leaving.":e.message.includes('fetch')?'Offline. Changes are unsaved.':e.message;syncbar();break}
 }
 writing=false
}
window.addEventListener('online',()=>{if(dirty)save()})
window.addEventListener('beforeunload',e=>{if(dirty||writing){e.preventDefault();e.returnValue=true}})
function changed(msg){save();render();if(msg)toast(msg)}
async function boot(){
 try{
 let state
 if(localMode){try{state=JSON.parse(localStorage.getItem('pypath1')||'null')}catch{state=null}}
 else{
 const r=await fetch('/api/study',{cache:'no-store'})
 if(r.status === 401 || r.redirected){
   $('#main').innerHTML = '<div class="card pad"><h2>Sign in to open your study plan</h2><p>Your saved work is linked to your ChatGPT account.</p>' + accountLink(signInPath, 'Sign in with ChatGPT') + '</div>';
   return;
 }
 if(!r.ok)throw Error("Could not load your study plan.")
 const loaded = await r.json();
 account = loaded.account;
 rev = loaded.revision;
 state = loaded.data;
 showProfile(loaded.name);
 }
 S=state||initial();phaseOpen=phaseNum()
 if(!S.plans[today]){freeze(today);save()}
 render()
 }catch(e){$('#main').innerHTML=\`<div class="card pad"><h2>Couldn’t open your study plan</h2><p>Check your connection and sign in again if needed.</p>\${btn('reload','Try again','primary')}</div>\`;console.error(e)}
}
setInterval(()=>{let d=stamp();if(S&&d!==today&&!dialog.open){today=day=chartDay=d;freeze(today);changed()}},30000)
function render(){
 const page=route()
 $('#nav').innerHTML=Object.entries(nav).map(([id,[title,icon]],i)=>(i===0?'<small>Workspace</small>':i===5?'<small>Learning</small>':i===8?'<small>Career</small>':'')+\`<a href="#\${id}" \${page===id?'aria-current="page"':''}>\${ic(icon)}\${title}</a>\`).join('')
 $('#main').innerHTML=\`<header><div class="flex">\${ib('menu','Open navigation','menu')}<h1>\${nav[page][0]}</h1></div><div class="flex topRight"><span class="today">\${ic("date",18)}\${fmt(today,{weekday:'long',day:'numeric',month:'short',year:'numeric'})}</span>\${btn('log:new','Log time','primary','plus')}</div></header>\`+
 ({dashboard,roadmap,planner,projects,notes,practice,quizzes,resources,interview,job})[page]()
 document.title=nav[page][0]+' • PyPath'
}
function streak(){
 const a=new Set(S.logs.map(x=>x.date))
 let n=0,d=a.has(today)?today:shift(today,-1)
 while(a.has(d)){n++;d=shift(d,-1)}
 return n
}
function stats(){
 const n=streak(),total=calc(S.logs),count=P.filter((p,i)=>projectCount(i)===4).length
 return \`<section class="stats">\${[
 ['Overall progress',pct(complete(topicKeys),48)+'%','target','blue','go:roadmap'],
 ['Study time',duration(total),'clock','purple','history'],
 ['Day streak',n+(n===1?' day':' days'),'flame','orange','history'],
 ['Projects done',count+' <small>/ 8</small>','folder','green','go:projects']
 ].map(([name,val,icon,color,cmd])=>\`<button class="card stat" data-act="\${cmd}"><span class="art \${color}">\${ic(icon,24)}</span><span><span class="muted">\${name}</span><strong>\${val}</strong></span></button>\`).join('')}</section>\`
}
function dashboard(){
 let i=phaseNum(),p=P[i],j=first()%6,done=complete(topicKeys)
 return \`<section class="hero"><div class="intro"><div class="kicker">\${ic("layers",17)} PHASE \${i+1} OF 8</div><h2>\${j<0?'Roadmap complete':p.title}</h2><p>\${j<0?'Review your portfolio and interview skills.':\`Up next <span>·</span> \${p.topics[j][0]}\`}</p><div class="flex wrap">\${btn(j<0?'go:job':\`lesson:\${i}:\${j}\`,j<0?'Job readiness':done?'Continue learning':'Start learning','primary','play')}\${btn('current','View roadmap','light')}</div></div>\${illustration}</section>
 \${stats()}
 <div class="split"><section class="card plan"><div class="between"><h2>Today’s plan</h2>\${btn('task:new:'+today,'Add task','link','plus')}</div>\${taskList(today)}<div class="between foot">\${taskSummary(today)}\${btn('today','View planner','link')}</div></section>\${chart()}</div>
 <div class="card pad roadPreview"><div class="between"><h2>Learning roadmap</h2>\${btn('current','View all phases','link')}</div>\${P.slice(Math.min(i,5),Math.min(i,5)+3).map((p,k)=>phaseHeader(Math.min(i,5)+k,true)).join('')}</div>\`
}
function taskSummary(d){let a=tasks(d);return \`<span class="muted">\${a.filter(t=>t.done).length} of \${a.length} done · \${duration(calc(a))}</span>\`}
function taskList(d){
 const a=tasks(d)
 return \`<div class="taskList">\${a.map((t,q)=>\`<div class="task \${t.done?'finished':''}">\${box(\`task:\${d}:\${q}\`,t.title,t.done)}\${btn(t.act||\`task:\${q}:\${d}\`,esc(t.title),'taskName')}\${badge(t.kind,({Lesson:'blue',Practice:'purple',Quiz:'orange',Project:'green',Notes:'blue',Study:'blue',Review:'green'})[t.kind])}<span class="time">\${duration(t.m)}</span>\${ib(\`task:\${q}:\${d}\`,'Edit '+t.title,'more')}</div>\`).join('')||\`<p class="empty">No tasks planned. Add a task or take a rest day.</p>\`}</div>\`
}
function chart(){
 const week=days(chartDay),current=monday(chartDay)===monday(today)
 const passed=week.map(d=>calc(dayLogs(d))),goals=S.goals,total=calc(passed,x=>x),target=calc(goals,x=>x)
 const max=Math.max(60,Math.ceil(Math.max(...passed,...goals)/60)*60)
 return \`<section class="card chart"><div class="between"><h2>Weekly activity</h2><div class="flex tight">\${ib('chart:-7','Previous activity week','left')}<button type="button" class="range" data-act="chart:0">\${current?'This week':fmt(week[0])+' – '+fmt(week[6])}</button>\${ib('chart:7','Next activity week','right')}</div></div>
 <div class="weekly"><strong>\${duration(total)}</strong> <span class="muted">of \${duration(target)} goal</span></div>
 <div class="plot">\${[0,.5,1].map(x=>\`<div class="gridline" style="bottom:\${100*x}%"><span>\${x===0?'0':max*x/60+'h'}</span></div>\`).join('')}\${week.map((d,i)=>\`<button type="button" data-act="day:\${d}" title="\${fmt(d)} · \${passed[i]} min logged, \${goals[i]} min goal" class="bar \${d===today?'now':''}"><i style="height:\${goals[i]*100/max}%"></i><em style="height:\${passed[i]*100/max}%"></em><span>\${fmt(d,{weekday:'short'})}</span></button>\`).join('')}</div>
 <div class="legend"><span>Studied</span><span>Daily goal</span>\${btn('goals','Edit goals','link')}</div></section>\`
}
function phaseHeader(i,preview=false){
 let p=P[i],n=phaseCount(i)
 return \`<button type="button" class="phaseRow" data-act="\${preview?'phase':'expand'}:\${i}" \${preview?'':\`aria-expanded="\${phaseOpen===i}"\`}><span class="art \${colors[i]}">\${ic(p.icon,22)}</span><span class="grow"><small>Phase \${i+1} · \${p.level}\${preview?'':' · '+p.weeks+' weeks'}</small><strong>\${p.title}</strong></span><span class="phaseMeter">\${meter(pct(n,6))}</span><span class="muted">\${n}/6 topics</span>\${ic(!preview&&phaseOpen===i?'down':'right',18)}</button>\`
}
function roadmap(){
 return \`<div class="sub"><p>Python backend development · \${complete(topicKeys)} of 48 topics complete</p><p class="muted">Open a topic for a lesson. Check it off when you can explain and apply it. Week estimates are flexible.</p>\${meter(pct(complete(topicKeys),48))}</div>
 <div class="stack">\${P.map((p,i)=>\`<section id="phase\${i}" class="card phase">\${phaseHeader(i)}\${phaseOpen===i?\`<div class="details"><p>\${p.goal}</p>\${p.topics.map(([name],j)=>\`<div class="item">\${box(\`t\${i}-\${j}\`,name)}\${btn(\`lesson:\${i}:\${j}\`,name,'taskName')}\${btn(\`lesson:\${i}:\${j}\`,'Open lesson','link')}</div>\`).join('')}<div class="flex wrap tools">\${btn(\`exercise:\${i}\`,'Practice','light','code')}\${btn(\`quiz:\${i}\`,'Quiz','light','quiz')}\${btn(\`project:\${i}\`,'Project','light','folder')}</div></div>\`:''}</section>\`).join('')}</div>\`
}
function lesson(i,j){
 let p=P[i],[title,ex,code,task]=p.topics[j],key=\`t\${i}-\${j}\`
 modal(title,\`<div class="kicker">Phase \${i+1} · \${p.title} · \${j+1}/6</div><p>\${esc(ex)}</p><pre>\${esc(code)}</pre><h3>Try it yourself</h3><p>\${esc(task)}</p><h3>Explain it back</h3><p>Describe what happens at each step in your own words. Change one input and predict the result before you try it.</p><div class="flex wrap">\${p.refs.map(k=>\`<a class="link" href="\${R[k][3]}" target="_blank" rel="noopener">\${R[k][1]}</a>\`).join('')}</div><div class="flex wrap tools">\${btn(\`note:new:\${i}:\${j}\`,'Take notes','light','note')}\${btn(\`task:new:\${day}:\${i}:\${j}\`,'Plan lesson','light','date')}\${btn(\`finish:\${i}:\${j}\`,S.done[key]?'Mark incomplete':'Complete topic','primary','check')}\${j<5?btn(\`lesson:\${i}:\${j+1}\`,'Next lesson','link'):btn(\`quiz:\${i}\`,'Phase quiz','link')}</div>\`,'wide')
}


function planner(){
 const week=days(day)
 return \`<section class="card pad"><div class="between wrap"><h2>\${fmt(week[0])} – \${fmt(week[6],{day:'numeric',month:'short',year:'numeric'})}</h2><div class="flex tight">\${ib('week:-7','Previous week','left')}\${btn('today','Today','light')}\${ib('week:7','Next week','right')}\${btn('goals','Edit goals','link','edit')}</div></div>
 <div class="week">\${week.map((d,i)=>\`<button class="\${day===d?'chosen':''}" data-act="day:\${d}"><span>\${fmt(d,{weekday:'short'})}</span><strong>\${d.slice(8)*1}</strong><small>\${duration(calc(tasks(d)))}</small></button>\`).join('')}</div>
 <div class="between wrap"><span class="muted">\${duration(calc(week,d=>calc(tasks(d))))} planned · \${duration(calc(week,d=>calc(dayLogs(d))))} studied · \${duration(calc(S.goals,x=>x))} weekly goal</span>\${week[6]>=today?btn('planweek','Save week’s plan','light'):''}</div></section>
 <section class="card pad"><div class="between wrap"><h2>\${fmt(day,{weekday:'long',month:'long',day:'numeric'})}</h2>\${btn('task:new:'+day,'Add task','primary','plus')}</div>\${taskList(day)}<div class="between wrap foot">\${taskSummary(day)}\${day>=today?btn('suggest','Refresh suggestions','link'):''}</div><p class="muted">\${!S.plans[day]&&day>=today?'These suggestions follow your progress until you edit a task or save the week.':'Task estimates are separate from your study log.'} Select a task’s menu to edit or move it.</p></section>
 <section class="card pad"><div class="between"><h2>Study log</h2>\${btn('history','All sessions','link')}</div>\${logs(dayLogs(day))}\${day<=today?btn('log:new:'+day,'Log time','light','plus'):''}</section>\`
}
function field(label,control){return \`<label class="field">\${esc(label)}\${control}</label>\`}
function input(name,value='',attrs=''){return \`<input name="\${name}" value="\${esc(value)}" \${attrs}>\`}
function area(name,value='',attrs=''){return \`<textarea name="\${name}" \${attrs}>\${esc(value)}</textarea>\`}
function select(name,opts,value){return \`<select name="\${name}">\${opts.map(([k,v])=>\`<option value="\${esc(k)}" \${String(value)===String(k)?'selected':''}>\${esc(v)}</option>\`).join('')}</select>\`}
function form(action,html,label='Save changes',remove=''){
 return \`<form data-form="\${action}">\${html}<div class="flex wrap tools">\${remove?btn(remove,'Delete','danger','bin'):''}<span class="grow"></span>\${btn('close','Cancel','light')}<button class="primary" type="submit">\${label}</button></div></form>\`
}
function editTask(q,d,i,j){
 const old=q!=='new',t=old?tasks(d)[q]:{title:i!=null?P[i].topics[j][0]:'',kind:i!=null?'Lesson':'Study',m:30}
 modal(old?'Edit task':'Add task',form(\`task:\${q}:\${d}:\${i??''}:\${j??''}\`,field('Task name',input('title',t.title,'required maxlength="120" autofocus'))+field('Date',input('date',d,'type="date" required min="2000-01-01" max="2100-12-31"'))+
 \`<div class="duo">\${field('Type',select('kind',['Lesson','Practice','Quiz','Project','Review','Notes','Study'].map(k=>[k,k]),t.kind))}\${field('Minutes',input('m',t.m,'type="number" min="1" max="1440" required'))}</div>\`+(t.act?\`<p class="muted">Renaming this task removes the original activity link.</p>\`:''),old?'Save task':'Add task',old?\`remove:task:\${q}:\${d}\`:''))
}
function goals(){
 modal('Study goals',form('goals',\`<p>Set a target in minutes for each weekday. Enter 0 for a rest day. Changing goals keeps saved tasks and time logs intact.</p><div class="goalGrid">\${S.goals.map((m,i)=>field(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i],input(\`m\${i}\`,m,'type="number" min="0" max="1440" required'))).join('')}</div><p id="goalTotal" class="muted">Weekly goal · \${duration(calc(S.goals,x=>x))}</p>\`,'Save goals'))
}
function logs(list){
 return [...list].reverse().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>\`<div class="item"><span class="grow">\${esc(x.title)}<small>\${fmt(x.date,{year:"numeric",month:"short",day:"numeric"})}</small></span><b>\${duration(x.m)}</b>\${ib('log:'+x.id,'Edit session','edit')}</div>\`).join('')||'<p class="empty">No study time logged yet.</p>'
}
function historyModal(){modal('Study history',\`<div class="between"><b>\${duration(calc(S.logs))} studied</b>\${btn('log:new','Log time','primary','plus')}</div>\${logs(S.logs)}<p class="muted">Your streak counts consecutive days with logged study time, including yesterday if you haven’t logged time today.</p>\`)}
function editLog(id,date){
 let x=S.logs.find(l=>l.id===id)||{title:P[phaseNum()].title,m:30,date:date||today}
 modal(id==='new'?'Log study time':'Edit session',form(\`log:\${id}\`,field('What did you study?',input('title',x.title,'maxlength="120" required'))+\`<div class="duo">\${field('Date',input('date',x.date,\`type="date" required min="2000-01-01" max="\${today}"\`))}\${field('Minutes studied',input('m',x.m,'type="number" min="1" max="1440" required autofocus'))}</div>\`+\`<p class="muted">\${btn('history','View and edit past sessions','link')}</p>\`,id==='new'?'Log time':'Save session',id==='new'?'':\`remove:log:\${id}\`))
}
function cards(html){return \`<div class="tiles">\${html}</div>\`}
function tile(i,title,content,action,icon){
 const p=P[i]
 return \`<section class="card pad tile"><div class="flex"><span class="art \${colors[i]}">\${ic(icon||p.icon,22)}</span><small>Phase \${i+1} · \${p.title}</small></div><h2>\${esc(title)}</h2>\${content}<div class="flex wrap">\${action}</div></section>\`
}
function projects(){
 return cards(P.map((p,i)=>tile(i,p.project[0],\`<p>\${p.project[1]}</p>\${meter(projectCount(i)*25)}\`,btn(\`project:\${i}\`,'Open project','light')+badge(\`\${projectCount(i)} / 4 steps\`,projectCount(i)===4?'green':'blue'),'folder')).join(''))
}
function project(i){
 const [name,desc,steps]=P[i].project
 modal(name,\`<p>\${desc}</p>\${steps.map((t,j)=>row(\`p\${i}-\${j}\`,t)).join('')}\`+form('repo:'+i,field('Project or GitHub URL',input('url',S.links[i]||'','type="url" pattern="https?://.+" placeholder="https://github.com/…" maxlength="500"'))+(/^https?:\\/\\//.test(S.links[i])?\`<a class="link" target="_blank" rel="noopener" href="\${esc(S.links[i])}">Visit project</a>\`:''),'Save link'))
}
function notes(){
 return \`<div class="between wrap"><input class="search" type="search" id="search" placeholder="Search your notes" aria-label="Search notes">\${btn('note:new','New note','primary','plus')}</div>\`+(!S.notes.length?\`<section class="card pad empty"><span class="art blue">\${ic('note',26)}</span><h2>Your notebook</h2><p>Summarize a concept in your own words or save a code example.</p>\${btn('note:new','Write your first note','light')}</section>\`:cards(S.notes.map(n=>\`<button class="card pad noteTile" data-act="note:\${n.id}"><small>\${esc(P[n.i]?.title||'General')} · \${fmt(n.date)}</small><h2>\${esc(n.title)}</h2><p>\${esc(n.text)}</p></button>\`).join(''))+\`<p id="noResults" hidden>No matching notes.</p>\`)
}
function note(id,i,j){
 let n=S.notes.find(a=>a.id===id)||{title:P[i]?.topics[j]?.[0]||'',i:i??-1,text:''}
 modal(id==='new'?'New note':'Edit note',form('note:'+id,field('Title',input('title',n.title,'required maxlength="120"'))+field('Phase',select('phase',[[-1,'General'],...P.map((p,k)=>[k,p.title])],n.i))+field('Notes',area('text',n.text,'required maxlength="20000" rows="9" placeholder="What did you learn? Include examples or questions."')),'Save note',id==='new'?'':\`remove:note:\${id}\`),'wide')
}
function practice(){
 return \`<p class="muted">Solve these exercises in your editor. Save your answer here and compare it with the sample solution.</p>\`+cards(P.map((p,i)=>tile(i,p.exercise[0],\`<p>\${esc(p.exercise[1])}</p>\`,btn(\`exercise:\${i}\`,'Open exercise','light')+(S.done[\`e\${i}\`]?badge('Complete','green'):S.answers[i]?badge('Draft'):' '),'code')).join(''))
}
function exercise(i){
 const [title,task,hint,solution]=P[i].exercise
 modal(title,\`<p>\${esc(task)}</p><details><summary>Show hint</summary><p>\${esc(hint)}</p></details>\`+
 form('exercise:'+i,field('Your solution',area('text',S.answers[i]||'','rows="7" maxlength="15000" class="monospace" spellcheck="false" placeholder="Write your answer or paste your code here"'))+\`<details><summary>Compare with sample solution</summary><pre>\${esc(solution)}</pre></details>\`+row('e'+i,'I solved this exercise and checked my result'),'Save answer'),'wide')
}
function resources(){
 let types=['All',...new Set(R.map(x=>x[0]))]
 return \`<div class="flex wrap filters">\${types.map((t,j)=>btn('filter:'+j,t,resourceType===t?'primary':'light')).join('')}</div>\`+cards(R.filter(([type])=>resourceType==='All'||type===resourceType).map(([type,title,desc,url])=>\`<a class="card pad resource" href="\${url}" target="_blank" rel="noopener">\${badge(type)}<h2>\${title}</h2><p>\${desc}</p><span class="link">\${new URL(url).hostname}</span></a>\`).join(''))
}
function interview(){
 return \`<div class="sub"><p>Answer aloud before revealing the key points. Aim for a clear explanation and a real example.</p><b>\${complete(P.map((_,i)=>'i'+i))} of 8 questions practised</b></div>\`+P.map((p,i)=>\`<section class="card pad"><small>\${p.title}</small><h2>\${esc(p.interview[0])}</h2><details \${S.done['i'+i]?'open':''}><summary>Review key points</summary><p>\${esc(p.interview[1])}</p></details>\${row('i'+i,'Practised aloud')}</section>\`).join('')
}
function job(){
 let keys=ready.flatMap(([,a],i)=>a.map((_,j)=>\`r\${i}-\${j}\`))
 return \`<section class="card pad"><div class="between wrap"><h2>Job-ready checklist</h2><b>\${complete(keys)} of \${keys.length} complete</b></div><p>Check each skill when you can demonstrate it independently.</p>\${meter(pct(complete(keys),keys.length))}</section>\`+ready.map(([title,items],i)=>\`<section class="card pad"><h2>\${title}</h2>\${items.map((t,j)=>row(\`r\${i}-\${j}\`,t)).join('')}</section>\`).join('')+\`<div class="flex wrap">\${btn('quiz:8','Take final test','primary','quiz')}\${btn('go:interview','Practise interviews','light')}</div>\`
}


const qTitle=i=>i===8?'Final backend test':P[i].title+' quiz'
const questions=i=>i===8?finalTest:P[i].quiz
function best(i){
 let attempts=S.attempts.filter(a=>a.i===i)
 return attempts.length?\`Best \${Math.max(...attempts.map(a=>a.score))}/\${questions(i).length} · \${attempts.length} attempt\${attempts.length===1?'':'s'}\`:'Not attempted'
}
function quizzes(){
 return \`<section class="card pad between wrap"><div><h2>Final backend test</h2><p>8 questions across all phases · \${best(8)}</p></div>\${btn('quiz:8','Start test','primary','play')}</section>\`+cards(P.map((p,i)=>tile(i,p.title,\`<p>3 questions · \${best(i)}</p>\`,btn('quiz:'+i,'Start quiz','light','play'),'quiz')).join(''))+
 (S.attempts.length?\`<section class="card pad"><h2>Recent attempts</h2>\${S.attempts.slice(-8).reverse().map((a,k)=>\`<div class="item"><span class="grow">\${qTitle(a.i)}<small>\${fmt(a.date)}</small></span><b>\${a.score}/\${questions(a.i).length}</b>\${btn(\`review:\${S.attempts.length-k-1}\`,'Review','link')}</div>\`).join('')}</section>\`:'')
}
function runQuiz(i){
 const list=questions(i)
 modal(qTitle(i),form(\`test:\${i}\`,list.map(([q,choices],n)=>\`<fieldset><legend>\${n+1}. \${esc(q)}</legend>\${choices.map((text,k)=>\`<label class="choice"><input type="radio" name="q\${n}" required value="\${k}">\${esc(text)}</label>\`).join('')}</fieldset>\`).join(''),'Check answers'),'wide')
}
function review(a){
 const list=questions(a.i)
 modal(\`Your score · \${a.score}/\${list.length}\`,\`<h3>\${qTitle(a.i)}</h3>\${list.map(([q,opts,correct,why],n)=>\`<div class="response">\${badge(a.choices[n]===correct?'Correct':'Review',a.choices[n]===correct?'green':'orange')}<h3>\${n+1}. \${esc(q)}</h3><p>Your answer · \${esc(opts[a.choices[n]])}</p>\${a.choices[n]===correct?'':\`<p><b>Correct answer · \${esc(opts[correct])}</b></p>\`}<p>\${esc(why)}</p></div>\`).join('')}<div class="flex tools">\${btn(\`quiz:\${a.i}\`,'Try again','light')}\${btn('close','Done','primary')}</div>\`,'wide')
}
function download(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}))
 a.download='PyPath-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function settings(){
 modal('Study settings',\`<h3>Weekly target · \${duration(calc(S.goals,x=>x))}</h3><p>Your study week runs Monday through Sunday in India Standard Time.</p>\${btn('goals','Edit daily goals','light','date')}<h3>Progress</h3><p>Overall progress counts topics you check on the roadmap. Study time and streaks use your logged sessions.</p>\${btn('history','Study history','light','clock')}<h3>Your data</h3><p>\${localMode?'Saved in this browser on this device.':'Saved to your personal account. Use the same ChatGPT account on other devices to keep studying.'} If you used the offline dashboard, export your JSON backup there and restore it here.</p><div class="flex wrap">\${btn('export','Export data','light')}\${btn('restore','Restore backup','light')}<input hidden id="restoreFile" type="file" accept=".json,application/json"></div><p role="alert" id="restoreMessage"></p>\${localMode?'':accountLink(signOutPath, 'Sign out')}\`)
}
function showPhase(i){
 phaseOpen=i;go('roadmap')
 setTimeout(()=>document.getElementById('phase'+i)?.scrollIntoView({block:"start"}),70)
}
document.addEventListener('click',e=>{
 if(e.target.closest('nav a, .brand'))document.body.classList.remove('open')
 const el=e.target.closest('[data-act]')
 if(!el)return
 const [cmd,a,b,c]=el.dataset.act.split(':')
 const i=Number(a),j=Number(b)
 switch(cmd){
 case 'menu':document.body.classList.toggle('open');break
 case 'reload':location.reload();break
 case 'retry':save();break
 case 'export':download();break
 case 'restore':$('#restoreFile').click();break
 case 'settings':if(S){document.body.classList.remove('open');settings()}break
 case 'close':dialog.close();break
 case 'go':go(a);break
 case 'expand':phaseOpen=phaseOpen===i?-1:i;render();break
 case 'phase':showPhase(i);break
 case 'current':showPhase(phaseNum());break
 case 'lesson':lesson(i,j);break
 case 'finish':{
 let key=\`t\${i}-\${j}\`,on=!S.done[key]
 S.done[key]=on
 for(const t of tasks(today))if(t.act===\`lesson:\${i}:\${j}\`&&t.kind==='Lesson')t.done=on
 phaseOpen=i;dialog.close();changed(on?'Topic completed':'Topic reopened');break}
 case 'chart':chartDay=i?shift(chartDay,i):today;render();break
 case 'week':day=shift(day,i);render();break
 case 'today':day=today;go('planner');break
 case 'day':day=a;if(route()==='planner')render();else go('planner');break
 case 'goals':goals();break
 case 'task':editTask(a,b,c===undefined?undefined:+c,+el.dataset.act.split(':')[4]);break
 case 'planweek':for(let d of days(day))if(d>=today)freeze(d);changed('Week saved');break
 case 'suggest':{
 const keep=tasks(day).filter(t=>!t.id.startsWith('auto-')||t.done)
 S.plans[day]=[...keep,...suggestions(day).filter(t=>!keep.some(a=>a.id===t.id||a.title===t.title))]
 changed('Updated suggested tasks');break}
 case 'log':editLog(a,b);break
 case 'history':historyModal();break
 case 'project':project(i);break
 case 'exercise':exercise(i);break
 case 'quiz':runQuiz(i);break
 case 'review':review(S.attempts[i]);break
 case 'note':note(a,b,c);break
 case 'filter':resourceType=['All',...new Set(R.map(x=>x[0]))][i];render();break
 case 'remove':{
 if(!window.confirm('Delete this '+a+'?'))break
 if(a==='task')freeze(c).splice(+b,1)
 else if(a==='note')S.notes=S.notes.filter(x=>x.id!==b)
 else S.logs=S.logs.filter(x=>x.id!==b)
 dialog.close();changed('Deleted');break}
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open')})
document.addEventListener('change',e=>{
 if(e.target.id==='restoreFile'){restore(e.target.files[0]);return}
 let key=e.target.dataset.toggle
 if(!key)return
 let on=e.target.checked
 if(key.startsWith('task:')){
 const [,d,q]=key.split(':');freeze(d)[q].done=on
 }else{
 S.done[key]=on
 if(key.startsWith('t')){
 const [i,j]=key.slice(1).split('-')
 for(const t of tasks(today))if(t.kind==='Lesson'&&t.act===\`lesson:\${i}:\${j}\`)t.done=on
 }
 }
 changed()
})
document.addEventListener('input',e=>{
 if(e.target.id==='search'){
 let n=0
 for(const tile of document.querySelectorAll('.noteTile')){
 tile.hidden=!tile.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase());if(!tile.hidden)n++
 }
 $('#noResults').hidden=n>0
 }
 if(e.target.closest('form[data-form="goals"]'))$('#goalTotal').textContent='Weekly goal · '+duration(calc([...dialog.querySelectorAll('input')],x=>+x.value))
 e.target.setCustomValidity?.('')
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,v=Object.fromEntries(new FormData(f))
 const [cmd,a,b,c,d]=f.dataset.form.split(':')
 const i=Number(a)
 for(const name of ['title','text'])if(f.elements.namedItem(name)?.required&&!v[name].trim()){
 const control=f.elements.namedItem(name);control.setCustomValidity('Enter some text.');control.reportValidity();return
 }
 if(cmd==='test'){
 let list=questions(i),choices=list.map((_,k)=>+v['q'+k])
 const attempt={date:today,i,choices,score:list.filter((q,n)=>q[2]===choices[n]).length}
 S.attempts.push(attempt)
 for(const t of tasks(today))if(t.act===\`quiz:\${i}\`)t.done=true
 changed();review(attempt);return
 }
 if(cmd==='goals')S.goals=S.goals.map((_,k)=>+v['m'+k])
 if(cmd==='task'){
 const orig=a==='new'?null:freeze(b)[+a]
 let t={id:orig?.id||uid(),title:v.title.trim(),m:+v.m,kind:v.kind,done:!!orig?.done,act:orig?(orig.title===v.title.trim()?orig.act:''):c!==''?\`lesson:\${c}:\${d}\`:''}
 if(orig)t.id=uid()
 if(orig&&v.date===b)S.plans[b][+a]=t
 else{
 if(orig)S.plans[b].splice(+a,1)
 freeze(v.date).push(t)
 }
 day=v.date
 }
 if(cmd==='log'){
 const l={id:a==='new'?uid():a,m:+v.m,date:v.date,title:v.title.trim()}
 if(calc(dayLogs(l.date).filter(x=>x.id!==l.id))+l.m>1440){let x=f.elements.namedItem('m');x.setCustomValidity('Total time for a day cannot exceed 24 hours.');x.reportValidity();return}
 S.logs=S.logs.filter(x=>x.id!==a);S.logs.push(l)
 }
 if(cmd==='repo')S.links[i]=v.url.trim()
 if(cmd==='exercise')S.answers[i]=v.text
 if(cmd==='note'){
 S.notes=S.notes.filter(x=>x.id!==a)
 S.notes.unshift({id:a==='new'?uid():a,title:v.title.trim(),text:v.text,i:+v.phase,date:today})
 }
 dialog.close();changed(({task:'Task saved',log:'Study time logged',note:'Note saved',goals:'Goals updated',repo:'Project link saved',exercise:'Answer saved'})[cmd])
})

function validState(x){
 const str=a=>typeof a==='string',obj=a=>!!a&&typeof a==='object'&&!Array.isArray(a),list=(a,fn)=>Array.isArray(a)&&a.every(fn)
 const date=a=>str(a)&&/^\\d{4}-\\d\\d-\\d\\d$/.test(a)&&shift(a,0)===a
 const min=(m,lo=1)=>Number.isInteger(m)&&m>=lo&&m<=1440
 const id=s=>str(s)&&/^[0-9a-z-]{1,80}$/i.test(s)
 const ix=(i,n=7)=>Number.isInteger(i)&&i>=0&&i<=n
 if(!obj(x)||x.version!==1||!date(x.created)||!obj(x.done)||!obj(x.links)||!obj(x.plans)||!obj(x.answers))return false
 if(!list(x.goals,k=>min(k,0))||x.goals.length!==7||!Object.values(x.done).every(v=>typeof v==='boolean'))return false
 if(!Object.values(x.links).every(u=>str(u)&&(!u||/^https?:\\/\\//.test(u)))||!Object.values(x.answers).every(str))return false
 if(!list(x.notes,n=>str(n.title)&&str(n.text)&&date(n.date)&&id(n.id)&&/^(?:-1|[0-7])$/.test(String(n.i))))return false
 if(!list(x.logs,l=>id(l.id)&&str(l.title)&&date(l.date)&&min(l.m)))return false
 if(!list(x.attempts,a=>ix(a.i,8)&&ix(a.score,questions(a.i).length)&&date(a.date)&&list(a.choices,k=>ix(k,2))&&a.choices.length===questions(a.i).length))return false
 return Object.entries(x.plans).every(([k,ts])=>date(k)&&list(ts,t=>id(t.id)&&str(t.title)&&min(t.m)&&typeof t.done==='boolean'&&['Lesson','Practice','Quiz','Project','Notes','Study','Review'].includes(t.kind)&&str(t.act)&&/^(?:(?:lesson|note:new):[0-7]:[0-5]|(?:exercise|quiz|project):[0-7])?$/.test(t.act)))
}
async function restore(file){
 if(!file)return
 try{
 if(file.size>5000000)throw Error()
 const data=JSON.parse(await file.text())
 if(!validState(data)||(!localMode&&new Blob([JSON.stringify(data)]).size>1650000))throw Error()
 if(!confirm(\`Replace your current plan with \${data.notes.length} notes, \${data.logs.length} study sessions and all progress from this backup?\`))return
 S=data;freeze(today);day=today;phaseOpen=phaseNum();dialog.close();changed('Backup restored')
 }catch{$('#restoreMessage').textContent='Choose a valid PyPath JSON backup with all of its original fields.'}
}
boot()
</script></body></html>`;
export default server;
