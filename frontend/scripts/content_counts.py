"""Public collection counts, computed in staging after the generators run."""
import json
from pathlib import Path
from collections import Counter

def counts(course, projects, interviews):
    lessons = [x for x in course if x['kind']=='lesson']
    def module(name):
        return json.loads(Path('resources/'+name+'.js').read_text('utf8').strip().removeprefix('export default ').removesuffix(';'))
    tracks = ('Python', 'Backend', 'SQL')
    drills = [r for t in tracks for r in module(t.lower()+'-drills')]
    variations, = {len(r[3]) for r in drills}
    # Base problems have JS tuples. Include generated problem banks in arena order.
    import re
    js = Path('resources/problems.js').read_text('utf8')
    tasks = re.findall(r"^\s*(\w+):\['(Python|Backend)'",js.split('};')[0],re.M)
    tasks += [(x,'SQL') for x in re.findall(r"^\s*\['([\w-]+)',",js.split('export const sql=')[1],re.M)]
    tasks += [(r[0],r[1]) for r in module('bank')[2]]
    for track, rows in zip(tracks,[module('python-basics'),module('backend-basics'),module('sql-reports')['tasks']]):
        tasks.extend((r['id'],track) for r in rows)
    assert len({i for i,t in tasks})==len(tasks)
    by_track=Counter(t for i,t in tasks)
    assert set(by_track)==set(tracks)
    return dict(phases=len(course)-len(lessons), lessons=len(lessons), projects=projects,
                questions=sum(len(r['assessment']['quiz']) for r in lessons),
                patterns=len(drills), variations=variations, drills=len(drills)*variations,
                challenges=len(tasks), tracks=by_track, interviews=interviews)


def render(stats,write):
    labels = {k:str(v) for k,v in stats.items()}
    labels['practice']=f"{stats['patterns']} patterns × {stats['variations']} variations ({stats['drills']:,} generated drills)"
    labels['split']=', '.join(f"{stats['tracks'][t]} {t}" for t in ('Python','SQL','Backend'))
    for file in [*(str(p) for p in Path('technologies').rglob('index.html')), 'index.html','app.js','projects/index.html','resources/practice.html',
                 'resources/challenges.html','resources/interview.html','i18n/en.json','i18n/hinglish.json']:
        text=Path(file).read_text('utf8')
        for k,v in labels.items():
            text=text.replace('@@'+k+'@@',v)
        assert '@@' not in text,file
        write(file,text)
    write('content-counts.json',json.dumps(stats,sort_keys=True))
