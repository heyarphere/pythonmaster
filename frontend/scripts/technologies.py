import trust
import visual_guides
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
    if url in trust.verified:
        return (f'<a class="glass tech-link" href="{e(url)}" target="_blank" rel="noopener noreferrer">'
                f'<strong>{e(row["name"])} ↗</strong>{info}<small>Checked {trust.verified[url][:10]}</small></a>')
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


def web_path(track, home=False):
    subject = track['name']
    ns = subject.lower()
    levels = ['Beginner']*3 + ['Intermediate']*3 + ['Advanced']*2
    stages = track['topics']
    providers = read('providers')
    channels = [providers[k]['name'] for k in track['youtube']]
    cards, projects, interviews, videos = [], [], [], []
    for i, (stage, level) in enumerate(zip(stages, levels, strict=True), 1):
        title = e(stage['stage'])
        project = e(stage['project'])
        items = []
        for j, step in enumerate(stage['steps'], 1):
            key = f'{i}-{j}'
            report = trust.report('lesson',step['title'],f'technologies/{ns}/',ns+'-'+key)
            items.append(f"""<div class="py-step"><details class="py-note" id="{ns}-lesson-{i}-{j}">
<summary>{e(step['title'])}</summary><p>{e(step['goal'])}</p>{report}</details>
<label><input type="checkbox" data-read="{key}"> Reviewed</label></div>""")
        cards.append(f"""<details class="py-stage glass" data-band="{level}">
<summary><span class="phase-num">{i:02}</span><span><strong>{title}</strong><small>{level} · {len(items)} lessons · 1 project</small></span></summary>
<div class="py-body">{''.join(items)}<p><strong>Build</strong> · {project}</p></div></details>""")
        projects.append(f'<li><strong>{title}</strong><p>{project}</p></li>')
        interviews.append(f'<details class="glass"><summary>{e(stage["question"])}</summary><p>{e(stage["answer"])}</p>'
                          +trust.report('interview',stage['question'],f'technologies/{ns}/')+'</details>')
        channel = channels[(i-1)%len(channels)]
        topic = stage['steps'][0]['title']
        destination = f'technologies/{ns}/#youtube' if home else '#youtube'
        videos.append(f'<li><strong>{i:02} · {title}</strong><p><a href="{destination}">Open {subject} video guides →</a></p></li>')
    count = sum(len(stage['steps']) for stage in stages)
    filters = ''.join(f'<button type="button" data-band-filter="{x}" aria-pressed="{str(i==0).lower()}">{x}</button>'
                      for i,x in enumerate(['All phases','Beginner','Intermediate','Advanced']))
    base = f'technologies/{ns}/' if home else ''
    starter = '#starter' if home else f'../../?track={subject}#starter'
    return f"""<div class="py-path web-path" data-study="{subject}">
<p class="label">{subject} · {len(cards)} phases / {count} lessons / {len(projects)} projects</p>
<h2>Your {subject} learning roadmap</h2>
<p>Open a lesson, try the task, then build the phase project. Review marks stay on this device and do not count toward a certificate.</p>
<div class="actions"><a class="primary" href="{starter}">Starter exercises</a>
<a class="secondary" href="#{ns}-videos">YouTube guide</a>
<a class="secondary" href="{base}#documentation">Docs</a>
<a class="secondary" href="{base}#certificates">Certificates</a></div>
<div class="py-meter"><progress max="{count}" value="0" aria-label="{subject} review progress"></progress><span aria-live="polite"></span></div>
<input type="search" id="{ns}-search" aria-label="Search {subject} phases and lessons" placeholder="Search {subject} phases and lessons">
<div class="filters" role="group" aria-label="{subject} difficulty">{filters}</div>
<p id="{ns}-empty" hidden>No matches. Clear the search or try another level.</p>
<div class="phase-grid">{''.join(cards)}</div>
<div class="actions"><a class="secondary" href="#{ns}-projects">Projects</a>
<a class="secondary" href="#{ns}-repos">{subject} repos</a>
<a class="secondary" href="#{ns}-interview">Interview prep</a></div>
<details class="glass py-extra" id="{ns}-projects"><summary>{len(projects)} {subject} project briefs</summary><ol>{''.join(projects)}</ol></details>
<details class="glass py-extra" id="{ns}-repos"><summary>{subject} repository guide</summary>
<p>Create a repository named {ns}-practice. Give each project its own folder with an index.html file. Link any style.css and app.js files with relative paths.</p>
<p>Commit a working version after each phase. In the README, include a screenshot, steps to run the project and one edge case you tested.</p></details>
<details class="glass py-extra" id="{ns}-interview"><summary>{subject} interview preparation</summary>{''.join(interviews)}</details>
<details class="glass py-extra" id="{ns}-videos"><summary>{subject} YouTube study guide</summary>
<p>Use the channel directory below, then practise without the video. Check your work against the phase project.</p><ol>{''.join(videos)}</ol>
<a href="{base}#youtube">Channel directory</a></details></div>"""


