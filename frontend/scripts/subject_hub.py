"""Small, ungraded entry experiments alongside the original learning paths."""
import visual_guides
from html import escape as e

LABS = {
    'python': ('Budget a train trip','Track spending without double-counting a refund.',
        ['Start with 500','Subtract 120 and 80','Add a 20 refund'],
        'balance = 500\nfor change in [-120, -80, 20]:\n    balance += change\nprint(balance)',
        'Expect 320. Change the refund to 50 and check for 350.',
        'expense-tracker-cli','Expense tracker',['Reject invalid entries','Summarise expenses by category','Test refunds and empty input']),
    'sql': ('Find passengers without tickets','An inner join drops people with no ticket. A left join keeps them.',
        ['Riders: Ana, Dev','Tickets: Ana twice','Counts: Ana 2, Dev 0'],
        """WITH riders(id, name) AS (VALUES (1,'Ana'),(2,'Dev')),
tickets(rider) AS (VALUES (1),(1))
SELECT r.name, COUNT(t.rider) AS rides
FROM riders r LEFT JOIN tickets t ON r.id=t.rider
GROUP BY r.id, r.name ORDER BY r.id;""",
        'Expect Ana 2 and Dev 0. Replace COUNT(t.rider) with COUNT(*) and explain why Dev now has 1.',
        'order-database','Order database',['Model customers and orders','Keep customers with no orders','Check totals after a cancellation']),
    'backend': ('Dispatch a library request','Decide whether a library service should return a book or an error.',
        ['Read the path','Validate the ID','Look up the book'],
        'GET /books/7','Simulation only. The catalogue contains book 7. Try 9 and then a word.',
        'library-api','Library API',['Define the book response','Handle missing books','Test invalid input and ownership']),
    'css': ('Design a departure board','Fit the seats into equal columns without fixed pixel widths.',
        ['Six seats','Divide the row','Compare row counts'],
        'grid-template-columns: repeat(3, 1fr);','Try 2, 3 and 4 columns. With four, two seats wrap to the next row.',
        'task-board','Responsive task board',['Group tasks by status','Collapse columns on phones','Test keyboard focus and long labels']),
    'javascript': ('Calculate a group fare','Transform each fare, then add the results. A number field supplies text until you convert it.',
        ['Fares: 40 and 60','Apply a discount','Sum both tickets'],
        'const fares = [40, 60];\nconst total = fares.map(f => f * (100 - discount) / 100)\n  .reduce((a, b) => a + b, 0);',
        'Try 10 percent and predict 90. Then try 100 percent. This runs a fixed example with your input.',
        'live-status-board','Live status board',['Render sample departures','Show a loading and error state','Prevent stale updates'])
}

def render(slug, track, sections, practice):
    name = e(track['name'])
    title, why, trace, code, task, project, label, goals = LABS[slug]
    steps = ''.join(f'<li>{e(item)}</li>' for item in trace)
    milestones = ''.join(f'<li>{e(item)}</li>' for item in goals)
    if slug in ('python', 'sql'):
        controls = '<button class="primary" data-intro data-example>Run and edit</button>'
    else:
        caption, value = {'backend':('Book ID','7'),'css':('Number of columns','3'),'javascript':('Discount (%)','10')}[slug]
        controls = f"""<label>{caption} <input id="demo-value" maxlength="8" value="{value}"></label>
        <button id="demo-run" class="primary" type="button">Try this input</button>
        <div id="demo-grid"></div><p role="status" id="demo-result"></p>"""
    lab = f"""<details class="glass experiment" data-study="{name}" open>
    <summary>{e(title)}</summary><p>{e(why)}</p>
    <ol class="flow-steps">{steps}</ol><pre>{e(code)}</pre><p>{e(task)}</p>{controls}</details>"""
    projects = f"""<h2>Build a {label.lower()}</h2><ol class="flow-steps">{milestones}</ol>
    <a class="primary" href="../../projects/#{project}">Open guided project</a>
    <p>Publish a README with the problem, a working example and one edge case. Use sample data only.</p>"""
    for phase in track['topics']:
        projects += f'<details class="glass"><summary>{e(phase["stage"])}</summary><p>{e(phase["project"])}</p></details>'
    if not track['topics']:
        ns='py' if slug=='python' else slug
        projects+=f'<a href="#{ns}-projects">See all project briefs</a>'
    tabs = [('roadmap','Roadmap'),('youtube','Videos'),('projects','Projects'),('games','Games'),('documentation','Documentation'),('certificates','Certificates')]
    nav = ''.join(f'<a href="#{k}" id="tab-{k}">{v}</a>' for k,v in tabs)
    body = f"""<div class="tech learning-hub" data-track="{slug}"><a href="../../">← Home</a> · <a href="../">All subjects</a>
    <nav class="tech-options" aria-label="{name} learning">{nav}</nav>
    <section id="roadmap"><div id="practice"><div class="actions">{practice}
    <a class="secondary" href="../../games/code/#{slug}">Games · {name} Code Arcade</a></div></div>
    {lab}{sections['roadmap']}</section>
    <section id="youtube"><h2>Video guides</h2>{visual_guides.cards(slug)}<p>Choose a channel, follow one worked example and rebuild it with different data.</p><div class="tech-list">{sections['youtube']}</div></section>
    <section id="projects">{projects}</section>
    <section id="games"><h2>{name} games</h2><p>Learn the controls, run a starter, then solve the mission. Game XP stays on this device.</p>
    <a class="primary" href="../../games/code/#{slug}">Play {name} Code Arcade</a>
    <a class="secondary" href="../../games/?play={slug}">Quick practice</a>
    {'<a class="secondary" href="../../games/skyline.html">Skyline Rescue · loops</a>' if slug=='python' else ''}</section>
    <section id="documentation"><h2>Documentation</h2><div class="tech-list">{sections['documentation']}</div></section>
    <section id="certificates"><h2>Certificates</h2><p>These links describe external providers. Game results and device review marks do not earn PyPath certificate credit.</p>
    <div class="tech-list">{sections['certificates']}</div></section><a href="#main">Back to top ↑</a></div>"""
    return body
