"""Build only the public static site. Never change the GitHub checkout."""
import hashlib, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from hosting import root, target, base

repo=Path(__file__).resolve().parents[1]
clean=target=='cloudflare'
def put(path,text):
    path.write_text(text,encoding='utf8',newline='\n')

def url(path):
    return root+(path.removesuffix('.html') if clean else path)

def build(dest):
    dest=Path(dest).resolve()
    dest.mkdir(exist_ok=True,parents=True)
    for folder in ['assets','lessons','projects','repos','resources','i18n']:
        shutil.copytree(repo/folder,dest/folder,dirs_exist_ok=True)
    for pattern in ['*.css','*.js','*.svg','*.webmanifest','*.html','course.json','library.json','planner-library.json','curriculum.json']:
        for file in repo.glob(pattern):
            shutil.copyfile(file,dest/file.name)
    # Generators use paths relative to cwd. Only expose their input data during the build.
    shutil.copytree(repo/'scripts',dest/'scripts',ignore=shutil.ignore_patterns('__pycache__'))
    for script in ['course.py','catalog.py']:
        subprocess.run([sys.executable,str(repo/'scripts'/script)],cwd=dest,check=True)
    shutil.rmtree(dest/'scripts')
    config=dest/'config.js'
    js=config.read_text('utf8')
    start,end='// Generated hosting settings','// End hosting settings'
    settings=f'export const PUBLIC_ROOT = {json.dumps(root)};\nexport const CLEAN_URLS = {json.dumps(clean)};'
    put(config,js.split(start)[0]+start+'\n'+settings+'\n'+end+js.split(end)[1])
    photo='assets/server-studio.jpg'
    digest=hashlib.sha256((dest/photo).read_bytes()).hexdigest()[:16]
    image='assets/versioned/'+digest+'.jpg'
    (dest/image).parent.mkdir(exist_ok=True)
    shutil.copyfile(dest/photo,dest/image)
    redirects=[]
    for file in sorted(dest.rglob('*.html')):
        path=file.relative_to(dest).as_posix()
        text=file.read_text('utf8')
        if path.startswith('learn-'):
            slug=re.search('url=(lessons/[^"]+)',text)[1]
            for alias in (path,path[:-5]):
                redirects.append(f'{base}{alias} {base}{slug[:-5]} 301')
            if clean:
                file.unlink()
                continue
        else:
            canonical=url(path.removesuffix('index.html'))
            text=re.sub(r'<(?:link rel="canonical"|meta (?:name|property)="(?:og|twitter):(?:url|image)")[^>]*>','',text)
            meta=f'<link rel="canonical" href="{canonical}">'
            for kind,attr in [('og','property'),('twitter','name')]:
                meta+=f'<meta {attr}="{kind}:url" content="{canonical}"><meta {attr}="{kind}:image" content="{root+image}">'
            text=text.replace('</head>',meta+'</head>')
        if clean:
            # Preserve file links in source. Use clean lesson URLs in deployed HTML.
            text=re.sub(r'(href="(?:\.\./)?lessons/[\w-]+)\.html"',r'\1"',text)
            text=text.replace('href="index.html#','href="./#').replace('href="../index.html#','href="../#')
        # Externalize the planner script so script-src needs no inline exception.
        if path=='PyPath.html':
            match=re.search(r'<script>(.*?)</script>',text,re.S)
            put(dest/'planner.js',match[1])
            text=text[:match.start()]+'<script src="planner.js"></script>'+text[match.end():]
        put(file,text)
    sitemap=dest/'sitemap.xml'
    if clean:
        put(sitemap,sitemap.read_text('utf8').replace('.html</loc>','</loc>'))
    put(dest/'robots.txt','User-agent: *\nAllow: /\nSitemap: '+root+'sitemap.xml\n')
    put(dest/'404.html',f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · PyPath</title><link rel="stylesheet" href="{base}style.css"><main class="wrap band"><h1>Page not found</h1><p>This address may have changed.</p><a class="primary" href="{base}">Return to PyPath</a></main></html>\n')
    if clean:
        api=re.search("SUPABASE_URL = '([^']+)'",js)[1]
        headers=(repo/'scripts/_headers').read_text('utf8').replace('{api}',api).replace('{base}',base)
        lines=headers.splitlines()
        if len(redirects)>2000 or max(map(len,redirects))>1000 or sum(line.startswith('/') for line in lines)>100 or max(map(len,lines))>2000:
            raise ValueError('Cloudflare Pages rule limit exceeded')
        put(dest/'_headers',headers)
        put(dest/'_redirects','\n'.join(redirects)+'\n')
    # Change worker bytes on each content change, even when the cache list is unchanged.
    digest=hashlib.sha256()
    for file in sorted(dest.rglob('*')):
        if file.is_file():
            digest.update(file.relative_to(dest).as_posix().encode())
            digest.update(file.read_bytes())
    sw=dest/'sw.js'
    put(sw,sw.read_text('utf8').replace("prefix+'v13'","prefix+'v13-"+digest.hexdigest()[:16]+"'"))

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        build(tmp)
        out=repo/'dist'
        if out.is_symlink() or out.resolve().parent!=repo:
            raise ValueError('Unexpected output path')
        if out.exists():
            shutil.rmtree(out)
        shutil.copytree(tmp,out)
    print('Built',root,'in dist')
