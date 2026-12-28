"""Bundle only the public arcade for review, without a server or external navigation."""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "src" / "games"

def digest(text):
    return base64.b64encode(hashlib.sha256(text.encode()).digest()).decode()

def build(out):
    html=(ROOT/'index.html').read_text(encoding='utf8')
    css=(ROOT/'arcade.css').read_text(encoding='utf8')
    scripts=re.findall(r'<script defer src="([a-z-]+\.js)"></script>',html)
    assert len(scripts)==10
    html=html.replace('<script type="module" src="arcade-tutor.js"></script>','')
    html=html.replace('<link rel="stylesheet" href="ticket-lab.css">','')
    css+='\n'+(ROOT/'ticket-lab.css').read_text(encoding='utf8')
    js='\n'.join((ROOT/name).read_text(encoding='utf8') for name in scripts)
    assert '</script' not in js.lower()
    html=re.sub(r'<script defer src="[a-z-]+\.js"></script>', '',html)
    html=html.replace('<html lang="en">','<html lang="en" data-offline>')
    html=html.replace('href="../technologies/">← Learning hubs','href="#menu">← All games')
    html=html.replace('href="index.html" id="choose"','href="#menu" id="choose"')
    html=html.replace('href="?play=','href="#')
    html=html.replace('<a id="project">','<a id="project" hidden>')
    html=html.replace('The HTML workshop previews','Offline edition · Cloud AI unavailable. The HTML workshop previews')
    html=html.replace('The subject lessons remain available from Learning hubs.', 'Use the companion reading guide if scripts are blocked.')
    css+='\n'+(ROOT/'night-train.css').read_text(encoding='utf8')
    html=html.replace('<link rel="stylesheet" href="night-train.css">','')
    html=html.replace('<link rel="stylesheet" href="arcade.css">','<style>'+css+'</style>')
    html=html.replace('</body>','<script>'+js+'</script></body>')
    policy=f"default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; style-src 'sha256-{digest(css)}'; script-src 'sha256-{digest(js)}'"
    html=html.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">',1)
    assert not re.search(r'https?://|\burl\(|@import|fetch\(|location.reload|<a [^>]*href="(?!#)',html,re.I)
    out.write_bytes(html.encode())
    md=['# PyPath · Practice cards','Try each question before reading its answer. All 28 challenges are simulations.']
    for file in scripts[1:7]:
        obj=json.loads((ROOT/file).read_text(encoding='utf8').split(' = ',1)[1].strip().rstrip(';'))
        md.append('## '+obj['name'])
        for n,r in enumerate(obj['rounds'],1):
            md.extend([f"### {n}. {r['topic']}",r['goal'],'\x60\x60\x60text\n'+r['example']+'\n\x60\x60\x60'])
            options=list(enumerate(r['choices']))
            shift=n%len(options)
            options=options[shift:]+options[:shift]
            md.append('\n'.join(f"- {chr(65+i)}. \x60{option[0]}\x60" for i,(_,option) in enumerate(options)))
            md.append('**Follow the steps**  '+' → '.join(r['trace']))
            for i,(idx,(_,reason)) in enumerate(options):
                md.append(f"**{chr(65+i)}{' · Correct' if idx==r['correct'] else ''}**  {reason}")
        md.append('**Build next**  '+obj['project'])
    out.with_suffix('.md').write_text('\n\n'.join(md)+'\n',encoding='utf8',newline='\n')

if __name__=='__main__':
    build(Path(sys.argv[1]))
