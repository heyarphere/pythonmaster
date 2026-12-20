"""Verify public GitHub metadata and reviewed license files before publishing."""
import datetime, hashlib, json, urllib.request
from pathlib import Path
from urllib.parse import quote

entries=json.loads((Path(__file__).resolve().parents[1]/'content/repositories/learning.json').read_text('utf8'))
snapshot=(Path(__file__).resolve().parents[1]/'content/repositories/learning-stats.json')

def check(row,data,fetch):
    name=row['name']
    if data['full_name'].lower()!=name.lower() or data['archived'] or not data['license']:
        raise ValueError('renamed, archived or missing license')
    license_id=data['license']['spdx_id']
    if license_id in (None,'NOASSERTION','OTHER'):
        if not row.get('review'):
            raise ValueError('license needs review')
        file,license_id,digest=row['review']
        if hashlib.sha256(fetch(file)).hexdigest()!=digest:
            raise ValueError('license changed')
    if not fetch(row['path']):
        raise ValueError('missing study path')
    return dict(stars=data['stargazers_count'],forks=data['forks_count'],branch=data['default_branch'],
                language=data['language'] or 'Unclassified',license=license_id,pushed=data['pushed_at'][:10],
                date=datetime.date.today().isoformat())

def refresh():
    def get(url):
        req=urllib.request.Request(url,headers={'User-Agent':'PyPath-static-builder'})
        with urllib.request.urlopen(req,timeout=25) as response:
            return response.read()
    results={}
    failures=[]
    for row in entries:
        name=row['name']
        try:
            data=json.loads(get('https://api.github.com/repos/'+name))
            results[name]=check(row,data,lambda file:get('https://raw.githubusercontent.com/'+name+'/'+data['default_branch']+'/'+quote(file)))
        except Exception as error:
            failures.append(f'{name} - {error}')
    if failures:
        raise SystemExit('Review flagged repos. Previous snapshots retained.\n'+'\n'.join(failures))
    snapshot.write_text(json.dumps(results,indent=2)+'\n',encoding='utf8',newline='\n')
