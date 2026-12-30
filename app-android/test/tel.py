"""Outils des essais sur un Android simulé : commandes adb, écran, page web, app."""
import base64, io, json, os, re, subprocess, sys, time, urllib.request, xml.etree.ElementTree as ET
sys.excepthook=lambda t,e,tb: print('KO  essai interrompu :',t.__name__,str(e)[:300],[(x.lineno,x.name) for x in __import__('traceback').extract_tb(tb) if '/test/' in x.filename],'\n--- logcat ---\n'+'\n'.join(l for l in adb('logcat','-d','-v','time').split('\n') if re.search(r'setsnotes|AndroidRuntime|ForegroundService',l))[-5000:],flush=True)
APP='app.setsnotes'; ORI='https://billy-leusky.github.io'; bad=[]; n_ok=0
def adb(*a, t=60, raw=False):
    try: r=subprocess.run(['adb',*a],capture_output=True,timeout=t)
    except subprocess.TimeoutExpired: return b'' if raw else ''
    return r.stdout if raw else (r.stdout+r.stderr).decode(errors='replace').strip()
def sh(c,t=60): return adb('shell',c,t=t)
def ok(name,cond,info=''):
    global n_ok
    if cond: n_ok+=1
    else: bad.append(name)
    print(('OK  ' if cond else 'KO  ')+name,str(info)[:600] if info!='' else '',flush=True); return bool(cond)
def note(*a): print('..  ',*a,flush=True)
def wait(f,t=10,p=.4):
    end=time.time()+t
    while True:
        try: v=f()
        except Exception: v=None
        if v or time.time()>end: return v
        time.sleep(p)
