"""Membuat versi mandiri (tanpa akun Claude) ke folder docs/ untuk GitHub Pages. Pakai: python3 bangun.py"""
import hashlib, json, pathlib, re, shutil
SINI = pathlib.Path(__file__).resolve().parent; APP = SINI.parent; HASIL = APP.parent / 'docs'
if HASIL.exists():
    assert (HASIL / 'manifest.webmanifest').exists(), 'docs/ berisi hal lain, tidak ditimpa'
    shutil.rmtree(HASIL)
HASIL.mkdir()
for f in ['app.js', 'adegan.js', 'cerita.js']: shutil.copy(APP / f, HASIL / f)
shutil.copytree(APP / 'lib', HASIL / 'lib'); shutil.copytree(SINI / 'huruf', HASIL / 'huruf')
for f in ['huruf.css', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png']: shutil.copy(SINI / f, HASIL / f)
h = (APP / 'index.html').read_text()
def ganti(a, b):
    global h
    h, n = re.subn(a, lambda m: b, h); assert n == 1, (a, n)
ganti(r'<html lang="id">', '<html lang="id" data-mandiri="1">')
ganti(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="Buat video animasi 3D Islami langsung di HP, gratis dan tanpa akun.">')
ganti(r'<link rel="stylesheet" href="https://fonts[^>]*>', '<link rel="stylesheet" href="huruf.css"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="ikon-192.png"><link rel="apple-touch-icon" href="ikon-192.png"><meta name="theme-color" content="#0e6f74">')
ganti(r'<claude-share[^>]*></claude-share>', '')
(HASIL / 'index.html').write_text(h); (HASIL / '.nojekyll').write_text('')
b = sorted(p.relative_to(HASIL).as_posix() for p in HASIL.rglob('*') if p.is_file() and p.suffix != '.txt' and p.name != '.nojekyll')
v = hashlib.sha256(b''.join((HASIL / p).read_bytes() for p in b)).hexdigest()[:10]
(HASIL / 'sw.js').write_text((SINI / 'sw.js').read_text().replace('__VERSI__', v).replace('__BERKAS__', json.dumps(['./'] + b)))
print('docs/ siap, versi', v)
