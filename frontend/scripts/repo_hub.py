import json,re,html
from collections import Counter
from pathlib import Path
from learning_stats import entries,snapshot

categories=['Python basics and practice','Algorithms and data structures','Backend and API tutorials',
'FastAPI, Django and Flask examples','Project ideas and project-based learning','System design','Interview preparation',
'DevOps, Docker and CI','SQL and databases','Testing','Security','Awesome lists']
stats=json.loads(snapshot.read_text('utf8'))
def filename(row):
    return 'learn-'+re.sub('[^a-z0-9]+','-',row['name'].lower()).strip('-')+'.html'

def links(field,value):
    return ''.join(f'<a class="secondary" href="../repos/{filename(r)}">Related repo · {r["name"]}</a>' for r in entries if r[field]==value)

def card(name,target,level,group,lang,summary,numbers,kind):
    return f"""<article class="glass" data-repo="{target[:-5]}" data-kind="{kind}" data-group="{group}" data-level="{level}" data-lang="{lang}">
<small class="label">{group} · {level} · {lang}</small><h2><a class="inline" href="{target}">{name}</a></h2>
<p>{html.escape(summary)}</p><small>{numbers}</small><button type="button" class="secondary">Save repo</button></article>"""

def hub(page,link,optional,slug,lessons,library):
    projects=[x.split('|')[0] for x in (Path(__file__).resolve().parents[1]/'content/projects/projects.txt').read_text('utf8').splitlines()]
    cards=[]
    for r in entries:
        name=r['name']
        info=stats[name]
        level=r['level']
        group=categories[r['category']]
        lang=info['language']
        target=filename(r)
        lesson=lessons[r['lesson']]
        project=projects[r['project']-1]
        numbers=f"{info['stars']:,} stars · {info['forks']:,} forks · GitHub snapshot {info['date']}"
        if info['pushed'] < '2026-01-01':
            numbers += ' · Older reference (2025)'
        cards.append(card(name,target,level,group,lang,r['summary'],numbers,'learn'))
        path=r['path']
        steps=[f"Read {lesson['title']} and write one question about {name}.",
               f"Read the repository overview. Locate {path} and identify its purpose.",
               r['trace']+'.', 'Work through a second example. Write down what changes and what stays the same.',
               r['task']+'.',f"Apply one idea to {project}. Capture a before-and-after example.",
               'Close the guide. Explain your result, one limitation and how you checked it.']
        week=''.join(f'<li><strong>Day {i}</strong> · {html.escape(s)}</li>' for i,s in enumerate(steps,1))
        body=f"""<a class="inline" href="./">← Learning repos</a>
<p>{group} · {level} · {lang}</p><p>{numbers}</p>
<p>License · {info['license']} · Last push {info['pushed']}</p>
<section class="glass entry"><h2>What you will learn</h2><p>{r['trace']}. {r['task']}.</p>
<h2>Open and explore</h2><p>Open the GitHub link below and read the README first. On the Code tab select the <code>{info['branch']}</code> branch. Press <kbd>t</kbd> and find <code>{path}</code>. No installation is needed for this reading exercise.</p>
<h2>Reading order</h2><p>Repository root · README</p>
<p>{' › '.join(f'<code>{html.escape(part)}</code>' for part in path.split('/'))}</p>
<p>{r['walk']}</p></section><section class="glass entry"><h2>One week of practice</h2><ol>{week}</ol></section>
<h2>Apply it on PyPath</h2><div class="actions">{link('../lessons/'+r['lesson']+'.html',lesson['title'],'secondary')}{link('../projects/#'+slug(project),project,'secondary')}</div>"""
        page('repos/'+target,name+' study guide',r['summary'],body+optional('https://github.com/'+name,'Open on GitHub'))
    tools=f"""<section id="repo-tools" class="glass entry">
<div class="actions"><button class="secondary" data-tab="learn">Learn from repos ({len(cards)})</button>
<button class="secondary" data-tab="source">Read library source ({len(library)})</button></div>
<div class="actions"><label>Search<input id="term" type="search" placeholder="Find a repository"></label>
<label>Level<select id="level"></select></label><label>Language<select id="lang"></select></label>
<label><input type="checkbox" id="only"> Saved only</label></div><div class="actions">"""
    for kind,items in [('learn',cards),('source',library)]:
        counts=Counter(re.search('data-group="([^"]+)"',item)[1] for item in items)
        for group,n in [('',len(items)),*counts.items()]:
            tools+=f'<button class="secondary" data-kind="{kind}" data-filter="{group}">{group or "All"} ({n})</button>'
    tools+='</div><small id="storage"></small><p id="total" role="status"></p></section>'
    page('repos/index.html','GitHub Repos','Choose a guided week of practice or trace a library from its entry point.',
         tools+'<div class="toolgrid">'+''.join(cards+library)+'</div>','<script type="module" src="hub.js"></script>')
