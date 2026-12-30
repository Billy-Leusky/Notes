# L'app sur un PC : enregistrement, boîte, galerie, attente, sécurité. (Le MIDI est vérifié par faux_ipad.py.)
import http.client, json, os, subprocess, sys, tempfile, threading, time, urllib.parse
cp, son, KO = sys.argv[1], sys.argv[2], 0; D = tempfile.mkdtemp(); O = 'https://billy-leusky.github.io'
def ok(n, c, x=''):
    global KO; print(('OK  ' if c else 'KO  ') + n, '' if c else x); KO += not c
def lance():
    p = subprocess.Popen(['java', '-cp', cp, 'app.setsnotes.Banc', D, son], stdin=subprocess.PIPE, stdout=subprocess.PIPE); a = p.stdout.readline().decode().strip(); b = p.stdout.readline().strip(); assert b == b'pret', b; return p, a
def req(_m, _p, body=None, origin=O, k='cle-de-test-pour-les-essais', host=None, raw=False, **q):
    c = http.client.HTTPConnection('127.0.0.1', 47816, timeout=40); h = {'Origin': origin} if origin else {}
    if host: h['Host'] = host
    if hasattr(body, 'fileno'): h['Content-Length'] = str(os.fstat(body.fileno()).st_size)
    if k: q['k'] = k
    c.request(_m, _p + '?' + urllib.parse.urlencode(q), body=body, headers=h); r = c.getresponse(); t = r.read(); return r.status, (t if raw else json.loads(t) if t else {}), r.headers
