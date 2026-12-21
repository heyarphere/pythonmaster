"""Public reporting and optional owner-supplied editorial metadata."""
from datetime import date
from hashlib import sha256
from html import escape
from pathlib import Path
import json
from urllib.parse import urlencode
from hosting import public_url

content=Path(__file__).resolve().parents[1]/'content'
verified=json.loads((content/'verified-links.json').read_text('utf8'))

def resource(url,label):
    if url not in verified:
        return ''
    return f'<aside class="glass optional"><h3>Optional further learning</h3><a class="inline" target="_blank" rel="noopener noreferrer" href="{escape(url)}">{escape(label)} ↗</a></aside>'

reviews=json.loads((content/'reviews.json').read_text('utf8'))
changes=json.loads((content/'changelog.json').read_text('utf8'))
notice='<p class="fine trust-note">PyPath course assessments are formative and unproctored. Completion is not professional accreditation or a job guarantee. External certificates are issued by their providers, not PyPath.</p>'

def checked(value):
    if date.fromisoformat(value).isoformat()!=value:
        raise ValueError('Use an approved YYYY-MM-DD date')
    return value

def report(kind,title,path,identity=None):
    key=kind+':'+(identity or sha256(title.encode()).hexdigest()[:16])
    summary=f'{title} [{key}]\n{public_url(path)}\n\nWhat seems wrong?\n\nWhat did you expect?'
    url='https://github.com/heyarphere/pythonmaster/issues/new?'+urlencode(dict(title='Content report: '+title,body=summary))
    stamp=f'Last reviewed {checked(reviews[key])} · ' if reviews.get(key) else ''
    return f'<div class="report-note">{stamp}<a class="inline" target="_blank" rel="noopener noreferrer" href="{escape(url)}">Report a mistake ↗ <span>External site. Not issued by PyPath.</span></a> · Public GitHub issue. Omit personal information and private code.<details><summary>Copy report text</summary><pre>{escape(summary)}</pre></details></div>'

def publish(page,write):
    for value in reviews.values():
        if value is not None: checked(value)
    write('verified-links.json',json.dumps(verified))
    write('app.js',Path('app.js').read_text('utf8').replace('/*verifiedDocs*/[]',json.dumps(sorted({r.get('doc_url') for r in json.loads(Path('course.json').read_text('utf8')) if r.get('doc_url') in verified}))))
    module=Path('report.js')
    write(module,module.read_text('utf8').replace('/*reviews*/{}',json.dumps(reviews)).replace('/*origin*/""',json.dumps(public_url(''))))
    if changes:
        body=''.join(f'<article><time>{checked(x["date"])}</time><h2>{escape(x["title"])}</h2><p>{escape(x["summary"])}</p></article>' for x in sorted(changes,key=lambda x:x['date'],reverse=True))
        page('resources/changelog.html','Changelog','Published updates to PyPath.',body)
    for path in ['index.html','profile.html','resources/certificates.html','resources/practice.html',
                 'resources/challenges.html','resources/faq.html',*(str(p) for p in Path('technologies').rglob('index.html'))]:
        html=Path(path).read_text('utf8')
        if path=='index.html':
            html=html.replace('<details id="verification">',notice+'<details id="verification">').replace('<p id="basis">',notice+'<p id="basis">')
            if changes: html=html.replace('</main>','<a class="inline" href="resources/changelog.html">Changelog</a></main>')
        else:
            html=html.replace('</main>',notice+'</main>',1)
        write(path,html)
