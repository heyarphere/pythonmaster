import trust
"""Run in staging via scripts/pages.py. Pages include a JS-free reading view."""
import json,html,re
from pathlib import Path
from hosting import root, public_url
from repo_hub import links
rows=json.loads(Path('course.json').read_text('utf8'))
urls=['','PyPath.html','lessons/login.html']
esc=html.escape
for row in rows:
    if row['kind']!='lesson':continue
    name='lessons/'+row['slug']+'.html'
    legacy=Path('learn-'+row['id']+'.html')
    legacy.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>{esc(row["title"])} · PyPath</title><link rel="canonical" href="{public_url(name)}"><meta http-equiv="refresh" content="0;url={name}"></head><body><a href="{name}">Continue to {esc(row["title"])}</a></body></html>\n',encoding='utf8',newline='\n')
    urls.append(name)
    title=esc(row['title'])
    phase=esc(next(p['title'] for p in rows if p['id']==row['parent_id']))
    desc=esc(row['body'].split('\n')[0])
    objectives=related=hints=''
    quiz=f"""<details><summary>Quiz · {esc(row['quiz_question'])}</summary><p>{esc(row['correct_answer'])}</p></details>"""
    if spec:=row.get('assessment'):
        objectives='<h2>Learning objectives</h2><p>'+esc(spec['goal'])+'</p>'
        other=next(r for r in rows if r.get('slug')==spec['related'])
        related=f'<a href="{other["slug"]}.html">Related lesson · {esc(other["title"])}</a>'
        hints='<h2>Exercise</h2><p>Write def solve(n) in the interactive editor. Example input and output '+esc(json.dumps(spec['sample']))+'</p>'
        for i,hint in enumerate(spec['hints'],1):
            hints+=f'<details><summary>Hint {i}</summary>{esc(hint)}</details>'
        quiz='<h2>Quiz · 4 of 5 to pass</h2><p>Use the interactive reader while signed in for credit.</p>'
        for number,q in enumerate(spec['quiz'],1):
            quiz+='<p>'+esc(q['prompt'])+'</p><ol>'+''.join('<li>'+esc(o)+'</li>' for o in q['options'])+'</ol>'
            quiz+='<details><summary>Check answer</summary>'+esc(q['options'][q['key']])+' · '+esc(q['why'])+'</details>'
            quiz+=trust.report('question',f"{row['title']} - Question {number}",name,f"{row['slug']}-q{number}")
    Path(name).write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · PyPath</title><meta name="description" content="{desc}">
<link rel="canonical" href="{public_url(name)}"><meta property="og:title" content="{title} · PyPath">
<meta name="twitter:title" content="{title} · PyPath"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:description" content="{desc}"><meta name="twitter:image" content="{root}assets/server-studio.jpg"><meta property="og:description" content="{desc}"><meta property="og:type" content="article">
<meta name="twitter:url" content="{public_url(name)}"><meta property="og:url" content="{public_url(name)}"><meta property="og:image" content="{root}assets/server-studio.jpg">
<script src="../theme.js"></script><link rel="stylesheet" href="../style.css?v=upgrade20">
<script type="module" src="../reader.js?v=upgrade20"></script></head>
<body><main class="wrap"><a href="../#roadmap">Home › {phase}</a><h1>{title}</h1>
{objectives}<p class="batch-body">{esc(row['body'])}</p><pre>{esc(row['starter_code'])}</pre>{hints}<p>{esc(row['practice'])}</p>
{quiz}{trust.report('lesson',row['title'],name,row['slug'])}<details><summary>Hinglish</summary>{esc(row['hinglish'])}</details>{related}{links('lesson',row['slug'])}<aside class="glass optional"><h2>Optional further learning</h2><a href="{esc(row['doc_url'])}" target="_blank" rel="noopener noreferrer">Documentation ↗</a></aside></main></body></html>
""",encoding='utf8',newline='\n')
Path('sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+public_url(p)+'</loc></url>\n' for p in urls)+'</urlset>\n',encoding='utf8',newline='\n')

from roadmap import roadmap
roadmap()

# Keep hand-authored shells aligned with generated pages and preview builds.
for file in ('index.html','admin.html','profile.html','PyPath.html','lessons/login.html'):
    path=Path(file)
    head,body=path.read_text('utf8').split('</head>',1)
    head=re.sub(r'<(?:link rel="canonical"|meta (?:name|property)="(?:og|twitter):(?:url|image)")[^>]*>','',head)
    canonical=public_url(file)
    head+=f'<link rel="canonical" href="{canonical}">'
    for kind,attr in [('og','property'),('twitter','name')]:
        head+=f'<meta {attr}="{kind}:url" content="{canonical}"><meta {attr}="{kind}:image" content="{root}assets/server-studio.jpg">'
    path.write_text(head+'</head>'+body,encoding='utf8',newline='\n')
Path('robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+root+'sitemap.xml\n',encoding='utf8',newline='\n')
