import trust
"""Offline hub pages. External destinations are curated separately from course data."""
import json
from datetime import date
from html import escape as e
from pathlib import Path
from urllib.parse import urlsplit

CONTENT = Path(__file__).resolve().parents[1] / 'content'
TRACKS = ('python', 'sql', 'backend', 'html', 'css', 'javascript')
OPTIONS = {'roadmap': 'Roadmap', 'youtube': 'YouTube channels',
           'certificates': 'Certificates', 'documentation': 'Documentation'}



def read(name):
    return json.loads((CONTENT / (name + '.json')).read_text('utf8'))


def external(row):
    url = row['url']
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.query:
        raise ValueError(row['name'])
    date.fromisoformat(row['checked'])
    info = ''
    if row['kind'] == 'certificates':
        if row['cost'] not in ('free', 'paid', 'varies'):
            raise ValueError(row['name'])
        info = (f'<span>{e(row["provider"])} · {e(row["technology"])} · {e(row["level"])}</span>'
                f'<span>{e(row["delivery"])} · {row["cost"]} (check the provider for the current price)</span>')
    if row['kind']=='documentation' and url in trust.verified:
        return (f'<a class="glass tech-link" href="{e(url)}" target="_blank" rel="noopener noreferrer">'
                f'<strong>{e(row["name"])} ↗</strong><small>Checked {trust.verified[url][:10]}</small></a>')
    return (f'<div class="glass tech-link"><strong>{e(row["name"])}</strong>{info}'
            '<small>Link withheld pending verification.</small></div>')


def roadmap(track):
    from roadmap import phases, ordered, rows, path
    blocks = []
    for phase in phases:
        if phase['position'] not in track['phases']:
            continue
        lessons = ordered(x for x in rows if x.get('parent_id') == phase['id'])
        links = ''.join(f'<li><a href="../../{path(x)}">{e(x["title"])}</a></li>' for x in lessons)
        blocks.append(f'<details class="glass" open><summary>{e(phase["title"])}</summary><ol>{links}</ol></details>')
    for number, stage in enumerate(track['topics'], 1):
        steps = ''.join(
            f'<li><strong>{e(step["title"])}</strong><p>{e(step["goal"])}</p></li>'
            for step in stage['steps']
        )
        expanded = ' open' if number == 1 else ''
        blocks.append(
            f'<details class="glass path-stage"{expanded}>'
            f'<summary>Stage {number} · {e(stage["stage"])}</summary>'
            f'<ol>{steps}</ol></details>'
        )
    if track['topics']:
        blocks.append('<a class="secondary" href="#practice">Try the starter exercises ↑</a>')
    if blocks and track['phases'] and track['name']!='Backend':
        blocks.append('<a href="../../#roadmap">Complete eight-phase course →</a>')
    return ''.join(blocks)


def backend_extras(track, prefix):
    import re
    projects, repos = [], []
    for row in (CONTENT/'projects/projects.txt').read_text('utf8').splitlines():
        title, repo, *_ = row.split('|')
        key = re.sub('[^a-z0-9]+','-', title.lower()).strip('-')
        guide = re.sub('[^a-z0-9]+','-', repo.lower()).strip('-')
        projects.append(f'<a class="secondary" href="{prefix}projects/#{key}">{e(title)}</a>')
        repos.append(f'<a class="secondary" href="{prefix}repos/{guide}.html">{e(repo)}</a>')
    interviews = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p>{trust.report("interview",q,"technologies/backend/")}</details>'
                         for q,a in track['interview'])
    return f"""<div class="backend-extras">
<details class="glass" id="backend-projects"><summary>{len(projects)} guided projects</summary><div class="actions">{''.join(projects)}</div></details>
<details class="glass" id="backend-repos"><summary>Backend repository guides</summary><div class="actions">{''.join(repos)}</div></details>
<details class="glass" id="backend-interview"><summary>Backend-specific interview prep · {len(track['interview'])} questions</summary><p>Answer aloud before opening the suggested response.</p>{interviews}</details>
</div>"""


def practice(track):
    name, data = track['name'], track['practice']
    if data.get('starter'):
        links = [(f'?track={name}#starter', 'Try three interactive examples')]
    else:
        links = [(f'resources/practice.html?track={name}', 'Practice questions'),
                 (f'resources/challenges.html?track={name}', 'Coding challenges'),
                 ('projects/#' + data['project'], 'Guided project'),
                 ('repos/' + data['repo'] + '.html', 'Related repo guide'),
                 ({'SQL':'#sql-interview','Backend':'#backend-interview'}.get(name,'resources/interview.html'), 'Interview preparation')]
    def target(url):
        return url if url.startswith('#') else '../../'+url
    return ''.join(f'<a class="secondary" href="{e(target(url))}">{e(label)}</a>' for url, label in links)


