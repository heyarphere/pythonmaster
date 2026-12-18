"""Generate static navigation before publishing Pages."""
import html, json, re
from pathlib import Path
esc = html.escape
rows = json.loads(Path('course.json').read_text('utf8'))
def ordered(items):
    return sorted(items,key=lambda x:x['position'])
phases = ordered(x for x in rows if x['kind']=='phase')
def path(row):
    return 'lessons/'+row['slug']+'.html'
def roadmap():
    blocks=[]
    for phase in phases:
        children=ordered(x for x in rows if x.get('parent_id')==phase['id'])
        links=''.join(f'<a class="lesson-row" href="{path(x)}"><span>{esc(x["title"])}</span><small>Open →</small></a>\n' for x in children)
        blocks.append(f"""<details class="phase" data-id="{phase['id']}"><summary><span class="phase-num">{phase['position']:02}</span><span><strong>{esc(phase['title'])}</strong><small>{esc(phase['level'])} · {len(children)} lessons</small></span></summary>
<div class="phase-content"><p>{esc(phase['body'])}</p><p>{esc(phase['project'])}</p><div class="lessons">{links}</div></div></details>""")
    p=Path('index.html')
    before,rest=p.read_text('utf8').split('<!-- phases -->')
    after=rest.split('<!-- /phases -->')[1]
    p.write_text(before+'<!-- phases -->\n'+'\n'.join(blocks)+'\n<!-- /phases -->'+after,encoding='utf8',newline='\n')
if __name__=='__main__':roadmap()
