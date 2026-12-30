"""Le son pour de vrai, de bout en bout : musique et voix, puis 30 s écran éteint, comparé à ce qu'entendent Chrome et la carte son."""
from tel import *
flags('--disable-digital-asset-link-verification-for-url='+ORI,'--use-fake-ui-for-media-stream'); prepare(); note('Android',sh('getprop ro.build.version.sdk'),sh('cat /proc/asound/cards').replace('\n',' | '))
v=essai() or (relance(),time.sleep(1),essai())[2]; temoin()
if ok('le micro simulé donne un son',v,v):
    ok('musique : les deux côtés, à la bonne hauteur',abs(v[0][1]-440)<4 and abs(v[1][1]-660)<4,v)
    r=rec('start',t='Voix',mode='voice'); time.sleep(5); r=rec('stop'); take(r['id']); v=son('son.m4a'); ok('voix : on entend bien',max(x[0] for x in v)>-40,v)
    r=rec('start',t='Écran éteint',mode='music'); time.sleep(2); screen(False); sh('dumpsys battery unplug; dumpsys deviceidle enable; dumpsys deviceidle force-idle'); time.sleep(30); r=rec('stop'); sh('dumpsys deviceidle unforce; dumpsys battery reset'); screen(True); p=take(r['id']); v=son('son.m4a')
    ok('30 s écran éteint : la note est là, à la bonne hauteur',abs(v[0][1]-440)<4 and abs(v[1][1]-660)<4,v); ok('bonne durée',abs(dur(p)-r['d'])<.1 and dur(p)>31,(dur(p),r['d']))
end('son')
