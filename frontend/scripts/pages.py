"""Build only the public static site. Never change the GitHub checkout."""
import hashlib, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from hosting import root, base, public_url

frontend = Path(__file__).resolve().parents[1]
repo = frontend.parent
def put(path,text):
    path.write_text(text,encoding='utf8',newline='\n')

def app_icon(size):
    """Rasterize the two strokes of icon.svg for standalone launchers."""
    import struct
    import zlib
    def chunk(kind, data):
        return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data))
    data=bytearray()
    for row in range(size):
        data.append(0)
        y=(row+.5)*128/size
        for col in range(size):
            x=(col+.5)*128/size
            t=max(0,min(1,((x-28)*30+(29-abs(y-64))*29)/1741))
            if (x-28-30*t)**2+(abs(y-64)-29+29*t)**2<=42.25:
                data.extend((56,189,248))
            elif (x-max(68,min(102,x)))**2+(y-93)**2<=42.25:
                data.extend((16,185,129))
            else:
                data.extend((9,13,22))
    header=struct.pack('>IIBBBBB',size,size,8,2,0,0,0)
    return (bytes.fromhex('89504e470d0a1a0a')+chunk(b'IHDR',header)
            +chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b''))


def stage(dest):
    """Render into an empty directory. Never overwrite the input templates."""
    for size in (192,512):
        (dest/f'icon-{size}.png').write_bytes(app_icon(size))
    src = frontend / 'src'
    for path in src.rglob('*'):
        if path.is_file() and path.suffix in {'.html','.js','.css','.svg','.webmanifest','.json','.jpg','.png'}:
            target = dest / path.relative_to(src)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, target)
    for name in ('course.json','curriculum.json','library.json','planner-library.json'):
        shutil.copyfile(frontend/'content'/name, dest/name)
    for script in ('course.py', 'catalog.py'):
        subprocess.run([sys.executable, str(frontend/'scripts'/script)], cwd=dest, check=True)


def build(dest):
    dest = Path(dest).resolve()
    dest.mkdir(exist_ok=True, parents=True)
    stage(dest)
    config=dest/'config.js'
    js=config.read_text('utf8')
    start,end='// Generated hosting settings','// End hosting settings'
    settings=f'export const PUBLIC_ROOT = {json.dumps(root)};\nexport const CLEAN_URLS = true;'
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
            file.unlink()
            continue
        canonical=public_url(path)
        text=re.sub(r'<(?:link rel="canonical"|meta (?:name|property)="(?:og|twitter):(?:url|image)")[^>]*>','',text)
        meta=f'<link rel="canonical" href="{canonical}">'
        for kind,attr in [('og','property'),('twitter','name')]:
            meta+=f'<meta {attr}="{kind}:url" content="{canonical}"><meta {attr}="{kind}:image" content="{root+image}">'
        text=text.replace('</head>',meta+'</head>')
        # Preserve file links in source. Use clean lesson URLs in deployed HTML.
        text=re.sub(r'(href="(?:\.\./)*lessons/[\w-]+)\.html"',r'\1"',text)
        text=text.replace('href="index.html#','href="./#').replace('href="../index.html#','href="../#')
        # Externalize the planner script so script-src needs no inline exception.
        if path=='PyPath.html':
            match=re.search(r'<script>(.*?)</script>',text,re.S)
            put(dest/'planner.js',match[1])
            text=text[:match.start()]+'<script src="planner.js"></script>'+text[match.end():]
        put(file,text)
    put(dest/'robots.txt','User-agent: *\nAllow: /\nSitemap: '+root+'sitemap.xml\n')
    put(dest/'404.html',f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · PyPath</title><link rel="stylesheet" href="{base}style.css"><main class="wrap band"><h1>Page not found</h1><p>This address may have changed.</p><a class="primary" href="{base}">Return to PyPath</a></main></html>\n')
    api=re.search("SUPABASE_URL = '([^']+)'",js)[1]
    headers=(frontend/'templates/_headers').read_text('utf8').replace('{api}',api).replace('{base}',base)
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
    put(sw,sw.read_text('utf8').replace("prefix+'v18'","prefix+'v18-"+digest.hexdigest()[:16]+"'"))

def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--preview',action='store_true',help='Render file URLs for local browser tests')
    preview = parser.parse_args().preview
    with tempfile.TemporaryDirectory() as tmp:
        if preview:
            stage(Path(tmp))
        else:
            build(tmp)
        out=repo/('.preview' if preview else 'dist')
        if out.is_symlink() or out.resolve().parent!=repo:
            raise ValueError('Unexpected output path')
        if out.exists():
            shutil.rmtree(out)
        shutil.copytree(tmp,out)
    print('Built',out.name)

if __name__ == '__main__':
    main()
