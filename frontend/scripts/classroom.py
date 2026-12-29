"""Build the public visual syllabus from the same sources as the six hubs."""
import json
from pathlib import Path
import visual_guides
from roadmap import phases, rows, ordered, path

CONTENT = Path(__file__).resolve().parents[1] / 'content'


def build(write):
    snippets = json.loads((CONTENT/'studio-examples.json').read_text('utf8'))
    course = {x['slug']: x for x in rows if x.get('slug')}
    for slug, guides in visual_guides.data['topics'].items():
        cards = []

        def add(title, level, phase, code, task, target, concept=''):
            guide = guides[len(cards)]
            if title != guide['title'] or not code.strip():
                raise ValueError((slug, title, guide['title']))
            cards.append(dict(title=title, level=level, phase=phase, code=code,
                              task=task, target=target, steps=guide['steps'], concept=concept))

        def lesson(row):
            add(row['title'], level, phase, row['starter_code'], row['practice'],
                '../'+path(row), row['body'].split('\n')[0][:450])

        hub = '../technologies/'+slug+'/'
        if slug == 'backend':
            for group in phases:
                level, phase = group['level'], group['title']
                for row in ordered(x for x in rows if x.get('parent_id') == group['id']):
                    lesson(row)
        elif slug in ('python','sql'):
            groups = (CONTENT/(slug+'-path.txt')).read_text('utf8').strip().lstrip('#').split('\n#')
            for group in groups:
                head, *items = group.splitlines()
                level, phase = head.split('|')[:2]
                for line in items:
                    if '|' not in line:
                        lesson(course[line])
                    else:
                        title, concept, code, task = line.split('|')
                        add(title,level,phase,code.replace(r'\\n','␤').replace(r'\n','\n').replace('␤',r'\n'),
                            task,hub+'#roadmap',concept)
        else:
            track = json.loads((CONTENT/'technologies'/(slug+'.json')).read_text('utf8'))
            for i, group in enumerate(track['topics'],1):
                level = 'Beginner' if i<=3 else 'Intermediate' if i<=6 else 'Advanced'
                phase = group['stage']
                for j,row in enumerate(group['steps'],1):
                    anchor = ('' if slug=='html' else slug+'-')+f'lesson-{i}-{j}'
                    example = row['example'] if slug=='html' else snippets[slug][len(cards)]
                    add(row['title'],level,phase,example,row['goal'],hub+'#'+anchor,row.get('concept',''))
        assert len(cards)==len(guides)
        write('classroom/'+slug+'.json',json.dumps(cards,ensure_ascii=False))
