"""Fetch public stats only at build time. Do not publish estimates."""
import json,urllib.request,concurrent.futures,datetime,sys
from pathlib import Path
rows=[x.split('|') for x in (Path(__file__).resolve().parents[1]/'content/repositories/repos.txt').read_text('utf8').splitlines()]
def load(repo):
    try:
        headers={'User-Agent':'PyPath-static-builder'}
        req=urllib.request.Request('https://api.github.com/repos/'+repo,headers=headers)
        with urllib.request.urlopen(req,timeout=12) as response:
            data=json.load(response)
        return dict(stars=data['stargazers_count'],forks=data['forks_count'],branch=data['default_branch'],date=datetime.date.today().isoformat())
    except Exception as exc:
        print(repo,exc,file=sys.stderr)
        return None
if __name__=='__main__':
    from learning_stats import refresh
    if '--learning' in sys.argv:
        refresh()
        sys.exit()
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        names=[r[0] for r in rows]
        stats={name:v for name,v in zip(names,pool.map(load,names)) if v}
    previous=json.loads((Path(__file__).resolve().parents[1]/'content/repositories/stats.json').read_text('utf8'))
    (Path(__file__).resolve().parents[1]/'content/repositories/stats.json').write_text(json.dumps({**previous,**stats},indent=2)+'\n',encoding='utf8',newline='\n')
    print(len(stats),'repositories returned data')
