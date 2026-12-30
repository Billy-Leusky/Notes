"""Première ouverture, autorisations, Sets & Notes en plein écran, retour au bon endroit sans recharger, fermeture."""
from tel import *
note('Android',sh('getprop ro.build.version.release'),'API',sh('getprop ro.build.version.sdk'),'Chrome',re.findall(r'versionName=(\S+)',sh('dumpsys package com.android.chrome'))[:1]); flags('--disable-digital-asset-link-verification-for-url='+ORI)
prepare(perms=False,seen=False); sdk=int(sh('getprop ro.build.version.sdk'))
go(); time.sleep(3); n=ui(); t=' '.join(texts(n)); ok('première ouverture : page de bienvenue','Bienvenue' in t and 'Micro' in t,t[:300]); shot('bienvenue')
def allow(): return tap('id:(permission_allow_foreground_only_button|permission_allow_button)$',10)
tap('^Autoriser$'); time.sleep(1.5); shot('demande-micro'); allow(); time.sleep(1.5); ok('micro autorisé','granted=true' in re.search(r'RECORD_AUDIO: .*',sh('dumpsys package '+APP))[0])
if sdk>=33: tap('^Autoriser$',pkg=APP); time.sleep(1.5); allow(); time.sleep(1.5); ok('notifications autorisées','POST_NOTIFICATIONS: granted=true' in sh('dumpsys package '+APP))
tap('^Autoriser$',pkg=APP); time.sleep(2); shot('demande-batterie'); tap('id:android:id/button1',8); time.sleep(1.5); ok('batterie autorisée',APP in sh('dumpsys deviceidle whitelist'))
shot('bienvenue-fait'); swipe(); time.sleep(.5); shot('bienvenue-bas'); swipe(); swipe(); shot('bienvenue-fin')
ok('app active derrière',wait(lambda: etat().get('ok'),10),etat()); token(); e=etat(); ok('micro prêt',e.get('micro') and e.get('perm') and e.get('batterie'),e); ok('page inconnue : refusée',http('/etat',k=False).get('vu') is None)
note('volet',re.findall(r'foregroundServiceType=\S+|types=\S+',sh('dumpsys activity services '+APP))[:4])
tap('^Ouvrir Sets & Notes$'); time.sleep(1); p=wait(lambda: [x for x in pages() if '/Notes/' in x['url']],40); ok('Sets & Notes ouvert dans le navigateur',p,[x['url'][:90] for x in pages()]); time.sleep(6); shot('web')
n=ui(); ids={x.id for x in n if x.id}; ok('plein écran, sans barre d’adresse',not any(re.search('toolbar|url_bar|close_button|title_bar',i) for i in ids),[i for i in ids if 'chrome' in i][:12]); note('devant',top())
act=sh('dumpsys activity activities'); ok('dans la même fenêtre que l’app',re.search(r'Task\{[^\n]*A=\d+:'+APP.replace('.',r'\.')+r'[^\n]*\n(?:.*\n){0,40}?.*com\.android\.chrome',act))
note('adresse',js('location.href'),'référent',js('document.referrer'),'plein écran',js("matchMedia('(display-mode: standalone)').matches"))
js('window.__ici=1'); go(data='setsnotes://ouvrir/note'); time.sleep(3); u=js('location.href'); ok('raccourci : la page ouverte réagit, sans se recharger',js('window.__ici')==1,u); ok('une seule page ouverte',len([x for x in pages() if '/Notes/' in x['url']])==1,[x['url'][:80] for x in pages()]); note('devant',top())
home(); go(data='setsnotes://ouvrir/set%3Aabc'); time.sleep(3); ok('depuis l’accueil aussi',js('window.__ici')==1,js('location.href')); ok('page devant','chrome' in top(),top())
home(); go(); time.sleep(2); ok('icône : retrouve la page telle quelle',js('window.__ici')==1 and 'chrome' in top(),top())
v=js("""(async()=>{const c=new AbortController();setTimeout(()=>c.abort(),12000);try{const r=await fetch('http://127.0.0.1:47816/etat',{signal:c.signal});return await r.text()}catch(e){return 'refus '+e}})()""",t=25); note('la page joint l’app ?',v); shot('permission-locale')
if str(v).startswith('refus'):
    x=find('id:positive_button'); note('question de Chrome',bool(x),texts()[:12])
sh('input keyevent BACK'); time.sleep(2); note('après Retour',top()); shot('retour')
go(); time.sleep(4); ok('rouvre après fermeture','chrome' in top(),top())
go('Reglages'); time.sleep(2); shot('reglages'); t=texts(); ok('réglages complets',any('Autorisations' in x for x in t),t[:8]); [swipe() for _ in range(2)]; shot('reglages-2'); [swipe() for _ in range(3)]; shot('reglages-3'); sh('cmd uimode night yes'); time.sleep(2); shot('reglages-sombre'); go(); time.sleep(3); shot('web-sombre'); sh('cmd uimode night no')
# fermeture depuis les apps récentes
home(); tid=re.search(r'Task\{\w+ #(\d+)[^\n]*A=\d+:%s[ }]'%APP.replace('.',r'\.'),sh('dumpsys activity recents')); note('tâche',tid and tid[0]); 
if tid: sh('am stack remove '+tid[1]); time.sleep(2.5); ok('app fermée : tout s’arrête','Moteur' not in sh('dumpsys activity services '+APP),sh('dumpsys activity services '+APP)[:300])
end('ouverture')
