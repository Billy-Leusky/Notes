"""Widgets, galerie, partage depuis une autre app, ancienne mini-app, Logic."""
from tel import *
from tel import key
import os
flags('--disable-digital-asset-link-verification-for-url='+ORI); prepare(); sdk=int(sh('getprop ro.build.version.sdk')); M='app.setsnotes/app.setsnotes.'
def post(path,data=b'',**q): return http(path,data=data,_t=60,**q)
# 1. galerie
subprocess.run('ffmpeg -v error -y -f lavfi -i testsrc2=s=1280x720:r=30:d=4 -f lavfi -i sine=f=440:r=48000:d=4 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -g 30 -c:a aac -movflags frag_keyframe+empty_moov+default_base_moof frag.mp4',shell=True); t0=int((time.time()-86400*3)*1000); d=open('frag.mp4','rb').read()
r=post('/galerie',d,nom='Culte – Prise 1 – Batterie.mp4',t0=t0,id='abcdef123456'); ok('vidéo copiée dans la galerie',r.get('ok') and r.get('normal'),r); r=post('/galerie',d,nom='Culte – Prise 1 – Batterie.mp4',t0=t0,id='abcdef123456'); ok('jamais deux fois la même',r.get('double'),r)
q=sh('content query --uri content://media/external/video/media --projection _display_name:relative_path:datetaken:duration:width:height:is_pending'); ok('album « Sets & Notes », bonne date et durée','Movies/Sets & Notes/' in q and 'datetaken=%d'%(t0//1000*1000) in q.replace('datetaken=%d'%t0,'datetaken=%d'%(t0//1000*1000)) and re.search(r'duration=4\d\d\d|duration=39\d\d',q),q)
adb('pull','/sdcard/Movies/Sets & Notes/Culte – Prise 1 – Batterie.mp4','g.mp4'); p=probe('g.mp4'); ok('fichier normal (lisible partout)',len(p.get('streams',[]))==2 and abs(float(p['format']['duration'])-4)<.1,p); r=post('/galerie',b'\x1aE\xdf\xa3'+os.urandom(5000),nom='a.webm',type='video/webm'); ok('webm copié tel quel',r.get('ok') and not r.get('normal'),r)
# 2. widgets
go('Reglages'); time.sleep(1.5); shot('reglages')
def add(name):
    x=None
    for _ in range(7):
        x=find('^Ajouter : '+name+'$')
        if x and x.b[3]<size()[1]*.86: break
        swipe()
    if not x: return False
    sh('input tap %d %d'%x.mid()); time.sleep(2); shot('ajout-'+name.split()[0]); y=tap(r'^(Add to home screen|Add automatically|Ajouter à l.écran d.accueil|Ajouter automatiquement|Add)$',8); time.sleep(1.5); return bool(y)
j=lambda n: time.strftime('%Y-%m-%d',time.localtime(time.time()+86400*n)); S={'v':1,'sets':[{'id':'s0','d':j(-2),'n':'Passé','c':[]},{'id':'s2','d':j(9),'n':'Plus tard','c':[]},{'id':'s1','d':j(1),'h':'10:00','n':'Culte du matin','p':'Église centrale','c':[{'t':'Hosanna','k':'E'},{'t':'Oceans (Là où tes pieds)','k':'D'},{'t':'Agnus Dei','k':'A'},{'t':'Que ma bouche chante ta louange','k':'G'},{'t':'Tu es bon','k':'Bb'},{'t':'Je veux chanter un chant d’amour','k':'F#'}]}]}
r=post('/sets',json.dumps(S).encode()); ok('sets reçus pour le widget',r.get('ok')); a=[add('Prochain set'),add('Raccourcis'),add('Enregistrer')]; ok('widgets ajoutés depuis l’app',all(a),a); ok('widgets comptés',wait(lambda: etat().get('widgets')==3,6),etat().get('widgets')); home(); time.sleep(1.5); shot('accueil'); n=ui(); t=' | '.join(texts(n)); ok('widget : le bon set, ses chants',all(x in t for x in ('Culte du matin','Hosanna','Église centrale')) and 'DEMAIN' in t and 'Passé' not in t,t)
S['sets'][2]['n']='Culte de louange'; post('/sets',json.dumps(S).encode()); time.sleep(1.5); ok('widget à jour tout de suite',find('Culte de louange')); sh('cmd uimode night yes'); time.sleep(2.5); shot('accueil-sombre'); sh('cmd uimode night no'); time.sleep(1.5)
x=find('Culte de louange'); x and sh('input tap %d %d'%x.mid()); time.sleep(6); ok('toucher le widget ouvre ce set','chrome' in top(),(top(),js('location.href'))); shot('depuis-widget'); rs=accueil('Enregistrer'); note(rs); rs and sh('input tap %d %d'%rs[0].mid()); ok('widget : ça enregistre',wait(on,8)); time.sleep(2)
rs=[x for x in accueil('Arrêter') if x.desc]; shot('accueil-enregistre'); ok('les trois widgets le montrent',len(rs)==3,rs); rs and sh('input tap %d %d'%rs[-1].mid()); ok('widget : ça arrête',wait(lambda: not on(),8),etat()['rec']); time.sleep(1.5)
# app arrêtée : le widget la réveille
sh('cmd statusbar expand-notifications'); time.sleep(1.2); 
if not tap('^Fermer$',3): tap('Enregistrement gardé|Prêt à enregistrer',3); time.sleep(1); tap('^Fermer$',4)
time.sleep(2); sh('cmd statusbar collapse'); ok('« Fermer » arrête tout','Moteur' not in sh('dumpsys activity services '+APP)); home(); sh('am kill '+APP); time.sleep(1); note('processus',pid()); rs=accueil('Enregistrer'); rs and sh('input tap %d %d'%rs[0].mid()); r=wait(on,8)
if not r: # appui perdu, ou app qui ne part pas ? On regarde, puis on appuie encore une fois
    shot('widget-rien'); note('devant',top(),'appui en',rs and rs[0].b,'traces :',sh("logcat -d -v time | grep -iE 'ActivityTaskManager.*(START|setsnotes|block)|InputDispatcher.*(drop|untrusted|not)|BackgroundActivity' | tail -14",t=30)[-2600:]); rs and sh('input tap %d %d'%rs[0].mid()); r=wait(on,10) and 'au deuxième appui'
ok('app arrêtée : le widget lance quand même',r,(r,journal()[:300])); time.sleep(1); on() and post('/rec',do='stop'); time.sleep(5)
# 3. partage depuis une autre app
[http('/recu',data=b'',id=x['id']) for x in boite()]; subprocess.run('ffmpeg -v error -y -f lavfi -i testsrc=s=640x480 -frames:v 1 photo.jpg; ffmpeg -v error -y -f lavfi -i sine=d=3 -c:a aac chant.m4a; printf "%%PDF-1.4 essai" > partition.pdf',shell=True)
for f in ('photo.jpg','chant.m4a','partition.pdf','frag.mp4'): adb('push',f,'/data/local/tmp/'+f); sh('run-as app.setsnotes.essai sh -c "mkdir -p files; cat /data/local/tmp/%s > files/%s"'%(f,f))
def share(f=None,t=None,x=None): return sh('am start -W -f 0x10008000 -n app.setsnotes.essai/.Envoi'+(" --es f '%s'"%f if f else '')+(" --es t '%s'"%t if t else '')+(" --es x '%s'"%x if x else ''))
share(x='https://youtu.be/dQw4w9WgXcQ',t='text/plain'); l=wait(boite,10) or []; ok('lien partagé reçu',len(l)==1 and l[0]['k']=='partage' and 'youtu.be' in l[0]['txt'],l); time.sleep(3); ok('ouvre Sets & Notes sur le partage','chrome' in top(),js('location.href'))
share('photo.jpg|partition.pdf','*/*'.replace('*/*','application/pdf')); l=wait(lambda: len(boite())==2 and boite(),10) or []; f=l[-1]['f'] if l else []; ok('plusieurs fichiers d’un coup',[x['n'] for x in f]==['photo.jpg','partition.pdf'] and f[0]['type']=='image/jpeg',f); ok('fichier intact',l and http('/boite/%s/0'%l[-1]['id'],raw=True)==open('photo.jpg','rb').read())
P="[...document.querySelectorAll('.sheet.apadd')].map(x=>x.innerText)"; ok('Sets & Notes les propose',wait(lambda: 'photo.jpg' in str(js(P)),20),js(P)); time.sleep(2) # comme en vrai : on ne partage pas la suite avant que l'écran soit revenu
share('frag.mp4','video/mp4'); t1=time.time(); l=wait(lambda: len(boite())==3 and boite(),30) or []; note('copie : %.1f s'%(time.time()-t1)); ok('vidéo partagée',l and l[-1]['f'][0]['s']==len(d),l[-1:] or (boite(),sh("dumpsys activity activities | grep -E 'Hist|Resumed' | head -12; logcat -d -v time -s ActivityTaskManager:* | grep -i setsnotes | tail -14",t=30)[-2500:])); p=wait(lambda: [x for x in js(P) or [] if 'frag.mp4' in x],20); time.sleep(4); ok('Sets & Notes propose le dernier, un seul à la fois, sans perdre les autres',p and len(js(P))==1 and len(boite())==3,(js(P),len(boite()))); shot('partage'); [http('/recu',data=b'',id=x['id']) for x in boite()]; ok('partages effacés une fois pris',not boite() and not [x for x in sh('ls /data/data/%s/files/boite'%APP).split() if x.endswith('.1')],sh('ls /data/data/%s/files/boite'%APP))
n=sh('cmd package query-activities --brief -a android.intent.action.SEND -t image/jpeg'); ok('« Sets & Notes » proposé pour partager',APP+'/.Partage' in n)
# 4. ancienne mini-app encore ouverte
if os.path.exists('ancienne.apk'):
    adb('install','-r','-g','ancienne.apk',t=120); go('Reglages'); time.sleep(1); sh('am force-stop '+APP); sh('am start -W -n app.setsnotes.midi/.MainActivity'); time.sleep(3); go('Reglages'); time.sleep(3); t=' '.join(texts()); shot('ancienne'); ok('ancienne app signalée','Désinstaller' in t,t[:300]); note(journal()[:300]); sh('pm uninstall app.setsnotes.midi'); ok('reprend toute seule quand elle est désinstallée',wait(lambda: etat().get('app'),15),etat())
# 5. raccourcis (appui long) et icônes
note(re.findall(r'ShortcutInfo \{id=(\w+)',sh('dumpsys shortcut '+APP))[:8]); home(); sh('input keyevent ALL_APPS'); time.sleep(1.5); shot('icones'); end('autour')
