"""Run from repo root after changing course.json. Pages include a JS-free reading view."""
import json,html,re
from pathlib import Path
root="https://heyarphere.github.io/pythonmaster/"
rows=json.loads(Path('course.json').read_text('utf8'))
urls=['','PyPath.html','lessons/login.html']
esc=html.escape
for row in rows:
    if row['kind']!='lesson':continue
    name='lessons/'+row['slug']+'.html'
    legacy=Path('learn-'+row['id']+'.html')
    legacy.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>{esc(row["title"])} · PyPath</title><link rel="canonical" href="{root+name}"><meta http-equiv="refresh" content="0;url={name}"></head><body><a href="{name}">Continue to {esc(row["title"])}</a></body></html>\n',encoding='utf8',newline='\n')
    urls.append(name)
    title=esc(row['title'])
    phase=esc(next(p['title'] for p in rows if p['id']==row['parent_id']))
    desc=esc(row['body'].split('\n')[0])
    Path(name).write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · PyPath</title><meta name="description" content="{desc}">
<link rel="canonical" href="{root+name}"><meta property="og:title" content="{title} · PyPath">
<meta name="twitter:title" content="{title} · PyPath"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:description" content="{desc}"><meta name="twitter:image" content="{root}assets/server-studio.jpg"><meta property="og:description" content="{desc}"><meta property="og:type" content="article">
<meta property="og:url" content="{root+name}"><meta property="og:image" content="{root}assets/server-studio.jpg">
<script src="../theme.js"></script><link rel="stylesheet" href="../style.css?v=course5">
<script type="module" src="../reader.js?v=course5"></script></head>
<body><main class="wrap"><a href="../#roadmap">Home › {phase}</a><h1>{title}</h1>
<p>{esc(row['body'])}</p><pre>{esc(row['starter_code'])}</pre><p>{esc(row['practice'])}</p>
<details><summary>Quiz · {esc(row['quiz_question'])}</summary><p>{esc(row['correct_answer'])}</p></details><details><summary>Hinglish</summary>{esc(row['hinglish'])}</details><aside class="glass optional"><h2>Optional further learning</h2><a href="{esc(row['doc_url'])}" target="_blank" rel="noopener noreferrer">Documentation ↗</a></aside></main></body></html>
""",encoding='utf8',newline='\n')
Path('sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+root+p+'</loc></url>\n' for p in urls)+'</urlset>\n',encoding='utf8',newline='\n')

from roadmap import roadmap
roadmap()
