"""Le son pour de vrai, de bout en bout : musique et voix, puis 30 s écran éteint, comparé à ce qu'entend Chrome.
Sans carte son, le téléphone simulé donne au micro une note pure et régulière : la moindre coupure s'entendrait."""
from tel import *
flags('--disable-digital-asset-link-verification-for-url='+ORI,'--use-fake-ui-for-media-stream'); prepare(); note('Android',sh('getprop ro.build.version.sdk'),sh('cat /proc/asound/cards').replace('\n',' | '))
v=E=essai() or (relance(),time.sleep(1),essai())[2]; c=temoin()
def pareil(v): return bool(c) and all(abs(x[1]-y[1])<1 and x[2]==0 for x,y in zip(v,c))
if ok('le micro simulé donne un son, à Chrome comme à nous',v and c and c[0][0]>-60,(v,c)):
    ok('musique : même note que Chrome, aucune coupure',pareil(v),v)
    r=rec('start',t='Voix',mode='voice'); time.sleep(5); r=rec('stop'); take(r['id']); v=son('son.m4a'); ok('voix : même note, aucune coupure',pareil(v),v)
    r=rec('start',t='Écran éteint',mode='music'); time.sleep(2); screen(False); sh('dumpsys battery unplug; dumpsys deviceidle enable; dumpsys deviceidle force-idle'); note('veille',sh('dumpsys deviceidle get deep')); time.sleep(60); r=rec('stop'); sh('dumpsys deviceidle unforce; dumpsys battery reset'); screen(True); p=take(r['id']); v=son('son.m4a')
    ok('1 min écran éteint, veille profonde : même note, aucune coupure',pareil(v),v); ok('bonne durée',abs(dur(p)-r['d'])<.1 and dur(p)>61,(dur(p),r['d']))
    # une autre app, devant, prend le micro (comme un appel) : on le dit, et le son reprend tout seul
    sh('pm grant app.setsnotes.essai android.permission.RECORD_AUDIO'); pris=lambda s: sh('am start -n app.setsnotes.essai/.Micro --ei s %d'%s); tu=lambda: etat()['rec']['tu']
    r=rec('start',t='Micro partagé',mode='music'); time.sleep(4); pris(8); ok('micro pris par une autre app : on le dit',wait(tu,6),etat()['rec']); m=etat()['rec']['ms']; time.sleep(3); e=etat()['rec']; ok('le compteur attend',e['tu'] and e['ms']==m,(m,e)); shot('micro-pris')
    ok('le micro revient : ça reprend tout seul',wait(lambda: not tu(),12),etat()['rec']); time.sleep(4); r=rec('stop'); p=take(r['id']); v=son('son.m4a'); ok('gardé : le son d’avant et d’après, sans trou de silence',all(abs(x[0]-y[0])<1 and abs(x[1]-y[1])<1 and x[2]<8 for x,y in zip(v,E)) and 7<dur(p)<13,(v,dur(p),r['d']))
    n=len(boite()); pris(12); time.sleep(3); t=time.time(); r=rec('start',t='Trop tard'); ok('micro déjà pris au départ : pas de faux départ',not r['ok'] and r.get('why')=='micro' and not etat()['rec']['on'] and len(boite())==n,(r,round(time.time()-t,1),len(boite())-n)); wait(lambda: 'essai' not in top(),14); time.sleep(1); r=rec('start',t='Après'); ok('micro rendu : ça démarre',r['ok'],r); time.sleep(1); rec('stop')
end('son')
