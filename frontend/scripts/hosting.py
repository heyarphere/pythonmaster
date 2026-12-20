"""Cloudflare Pages deploys at the root. Keep the production origin configurable."""
import json, os, re
from pathlib import Path
from urllib.parse import urlsplit

defaults=json.loads((Path(__file__).resolve().parents[2]/'hosting.json').read_text('utf8'))
if os.getenv('SITE_TARGET','cloudflare') != 'cloudflare':
    raise ValueError('Only Cloudflare Pages is supported')
origin=os.getenv('SITE_ORIGIN',defaults['origin']).rstrip('/')
base='/'+os.getenv('SITE_BASE',defaults['base']).strip('/')
if not re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::\d+)?',origin) or not urlsplit(origin).hostname:
    raise ValueError('Use an HTTPS origin without a path')
if base != '/':
    raise ValueError('Cloudflare Pages requires SITE_BASE=/')
root=origin+base

def public_url(path):
    if path == 'index.html' or path.endswith('/index.html'):
        path=path.removesuffix('index.html')
    return root+path.removesuffix('.html')