def bords():
    """Couleurs tout en haut et tout en bas de l'écran."""
    from PIL import Image
    try: i=Image.open(io.BytesIO(adb('exec-out','screencap','-p',raw=True))).convert('RGB'); return i.getpixel((i.width//4,12)),i.getpixel((10,i.height-12))
    except Exception as e: return str(e)
def shot(name,w=330):
    from PIL import Image
    b=adb('exec-out','screencap','-p',raw=True)
    try: i=Image.open(io.BytesIO(b)).convert('RGB')
    except Exception as e: note('capture ratée',name,e); return None
    j=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); o=io.BytesIO(); j.save(o,'JPEG',quality=62,optimize=True); s=base64.b64encode(o.getvalue()).decode()
    print('@@IMG',name,flush=True)
    for k in range(0,len(s),900): print('@@',s[k:k+900])
    print('@@FIN',flush=True); return i
# ---------- écran ----------
class Node:
    def __init__(s,e): a=e.attrib; s.text=a.get('text',''); s.desc=a.get('content-desc',''); s.id=a.get('resource-id',''); s.cls=a.get('class',''); s.pkg=a.get('package',''); s.on=a.get('checked')=='true'; s.click=a.get('clickable')=='true'; s.b=[int(x) for x in re.findall(r'-?\d+',a.get('bounds','0 0 0 0'))]
    def mid(s): return (s.b[0]+s.b[2])//2,(s.b[1]+s.b[3])//2
    def __repr__(s): return repr(s.text or s.desc or s.id)
def ui(tries=3):
    for _ in range(tries):
        r=sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml',t=40); x=adb('exec-out','cat','/sdcard/u.xml',raw=True)
        try: return [Node(e) for e in ET.fromstring(x.decode(errors='replace')).iter('node')]
        except ET.ParseError: time.sleep(.6)
    return []
def find(pat,nodes=None,pkg=None):
    ids=pat.startswith('id:'); r=re.compile(pat[3:] if ids else pat,re.I|re.S)
    for x in (ui() if nodes is None else nodes):
        if (r.search(x.id) if ids else r.search(x.text) or r.search(x.desc)) and (not pkg or x.pkg==pkg) and x.b[3]>x.b[1]: return x
def texts(nodes=None): return [x.text or x.desc for x in (ui() if nodes is None else nodes) if x.text or x.desc]
def tap(pat,t=8,scroll=False,pkg=None):
    end=time.time()+t; k=0
    while time.time()<end:
        x=find(pat,pkg=pkg)
        if x: sh('input tap %d %d'%x.mid()); return x
        if scroll: k+=1; swipe(up=k<9)
        time.sleep(.3)
    note('introuvable à l’écran :',pat,[(x.text or x.desc)[:40] for x in ui() if x.text or x.desc][:25]); return None
def size(): m=re.findall(r'(\d+)x(\d+)',sh('wm size')); return int(m[-1][0]),int(m[-1][1])
def swipe(up=True):
    w,h=size(); a,b=(h*.7,h*.35) if up else (h*.35,h*.7); sh('input swipe %d %d %d %d 300'%(w//2,a,w//2,b)); time.sleep(.5)
def views(activity):
    """Positions réelles des vues d'un écran qui bouge sans cesse (uiautomator attend le calme et n'y arrive pas)."""
    s=sh('dumpsys activity '+activity); s=s[s.find('View Hierarchy:'):]; o=[]; st=[]
    for l in s.split('\n')[1:]:
        m=re.match(r'^(\s+)([\w.$]+)\{\w+ (\S+) \S+ (-?\d+),(-?\d+)-(-?\d+),(-?\d+)',l)
        if not m:
            if o: break
            continue
        d=len(m[1]); x0,y0,x1,y1=map(int,m.groups()[3:])
        while st and st[-1][0]>=d: st.pop()
        px,py,vis=(st[-1][1],st[-1][2],st[-1][3]) if st else (0,0,True); vis=vis and m[3][0]=='V'; st.append((d,px+x0,py+y0,vis)); o.append((m[2].split('.')[-1],px+x0,py+y0,px+x1,py+y1,vis))
    return o
def top(): m=re.search(r'(?:topResumedActivity|mResumedActivity|ResumedActivity)[:=]\s*(?:ActivityRecord\{\S+ \S+ )?(\S+)',sh('dumpsys activity activities')); return m[1] if m else ''
def home(): sh('input keyevent HOME'); time.sleep(1)
def accueil(mot):
    """Écran d'accueil, page où se trouvent nos widgets (« Accueil » touché deux fois ramène à la première) ; rend ce qui porte ce nom."""
    home(); w,h=size()
    for _ in range(3):
        r=[x for x in ui() if mot in (x.desc,x.text)]
        if r: return r
        sh('input swipe %d %d %d %d 200'%(w*.85,h*.5,w*.15,h*.5)); time.sleep(1.2)
    return []
def awake(): return 'Awake' in sh('dumpsys power | grep mWakefulness=')
def screen(on): sh('input keyevent '+('WAKEUP' if on else 'SLEEP')); wait(lambda: awake()==on,6); time.sleep(.6)
def locked(): return bool(re.search(r'(mKeyguardShowing|showing|KeyguardShowing)=true',sh('dumpsys window policy; dumpsys activity activities | grep -i KeyguardShowing')))
# ---------- app ----------
key=''
def token():
    global key; m=re.search(r'name="k">([^<]+)<',sh('cat /data/data/%s/shared_prefs/reglages.xml'%APP)); key=m[1] if m else ''; return key
# 7816 chez nous → 47816 dans le téléphone : 47816 peut être pris, au hasard, par une connexion de l'ordinateur
def http(path,data=None,k=True,_t=30,raw=False,**q): # _t : attente maximale ; le reste va dans l'adresse (t = titre)
    if k: q['k']=key
    u='http://127.0.0.1:7816'+path+('?'+'&'.join('%s=%s'%(a,urllib.request.quote(str(b))) for a,b in q.items()) if q else ''); r=urllib.request.Request(u,data=data,headers={'Host':'127.0.0.1:47816','Origin':ORI,'Content-Type':'text/plain'}); b=urllib.request.urlopen(r,timeout=_t).read(); return b if raw else json.loads(b)
def etat():
    try: return http('/etat',_t=8)
    except Exception as e: return {'ok':False,'err':str(e),'rec':{}}
def rec(go,**q): return http('/rec',data=b'',do=go,**q)
def on(): return etat().get('rec',{}).get('on')
def boite(): return http('/boite')['l']
def go(cls='Accueil',data=None): return sh('am start -W '+('-a android.intent.action.VIEW -d "%s" '%data if data else '-a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 ')+'-n %s/.%s'%(APP,cls))
def pid(): return sh('pidof '+APP)
def journal(): m=re.search(r'name="journal">([^<]*)<',sh('cat /data/data/%s/shared_prefs/reglages.xml'%APP)); return m[1] if m else ''
def probe(path):
    r=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration:format_tags=creation_time,com.android.capture.fps:stream=codec_name,channels,sample_rate,width,height','-of','json',path],capture_output=True,text=True)
    try: return json.loads(r.stdout)
    except ValueError: return {'err':r.stderr}
# ---------- page ----------
def pages():
    adb('forward','tcp:9222','localabstract:chrome_devtools_remote')
    try: return [p for p in json.loads(urllib.request.urlopen('http://127.0.0.1:9222/json',timeout=8).read()) if p.get('type')=='page']
    except Exception as e: return []
def js(expr,url='Notes',t=20,gesture=False):
    import websocket
    p=next((p for p in pages() if url in p['url']),None)
    if not p: return None
    w=websocket.create_connection(p['webSocketDebuggerUrl'],timeout=t,suppress_origin=True); w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':expr,'awaitPromise':True,'returnByValue':True,'userGesture':gesture}}))
    while True:
        m=json.loads(w.recv())
        if m.get('id')==1: w.close(); r=m.get('result',{}); return r.get('result',{}).get('value') if 'exceptionDetails' not in r else {'exc':r['exceptionDetails'].get('exception',{}).get('description') or r['exceptionDetails'].get('text')}
def touche(expr,t=10):
    """Vrai appui du doigt sur un élément de la page (expression JS), là où il se trouve à l'écran."""
    r=wait(lambda: js("(()=>{const e=%s;if(!e)return null;const b=e.getBoundingClientRect();return b.width?[(b.x+b.width/2)*devicePixelRatio,(b.y+b.height/2)*devicePixelRatio]:null})()"%expr),t); w=next((x for x in ui() if x.cls.endswith('WebView')),None)
    if not r or not w: note('introuvable dans la page :',expr); return None
    x,y=round(r[0]+w.b[0]),round(r[1]+w.b[1]); sh('input tap %d %d'%(x,y)); return x,y
LNA="(async()=>{for(const name of ['loopback-network','local-network-access'])try{return (await navigator.permissions.query({name})).state}catch(e){}return ''})()"
def relier(photo=False):
    """Chrome récent : la page explique, puis Chrome demande (une seule fois) l'accès aux applis du téléphone."""
    wait(lambda: js('document.readyState')=='complete',30); s=js(LNA)
    if s!='prompt': return s or 'pas demandé'
    x=wait(lambda: find('^Continuer$'),20); photo and shot('relier'); x and sh('input tap %d %d'%x.mid()); time.sleep(2); photo and shot('relier-chrome'); tap('^(Autoriser|Allow)$',10); time.sleep(2); return js(LNA)
FICHES="""(async()=>{const d=await new Promise((o,n)=>{const r=indexedDB.open('notes-app');r.onsuccess=()=>o(r.result);r.onerror=n}),a=n=>new Promise(o=>{const r=d.transaction(n).objectStore(n).getAll();r.onsuccess=()=>o(r.result)}),R=await a('recs'),A=await a('audio');d.close();return R.filter(r=>!r.deleted).map(r=>({t:r.title,ou:r.parentId,tel:!!(r.cap||{}).tel,m:(r.marks||[]).length,s:((A.find(x=>x.id===r.id)||{}).blob||{}).size||0}))})()""" # enregistrements rangés dans la page
# ---------- son ----------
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
        hz=np.abs(np.fft.rfft(x*np.hanning(len(x)))).argmax()*48000/len(x); f=min((440,660),key=lambda h: abs(h-hz)); f=f if abs(f-hz)<15 else hz; z=x*np.exp(-2j*np.pi*f*np.arange(len(x))/48000); z=z[:len(z)//480*480].reshape(-1,480).mean(1)
        d=np.angle(z[1:]*z[:-1].conj()); m=float(np.median(d)); r.append((round(float(lv),1),round(float(f+m*100/2/np.pi),1),int((np.abs(np.angle(np.exp(1j*(d-m))))>.5).sum()))) # hauteur la plus fréquente ; coupure = la note saute d'un coup
    return r
def essai(aide=None):
    r=rec('start',t='Essai du micro'); time.sleep(.6); aide and aide(); time.sleep(3); r=rec('stop'); take(r['id']); http('/recu',data=b'',id=r['id']); v=son('son.m4a'); return v if max(x[0] for x in v)>-60 else (note('micro simulé muet',v) or None)
def temoin():
    """Le même micro simulé, écouté par d'autres que nous : Chrome, puis le matériel en direct."""
    sh('pm grant com.android.chrome android.permission.RECORD_AUDIO'); go(); wait(lambda: js('document.visibilityState')=='visible',15)
    b=js("""(async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:{channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),m=new MediaRecorder(s,{audioBitsPerSecond:256000}),o=[];m.ondataavailable=e=>o.push(e.data);m.start();await new Promise(z=>setTimeout(z,6000));await new Promise(z=>{m.onstop=z;m.stop()});s.getTracks().forEach(t=>t.stop());const b=new Uint8Array(await new Blob(o).arrayBuffer());let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(t)})()""",t=40,gesture=True); home()
    c=None
    if isinstance(b,str): open('chrome.webm','wb').write(base64.b64decode(b)); c=son('chrome.webm'); note('témoin, Chrome :',c)
    else: note('témoin, Chrome : raté',b)
    x=sh('tinycap /data/local/tmp/m.wav -D 0 -d 0 -c 2 -r 48000 -b 16 -T 5 2>&1',t=20); w=adb('exec-out','cat','/data/local/tmp/m.wav',raw=True); open('direct.wav','wb').write(w)
    note('témoin, matériel :',son('direct.wav') if len(w)>99000 else x[-200:]); return c
def relance(): open('/tmp/micro.relance','w').write(str(time.time()))
def tuile():
    """Ce qu'affiche notre bouton du volet rapide (lu dans le système : uiautomator attend le calme et n'y arrive pas pendant un enregistrement)."""
    x=re.findall(r'custom\(app\.setsnotes[^\n]*?[,\[]label=([^,\]]*)[^\n]*?secondaryLabel=([^,\]]*)',sh('dumpsys activity service com.android.systemui/.SystemUIService QSTileHost',t=30)); return ' / '.join(x[-1]) if x else ''
def flags(*more): # Chrome sans écran de bienvenue ; app signée avec la clé d'essai : « site vérifié » simulé, sinon Chrome lit la preuve sur le site
    f='chrome --disable-fre --no-first-run --no-default-browser-check --disable-notifications-permission-prompt '+('' if os.environ.get('VRAIE_CLE') else '--disable-digital-asset-link-verification-for-url='+ORI+' ')+' '.join(more); note('site et app :','vraie clé, vérifiés par Chrome' if os.environ.get('VRAIE_CLE') else 'clé d’essai, vérification simulée'); subprocess.run(['adb','shell',"echo '%s' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line"%f]); sh('am force-stop com.android.chrome')
def prepare(perms=True,seen=True):
    """App neuve, prête à l'emploi."""
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; settings put system screen_off_timeout 600000; settings put secure immersive_mode_confirmations confirmed'); '7816' in adb('forward','tcp:7816','tcp:47816') or note('accès au téléphone :',adb('forward','tcp:7816','tcp:47816'))
    if perms:
        for p in ('RECORD_AUDIO','POST_NOTIFICATIONS'): sh('pm grant %s android.permission.%s'%(APP,p))
        sh('dumpsys deviceidle whitelist +'+APP)
    if seen: go('Reglages'); wait(lambda: etat().get('ok'),15); tap('^Ouvrir Sets',10); time.sleep(2); token(); note('accès de la page à l’app :',relier()); x=wait(lambda: find('^Passer$'),8); x and sh('input tap %d %d'%x.mid()); home() # la visite de bienvenue, une seule fois
def end(title):
    err=[l for l in adb('logcat','-d','-b','crash').split('\n') if 'beginning of' not in l]; crash=[l for l in err if APP in l]
    if crash: note('PLANTAGES'); print('\n'.join(err[:60]))
    ok('aucun plantage de l’app',not crash)
    if bad: print('--- journal de l’app ---\n'+journal()); print('--- logcat ---\n'+'\n'.join(l for l in adb('logcat','-d','-v','time').split('\n') if re.search(r'setsnotes|AndroidRuntime|ForegroundService|TWA|OriginVerif|DigitalAsset',l))[-9000:])
    print(('\nTOUT OK' if not bad else '\nÉCHECS : '+' | '.join(bad)),'—',title,n_ok,'vérifications'); sys.exit(1 if bad else 0)
