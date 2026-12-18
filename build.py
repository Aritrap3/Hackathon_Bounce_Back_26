#!/usr/bin/env python3
"""Builds dist/index.html: the CSS and all the scripts, in order, inside one file."""
import glob, os, re, sys
root = os.path.dirname(os.path.abspath(__file__))
tpl = open(os.path.join(root, 'src', 'index.template.html'), encoding='utf-8').read()
css = open(os.path.join(root, 'src', 'css', 'style.css'), encoding='utf-8').read()
files = sorted(glob.glob(os.path.join(root, 'src', 'js', '*.js')))
js = '\n'.join('/* ===== %s ===== */\n%s' % (os.path.basename(f), open(f, encoding='utf-8').read()) for f in files)
if '</script' in js.lower():
    sys.exit('A script contains a closing script tag, which would break the page.')
if '/*{{CSS}}*/' not in tpl or '/*{{JS}}*/' not in tpl:
    sys.exit('Template placeholders are missing.')
out = tpl.replace('/*{{CSS}}*/', css).replace('/*{{JS}}*/', js)
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
dst = os.path.join(root, 'dist', 'index.html')
open(dst, 'w', encoding='utf-8').write(out)
print('built', dst, '-', len(out) // 1024, 'KB from', len(files), 'scripts')
