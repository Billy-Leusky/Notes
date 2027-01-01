"""Vidéos d'un appareil à l'autre, app fermée et écran éteint : en direct, par Internet, question, envoi. L'autre téléphone et le cloud sont joués par l'ordinateur."""
from tel import *
from tel import key
import hashlib
N='http://127.0.0.1:8799'; U='11111111-2222-3333-4444-555555555555'; CP='/tmp/b:/tmp/json.jar'; JOB='cmd jobscheduler run -f app.setsnotes 41'
def nu(p,d=None,**h): return json.loads(urllib.request.urlopen(urllib.request.Request(N+p,data=None if d is None else json.dumps(d).encode(),headers=h),timeout=20).read() or b'null')
def pose(id,**d): nu('/_fiche?id='+id,{'id':id,'data':{'video':1,'title':'Essai '+id[-1],'prise':3,'cam':'Centre','t0':int(time.time()*1000)-9e6,**d}})
def fiche(id): return nu('/_fiche?id='+id)['data']
def puts(): return nu('/_r2')['stat']['put']
def sha(b): return hashlib.sha256(b).hexdigest()
def autre(dev,ip,cher,*v): p=subprocess.Popen(['java','-cp',CP,'app.setsnotes.UnTel',N,dev,ip,cher,*v],stdout=open('autre.txt','w'),stderr=subprocess.STDOUT); return p
def service(s='Copies'): return 'app.setsnotes/.'+s in sh('dumpsys activity services '+APP)
def ferme():
    """L'app est balayée, son processus arrêté, l'écran éteint."""
    home(); t=re.search(r'Task\{\w+ #(\d+)[^\n]*A=\d+:%s[ }]'%APP.replace('.',r'\.'),sh('dumpsys activity recents')); t and sh('am stack remove '+t[1]); wait(lambda: not service('Moteur'),8); sh('am kill '+APP); wait(lambda: not pid(),6); screen(False); return not service('Moteur')
def galerie(): return sh('content query --uri content://media/external/video/media --projection _display_name:_size:relative_path:is_pending')
def arrivee(id,f,t=60):
    """Vérifie la vidéo rangée par l'app (lue directement dans ses fichiers, sans la réveiller)."""
    d='/data/data/%s/files/boite/'%APP; wait(lambda: 'id' in sh('cat %s%s.json 2>/dev/null'%(d,id)),t,1); return sh('sha256sum %s%s.0'%(d,id)).split(' ')[0]==sha(open(f,'rb').read())
def notes(): return sh('dumpsys notification --noredact | grep -E "android.title=|android.text="')
subprocess.run('ffmpeg -v error -y -f lavfi -i testsrc2=s=1280x720:r=30:d=4 -f lavfi -i sine=f=440:r=48000:d=4 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -g 30 -c:a aac -movflags frag_keyframe+empty_moov+default_base_moof frag.mp4',shell=True)
def film(nom,mo): n=mo<<20; open(nom,'wb').write(open('frag.mp4','rb').read()+(n+8).to_bytes(4,'big')+b'free'+os.urandom(n)); return os.path.abspath(nom)
petit,gros=film('petit.mp4',21),film('gros.mp4',60)
flags(); prepare(); note('accès au cloud :',adb('reverse','tcp:8799','tcp:8799')); r=nu('/f',{'op':'jeton','dev':'tel00001'},authorization='Bearer x'); a=http('/copie',data=b'',do='jeton',j=r['jeton'],nuage=N+'/f'); e=etat().get('copie',{}); ok('jeton accepté',a.get('ok') and e.get('j','').startswith(U+'.tel00001.') and r['jeton'] not in json.dumps(e),(a,e)); note('connexion au forfait ?',e.get('cher'))
ok('réveil régulier programmé, gardé au redémarrage',re.search(r'JOB #\S*/41',sh('dumpsys jobscheduler '+APP)) and 'PERSISTED' in sh('dumpsys jobscheduler '+APP).upper(),sh('dumpsys jobscheduler '+APP)[:900])
# 1. en direct, app fermée, écran éteint
p=autre('pc000001','10.0.2.2','1','video-a1='+gros); pose('video-a1',want={'tel00001':1},wc={'tel00001':0}); wait(lambda: fiche('video-a1').get('xfer'),15); time.sleep(1); ok('app fermée, écran éteint',ferme() and not awake(),pid()); note(sh(JOB)); t=time.time(); vu=wait(service,10,.3)
ok('en direct : vidéo identique, app fermée',arrivee('video-a1',gros),journal()[:600]); note('60 Mo en %.0f s, service visible : %s'%(time.time()-t,bool(vu))); ok('rien n’est passé par le cloud',puts()==0,puts()); ok('demande retirée',wait(lambda: not fiche('video-a1')['want'],10),fiche('video-a1')); ok('dans la galerie, sous son nom','Essai 1 - Prise 3 [Centre].mp4' in galerie(),galerie()); ok('notification « Vidéo arrivée »','Vidéo arrivée' in notes(),notes()); ok('l’app se rendort',wait(lambda: not service(),30)); p.kill()
# 2. par Internet, veille profonde
sh('dumpsys battery unplug; dumpsys deviceidle enable; dumpsys deviceidle force-idle'); pose('video-b2',want={'tel00001':1},wc={'tel00001':0}); p=autre('pc000001','-','0','video-b2='+petit); wait(lambda: fiche('video-b2').get('xfer'),15); sh('am kill '+APP); note('veille',sh('dumpsys deviceidle get deep'),sh(JOB)); ok('par Internet, en veille profonde : identique',arrivee('video-b2',petit),journal()[:600]); ok('cloud vidé',wait(lambda: not [x for x in nu('/_r2')['l'] if 'appareils' not in x],10),nu('/_r2')['l']); sh('dumpsys deviceidle unforce; dumpsys battery reset'); p.kill()
# 3. grosse vidéo sans lien direct : question, puis oui
n0=puts(); pose('video-c3',want={'tel00001':1},wc={'tel00001':-1}); p=autre('pc000001','-','0','video-c3='+gros); wait(lambda: (fiche('video-c3').get('xfer') or {}).get('att'),15); wait(lambda: not service(),20); sh(JOB); ok('la question est posée en notification',wait(lambda: 'Passer par Internet' in notes(),12),notes()); ok('rien envoyé avant la réponse',puts()==n0,puts()); screen(True); sh('wm dismiss-keyguard'); sh('cmd statusbar expand-notifications'); time.sleep(1.5); x=find('^Passer par Internet$')
for _ in range(3): # replier ou déplier : la flèche à la hauteur de la question
    if x: break
    n=ui(); q=find(r'^Passer par Internet \?$',n); f=[z for z in n if z.desc in ('Développer','Expand')]
    if q and f: y=min(f,key=lambda z: abs(z.mid()[1]-q.mid()[1])); sh('input tap %d %d'%y.mid())
    time.sleep(1.5); x=find('^Passer par Internet$')
