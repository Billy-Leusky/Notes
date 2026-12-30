"""Enregistreur : écran éteint, veille profonde, deux appuis, écran verrouillé, notification, volet rapide, coupure nette."""
from tel import *
from tel import key
flags('--disable-digital-asset-link-verification-for-url='+ORI,'--use-fake-ui-for-media-stream'); prepare(); sdk=int(sh('getprop ro.build.version.sdk')); M='app.setsnotes/app.setsnotes.'
e=etat(); ok('app prête, micro permis',e.get('micro') and not e['rec']['on'],e); note(journal())
def take(id,name='son.m4a'):
    b=http('/boite/%s/0'%id,raw=True,_t=60); open(name,'wb').write(b); return probe(name)
def dur(p): return float(p.get('format',{}).get('duration',0) or 0)
def son(name):
    """Pour chaque côté : niveau (dB), hauteur (Hz) et nombre de coupures. Le micro simulé reçoit 440 Hz à gauche, 660 Hz à droite."""
    import numpy as np
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',name,'-f','f32le','-ac','2','-ar','48000','-'],capture_output=True).stdout,'<f4').reshape(-1,2)[9600:-4800]; r=[]
    for x in a.T:
        lv=20*np.log10(np.sqrt((x**2).mean())+1e-9)
        if lv<-60: r.append((round(float(lv)),0,0)); continue
        hz=np.abs(np.fft.rfft(x*np.hanning(len(x)))).argmax()*48000/len(x); f=min((440,660),key=lambda h: abs(h-hz)); f=f if abs(f-hz)<8 else hz; z=x*np.exp(-2j*np.pi*f*np.arange(len(x))/48000); z=z[:len(z)//960*960].reshape(-1,960).mean(1); r.append((round(float(lv),1),round(float(hz),1),int((np.abs(np.angle(z[1:]*z[:-1].conj()))>.5).sum())))
    return r
def notif():
    """Ouvre le volet et déplie notre notification ; rend ce qui est à l'écran."""
    sh('cmd statusbar expand-notifications'); time.sleep(1.5); n=ui()
    if not find('^(Enregistrer|Pause|Reprendre)$',n):
        i=next((i for i,x in enumerate(n) if x.text=='Sets & Notes'),None); y=None if i is None else next((x for x in n[i:i+6] if x.desc=='Développer'),None)
        if y: sh('input tap %d %d'%y.mid()); time.sleep(1); n=ui()
    return n
# 0. le micro simulé donne-t-il un son ? (selon les versions d'Android, il faut l'aider)
def essai(aide=None):
    r=rec('start',t='Essai du micro'); time.sleep(.6); aide and aide(); time.sleep(3); r=rec('stop'); take(r['id']); http('/recu',data=b'',id=r['id']); v=son('son.m4a'); return v if max(x[0] for x in v)>-60 else (note('micro simulé muet',v) or None)
def relance(): open('/tmp/micro.relance','w').write(str(time.time()))
sonne=None
for nom,aide in (('tel quel',None),('relancé micro ouvert',relance),('micro de l’ordinateur permis',lambda: note(adb('emu','avd','hostmicon'))),('permis et relancé',relance)):
    v=essai(aide)
    if v: sonne=aide or (lambda: None); note('micro simulé :',nom,v); break
def ecoute(): time.sleep(.6); sonne and sonne()
if not sonne: # muet pour nous : l'est-il pour tout le monde ? (Chrome, puis le matériel simulé lui-même)
    r=rec('start',t='Essai du micro',mode='voice'); time.sleep(3); r=rec('stop'); take(r['id']); http('/recu',data=b'',id=r['id']); note('témoin, l’app en mode voix :',son('son.m4a'))
    sh('pm grant com.android.chrome android.permission.RECORD_AUDIO'); go(); wait(lambda: js('document.visibilityState')=='visible',15)
    note('témoin, Chrome (dB) :',js("""(async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),c=new AudioContext();await c.resume();const a=c.createAnalyser(),b=new Float32Array(2048);c.createMediaStreamSource(s).connect(a);let m=0;for(let i=0;i<30;i++){await new Promise(z=>setTimeout(z,100));a.getFloatTimeDomainData(b);m=Math.max(m,Math.sqrt(b.reduce((r,x)=>r+x*x,0)/b.length));}s.getTracks().forEach(t=>t.stop());await c.close();return Math.round(20*Math.log10(m+1e-9))})()""",gesture=True)); home()
    note('matériel :',sh('getprop | grep -iE "audio|virtio|snd"; cat /proc/asound/cards /proc/asound/pcm; which tinycap').replace('\n',' | ')); note('témoin, direct :',sh('tinycap /data/local/tmp/m.wav -D 0 -d 0 -c 2 -r 48000 -b 16 -T 2 2>&1',t=20)); b=adb('exec-out','cat','/data/local/tmp/m.wav',raw=True)
    if len(b)>9000: import array; z=array.array('h',b[44:44+(len(b)-44)//2*2]); note('témoin, direct : crête',max(map(abs,z)),'sur 32767')
# 1. écran éteint, veille profonde, 12 s
r=rec('start',t='Essai écran éteint'); ecoute(); ok('démarre (demandé par la page)',r.get('ok'),r); note(re.findall(r'types=\S+|foregroundServiceType=\S+',sh('dumpsys activity services '+APP))[:3]); time.sleep(3); t0=etat()['rec']['ms']; w0=time.time()
screen(False); sh('dumpsys battery unplug; dumpsys deviceidle enable; dumpsys deviceidle force-idle'); note('veille',sh('dumpsys deviceidle get deep')); time.sleep(6); rec('marque'); time.sleep(5); e=etat(); gap=e['rec']['ms']-t0-(time.time()-w0)*1000; ok('écran éteint et veille profonde : aucun trou',not awake() and -400<gap<1500,'écart %d ms'%gap); ok('micro pas coupé par Android',e['rec']['tu']==False,e['rec'])
r=rec('stop'); sh('dumpsys deviceidle unforce; dumpsys battery reset'); screen(True); ok('rangé',r.get('ok') and len(r['marks'])==1,r); p=take(r['id']); st=(p.get('streams') or [{}])[0]; ok('fichier normal, bonne durée',abs(dur(p)-r['d'])<.1 and st.get('codec_name')=='aac' and st.get('sample_rate')=='48000',p)
v=son('son.m4a'); note('son (dB, Hz, coupures)',v); sonne and ok('bon son, à la bonne hauteur',any(abs(x[1]-h)<4 for x in v for h in (440,660)),v); note('fiche',{k:r.get(k) for k in ('d','s')},[{k:x.get(k) for k in ('ch','micro','mode','mono')} for x in boite() if x['id']==r['id']])
ok('récupéré : ne revient plus, mais reste gardé',http('/recu',data=b'',id=r['id'])['ok'] and not any(x['id']==r['id'] for x in boite()))
# 2. pause
r=rec('start',mode='voice'); time.sleep(2); rec('pause'); a=etat()['rec']['ms']; time.sleep(2); b=etat()['rec']; rec('resume'); time.sleep(1.5); c=etat()['rec']['ms']; r=rec('stop'); ok('pause : le micro s’arrête, puis reprend',b['ms']-a<120 and b['pause'] and 1000<c-a<2400,(a,b['ms'],c)); ok('voix : mono',(take(r['id']).get('streams') or [{}])[0].get('channels')==1); http('/recu',data=b'',id=r['id'])
# 3. deuxième icône (= deux appuis sur le bouton d'alimentation)
home(); s=go('Enregistrer'); ok('deux appuis : ça enregistre',wait(on,8),s); time.sleep(3); shot('enregistrement'); V=views(M+'Enregistrer'); im=[x for x in V if x[0]=='ImageView' and x[5]]; ok('écran d’enregistrement visible',len(im)==3 and 'Enregistrer' in top(),im)
def press(i): v=[x for x in views(M+'Enregistrer') if x[0]=='ImageView' and x[5]][i]; sh('input tap %d %d'%((v[1]+v[3])//2,(v[2]+v[4])//2)); time.sleep(.7)
press(0); press(0); ok('bouton Repère',etat()['rec']['n']==2,etat()['rec']); press(2); ok('bouton Pause',etat()['rec']['pause']); shot('en-pause'); press(2); ok('bouton Reprendre',not etat()['rec']['pause']); time.sleep(1.5)
home(); time.sleep(1); ok('continue sur l’accueil',on()); s=go('Enregistrer'); ok('deux appuis encore : arrêté et gardé',wait(lambda: not on(),8)); time.sleep(.8); shot('garde'); ok('écran « gardé » se referme seul',wait(lambda: 'Enregistrer' not in top(),8),top()); ok('un enregistrement en attente',len(boite())==1,boite())
s=go('Enregistrer'); go('Enregistrer'); time.sleep(2); ok('deux ordres collés : un seul compte',on()); time.sleep(1.5); press(1); ok('bouton Arrêter',wait(lambda: not on(),6))
# 4. téléphone verrouillé
time.sleep(5); [http('/recu',data=b'',id=x['id']) for x in boite()]; sh('locksettings set-pin 1234'); screen(False); time.sleep(1); note('verrouillé',locked()); go('Enregistrer'); ok('verrouillé, écran éteint : ça enregistre',wait(on,8)); ok('l’écran s’allume dessus',awake() and 'Enregistrer' in top(),top()); time.sleep(2); shot('verrouille'); note('toujours verrouillé',locked()); press(0); ok('repère sans déverrouiller',etat()['rec']['n']==1)
screen(False); time.sleep(2); ok('continue verrouillé, écran éteint',on()); screen(True); time.sleep(1); shot('verrouille-rallume'); sh('cmd statusbar expand-notifications'); time.sleep(1.5); shot('verrouille-notification'); sh('cmd statusbar collapse'); go('Enregistrer'); ok('arrêté sans déverrouiller',wait(lambda: not on(),8)); time.sleep(.6); shot('verrouille-garde')
B=[x for x in views(M+'Enregistrer') if x[0]=='Button' and x[5]]; 
if B: b=B[0]; sh('input tap %d %d'%((b[1]+b[3])//2,(b[2]+b[4])//2)); time.sleep(2); shot('verrouille-code'); sh('input text 1234; input keyevent ENTER'); time.sleep(5); ok('ouvrir : demande le code puis ouvre Sets & Notes','chrome' in top(),top()); note(js('location.href'))
sh('locksettings clear --old 1234'); sh('wm dismiss-keyguard'); home()
# 5. notification
n=notif(); shot('volet'); x=find('^Enregistrer$',n)
if ok('bouton dans la notification',x,texts(n)[:20]):
    sh('input tap %d %d'%x.mid()); ok('notification : enregistre sans ouvrir l’app',wait(on,6),journal()[:300]); time.sleep(2); shot('volet-enregistre'); rec('pause'); time.sleep(1.5); n=notif(); shot('volet-pause'); note(texts(n)[:25])
    y=find('^Reprendre$',n); y and sh('input tap %d %d'%y.mid()); time.sleep(1); ok('notification : Reprendre',y and not etat()['rec']['pause']); rec('pause'); time.sleep(1.2); y=find('^Arrêter$',notif()); y and sh('input tap %d %d'%y.mid()); ok('notification : Arrêter',wait(lambda: not on(),6))
sh('cmd statusbar collapse')
# 6. volet rapide
sh('cmd statusbar add-tile '+M+'Tuile'); time.sleep(2); sh('cmd statusbar expand-settings'); time.sleep(1.5); shot('volet-rapide'); sh('cmd statusbar click-tile '+M+'Tuile'); ok('volet rapide : ça enregistre',wait(on,8)); time.sleep(1.5); sh('cmd statusbar expand-settings'); y=wait(lambda: find('^Arrêter',pkg='com.android.systemui'),14); shot('volet-rapide-en-cours'); ok('volet rapide : montre « Arrêter »',y); sh('cmd statusbar click-tile '+M+'Tuile'); ok('volet rapide : arrêté',wait(lambda: not on(),8)); sh('cmd statusbar collapse'); [http('/recu',data=b'',id=x['id']) for x in boite()]
# 7. app fermée pendant un enregistrement : continue ; puis coupure nette
go(); time.sleep(4); r=rec('start',t='Répétition'); time.sleep(1); tid=re.search(r'Task\{\w+ #(\d+)[^\n]*A=\d+:%s[ }]'%APP.replace('.',r'\.'),sh('dumpsys activity recents')); tid and sh('am stack remove '+tid[1]); time.sleep(2); ok('app balayée pendant un enregistrement : il continue',tid and on(),journal()[:200]); time.sleep(3); ms=etat()['rec']['ms']
sh('kill -9 '+pid()); auto=wait(lambda: etat().get('ok'),15); time.sleep(1); l=boite() if auto else []; note('relancée toute seule :',bool(auto),journal()[:300])
if auto: ok('coupure nette : enregistrement récupéré',len(l)==1 and '(récupéré)' in l[0]['t'] and l[0]['d']*1000>ms-600,(ms,l)); l and ok('fichier récupéré lisible',abs(dur(take(l[0]['id']))-l[0]['d'])<.1)
go(); r=wait(lambda: [x for x in js(FICHES) if x['t']=='Répétition (récupéré)'],30); ok('rangé dans Sets & Notes dès l’ouverture',r and r[0]['s']>10000 and r[0]['tel'] and wait(lambda: not boite(),5),(r,js(FICHES),boite())); n=notif(); ok('notification redevenue « Prêt »',find('Prêt à enregistrer',n),texts(n)[:20]); sh('cmd statusbar collapse'); time.sleep(1)
# 8. depuis la page : appui long sur + ; c'est l'app qui enregistre, écran éteint compris, puis la page range
sh('cmd statusbar collapse'); time.sleep(1); ok('rien par-dessus l’accueil',js("document.querySelectorAll('.sheet').length")==0,js("[...document.querySelectorAll('.sheet')].map(x=>x.innerText.slice(0,80))"))
x=wait(lambda: find('^(Nouveau( set| chant)?|Nouvelle note)$',pkg='com.android.chrome'),15); a=len(js(FICHES) or [])
if ok('page devant, bouton +',x,texts()[:12]):
    sh('input swipe %d %d %d %d 900'%(x.mid()*2)); ok('appui long sur + : c’est l’app qui enregistre',wait(on,10),etat()); time.sleep(3); shot('page-enregistre'); screen(False); time.sleep(4); ok('écran éteint : ça continue',on()); screen(True); sh('wm dismiss-keyguard'); time.sleep(2); rec('marque'); time.sleep(1); shot('page-apres')
    js("document.querySelector('#stop').click()",gesture=True); ok('arrêté depuis la page',wait(lambda: not on(),12)); r=wait(lambda: (lambda z: len(z)>a and z)(js(FICHES)),20) or []; r=[x for x in r if x['m']==1 and x['tel']]; ok('rangé avec son repère',r and r[0]['s']>10000 and str(r[0]['ou']).startswith('inbox'),(r,js(FICHES))); shot('page-range')
end('micro')
