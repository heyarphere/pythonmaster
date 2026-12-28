"""Render the HTML track with stable fragment links and device review keys."""
from html import escape as e
import json
import trust
from roadmap import rows


def render(track, sections):
    tabs = [('roadmap', 'Roadmap'), ('youtube', 'Videos'), ('html-projects', 'Projects'),
            ('games', 'Games'), ('documentation', 'Documentation'), ('certificates', 'Certificates')]
    nav = ''.join(f'<a id="tab-{key}" href="#{key}">{label}</a>' for key, label in tabs)
    steps, projects, interviews = [], [], []
    total = sum(len(stage['steps']) for stage in track['topics'])
    assessed = sum(row['kind'] == 'lesson' for row in rows)
    for i, stage in enumerate(track['topics'], 1):
        title = e(stage['stage'])
        level = 'Beginner' if i <= 3 else 'Intermediate' if i <= 6 else 'Advanced'
        lessons = []
        for j, row in enumerate(stage['steps'], 1):
            key = f'{i}-{j}'
            report = trust.report('lesson', row['title'], 'technologies/html/', 'html-' + key)
            lessons.append(f"""<div class="lesson-line">
              <a href="#lesson-{key}" id="lesson-{key}" data-open="{key}">{e(row['title'])}</a>
              <label><input type="checkbox" data-read="{key}" aria-label="Reviewed · {e(row['title'])}"> Reviewed</label>
              <div class="fallback"><p>{e(row['concept'])}</p><pre>{e(row['example'])}</pre>
              <p>{e(row['challenge'])}</p><pre>{e(row['start'])}</pre>
              <a href="./#lesson-{key}" target="_blank" rel="noopener noreferrer">Open lesson in its own tab</a></div>
              <template id="report-{key}">{report}</template></div>""")
        name, _, goals, _ = stage['build']
        steps.append(f"""<details class="stop glass" data-level="{level}" id="stop-{i}">
          <summary><b>{i:02}</b><span>{title}<small>{level} · {len(lessons)} lessons · 1 project</small></span></summary>
          {''.join(lessons)}<a class="build" href="#build-{i}">Build · {e(name)} →</a></details>""")
        checks = ''.join(f'<li>{e(goal)}</li>' for goal in goals)
        projects.append(f"""<article class="glass"><small>{level} · Stop {i:02}</small>
            <h3>{e(name)}</h3><p>{e(stage['project'])}</p><ol>{checks}</ol>
            <a href="#build-{i}" id="build-{i}">Open project workspace →</a>
            <div class="fallback"><pre>{e(stage['build'][1])}</pre>
            <a href="./#build-{i}" target="_blank" rel="noopener noreferrer">Open project in its own tab</a></div></article>""")
        interviews.append(f'<details><summary>{e(stage["question"])}</summary><p>{e(stage["answer"])}</p>'
                          + trust.report('interview', stage['question'], 'technologies/html/') + '</details>')
    videos = []
    for code, title, author, notes, stops in track['courses']:
        url = 'https://www.youtube.com/watch?v=' + code
        if url not in trust.verified:
            raise ValueError('Unverified HTML video')
        videos.append(f"""<a class="tech-link course glass" target="_blank" rel="noopener noreferrer" href="{e(url)}">
            <span class="cover" aria-hidden="true">▶ &lt;html&gt;</span><strong>{e(title)}</strong>
            <span>{e(author)} · English · Beginner</span><span>Stops {e(stops)} · {e(notes)}</span>
            <b>Watch on YouTube ↗</b></a>""")
    filters = ''.join(f'<button type="button" data-level="{label}" aria-pressed="{str(i==0).lower()}">{label}</button>'
                      for i, label in enumerate(('All phases', 'Beginner', 'Intermediate', 'Advanced')))
    return f"""
    <div class="tech html-hub">
      <div class="hub-nav"><a href="../../">← Home</a><a href="../">All subjects</a><a href="../../#account">Account &amp; course progress</a></div>
      <p class="runtime-note">If the editor does not start, open this page in a full browser with scripts enabled. Starter code is still available below.</p>
      <nav class="tech-options" aria-label="HTML learning">{nav}</nav>
      <section id="roadmap">
        <a class="secondary" href="../../games/code/#html">Games · Web Fortress Builder</a> <a class="secondary" href="../../games/#signal">Write HTML · Last train to Delhi</a>
        <div class="hub-nav"><h2>Learning path</h2><strong id="review-count" role="status">0 / {total} reviewed</strong></div>
        <progress id="review-bar" aria-label="HTML review progress" max="{total}" value="0"></progress>
        <p>Review marks stay on this device for guests and signed-in learners. They earn no XP or certificate credit.
        The dashboard counts passes in the separate {assessed}-lesson backend course. Sign in to sync assessed progress.</p>
        <div class="levels">{filters}</div>
        <div class="trail">{''.join(steps)}</div>
        <details id="html-interview"><summary>Interview practice</summary>{''.join(interviews)}</details>
      </section>
      <section id="youtube"><h2>Video courses</h2><div class="tech-grid">{''.join(videos)}</div>
        <h3>More from these channels</h3><div class="tech-grid">{sections['youtube']}</div></section>
      <section id="html-projects"><h2>Guided builds</h2><p>Each build has three milestones. Check the structure here, then test the complete page in a browser.</p>
        <div class="tech-grid">{''.join(projects)}</div>
        <details id="html-repos"><summary>Repository guide</summary>Use one folder per project with an index.html file.
        Keep relative paths intact. Commit each milestone with a screenshot and testing notes in the README.</details></section>
      <section id="games"><h2>HTML games</h2><p>Build the fortress with semantic tags or practise forms with a train ticket. Game XP stays on this device.</p>
      <a class="primary" href="../../games/code/#html">Web Fortress Builder</a>
      <a class="secondary" href="../../games/#signal">Last train to Delhi</a></section>
      <section id="documentation"><h2>HTML reference</h2><p>Look up the element, its allowed children and its attributes. Try one change in the lesson editor.</p>
        {sections['documentation']}</section>
      <section id="certificates"><h2>Certificates</h2><p>HTML review and practice are ungraded. Sign in to track assessed backend lessons.
        Pass each lesson with an 80% quiz score or a graded exercise to earn the PyPath course certificate.</p>
        {trust.notice}<a href="../../#verification">Verify a PyPath certificate</a><h3>External options</h3>{sections['certificates']}</section>
      <template id="html-data">{e(json.dumps(track['topics'],ensure_ascii=False))}</template>
      <div class="work glass" id="practice" hidden>
        <a id="return-path" href="#roadmap">← Back to path</a>
        <h2 id="work-title" tabindex="-1"></h2><p id="concept"></p>
        <div id="worked">
          <p id="why"></p><a href="#markup" id="jump-code">Go to editor ↓</a>
          <h3>Follow the example</h3><pre id="sample"></pre>
          <ol id="trace" aria-label="Example walkthrough"></ol>
          <div class="controls"><button id="trace-back">Previous step</button><button id="trace-next">Next step</button></div>
          <p id="trace-status" role="status"></p>
          <h3>Example result</h3><div id="example-result" role="region" aria-label="Worked example result"></div>
          <details><summary>Common mistake</summary><p id="misconception"></p></details>
        </div>
        <ol id="milestones" aria-label="Project milestones"></ol>
        <a id="related-build" hidden></a>
        <h3 id="assignment"></h3><p id="challenge"></p>
        <details id="hint"><summary>Hint 1 · What to look for</summary><p></p>
          <details id="hint-more"><summary>Hint 2 · How to change it</summary><p></p></details></details>
        <div class="workspace">
          <div><label for="markup">HTML editor</label><textarea id="markup" rows="10" maxlength="16000" spellcheck="false"></textarea></div>
          <div><strong>Result</strong><div id="result" role="region" aria-label="HTML result"></div></div>
        </div>
        <p class="limits">Safe preview · Text, structure and basic controls only. Scripts, file loads, navigation and submissions are off. Drafts last until you reload. Use sample data only.</p>
        <div class="controls"><button id="run-html">Run</button><button id="check-html">Check work</button><button id="reset-html">Reset starter</button></div>
        <p id="feedback" role="status"></p>
        <label id="work-review"><input type="checkbox"> Reviewed on this device</label><div id="extension"><h3>Take it further</h3><p></p></div>
        <div class="hub-nav" id="next-links"></div><div id="lesson-report"></div>
      </div>
    </div>"""
