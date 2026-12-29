#!/usr/bin/env python3
"""textos.py <carpeta del juego>: frases visibles que faltan en cada idiomas/xx.json.
Busca los textos de index.html y los literales de los .js que parecen frases; puede sobrar alguno, pero no se le escapa casi nada."""
import json, re, sys, pathlib
d = pathlib.Path(sys.argv[1]); fr = set()
h = (d / 'index.html').read_text(encoding='utf8'); h = re.sub(r'<(script|style|title)\b.*?</\1>', '', h, flags=re.S)
fr |= {t.strip() for t in re.findall(r'>([^<>]+)<', h) if t.strip()} | set(re.findall(r'aria-label="([^"]+)"', h))
for f in d.glob('*.js'):
    for a, b in re.findall(r"""'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)\"""", re.sub(r'(?m)^\s*//.*$', '', f.read_text(encoding='utf8'))):
        s = (a or b).replace('\\n', '\n').replace("\\'", "'")
        if re.match(r'[¿¡A-ZÁÉÍÓÚÑ][^{}()=;<>#]*$', s) and re.search(r'[a-záéíóúñ]', s) and (' ' in s or re.search(r'[.!?…áéíóúñ]', s)): fr.add(s)
mal = 0
for i in sorted((d / 'idiomas').glob('*.json')):
    D = json.loads(i.read_text(encoding='utf8')); pat = [re.compile('^' + '.+?'.join(map(re.escape, k.split('{}'))) + '$', re.S) for k in D if '{}' in k]
    F = sorted(s for s in fr if s not in D and not any(p.match(s) for p in pat)); mal += len(F); print(f'{i.name}: {len(D)} frases, faltan {len(F)}'); [print('   ', repr(s)) for s in F]
sys.exit(bool(mal))