def probe(f): return json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', f], capture_output=True, text=True).stdout)
P, _ = lance()
try:
    s, e, _ = req('GET', '/etat', k=None); ok('sans code : juste l’état de la liaison', s == 200 and e['v'] == 2 and e['app'] and 'rec' not in e and 'boite' not in e, e)
    ok('sans code : enregistrements, galerie et widgets refusés', all(req(m, p, k=k)[0] == 401 for k in (None, 'faux') for m, p in (('GET', '/boite'), ('GET', '/attente'), ('GET', '/niveau'), ('POST', '/rec'), ('POST', '/galerie'), ('POST', '/sets'), ('POST', '/recu'), ('POST', '/regle'), ('GET', '/sauve'), ('POST', '/sauve'), ('POST', '/son'), ('POST', '/scene'))))
    ok('autre site ou autre machine : refusés', req('GET', '/etat', origin='https://exemple.com')[0] == 403 and req('GET', '/etat', origin=None)[0] == 403 and req('GET', '/etat', host='exemple.com:47816')[0] == 403)
    ok('mauvaise méthode : refusée', req('GET', '/envoi', m='rec')[0] == 405 and req('POST', '/etat')[0] == 405 and req('PUT', '/etat')[0] == 405)
    s, _, h = req('OPTIONS', '/galerie'); ok('autorisation demandée par Chrome', s == 204 and h['Access-Control-Allow-Private-Network'] == 'true' and h['Access-Control-Allow-Origin'] == O)
    # attente : répond quand quelque chose change
    e = req('GET', '/etat')[1]; ok('avec le code : état complet', e['rec']['on'] is False and e['boite'] == 0 and e['micro'] is True, e); out = {}
    def att(): t = time.time(); out['e'] = req('GET', '/attente', vu=e['vu'])[1]; out['t'] = time.time() - t
    th = threading.Thread(target=att); th.start(); time.sleep(.6); r = req('POST', '/rec', do='start', t='Louange à l’Éternel & co', mode='music')[1]; th.join()
    ok('la page est prévenue aussitôt du départ', r['ok'] and .5 < out['t'] < 1.5 and out['e']['rec']['on'] and out['e']['rec']['t'] == 'Louange à l’Éternel & co', out)
    ok('deuxième départ : refusé, le premier continue', req('POST', '/rec', do='start')[1] == {'ok': False, 'why': 'deja', 'id': r['id']})
    c = http.client.HTTPConnection('127.0.0.1', 47816, timeout=5); c.request('GET', '/niveau?k=cle-de-test-pour-les-essais', headers={'Origin': O}); lv = c.getresponse(); t = time.time(); b = lv.read(10); ok('niveau du micro en continu', len(b) == 10 and time.time() - t < 1.2 and len(set(b)) > 5, (b, time.time() - t)); c.close()
    time.sleep(.6); req('POST', '/rec', do='marque'); req('POST', '/rec', do='pause'); m = req('GET', '/etat')[1]['rec']; time.sleep(.5); m2 = req('GET', '/etat')[1]['rec']; ok('pause : le temps s’arrête', m['pause'] and abs(m2['ms'] - m['ms']) < 50, (m, m2)); req('POST', '/rec', do='resume'); time.sleep(.5)
    ok('en cours : pas encore proposé à la page', req('GET', '/boite')[1]['l'] == []); z = req('POST', '/rec', do='stop')[1]; l = req('GET', '/boite')[1]['l']
    ok('arrêt : rangé avec son titre, sa durée et ses repères', z['ok'] and len(l) == 1 and l[0]['id'] == r['id'] and l[0]['t'] == 'Louange à l’Éternel & co' and abs(l[0]['d'] - z['d']) < .01 and l[0]['d'] > 1.5 and len(l[0]['marks']) == 1 and .5 < l[0]['marks'][0]['t'] < l[0]['d'] and 'brut' not in l[0], l)
    s, son1, h = req('GET', '/boite/' + r['id'], raw=True); open(D + '/x.m4a', 'wb').write(son1); i = probe(D + '/x.m4a'); ok('fichier récupéré : un vrai m4a', h['Content-Type'] == 'audio/mp4' and abs(float(i['format']['duration']) - l[0]['d']) < .06 and i['streams'][0]['codec_name'] == 'aac', i['format'])
    req('POST', '/recu', id=r['id']); ok('reçu : plus proposé, mais encore gardé par sécurité', req('GET', '/boite')[1]['l'] == [] and req('GET', '/boite/' + r['id'], raw=True)[1] == son1)
    nom = lambda: (P.stdin.write(b'n'), P.stdin.flush(), time.sleep(.3)); nom(); l = req('GET', '/boite')[1]['l']; ok('renommé après coup : redonné avec son nouveau nom', len(l) == 1 and l[0]['id'] == r['id'] and l[0]['t'] == 'Idée de pont' and l[0]['renom'] and l[0]['pris'], l)
    req('POST', '/recu', id=r['id'], t='Louange à l’Éternel & co'); a = len(req('GET', '/boite')[1]['l']); req('POST', '/recu', id=r['id'], t='Idée de pont'); ok('la page confirme le nom qu’elle a reçu', a == 1 and req('GET', '/boite')[1]['l'] == [], a)
    ok('adresses bricolées : rien', req('GET', '/boite/../sets.json')[0] == 404 and req('GET', '/boite/%2e%2e%2fx')[0] == 404 and req('GET', '/boite/' + r['id'] + '/7')[0] == 404 and req('POST', '/recu', id='../x')[0] == 404)
    # coupure nette pendant un enregistrement
    req('POST', '/rec', do='start', t='Répétition'); time.sleep(1.2); P.stdin.write(b'K'); P.stdin.flush(); P.wait(); P, a = lance(); l = req('GET', '/boite')[1]['l']; ok('app coupée net : enregistrement récupéré au démarrage suivant', a == 'repris 1' and len(l) == 1 and l[0]['t'] == 'Répétition (récupéré)' and l[0]['d'] > .8, (a, l)); req('POST', '/recu', id=l[0]['id'])
    # partage
    P.stdin.write(b'p'); P.stdin.flush(); time.sleep(.3); l = req('GET', '/boite')[1]['l']; ok('texte partagé : proposé', len(l) == 1 and l[0]['k'] == 'partage' and 'youtu.be' in l[0]['txt'], l); req('POST', '/recu', id=l[0]['id']); ok('partage reçu : effacé', req('GET', '/boite')[1]['l'] == [] and not [f for f in os.listdir(D + '/boite') if f.startswith(l[0]['id'])])
    # galerie
    V = D + '/v.mp4'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=30:d=12', '-f', 'lavfi', '-i', 'sine=330:d=12', '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '12M', '-c:a', 'aac', '-movflags', 'frag_keyframe+empty_moov+default_base_moof', V], check=True)
    with open(V, 'rb') as f: r = req('POST', '/galerie', body=f, nom='Prise 1 – Adonaï.mp4', t0=1767193200000)[1]
    i = probe(D + '/galerie/Prise 1 – Adonaï.mp4'); ok('vidéo rangée dans la galerie, en vrai MP4 daté', r['ok'] and r['normal'] and abs(float(i['format']['duration']) - 12) < .1 and i['format']['tags']['creation_time'].startswith('2025-12-31T15'), (r, i['format']))
    ok('aucun reste après la copie', not [x for x in os.listdir(D) if x.endswith('.tmp')], os.listdir(D)); ok('vidéo vide : refusée', req('POST', '/galerie', nom='x.mp4')[1]['ok'] is False)
    c = http.client.HTTPConnection('127.0.0.1', 47816, timeout=5); c.putrequest('POST', '/galerie?k=cle-de-test-pour-les-essais&nom=coupe.mp4'); c.putheader('Origin', O); c.putheader('Content-Length', '5000000'); c.endheaders(); c.send(b'x' * 100000); c.close(); time.sleep(.5); ok('envoi coupé en route : rien dans la galerie', not os.path.exists(D + '/galerie/coupe.mp4') and not [x for x in os.listdir(D) if x.endswith('.tmp')])
    # widgets, réglages
    d = json.dumps({'sets': [{'n': 'Culte été', 'd': '2027-01-03'}]}); ok('liste des sets pour le widget', req('POST', '/sets', body=d.encode())[1]['ok'] and open(D + '/sets.json', encoding='utf-8').read() == d); ok('liste abîmée : refusée', req('POST', '/sets', body=b'{zz')[1]['ok'] is False)
    j = lambda n: time.strftime('%Y-%m-%d', time.localtime(time.time() + 86400 * n)); A = ['aaaaaaaa-%d%d%d%d-4111-8111-111111111111' % (i, i, i, i) for i in range(1, 6)]; c = lambda *l: [{'t': 'x', 'a': x} for x in l]
    S = [{'id': 'v', 'd': j(-1), 'c': c(A[4])}, {'id': 'b', 'd': j(8), 'c': c(A[1], '')}, {'id': 'a', 'd': j(1), 'c': c(A[0], '../../sets.json')}, {'id': 'z', 'd': j(20), 'c': c(A[3])}]; sets = lambda l: req('POST', '/sets', body=json.dumps({'sets': l}).encode())[1].get('manque')
    ok('widget « À travailler » : demande les sons des deux prochains sets', sets(S) == [A[0], A[1]], sets(S)); ok('son reçu', req('POST', '/son', body=son1, id=A[0])[1]['ok'] and open(D + '/travail/' + A[0], 'rb').read() == son1 and sets(S) == [A[1]]); ok('nom bricolé ou son vide : refusé', req('POST', '/son', body=b'x', id='../x')[1]['ok'] is False and req('POST', '/son', id=A[1])[1]['ok'] is False)
    ok('set passé ou retiré : son effacé', sets(S[:2]) == [A[1]] and not os.listdir(D + '/travail'))
    ok('mode culte : allumé puis éteint', req('POST', '/scene', on='1')[1]['calme']['on'] is True and req('POST', '/scene', on='0')[1]['calme']['on'] is False)
    r = req('POST', '/sauve', body=b'{"songs":[]}')[1]; ok('copie de sécurité : données puis sons', r['ok'] and req('POST', '/sauve', body=son1, id=A[2], nom='Hosanna')[1]['ok'] and req('GET', '/sauve')[1]['l'] == [A[2]] and req('GET', '/etat')[1]['sauve'] == r['at'], r)
    ok('Logic coupé puis rallumé', req('POST', '/regle', logic='0')[1]['midi'] is False and req('POST', '/regle', logic='1')[1]['midi'] is True); ok('page inconnue', req('GET', '/zz')[0] == 404 and req('POST', '/zz')[0] == 404)
    # beaucoup de demandes à la fois
    res = []; T = [threading.Thread(target=lambda: res.append(req('GET', '/etat')[0])) for _ in range(20)]; [t.start() for t in T]; [t.join() for t in T]; ok('20 demandes à la fois', res == [200] * 20, res)
    t = time.time(); e = req('GET', '/etat')[1]; P.stdin.write(b'q'); P.stdin.flush(); P.wait(8); ok('arrêt propre', P.returncode == 0)
finally: P.kill()
print('TOUT OK' if not KO else '%d ÉCHEC(S)' % KO); sys.exit(bool(KO))