shot('question'); ok('bouton dans la notification',x,texts()[:25]); x and sh('input tap %d %d'%x.mid()); time.sleep(4); sh('cmd statusbar expand-notifications'); time.sleep(1); shot('avancement'); sh('cmd statusbar collapse'); ok('après le oui : vidéo identique',arrivee('video-c3',gros,90),journal()[:700]); p.kill()
# 4. envoi depuis la galerie, app fermée
r=http('/galerie',data=open(petit,'rb').read(),_t=90,nom='Filmee.mp4',id='video-d4') if wait(lambda: etat().get('ok'),2) else (go('Reglages'),wait(lambda: etat().get('ok'),15),http('/galerie',data=open(petit,'rb').read(),_t=90,nom='Filmee.mp4',id='video-d4'))[2]
home(); adb('pull','/sdcard/Movies/Sets & Notes/Filmee.mp4','filmee.mp4'); pose('video-d4',want={'pc000002':1},wc={'pc000002':0}); ferme(); p=autre('pc000002','-','0'); time.sleep(1.5); note(sh(JOB)); m=wait(lambda: re.search(r'recu video-d4 (\S+)',open('autre.txt').read()),90,1); ok('envoi app fermée : reçue identique',m and sha(open(m[1],'rb').read())==sha(open('filmee.mp4','rb').read()),(r,journal()[:600],fiche('video-d4'))); ok('notification « Vidéo envoyée »',wait(lambda: 'Vidéo envoyée' in notes(),15),notes()); p.kill()
# 4 bis. plusieurs vidéos d'un coup (84 Mo) : le partage du téléphone s'ouvre, sans la limite de Chrome
screen(True); sh('wm dismiss-keyguard'); go('Reglages'); wait(lambda: etat().get('ok'),15); g=http('/copie',data=b'',do='galerie',ids='video-a1,video-d4,video-zz'); ok('sait lesquelles sont dans la galerie',g.get('gal')==['video-a1','video-d4'],g)
home(); sh("am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'setsnotes://envoi?ids=video-a1,video-d4,video-zz'"); c=wait(lambda: re.search(r'chooser|resolver',top(),re.I),12); time.sleep(2); shot('partage'); ok('partage ouvert',c,top()); i=sh('dumpsys activity activities'); ok('plusieurs vidéos ensemble','SEND_MULTIPLE' in i or re.search(r'\b2 (vid|élém|fich|item|file)',' '.join(texts())),texts()[:25]); sh('input keyevent BACK'); home()
# 5. sans l'autorisation « Batterie » : le réveil fait le travail lui-même
wait(lambda: not service(),30); sh('dumpsys deviceidle whitelist -'+APP); pose('video-e5',want={'tel00001':1},wc={'tel00001':0}); p=autre('pc000001','-','0','video-e5='+petit); wait(lambda: (fiche('video-e5').get('xfer') or {}).get('ok'),40); sh('am kill '+APP); sh(JOB); ok('sans l’autorisation « Batterie » : arrive aussi',arrivee('video-e5',petit),journal()[:700]); note(journal()[:400]); p.kill(); sh('dumpsys deviceidle whitelist +'+APP)
# 6. déconnexion
screen(True); sh('wm dismiss-keyguard'); go('Reglages'); wait(lambda: etat().get('ok'),15); l=[x['id'] for x in boite()]; ok('tout attend la page',{'video-a1','video-b2','video-c3','video-e5'}<=set(l),l); http('/copie',data=b'',do='oublie'); ok('déconnecté : plus de jeton ni de réveil',etat()['copie']['j']=='' and not re.search(r'JOB #\S*/41',sh('dumpsys jobscheduler '+APP)))
end('copie')
