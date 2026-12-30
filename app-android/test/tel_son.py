"""Le son pour de vrai, de bout en bout : musique et voix, puis 30 s écran éteint, comparé à ce qu'entend Chrome.
Sans carte son, le téléphone simulé donne au micro une note pure et régulière : la moindre coupure s'entendrait."""
from tel import *
flags('--disable-digital-asset-link-verification-for-url='+ORI,'--use-fake-ui-for-media-stream'); prepare(); note('Android',sh('getprop ro.build.version.sdk'),sh('cat /proc/asound/cards').replace('\n',' | '))
v=essai() or (relance(),time.sleep(1),essai())[2]; c=temoin()
def pareil(v): return bool(c) and all(abs(x[1]-y[1])<1 and x[2]==0 for x,y in zip(v,c))
if ok('le micro simulé donne un son, à Chrome comme à nous',v and c and c[0][0]>-60,(v,c)):
    ok('musique : même note que Chrome, aucune coupure',pareil(v),v)
    r=rec('start',t='Voix',mode='voice'); time.sleep(5); r=rec('stop'); take(r['id']); v=son('son.m4a'); ok('voix : même note, aucune coupure',pareil(v),v)
    r=rec('start',t='Écran éteint',mode='music'); time.sleep(2); screen(False); sh('dumpsys battery unplug; dumpsys deviceidle enable; dumpsys deviceidle force-idle'); note('veille',sh('dumpsys deviceidle get deep')); time.sleep(60); r=rec('stop'); sh('dumpsys deviceidle unforce; dumpsys battery reset'); screen(True); p=take(r['id']); v=son('son.m4a')
    ok('1 min écran éteint, veille profonde : même note, aucune coupure',pareil(v),v); ok('bonne durée',abs(dur(p)-r['d'])<.1 and dur(p)>61,(dur(p),r['d']))
end('son')
