"""Render static catalog pages. Run stats.py separately before release."""
import json,re,html
from pathlib import Path
from stats import rows
import repo_hub as rh
from roadmap import phases,ordered
esc=html.escape
from hosting import root, public_url
course=json.loads(Path('course.json').read_text('utf8'))
lessons={lesson['slug']:lesson for lesson in course if 'slug' in lesson}
def slug(name):
    return re.sub('[^a-z0-9]+','-',name.lower()).strip('-')
def write(file,content):
    path=Path(file)
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_text(content,encoding='utf8',newline='\n')
def link(target,label,cls='inline'):
    return f'<a class="{cls}" href="{esc(target)}">{esc(label)}</a>'
def optional(url,label):
    return f'<aside class="glass optional"><h3>Optional further learning</h3><a class="inline" target="_blank" rel="noopener noreferrer" href="{esc(url)}">{esc(label)} ↗</a></aside>'
def page(file,name,desc,body,script=''):
    title=esc(name+' · PyPath')
    canonical=public_url(file)
    desc=esc(desc)
    prefix='../' * file.count('/')
    write(file,f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><link rel="canonical" href="{canonical}"><meta name="description" content="{desc}">
<meta property="og:title" content="{title}"><meta name="twitter:title" content="{title}">
<meta property="og:description" content="{desc}"><meta name="twitter:description" content="{desc}">
<meta property="og:type" content="website"><meta property="og:url" content="{canonical}">
<meta name="twitter:url" content="{canonical}"><meta name="twitter:image" content="{root}assets/server-studio.jpg"><meta property="og:image" content="{root}assets/server-studio.jpg"><meta name="twitter:card" content="summary_large_image">
<script src="{prefix}theme.js"></script><script type="module" src="{prefix}tutor.js"></script><link rel="stylesheet" href="{prefix}style.css?v=course3">{script}</head>
<body><a href="#main" class="skip">Skip to content</a><header class="mast"><div class="wrap navrow">
<a href="{prefix}" class="brand">PyPath</a><nav aria-label="Learning"><a href="{prefix}technologies/">Technologies</a><a href="{prefix}#roadmap">Roadmap</a><a href="{prefix}repos/">Repos</a><a href="{prefix}projects/">Projects</a><a href="{prefix}#resources">Resources</a></nav>
<button class="theme" data-theme-switch aria-label="Switch theme"></button></div></header>
<main id="main" class="wrap catalog"><p class="label">PyPath / {file.split('/')[0]}</p><h1>{esc(name)}</h1><p class="lead">{desc}</p>{body}</main></body></html>
""")
def related(key):
    x=lessons[key]
    siblings=ordered(y for y in lessons.values() if y['parent_id']==x['parent_id'] and y['slug']!=key)
    return '<div class="actions">'+''.join(link('../lessons/'+y['slug']+'.html',y['title'],'secondary') for y in (x,siblings[0]))+'</div>'
def repositories():
    stats=json.loads((Path(__file__).resolve().parents[1]/'content/repositories/stats.json').read_text('utf8'))
    cards=[]
    for name,pkg,key,path,summary,code in rows:
        row=lessons[key]
        level=row['level']
        info=stats.get(name)
        numbers=f"{info['stars']:,} stars · {info['forks']:,} forks · GitHub snapshot {info['date']}" if info else 'GitHub stats unavailable'
        target=slug(name)+'.html'
        phase=next(p['title'] for p in course if p['id']==row['parent_id'])
        cards.append(rh.card(name,target,level,esc(phase),'Python',summary,numbers,'source'))
        demo=f'python -m pip install {pkg}\npython -c "{code}"'
        body=f"""
<div class="actions">{link('./','← GitHub Repos','secondary')}<strong>{level}</strong></div>
<p>{numbers}</p><div class="toolgrid"><article class="glass"><h2>Run a small example</h2>
<p>Use a fresh Python virtual environment. Install the published package, then run this example from your terminal.</p>
<pre>{esc(demo)}</pre></article>
<article class="glass"><h2>Which files to read</h2><p>Start with the repository README for installation and version support. Then inspect <code>{esc(path)}</code>.</p>
<p>{esc(summary)} Find the function that handles the example input. Predict one failure case and write a test for it.</p></article></div>
<h2>Related lessons</h2>{related(key)}{optional('https://github.com/'+name,'Open on GitHub')}"""
        page('repos/'+target,name,summary,body)
    rh.hub(page,link,optional,slug,lessons,cards)
    index=[[r['name'],rh.filename(r),r['lesson'],rh.categories[r['category']]] for r in rh.entries]
    index.extend([n,slug(n)+'.html','',summary] for n,_,_,_,summary,_ in rows)
    write('repo-index.js','export const repos='+json.dumps(index,ensure_ascii=False)+';\n')
def sitemap():
    paths=['','PyPath.html','lessons/login.html']+['lessons/'+k+'.html' for k in lessons]
    for folder in ('repos','projects','resources'):
        paths.extend(str(p.as_posix()).removesuffix('index.html') for p in sorted(Path(folder).glob('*.html')))
    paths.extend(p.as_posix().removesuffix('index.html') for p in sorted(Path('technologies').rglob('index.html')))
    write('sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+public_url(p)+'</loc></url>\n' for p in paths)+'</urlset>\n')
def projects():
    manifest=[]
    cards=[]
    for i,line in enumerate((Path(__file__).resolve().parents[1]/'content/projects/projects.txt').read_text('utf8').splitlines(),1):
        name,repo,brief,m1,m2,m3,test1,test2=line.split('|')
        key=slug(name)
        manifest.append([key,name,brief,[m1,m2,m3]])
        steps=''.join(f'<label><input type="checkbox" data-key="{key}-{n}"> {esc(text)}</label>' for n,text in enumerate([m1,m2,m3]))
        cards.append(f"""<article class="glass project" id="{key}">
<small class="label">Project {i:02} / 12</small><h2>{esc(name)}</h2><p>{esc(brief)}</p>
<fieldset><legend>Milestone checklist</legend>{steps}</fieldset>
<h3>Rubric · 10 points</h3><ul><li>4 — {esc(test1)}</li><li>4 — {esc(test2)}</li><li>2 — Reproducible README with setup and tests</li></ul>
{rh.links('project',i)}{link('../repos/'+slug(repo)+'.html','Reference repo · '+repo)}</article>""")
    planner=Path('PyPath.html').read_text('utf8')
    write('PyPath.html',planner.split('/*catalog*/')[0]+'/*catalog*/'+json.dumps(manifest,ensure_ascii=False)+'/*endcatalog*/'+planner.split('/*endcatalog*/')[1])
    page('projects/index.html','12 guided projects','Build in order or choose a standalone brief. Sign in to sync milestones. Guests save on this device.',
         '<p id="project-count" role="status"></p><div class="toolgrid">'+''.join(cards)+'</div>','<script type="module" src="checklist.js?v=5"></script>')
    return len(manifest)

def resources():
    library=json.loads(Path('library.json').read_text('utf8'))
    planner=json.loads(Path('planner-library.json').read_text('utf8'))
    cards=[]
    for item in library+planner:
        target='resources/'+item['slug']+'.html'
        title=item['title']
        description=item['description']
        body='<article class="glass optional"><h2>Practice goal</h2><p>'+esc(item.get('summary',description))+'</p></article>'
        if 'lesson' in item:
            body+=related(item['lesson'])
            cards.append(f'<article class="glass resource"><small>{esc(item["category"])}</small>{link(target,title)}<p>{esc(description)}</p></article>')
        else:
            description=item['category']+' · Study planner reference'
            body+=link('../PyPath.html#resources','Back to planner resources')
        body+=optional(item['url'],'Watch video' if item['category']=='YouTube' else 'Read source')
        page(target,title,description,body)
    home=Path('index.html').read_text('utf8')
    write('index.html',home.split('<!-- resources -->')[0]+'<!-- resources -->'+'\n'.join(cards)+'<!-- /resources -->'+home.split('<!-- /resources -->')[1])
    page('resources/detail.html','Resource guide','Additional material selected by your instructor.','<article id="resource" class="glass optional" role="status">Loading…</article>','<script type="module" src="detail.js"></script>')
def references():
    raw=(Path(__file__).resolve().parents[1]/'content/references/reference.txt').read_text('utf8')
    for section in raw.strip().lstrip('#').split('\n#'):
        heading,*entries=section.splitlines()
        key,name,description=heading.split('|')
        rows=[line.split('|') for line in entries]
        body='<label>Filter entries<input type="search" id="filter"></label><p role="status" id="count"></p>'
        if key=='interview':
            planner=Path('PyPath.html').read_text('utf8')
            questions=re.findall(r'^interview:(\[.*?\])}',planner,re.M)
            assert len(questions)==8
            rows.extend(map(json.loads,questions))
            body+=link('../PyPath.html#interview','Practise in planner')
        if key=='certificates':
            body=link('../#verification','Verify a certificate')
        for title,answer,*extra in rows:
            block=''
            if extra:
                if key=='common-errors':
                    block='<p><strong>Fix</strong> '+esc(extra[0])+'</p>'
                else:
                    block='<pre><code>'+esc(extra[0].replace('\\n','\n'))+'</code></pre>'
            body+=f'<details class="glass entry" open><summary>{esc(title)}</summary><p>{esc(answer)}</p>{block}</details>'
        if key=='interview':
            body=body.replace('entry" open','entry"')
        page('resources/'+key+'.html',name,description,body,'<script defer src="reference.js"></script>')

if __name__=='__main__':
    resources()
    project_count=projects()
    repositories()
    references()
    import bank
    bank.build()
    import practice
    drills=practice.build()
    page('resources/practice.html','Practice bank','6,800 generated drills · 68 patterns · Python, backend and SQLite',(Path(__file__).resolve().parents[1]/'templates/practice.inc').read_text('utf8'),'<script type="module" src="practice.js"></script>')
    page('resources/challenges.html','Coding challenges','156 coding challenges · 52 Python, 52 SQL and 52 backend problems. Start with an example, then submit against edge cases.',(Path(__file__).resolve().parents[1]/'templates/arena.inc').read_text('utf8'),'<script type="module" src="arena.js"></script>')
    import technologies
    technologies.build(page, write)
    # Count the challenge IDs actually loaded by arena.js, including its original JS tuples.
    def generated(name):
        module=Path('resources/'+name+'.js').read_text('utf8')
        return json.loads(module.removeprefix('export default ').strip().removesuffix(';'))
    base=Path('resources/problems.js').read_text('utf8')
    ids=re.findall(r"^\s*(\w+):\[",base.split('};')[0],re.M)
    ids+=re.findall(r"^\s*\['([\w-]+)',",base.split('export const sql=')[1],re.M)
    ids.extend(row[0] for row in bank.rows)
    for group in (generated('python-basics'),generated('backend-basics'),generated('sql-reports')['tasks']):
        ids.extend(row['id'] for row in group)
    assert len(ids)==len(set(ids))
    counts=f'Across PyPath &middot; {len(lessons)} lessons &middot; {drills:,} practice questions &middot; {len(ids)} challenges &middot; {project_count} projects'
    home=Path('index.html').read_text('utf8')
    assert '<!--platform-counts-->' in home
    write('index.html',home.replace('<!--platform-counts-->',f'<p class="platform-counts">{counts}</p>'))
    sitemap()