def build(page, write):
    import python_path
    python_path.build(write)
    import sql_path
    sql_path.build(write)
    providers = read('providers')
    styles = '<link rel="stylesheet" href="../../technologies.css">'
    directory, search, certs = [], [], []
    subjects = []
    for slug in TRACKS:
        track = read('technologies/' + slug)
        name = track['name']
        if name.lower() != slug:
            raise ValueError(slug)
        path = '' if slug == 'html' else (web_path(track) if track['topics'] else roadmap(track))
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
        subjects.append(f'<a href="technologies/{slug}/" class="home-card glass" data-hub="{slug}">'
                        f'<strong>{name} ↗</strong><span>{intro}</span></a>')
        for i, stage in enumerate(track['topics'], 1):
            for j, step in enumerate(stage['steps'], 1):
                anchor = f'lesson-{i}-{j}' if slug == 'html' else f'{slug}-lesson-{i}-{j}'
                search.append(f'<a class="secondary" data-topic href="technologies/{slug}/#{anchor}">'
                              f'{e(step["title"])} · {name} · Lesson</a>')
            if slug == 'html':
                search.append(f'<a class="secondary" data-topic href="technologies/html/#build-{i}">'
                              f'{e(stage["build"][0])} · HTML · Project</a>')
        if slug == 'html':
            import html_hub
            extra = ('<link rel="stylesheet" href="../../html-hub.css">'
                     '<script defer src="../../html-hub.js"></script>'
                     '<script type="module" src="../../technology-art.js"></script>')
            page('technologies/html/index.html', 'HTML learning platform', track['intro'],
                 html_hub.render(track, sections) + visual_guides.template(slug), styles+'<link rel="stylesheet" href="../../motion.css"><script defer src="../../visual-guide.js"></script><script defer src="../../topic-map.js"></script>'+extra+'<link rel="stylesheet" href="../../compare.css"><script defer src="../../compare.js"></script>')
            continue
        import subject_hub
        body = subject_hub.render(slug, track, sections, practice(track)) + visual_guides.template(slug)
        extra = ('<link rel="stylesheet" href="../../python-path.css">'
                 '<link rel="stylesheet" href="../../subject-hub.css">'
                 '<script defer src="../../subject-hub.js"></script>'
                 '<script type="module" src="../../python-path.js"></script>'
                 '<script type="module" src="../../technology-art.js"></script>')
        if slug in ('python','sql','backend'):
            body += python_path.dialogs('../../')
        page(f'technologies/{slug}/index.html', name + ' learning platform', track['intro'], body, styles+'<link rel="stylesheet" href="../../motion.css"><script defer src="../../visual-guide.js"></script><script defer src="../../topic-map.js"></script>'+extra+'<link rel="stylesheet" href="../../compare.css"><script defer src="../../compare.js"></script>')
    page('technologies/index.html', 'Technologies', 'Choose a subject to find study materials and practice.',
         '<div class="tech"><div class="tech-grid">' + ''.join(directory) +
         '</div><a class="secondary" href="certificates/">Browse external certificates →</a></div>',
         styles.replace('../../', '../'))
    page('technologies/certificates/index.html', 'External certificates',
         'These providers issue their own credentials. They are separate from PyPath course completion.',
         '<div class="tech"><a href="../">← All technologies</a>' + ''.join(certs) + '</div>', styles)
    search.append('<a class="secondary" href="technologies/certificates/">External certificates</a>')
    home = Path('index.html').read_text('utf8')
    home = home.replace('<!-- subject cards -->', ''.join(subjects))
    home = home.replace('</body>', visual_guides.template("backend") + "</body>")
    paths = ['<section id="html-study" hidden><a href="technologies/html/">HTML learning platform</a></section>']
    for slug in ('css','javascript'):
        track = read('technologies/' + slug)
        stages = web_path(track, home=True)
        paths.append(f'<section class="wrap band subject-path" id="{slug}-study" hidden>'
                     f'{stages}</section>')
    marker = '<section class="wrap glass" id="starter"'
    assert home.count(marker) == 1
    home = home.replace(marker, ''.join(paths) + marker)
    home = home.replace('<!-- backend resources -->',backend_extras(read('technologies/backend'),''))
    home = home.replace('<!-- SQL study -->', python_path.render('', 'SQL'))
    home = home.replace('<!-- Python study -->', python_path.render('')).replace('</body>', python_path.dialogs('')+'</body>')
    write('index.html', home.replace('</body>', '<div hidden id="technology-search">' + ''.join(search) + '</div></body>'))
