# Vérifie les fichiers son et vidéo fabriqués par l'app : mêmes images, même son, même durée, bonne date (ffmpeg fait foi).
import subprocess, sys, json, os, tempfile
cp, KO = sys.argv[1], 0; D = tempfile.mkdtemp()
def ok(n, c, x=''):
    global KO; print(('OK  ' if c else 'KO  ') + n, '' if c else x); KO += not c
def sh(*a): return subprocess.run(a, capture_output=True, text=True)
def ff(*a):
    r = sh('ffmpeg', '-v', 'error', '-y', *a); assert r.returncode == 0, r.stderr
def conv(kind, src, dst, t=1767193200000): r = sh('java', '-cp', cp, 'app.setsnotes.BancMp4', kind, src, dst, str(t)); return r.stdout.strip() or r.stderr
def probe(f): return json.loads(sh('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', f).stdout)
def md5(f, kind): return sh('ffmpeg', '-v', 'error', '-i', f, '-map', '0:' + kind, '-f', 'md5', '-').stdout.strip()
def warn(f): return sh('ffmpeg', '-v', 'warning', '-i', f, '-f', 'null', '-').stderr.strip()
def frames(f, kind): return sh('ffprobe', '-v', 'error', '-select_streams', kind, '-show_entries', 'packet=pts_time,flags,size', '-of', 'csv=p=0', f).stdout.strip().split('\n')
def atoms(f):
    b = open(f, 'rb').read(); o, l = 0, []
    while o + 8 <= len(b):
        n = int.from_bytes(b[o:o+4], 'big'); l.append(b[o+4:o+8].decode()); n = int.from_bytes(b[o+8:o+16], 'big') if n == 1 else n; o += n
    return l
p = lambda n: os.path.join(D, n)
# --- son ---
for ch, rate, sec in ((2, 48000, 7), (1, 48000, 3), (2, 44100, 130)):
    ff('-f', 'lavfi', '-i', f'sine=440:r={rate}:d={sec}', '-ac', str(ch), '-c:a', 'aac', '-b:a', '192k', '-f', 'adts', p('a.aac'))
    d = conv('son', p('a.aac'), p('a.m4a')); i = probe(p('a.m4a')); s = i['streams'][0]
    ok(f'son {ch} canal(aux) {rate} Hz : durée', abs(int(d) / 1000 - sec) < .1 and abs(float(s['duration']) - sec) < .1, (d, s['duration']))
    ok(f'son {ch} canal(aux) {rate} Hz : identique', md5(p('a.aac'), 'a') == md5(p('a.m4a'), 'a') and s['channels'] == ch and s['sample_rate'] == str(rate) and s['profile'] == 'LC', s)
    ok(f'son {ch} canal(aux) {rate} Hz : sans défaut, lisible tout de suite', not warn(p('a.m4a')) and atoms(p('a.m4a')) == ['ftyp', 'moov', 'mdat'], (warn(p('a.m4a')), atoms(p('a.m4a'))))
b = open(p('a.aac'), 'rb').read(); open(p('c.aac'), 'wb').write(b[:len(b) // 2 + 5]); d = conv('son', p('c.aac'), p('c.m4a'))
ok('son coupé net : la première moitié est gardée', 60 < int(d) / 1000 < 70 and not warn(p('c.m4a')), (d, warn(p('c.m4a'))))
open(p('v.aac'), 'wb').write(b''); ok('son vide : 0', conv('son', p('v.aac'), p('v.m4a')) == '0')
# --- vidéo ---
src = ['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=9', '-f', 'lavfi', '-i', 'sine=330:r=48000:d=9']
frag = ['-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-frag_duration', '2000000']
cases = {'h264': ['-c:v', 'libx264', '-preset', 'ultrafast', '-g', '60'], 'h264 avec images B': ['-c:v', 'libx264', '-bf', '3', '-g', '48'], 'vp9 + opus': ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-c:a', 'libopus', '-strict', '-2']}
for n, c in cases.items():
    ff(*src, '-c:a', 'aac', *c, *frag, p('f.mp4')); r = conv('film', p('f.mp4'), p('n.mp4')); a, z = probe(p('f.mp4')), probe(p('n.mp4'))
    ok(n + ' : converti', r == 'true' and atoms(p('n.mp4')) == ['ftyp', 'moov', 'mdat'], (r, atoms(p('f.mp4'))))
    ok(n + ' : images et son identiques', all(md5(p('f.mp4'), k) == md5(p('n.mp4'), k) for k in 'va'))
    ok(n + ' : mêmes horaires, mêmes images clés', all([x.split(',')[1:] for x in frames(p('f.mp4'), k)] == [x.split(',')[1:] for x in frames(p('n.mp4'), k)] and max(abs(float(x.split(',')[0]) - float(y.split(',')[0])) for x, y in zip(frames(p('f.mp4'), k), frames(p('n.mp4'), k))) < .003 for k in 'va'))
    ok(n + ' : durée et date', abs(float(z['format']['duration']) - 9) < .1 and z['format'].get('tags', {}).get('creation_time', '').startswith('2025-12-31T15:00:00'), z['format'])
    ok(n + ' : sans défaut', not warn(p('n.mp4')), warn(p('n.mp4')))
ff(*src, '-c:a', 'aac', '-c:v', 'libx264', '-preset', 'ultrafast', '-g', '60', '-shortest', p('x.mp4')); ok('MP4 déjà normal : laissé tel quel', conv('film', p('x.mp4'), p('n.mp4')) == 'false')
ff('-display_rotation:v:0', '90', '-i', p('x.mp4'), '-c', 'copy', *frag, p('r.mp4')); conv('film', p('r.mp4'), p('n.mp4')); rot = lambda f: [q.get('rotation') for q in probe(f)['streams'][0].get('side_data_list', [])]
ok('vidéo filmée debout : rotation gardée', rot(p('r.mp4')) and rot(p('r.mp4')) == rot(p('n.mp4')), (rot(p('r.mp4')), rot(p('n.mp4'))))
b = open(p('r.mp4'), 'rb').read(); open(p('t.mp4'), 'wb').write(b[:int(len(b) * .6)]); r = conv('film', p('t.mp4'), p('n.mp4')); z = probe(p('n.mp4'))
ok('vidéo coupée net : le début est gardé', r == 'true' and 3 < float(z['format']['duration']) < 8 and not warn(p('n.mp4')), (r, z['format'].get('duration'), warn(p('n.mp4'))))
ff('-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=3', '-c:v', 'libvpx', p('w.webm')); ok('webm : laissé tel quel', conv('film', p('w.webm'), p('n.mp4')) == 'false')
open(p('j.mp4'), 'wb').write(os.urandom(5000)); ok('fichier abîmé : laissé tel quel', conv('film', p('j.mp4'), p('n.mp4')) == 'false')
print('TOUT OK' if not KO else '%d ÉCHEC(S)' % KO); sys.exit(bool(KO))
