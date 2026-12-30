#!/usr/bin/env python3
"""Empaqueta las fotos de materiales en datos/texturas.js para que el juego abra tambien con doble clic.
   python3 texturas.py <carpeta assets de la skill> <salida.js>"""
import sys, io, base64, json
from PIL import Image
S, SAL = sys.argv[1:3]
L = {'tablas_c': ('plantilla', 1024, 72), 'tablas_n': ('plantilla', 512, 78), 'tarima_c': ('piezas', 1024, 72), 'tarima_n': ('piezas', 512, 78), 'nogal_c': ('plantilla', 512, 74),
     'piedra_c': ('plantilla', 1024, 72), 'piedra_n': ('plantilla', 512, 78), 'tierra_c': ('plantilla', 1024, 66), 'hierba_c': ('plantilla', 1024, 66), 'corteza_c': ('plantilla', 1024, 70), 'corteza_n': ('plantilla', 512, 74),
     'lino_c': ('piezas', 512, 70), 'lino_n': ('piezas', 512, 70), 'nogal_n': ('plantilla', 512, 74), 'tierra_n': ('plantilla', 512, 74), 'hierba_n': ('plantilla', 512, 74), 'cuero_c': ('piezas', 512, 70), 'cuero_n': ('piezas', 512, 70), 'hojas': ('plantilla', 1024, 74), 'mata': ('piezas', 512, 74)}
o = {}
for n, (d, lado, q) in L.items():
    im = Image.open(f"{S}/{d}/tex/{n}.{'webp' if n in ('hojas', 'mata') else 'jpg'}"); im = im.resize((lado, lado), Image.LANCZOS) if im.width != lado else im
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); o[n] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(); print(n, len(o[n]) // 1024)
open(SAL, 'w').write('// Generado por herramientas/texturas.py. Origen y licencias en LICENCIAS.md\nDERIVA.DATOS.tex = ' + json.dumps(o, indent=0) + ';\n')
