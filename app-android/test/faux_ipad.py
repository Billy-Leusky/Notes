# Faux iPad : ouvre la session comme le fait iPadOS, puis vérifie ce que Logic recevrait.
import socket, struct, subprocess, sys, time, json, http.client
H = '127.0.0.1'; KO = 0
def ok(n, c, x=''):
    global KO; print(('OK  ' if c else 'KO  ') + n, '' if c else x); KO += not c
import tempfile
srv = subprocess.Popen(['java', '-cp', sys.argv[1], 'app.setsnotes.Banc', tempfile.mkdtemp(), sys.argv[2]], stdin=subprocess.PIPE, stdout=subprocess.PIPE); srv.stdout.readline()
assert srv.stdout.readline().strip() == b'pret'
def req(m, p, origin='https://billy-leusky.github.io', host=None):
    c = http.client.HTTPConnection(H, 47816, timeout=4); hd = {'Origin': origin} if origin else {}
    if host: hd['Host'] = host
    c.request(m, p, headers=hd); r = c.getresponse(); t = r.read().decode(); return r.status, (json.loads(t) if t else {}), r.headers
try:
    ok('sans iPad : signal refusé clairement', req('POST', '/envoi?m=rec&id=a0')[1] == {'ok': False, 'n': 0})
    A = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); B = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    for s in (A, B): s.bind((H, 0)); s.settimeout(2)
    me, tok = 0xCAFE1234, 0x01020304
    inv = b'\xff\xffIN' + struct.pack('>III', 2, tok, me) + 'iPad de test'.encode() + b'\0'
    def accept(s, port):
        s.sendto(inv, (H, port)); d = s.recv(500); v, t, ss = struct.unpack('>III', d[4:16]); return d[:4] == b'\xff\xffOK' and v == 2 and t == tok, ss, d[16:]
    o, ss, nm = accept(A, 6604); ok('invitation (commandes) acceptée', o and nm == 'Sets & Notes'.encode() + b'\0', nm)
    ok('pas encore relié à mi-chemin', req('GET', '/etat')[1]['ipad'] == [])
    o, s2, _ = accept(B, 6605); ok('invitation (données) acceptée', o and s2 == ss)
    B.sendto(b'\xff\xffCK' + struct.pack('>IBBHQQQ', me, 0, 0, 0, 777, 0, 0), (H, 6605)); d = B.recv(500)
    sid, cnt, _, _, t1, t2, t3 = struct.unpack('>IBBHQQQ', d[4:36]); ok('horloge synchronisée', d[:4] == b'\xff\xffCK' and len(d) == 36 and cnt == 1 and t1 == 777 and t2 > 0 and sid == ss)
    B.sendto(b'\xff\xffCK' + struct.pack('>IBBHQQQ', me, 2, 0, 0, 777, t2, 900), (H, 6605))
    ok('iPad affiché comme relié', req('GET', '/etat')[1]['ipad'] == ['iPad de test'])
    last = None
    for m, note in (('rec', 95), ('stop', 93), ('play', 94)):
        t = time.time(); r = req('POST', '/envoi?m=%s&id=%s' % (m, m)); d1 = B.recv(500); d2 = B.recv(500)
        v, pt, q, ts, sr = struct.unpack('>BBHII', d1[:12]); q2 = struct.unpack('>H', d2[2:4])[0]
        ok('%s : appui puis relâché (note %d)' % (m, note), v == 0x80 and pt == 0x61 and sr == ss and d1[12:] == bytes([3, 0x90, note, 127]) and d2[12:] == bytes([3, 0x90, note, 0]) and q2 == (q + 1) & 0xffff and r[1] == {'ok': True, 'n': 1}, (d1, d2, r[1]))
        ok('%s : numéros à la suite' % m, last is None or q == (last + 1) & 0xffff); last = q2
        ok('%s : horloge cohérente' % m, 0 <= ((ts - t2) & 0xffffffff) < 100000)
    ok('réception pas encore confirmée', req('GET', '/etat')[1]['recu'] is False)
    A.sendto(b'\xff\xffRS' + struct.pack('>IHH', me, last, 0), (H, 6604)); time.sleep(.1); ok('réception confirmée par l’iPad', req('GET', '/etat')[1]['recu'] is True)
    req('POST', '/envoi?m=rec&id=zz'); B.recv(500); B.recv(500); r = req('POST', '/envoi?m=rec&id=zz')[1]; B.settimeout(.4)
    try: B.recv(500); dup = False
    except socket.timeout: dup = True
    ok('même ordre reçu deux fois : envoyé une seule fois', dup and r.get('double') is True)
    for n, st in (('autre site', req('POST', '/envoi?m=rec', 'https://exemple.com')[0]), ('sans origine', req('POST', '/envoi?m=rec', None)[0]), ('autre nom de machine', req('GET', '/etat', host='exemple.com:47816')[0])): ok(n + ' : refusé', st == 403, st)
    ok('envoi par simple lien (GET) refusé', req('GET', '/envoi?m=rec')[0] == 405); ok('commande inconnue refusée', req('POST', '/envoi?m=xx')[0] == 404)
    s, _, h = req('OPTIONS', '/envoi'); ok('autorisation demandée par Chrome', s == 204 and h['Access-Control-Allow-Private-Network'] == 'true')
    for junk in (b'', b'\xff\xff', b'\xff\xffIN\0', b'\xff\xffCK123', b'\x80\x61' + b'\0' * 40): A.sendto(junk, (H, 6604)); B.sendto(junk, (H, 6605))
    ok('paquets abîmés sans effet', req('GET', '/etat')[1]['ipad'] == ['iPad de test'])
    A.sendto(b'\xff\xffBY' + struct.pack('>III', 2, tok, me), (H, 6604)); time.sleep(.1); ok('déconnexion vue', req('GET', '/etat')[1]['ipad'] == [])
    accept(A, 6604); B.settimeout(2); accept(B, 6605); srv.stdin.write(b'q'); srv.stdin.flush(); A.settimeout(2); ok('fermeture : l’iPad est prévenu', A.recv(500)[:4] == b'\xff\xffBY')
finally: srv.kill()
print('TOUT OK' if not KO else '%d ÉCHEC(S)' % KO); sys.exit(bool(KO))
