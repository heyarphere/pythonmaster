"""Shared build settings. Bare generator commands keep the GitHub mirror."""
import json, os, re
from pathlib import Path
from urllib.parse import urlsplit

targets=json.loads((Path(__file__).resolve().parents[1]/'hosting.json').read_text('utf8'))
target=os.getenv('SITE_TARGET','github')
defaults=targets[target]
origin=os.getenv('SITE_ORIGIN',defaults['origin']).rstrip('/')
base='/'+os.getenv('SITE_BASE',defaults['base']).strip('/')
if base!='/': base+='/'
if not re.fullmatch(r'https://[a-zA-Z0-9.-]+(?::\d+)?',origin) or not urlsplit(origin).hostname:
    raise ValueError('Use an HTTPS origin without a path')
if not re.fullmatch(r'/(?:[\w-]+/)*',base):
    raise ValueError('Invalid SITE_BASE')
root=origin+base
