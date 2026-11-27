#!/usr/bin/env python3
"""Assemble public/index.html from src/. No dependencies. Run: python3 tools/build.py"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
defs = {}
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.html') or f == 'shell.html':
        continue
    t = open(os.path.join(SRC, f), encoding='utf-8').read()
    tpl = t[t.index('<template>') + 10:t.index('</template>')].strip()
    js = t[t.index('<script>') + 8:t.rindex('</script>')].strip()
    for img in re.findall(r'img/[\w.-]+', tpl):
        assert os.path.exists(os.path.join(ROOT, 'public', img)), f'{f}: missing {img}'
    defs[f[:-5]] = {'tpl': tpl, 'js': js}
shell = open(os.path.join(SRC, 'shell.html'), encoding='utf-8').read()
out = (shell.replace('/*CSS*/', open(os.path.join(SRC, 'styles.css'), encoding='utf-8').read())
            .replace('/*DEFS*/', json.dumps(defs).replace('</', '<\\/'))
            .replace('/*RUNTIME*/', open(os.path.join(SRC, 'runtime.js'), encoding='utf-8').read()))
test = sys.argv[1] if len(sys.argv) > 1 else None
if test:   # local test page: relative paths, optional click script appended
    out = out.replace('<base href="/">', '').replace('<!--TEST-->', open(test, encoding='utf-8').read())
    open(os.path.join(ROOT, 'public', '_test.html'), 'w', encoding='utf-8').write(out)
else:
    open(os.path.join(ROOT, 'public', 'index.html'), 'w', encoding='utf-8').write(out.replace('<!--TEST-->', ''))
import datetime, subprocess
if not test:
    try: rev = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], text=True).strip()
    except Exception: rev = '?'
    open(os.path.join(ROOT, 'public', 'version.txt'), 'w').write('built ' + datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC') + ' on top of commit ' + rev + '\n')
print('built', len(defs), 'components,', len(out) // 1024, 'KB')