def build(page, write):
    import python_path
    python_path.build(write)
    import sql_path
    sql_path.build(write)
    providers = read('providers')
    styles = '<link rel="stylesheet" href="../../technologies.css">'
    directory, search, certs = [], [], []
    for slug in TRACKS:
        track = read('technologies/' + slug)
        name = track['name']
        if name.lower() != slug:
            raise ValueError(slug)
        path = roadmap(track)
        if slug in ('python','sql'):
            extra_lessons = '<h3>Related database lessons</h3>'+path if slug == 'sql' else ''
            path = python_path.render('../../',name)+extra_lessons
        if slug=='backend':
            path = '<a class="secondary" href="../../?track=Backend#roadmap">Open the full roadmap with progress →</a>'+path
            path += backend_extras(track,'../../')
        sections = {'roadmap': path}
        for kind in ('youtube', 'certificates', 'documentation'):
            entries = [providers[key] for key in track[kind]]
            for row in entries:
                if row['kind'] != kind or row.get('technology', name) != name:
                    raise ValueError(slug + ' / ' + kind)
            sections[kind] = ''.join(map(external, entries))
        cards, panels = [], []
        for number, (key, label) in enumerate(OPTIONS.items(), 1):
            if not sections[key]:
                continue
            cards.append(f'<a class="glass tech-card" href="#{key}"><small>0{number} ↘</small>{label}</a>')
            panels.append(f'<section id="{key}" tabindex="-1"><h2>{label}</h2><div class="tech-list">{sections[key]}</div></section>')
        if sections['certificates']:
            certs.append(f'<section><h2>{name}</h2><div class="tech-list">{sections["certificates"]}</div></section>')
        intro = e(track['intro'])
        directory.append(f'<a class="glass tech-card" href="{slug}/"><strong>{name} →</strong><span>{intro}</span></a>')
        search.append(f'<a class="secondary" href="technologies/{slug}/">{name} hub</a>')
        body = ('<div class="tech"><a href="../">← All technologies</a>'
                '<nav class="tech-options" aria-label="Explore this technology">' + ''.join(cards) +
                '</nav><section id="practice"><h2>Practice on PyPath</h2><div class="actions">' +
                practice(track) + '</div></section>' + ''.join(panels) + '<a href="#main">Back to top ↑</a></div>')
        extra = ''
        if slug in ('python','sql','backend'):
            extra = '<link rel="stylesheet" href="../../python-path.css"><script type="module" src="../../python-path.js"></script>'
            body += python_path.dialogs('../../')
        page(f'technologies/{slug}/index.html', name + ' hub', track['intro'], body, styles+extra)
    page('technologies/index.html', 'Technologies', 'Choose a subject to find study materials and practice.',
         '<div class="tech"><div class="tech-grid">' + ''.join(directory) +
         '</div><a class="secondary" href="certificates/">Browse external certificates →</a></div>',
         styles.replace('../../', '../'))
    page('technologies/certificates/index.html', 'External certificates',
         'These providers issue their own credentials. They are separate from PyPath course completion.',
         '<div class="tech"><a href="../">← All technologies</a>' + ''.join(certs) + '</div>', styles)
    search.append('<a class="secondary" href="technologies/certificates/">External certificates</a>')
    home = Path('index.html').read_text('utf8')
    paths = []
    for slug in ('html','css','javascript'):
        track = read('technologies/' + slug)
        stages = roadmap(track).replace('href="#practice"', 'href="#starter"')
        paths.append(f'<section class="wrap band subject-path" id="{slug}-study" hidden>'
                     f'<h2>Your {e(track["name"])} learning roadmap</h2>{stages}</section>')
    marker = '<section class="wrap glass" id="starter"'
    assert home.count(marker) == 1
    home = home.replace(marker, ''.join(paths) + marker)
    home = home.replace('<!-- backend resources -->',backend_extras(read('technologies/backend'),''))
    home = home.replace('<!-- SQL study -->', python_path.render('', 'SQL'))
    home = home.replace('<!-- Python study -->', python_path.render('')).replace('</body>', python_path.dialogs('')+'</body>')
    write('index.html', home.replace('</body>', '<div hidden id="technology-search">' + ''.join(search) + '</div></body>'))
