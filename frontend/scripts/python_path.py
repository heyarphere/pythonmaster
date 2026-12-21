import trust
"""Static Python and SQL study plans and shared on-page practice dialogs."""
import json
from html import escape as esc
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build(write):
    rows = json.loads((ROOT/'content/python-practice.json').read_text('utf8'))
    assert len({r['id'] for r in rows}) == len(rows) == 32
    for row in rows:
        assert len(row['cases'])>=4 and row['why'] and row['hint']
        del row['solution']  # Reference implementations stay in the test checkout.
    backend=json.loads((ROOT/'content/backend-practice.json').read_text('utf8'))
    assert len({row['id'] for row in backend}) == len(backend) == 32
    for row in backend:
        assert len(row['cases']) >= 4 and row['hint'] and row['why']
        del row['solution']
    write('resources/backend-basics.js', 'export default '+json.dumps(backend)+';\n')
    write('resources/python-basics.js', 'export default '+json.dumps(rows)+';\n')


def render(prefix, subject='Python'):
    slug = subject.lower()
    ns = 'sql' if slug == 'sql' else 'py'
    project_slug = 'order-database' if slug == 'sql' else 'expense-tracker-cli'
    project_label = 'order database' if slug == 'sql' else 'expense tracker'
    course = {r['slug']:r for r in json.loads(Path('course.json').read_text('utf8')) if 'slug' in r}
    cards, projects, interviews = [], [], []
    groups = (ROOT/f'content/{slug}-path.txt').read_text('utf8').strip().lstrip('#').split('\n#')
    for i, group in enumerate(groups, 1):
        head, *rows = group.splitlines()
        level, title, project, question, answer = map(esc, head.split('|'))
        items = []
        for row in rows:
            if '|' in row:
                name, text, code, task = row.split('|')
                code = esc(code.replace(r'\\n', '␤').replace(r'\n', '\n').replace('␤', r'\n'))
                content = (f'<details class="py-note"><summary>{esc(name)}</summary><p>{esc(text)}</p>'
                           f'<pre>{code}</pre><p>Try it · {esc(task)}</p>'
                           +trust.report('lesson',name,'technologies/'+slug+'/',slug+'-'+name.lower().replace(' ','-'))+
                           '<button type="button" class="secondary" data-example>Run and edit</button></details>')
                key = name.lower().replace(' ', '-')
            else:
                content = f'<a href="{prefix}lessons/{row}.html">{esc(course[row]["title"])} →</a>'
                key = row
            items.append(f'<div class="py-step">{content}<label><input type="checkbox" data-read="{esc(key)}"> Reviewed</label></div>')
        cards.append(f"""<details class="py-stage glass" data-band="{level}">
<summary><span class="phase-num">{i:02}</span><span><strong>{title}</strong><small>{level} · {len(rows)} lessons · 1 project</small></span></summary>
<div class="py-body">{''.join(items)}<p><strong>Build</strong> · {project}</p></div></details>""")
        projects.append(f'<li><strong>{title}</strong><p>{project}</p></li>')
        interviews.append(f'<details class="glass"><summary>{question}</summary><p>{answer}</p>{trust.report("interview",head.split("|")[3],"technologies/"+slug+"/")}</details>')
    controls = ''.join(f'<button type="button" data-band-filter="{x}" aria-pressed="{str(i==0).lower()}">{x}</button>'
                       for i,x in enumerate(['All phases','Beginner','Intermediate','Advanced']))
    guides = [('learn-trekhleb-learn-python','Learn Python'), ('learn-exercism-python','Exercism'),
              ('learn-thealgorithms-python','The Algorithms'), ('learn-vinta-awesome-python','Awesome Python')]
    if slug == 'sql':
        guides = [('learn-lerocha-chinook-database','Chinook sample database'),
                  ('learn-postgres-postgres','PostgreSQL'), ('omnilib-aiosqlite','aiosqlite'),
                  ('sqlalchemy-sqlalchemy','SQLAlchemy')]
    links = ''.join(f'<a class="secondary" href="{prefix}repos/{slug}.html">{name}</a>' for slug,name in guides)
    return f"""<div class="py-path" data-study="{subject}">
<p class="label">{subject} · {len(groups)} phases / {sum(len(g.splitlines())-1 for g in groups)} lessons / {len(projects)} projects</p>
<h2>Your {subject} learning roadmap</h2>
<p>Start with Basic I or pick a level. Review marks stay on this device and do not count toward a certificate.</p>
<div class="actions"><a class="secondary" href="{prefix}resources/practice.html?track={subject}">Practice bank</a>
<a class="primary" href="{prefix}resources/challenges.html?track={subject}">Coding challenges</a>
<a class="secondary" href="{prefix}technologies/{slug}/#youtube">YouTube tutorials</a>
<a class="secondary" href="{prefix}technologies/{slug}/#certificates">Certificates</a></div>
<div class="py-meter"><progress max="{sum(len(g.splitlines())-1 for g in groups)}" value="0" aria-label="{subject} review progress"></progress><span aria-live="polite"></span></div>
<input type="search" id="{ns}-search" aria-label="Search {subject} phases and lessons" placeholder="Search {subject} phases and lessons">
<div class="filters" role="group" aria-label="{subject} difficulty">{controls}</div>
<p id="{ns}-empty" hidden>No matches. Clear the search or try another level.</p>
<div class="phase-grid">{''.join(cards)}</div>
<div class="actions"><a class="secondary" href="#{ns}-projects">Projects</a><a class="secondary" href="#{ns}-repos">{subject} repos</a><a class="secondary" href="#{ns}-interview">Interview prep</a></div>
<details class="glass py-extra" id="{ns}-projects"><summary>8 {subject} project briefs</summary><ol>{''.join(projects)}</ol><a href="{prefix}projects/#{project_slug}">Guided {project_label} →</a></details>
<details class="glass py-extra" id="{ns}-repos"><summary>{subject} repository guides</summary><div class="actions">{links}</div></details>
<details class="glass py-extra" id="{ns}-interview"><summary>{subject} interview preparation</summary><p>Answer aloud, then expand the question to compare.</p>{''.join(interviews)}</details>
</div>"""


def dialogs(prefix):
    html = ''
    for name, title in [('practice','Practice bank'),('arena','Coding challenges')]:
        body = (ROOT/'templates'/f'{name}.inc').read_text('utf8')
        for key in ('task','hint','levels','score','run','clue','output'):
            body = body.replace(f'id="{key}"', f'id="studio-{key}"')
        for path in ('practice.html','challenges.html','interview.html'):
            body = body.replace(f'href="{path}"',f'href="{prefix}resources/{path}"')
        body = body.replace('href="../',f'href="{prefix}') if not prefix else body.replace('href="../?', 'href="../../?').replace('href="../#','href="../../#')
        html += f"""<dialog id="py-{name}" class="py-window" aria-label="{title}">
<div class="py-toolbar"><strong>{title}</strong><button type="button" data-tutor class="ask-ai">✦ Ask AI</button><button class="secondary" data-dismiss>Close ×</button></div>{body}</dialog>"""
    return html
