"""Local, editorial topic examples. No third-party embeds."""
import json
from html import escape
import trust

data = json.loads((trust.content / 'visual-guides.json').read_text('utf8'))


def url(key):
    link = 'https://www.youtube.com/watch?v=' + data['videos'][key]
    if link not in trust.verified:
        raise ValueError('Unknown course ' + key)
    return link


def template(slug):
    rows = []
    for topic in data['topics'][slug]:
        if len(topic['steps']) != 3 or not all(topic['steps']):
            raise ValueError(topic['title'])
        rows.append(dict(topic, url=url(topic['key'])))
    return '<template id="visual-data">' + escape(json.dumps(rows), quote=False) + '</template>'


def cards(slug):
    items = []
    for key, title, level, goal, *provider in data['courses'][slug]:
        author = provider[0] if provider else 'freeCodeCamp.org'
        items.append(f"""<a class="tech-link glass course" href="{url(key)}" target="_blank" rel="noopener noreferrer">
        <span class="film" aria-hidden="true">▶ {escape(slug.upper())}</span>
        <strong>{escape(title)}</strong><span>{escape(author)} · English · {level}</span>
        <span>{escape(goal)}</span><b>Watch on YouTube ↗</b></a>""")
    return '<div class="film-grid">' + ''.join(items) + '</div>'
