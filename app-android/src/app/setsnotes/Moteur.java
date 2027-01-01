package app.setsnotes;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.net.*;
import android.net.nsd.*;
import android.net.wifi.WifiManager;
import android.os.*;
import android.service.quicksettings.TileService;
import java.io.*;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/**
 * Le cœur de l'app, actif tant qu'on s'en sert : enregistre écran éteint, garde la liaison avec Logic (iPad), range les vidéos
 * dans la galerie et répond à la page Sets & Notes. S'arrête tout seul après 3 h sans rien faire, ou quand on ferme l'app.
 */
public class Moteur extends Service implements Pont.Tel, RtpMidi.Listener {
  static volatile Moteur me; static volatile String error = "";
  private static final int NOTE = 1, INFO = 2; private static final long IDLE = 3 * 3600_000L;
  Pont pont; Boite boite; private volatile Enregistreur enr; private volatile JSONObject fiche; volatile String lastSaved = ""; volatile long lastMs; private volatile boolean front, micOk, toFile; private long bornAt;
  private NsdManager nsd; private NsdManager.RegistrationListener reg; private PowerManager.WakeLock wakeRec, wakeMidi; private WifiManager.WifiLock wifi; private WifiManager.MulticastLock multi; private ConnectivityManager cm; private ConnectivityManager.NetworkCallback net;
  private final Handler main = new Handler(Looper.getMainLooper()); private final ExecutorService work = Executors.newSingleThreadExecutor(); private String shown = "";

  /** Démarre l'app en arrière-plan (depuis un écran visible : c'est ce qui donne le droit au micro). */
  static void go(Context c, String action) { try { c.startForegroundService(new Intent(c, Moteur.class).setAction(action)); } catch (RuntimeException e) { error = "Android n'a pas permis de démarrer."; Reg.log(c, "démarrage refusé : " + e); } }
  @Override public IBinder onBind(Intent i) { return null; }

  @Override public void onCreate() {
    super.onCreate(); me = this; Calme.set(this, false); /* arrêtée net en mode scène : la page le redemandera */ bornAt = System.currentTimeMillis(); error = ""; channels(); boite = Reg.box(this); pont = new Pont(Reg.key(this), boite, this, this);
    PowerManager pm = getSystemService(PowerManager.class); wakeRec = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "setsnotes:micro"); wakeMidi = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "setsnotes:midi"); wakeRec.setReferenceCounted(false); wakeMidi.setReferenceCounted(false);
    WifiManager wm = getApplicationContext().getSystemService(WifiManager.class); wifi = wm.createWifiLock(Build.VERSION.SDK_INT >= 34 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "setsnotes:midi"); wifi.setReferenceCounted(false); multi = wm.createMulticastLock("setsnotes:midi"); multi.setReferenceCounted(false);
    cm = getSystemService(ConnectivityManager.class);
    net = new ConnectivityManager.NetworkCallback() { @Override public void onAvailable(Network n) { vpn(); } @Override public void onLost(Network n) { vpn(); } @Override public void onCapabilitiesChanged(Network n, NetworkCapabilities c) { vpn(); } };
    cm.registerNetworkCallback(new NetworkRequest.Builder().removeCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN).build(), net);
    work.execute(() -> open(0));
    main.postDelayed(this::idle, 60_000); tile(); Copies.veille(this);
  }

  @Override public int onStartCommand(Intent i, int flags, int id) {
    String a = i == null || i.getAction() == null ? "" : i.getAction(); bornAt = System.currentTimeMillis();
    if (!front || !a.startsWith("note.")) front(); // les boutons de la notification ne changent rien aux droits déjà donnés
    if (!front) { stopSelf(); return START_NOT_STICKY; }
    boolean note = a.startsWith("note."); if (note) a = a.substring(5);
    switch (a) {
      case "bascule": case "start": case "stop": case "marque": ask(a); break;
      case "pause": ask(enr != null && enr.paused() ? "resume" : "pause"); break;
      case "fermer": work.execute(() -> { if (enr != null) quiet("stop"); main.post(this::quit); }); break;
      default:
    }
    if (!note) work.execute(this::mend); // après l'ordre : un enregistrement demandé n'attend jamais
    return START_STICKY;
  }
  /** Enregistrement coupé net (téléphone éteint, app tuée, plus de place) : on le récupère. */
  private synchronized void mend() { JSONObject o = fiche; int n = boite.tidy(o == null ? "" : o.optString("id"), System.currentTimeMillis()); if (n > 0) { info("Enregistrement récupéré", "Il avait été interrompu : ce qui était enregistré est gardé, dans Sets & Notes."); pont.moved(); } }
  private void front() {
    if (front && micOk && enr != null) return; // enregistrement en cours : le micro est déjà accordé, on n'y touche surtout pas
    int wanted = ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE; boolean mic = Reg.mic(this) && Build.VERSION.SDK_INT >= 30;
    try { startForeground(NOTE, note(), mic ? wanted | ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : wanted); front = true; micOk = Reg.mic(this); return; }
    catch (RuntimeException e) { Reg.log(this, "micro indisponible en arrière-plan : " + e.getClass().getSimpleName()); micOk = false; }
    try { startForeground(NOTE, note(), wanted); front = true; } catch (RuntimeException e) { error = "Android n'a pas permis de rester actif."; Reg.log(this, "arrière-plan refusé : " + e.getClass().getSimpleName()); }
  }
  private void open(int n) { // l'ancienne mini-app peut encore tenir la place quelques secondes
    if (me != this) return;
    try { pont.start(); error = ""; Reg.log(this, "prête"); pont.midi(!Reg.get(this, "logic", "1").equals("0"), "Sets & Notes"); main.post(() -> { announce(); changed(); }); }
    catch (IOException e) { error = Reg.installed(this, "app.setsnotes.midi") ? "L'ancienne mini-app « Sets & Notes MIDI » est ouverte : ferme-la ou désinstalle-la." : "Impossible de démarrer : " + e.getMessage(); if (n == 0) { Reg.log(this, error); changed(); } main.postDelayed(() -> { if (me == this) work.execute(() -> open(n + 1)); }, 3000); }
  }
  /** Fermeture de l'app dans la liste des apps récentes : on s'arrête, sauf si un enregistrement est en cours. */
  @Override public void onTaskRemoved(Intent root) { if (root != null && root.getComponent() != null && root.getComponent().getClassName().endsWith("Accueil")) Calme.set(this, false); if (enr == null && root != null && root.getComponent() != null && root.getComponent().getClassName().endsWith("Accueil")) quit(); }
  private void idle() {
    if (me != this) return; long t = System.currentTimeMillis(); if (!pont.peers().isEmpty() || enr != null) bornAt = t; locks();
    if (t - Math.max(pont.web, bornAt) > IDLE) { Reg.log(this, "arrêt : plus utilisée"); quit(); return; } main.postDelayed(this::idle, 60_000);
  }
  private void quit() { front = false; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); }

  @Override public void onDestroy() {
    me = null; Calme.set(this, false); main.removeCallbacksAndMessages(null); unannounce(); try { cm.unregisterNetworkCallback(net); } catch (RuntimeException e) { /* déjà retiré */ }
    Pont p = pont; new Thread(() -> { if (enr != null) quiet("stop"); p.stop(); work.shutdown(); for (PowerManager.WakeLock w : new PowerManager.WakeLock[] {wakeRec, wakeMidi}) if (w.isHeld()) w.release(); if (wifi.isHeld()) wifi.release(); if (multi.isHeld()) multi.release(); }).start(); // réseau et fichiers : jamais sur le fil de l'écran
    Widgets.recording(this, false, 0, false); tile(); super.onDestroy();
  }

  // ---------- Enregistrement ----------
  boolean recording() { return enr != null; }
  boolean paused() { Enregistreur e = enr; return e != null && e.paused(); }
  boolean muted() { Enregistreur e = enr; return e != null && e.muted; }
  long ms() { Enregistreur e = enr; return e == null ? 0 : e.ms(); }
  String title() { JSONObject o = fiche; return o == null ? "" : o.optString("t"); }
  String mic() { Enregistreur e = enr; return e == null ? "" : e.mic; }
  Enregistreur recorder() { return enr; }
  float[] markTimes() { JSONObject o = fiche; JSONArray m = o == null ? null : o.optJSONArray("marks"); float[] r = new float[m == null ? 0 : m.length()]; for (int i = 0; i < r.length; i++) r[i] = (float) m.optJSONObject(i).optDouble("t"); return r; }
  int marks() { JSONObject o = fiche; JSONArray m = o == null ? null : o.optJSONArray("marks"); return m == null ? 0 : m.length(); }
  @Override public int niveau() { Enregistreur e = enr; return e == null ? -1 : e.level(); }
  volatile String fail = ""; // dernier départ raté : « perm », « ouvre », « place », « micro »

  /** Ordre venu d'un bouton du téléphone (notification, widget, volet rapide, deux appuis). */
  void ask(String go) { work.execute(() -> quiet(go)); }
  private void quiet(String go) { try { rec(go, Collections.emptyMap()); } catch (Exception e) { Reg.log(this, go + " : " + e); } }
  private static JSONObject r(boolean ok, String why) throws JSONException { JSONObject o = new JSONObject().put("ok", ok); return why == null ? o : o.put("why", why); }

  @Override public synchronized JSONObject rec(String go, Map<String, String> q) throws Exception {
    if (go.equals("bascule")) go = enr == null ? "start" : "stop";
    if (go.equals("start")) return start(q);
    Enregistreur e = enr; JSONObject o = fiche; if (e == null || o == null) return r(false, "arret");
    switch (go) {
      case "pause": case "resume": e.pause(go.equals("pause")); buzz(go.equals("pause") ? 2 : 1); locks(); state(); return r(true, null);
      case "marque": { JSONArray m = o.getJSONArray("marks"); m.put(new JSONObject().put("t", Math.round(e.ms() / 100.0) / 10.0).put("l", "Repère " + (m.length() + 1))); boite.put(o); buzz(1); state(); return r(true, null).put("n", m.length()); }
      case "titre": o.put("t", q.getOrDefault("t", o.optString("t"))); boite.put(o); state(); return r(true, null);
      case "stop": return stop("");
      default: return r(false, "inconnu");
    }
  }
  private JSONObject start(Map<String, String> q) throws Exception {
    if (enr != null) return r(false, "deja").put("id", fiche.optString("id"));
    fail = !Reg.mic(this) ? "perm" : !micOk ? "ouvre" : getFilesDir().getUsableSpace() < 150L << 20 ? "place" : ""; if (!fail.isEmpty()) { state(); return r(false, fail); }
    boolean music = !(q.containsKey("mode") ? q.get("mode") : Reg.get(this, "mode", "music")).equals("voice"); String id = Boite.id(), t = q.get("t"); Date d = new Date();
    if (t == null || t.trim().isEmpty()) t = "Enregistrement sauvage – " + new SimpleDateFormat("d MMM", Locale.FRANCE).format(d) + " " + new SimpleDateFormat("HH:mm", Locale.FRANCE).format(d); // même nom que dans Sets & Notes
    JSONObject o = new JSONObject().put("id", id).put("k", "son").put("t", t).put("at", d.getTime()).put("brut", true).put("mode", music ? "musique" : "voix").put("par", q.containsKey("t") ? "page" : "telephone").put("marks", new JSONArray()); boite.put(o);
    final CountDownLatch sure = new CountDownLatch(1); final Enregistreur[] it = {null}; final boolean[] good = {false};
    Enregistreur e = it[0] = new Enregistreur(this, boite.raw(id), music, !Reg.get(this, "ext", "1").equals("0"), new Enregistreur.Suivi() {
      @Override public void ready() { good[0] = true; sure.countDown(); }
      @Override public void mute(boolean on) { Reg.log(Moteur.this, on ? "micro pris par une autre app" : "micro rendu"); if (on) buzz(2); state(); }
      @Override public void ended(String why) { sure.countDown(); main.post(() -> work.execute(() -> { synchronized (Moteur.this) { if (enr == it[0]) try { stop(why); } catch (Exception x) { Reg.log(Moteur.this, "fin : " + x); } } })); }
    });
    Lecteur.hush(); if (!wakeRec.isHeld()) wakeRec.acquire(24 * 3600_000L);
    e.start(); sure.await(4, TimeUnit.SECONDS);
    if (!good[0]) { e.end(); boite.drop(id); fail = "micro"; Reg.log(this, "micro : " + e.why); locks(); state(); return r(false, "micro").put("detail", e.why); }
    fiche = o; enr = e; lastSaved = ""; locks(); state(); buzz(3); return r(true, null).put("id", id).put("t", t).put("micro", e.mic).put("ch", e.channels);
  }
  private JSONObject stop(String why) throws Exception {
    Enregistreur e = enr; JSONObject o = fiche; e.end(); if (e.kept() >= 0) o.put("mono", e.kept() == 0 ? "gauche" : "droite"); o.put("ch", e.channels).put("micro", e.mic);
    boolean ok; try { ok = boite.finish(o, false); } catch (IOException x) { ok = false; Reg.log(this, "rangement : " + x); } // le son brut reste là : nouvel essai au prochain démarrage
    boolean later = !ok && boite.raw(o.getString("id")).length() >= 4000; if (!ok && !later) boite.drop(o.getString("id"));
    lastMs = e.ms(); lastSaved = ok ? o.getString("id") : ""; toFile = ok; enr = null; fiche = null; locks(); buzz(4); state();
    if (!why.isEmpty() || later) info(why.equals("place") || later ? "Enregistrement arrêté : téléphone plein" : "Enregistrement arrêté : micro coupé", ok ? "Les " + Reg.time(lastMs) + " déjà enregistrées sont gardées." : later ? "Le son est gardé. Libère de la place, puis rouvre Sets & Notes : il s'y rangera." : "Rien n'a pu être gardé.");
    return r(ok, ok ? null : later ? "tard" : "vide").put("id", o.optString("id")).put("d", o.optDouble("d", 0)).put("s", o.optLong("s")).put("t", o.optString("t")).put("marks", o.opt("marks"));
  }
  /** Ce qu'on sent dans la poche : 1 court (repère, reprise), 2 courts (pause), 1 franc (ça enregistre), 1 long (gardé). */
  private void buzz(int k) {
    VibrationEffect v = k == 1 ? VibrationEffect.createOneShot(35, 160) : k == 2 ? VibrationEffect.createWaveform(new long[] {0, 40, 90, 40}, new int[] {0, 170, 0, 170}, -1) : k == 3 ? VibrationEffect.createOneShot(130, 255) : VibrationEffect.createWaveform(new long[] {0, 60, 80, 260}, new int[] {0, 200, 0, 220}, -1);
    try { Vibrator b = getSystemService(Vibrator.class); if (Build.VERSION.SDK_INT >= 33) b.vibrate(v, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM)); else b.vibrate(v, new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build()); } catch (RuntimeException e) { /* pas de vibreur */ }
  }
  /** Met à jour la notification, les widgets, le volet rapide et la page. */
  private void state() { pont.moved(); main.post(() -> { shown = ""; refresh(); Enregistreur e = enr; Widgets.recording(this, e != null, e == null ? 0 : e.ms(), e != null && (e.paused() || e.muted)); tile(); }); }
  private void tile() { main.removeCallbacks(tileNow); tileNow.run(); main.postDelayed(tileNow, 1500); } // une 2e fois : le volet peut être en train de se refermer
  private final Runnable tileNow = () -> { Tuile.refresh(); try { TileService.requestListeningState(this, new ComponentName(this, Tuile.class)); } catch (RuntimeException x) { /* bouton pas ajouté */ } };

  // ---------- Demandes de la page ----------
  @Override public void etat(JSONObject o) throws JSONException {
    Enregistreur e = enr; JSONObject f = fiche; o.put("rec", new JSONObject().put("on", e != null).put("pause", e != null && e.paused()).put("tu", e != null && e.muted).put("ms", e == null ? 0 : e.ms()).put("id", f == null ? "" : f.optString("id")).put("t", f == null ? "" : f.optString("t")).put("n", marks()));
    o.put("micro", micOk && Reg.mic(this)).put("perm", Reg.mic(this)).put("batterie", getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName())).put("ancienne", Reg.installed(this, "app.setsnotes.midi")).put("ver", Reg.version(this)).put("sdk", Build.VERSION.SDK_INT).put("widgets", Widgets.count(this)).put("gal", true).put("calme", new JSONObject().put("acces", Calme.may(this)).put("on", Calme.on(this))).put("sauve", Sauve.at(this)).put("erreur", error); Copies.etat(this, o);
  }
  @Override public File temp() { return getExternalCacheDir() != null ? getExternalCacheDir() : getCacheDir(); }
  @Override public JSONObject galerie(File f, Map<String, String> q) throws Exception { return Galerie.save(this, f, q); }
  @Override public JSONObject copie(Map<String, String> q) throws Exception { return Copies.page(this, q); }
  @Override public void scene(boolean on) { Calme.set(this, on); changed(); }
  @Override public JSONObject sauves() throws Exception { return Sauve.list(this); }
  @Override public JSONObject sauve(File f, Map<String, String> q) throws Exception { return q.containsKey("id") ? Sauve.sound(this, f, q) : Sauve.data(this, f); }
  @Override public boolean son(File f, String id) throws Exception { boolean ok = Travail.put(Lecteur.dir(this), f, id); Widgets.work(this); return ok; }
  @Override public JSONArray sets(String json) throws Exception { JSONObject o = new JSONObject(json); try (FileOutputStream w = new FileOutputStream(new File(getFilesDir(), "sets.json"))) { w.write(o.toString().getBytes("UTF-8")); } JSONArray no = Travail.sync(Lecteur.dir(this), o, Widgets.today()); Widgets.sets(this); Widgets.work(this); return no; }
  @Override public void regle(Map<String, String> q) {
    if (q.containsKey("mode")) Reg.set(this, "mode", "voice".equals(q.get("mode")) ? "voice" : "music");
    if (q.containsKey("logic") && !q.get("logic").equals(Reg.get(this, "logic", "1"))) logic("1".equals(q.get("logic")));
  }

  // ---------- Logic Pro (iPad) ----------
  boolean logic() { return !Reg.get(this, "logic", "1").equals("0"); }
  void logic(boolean on) { Reg.set(this, "logic", on ? "1" : "0"); work.execute(() -> { if (!pont.midi(on, "Sets & Notes")) Reg.log(this, "liaison MIDI occupée"); main.post(() -> { if (on) announce(); else unannounce(); changed(); pont.moved(); }); }); }
  /** Se fait voir sur le Wi-Fi : c'est ainsi que l'iPad trouve « Sets & Notes » dans sa liste. */
  private void announce() {
    if (me != this || reg != null || pont.rtp == null) return; nsd = getSystemService(NsdManager.class); NsdServiceInfo s = new NsdServiceInfo(); s.setServiceName("Sets & Notes"); s.setServiceType("_apple-midi._udp"); s.setPort(Pont.MIDI);
    reg = new NsdManager.RegistrationListener() {
      @Override public void onServiceRegistered(NsdServiceInfo i) { } @Override public void onServiceUnregistered(NsdServiceInfo i) { } @Override public void onUnregistrationFailed(NsdServiceInfo i, int e) { }
      @Override public void onRegistrationFailed(NsdServiceInfo i, int e) { reg = null; Reg.log(Moteur.this, "invisible sur le Wi-Fi (" + e + ")"); }
    };
    multi.acquire(); try { nsd.registerService(s, NsdManager.PROTOCOL_DNS_SD, reg); } catch (RuntimeException e) { reg = null; }
  }
  private void unannounce() { NsdManager.RegistrationListener r = reg; reg = null; if (r != null) try { nsd.unregisterService(r); } catch (RuntimeException e) { /* déjà retiré */ } if (multi.isHeld()) multi.release(); }
  @SuppressWarnings("deprecation") private void vpn() { boolean v = false; for (Network n : cm.getAllNetworks()) { NetworkCapabilities c = cm.getNetworkCapabilities(n); if (c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) v = true; } if (pont.vpn != v) { pont.vpn = v; pont.moved(); changed(); } }
  /** Le téléphone n'est gardé éveillé que quand c'est utile : enregistrement, ou iPad relié. */
  private void locks() {
    boolean m = !pont.peers().isEmpty(); if (m) { if (!wakeMidi.isHeld()) wakeMidi.acquire(12 * 3600_000L); if (!wifi.isHeld()) wifi.acquire(); } else { if (wakeMidi.isHeld()) wakeMidi.release(); if (wifi.isHeld()) wifi.release(); }
    if (enr != null) { if (!wakeRec.isHeld()) wakeRec.acquire(24 * 3600_000L); } else if (wakeRec.isHeld()) wakeRec.release();
  }
  String link() { List<String> n = pont.peers(); return pont.rtp == null ? "" : n.isEmpty() ? "En attente de l'iPad" : "Relié : " + android.text.TextUtils.join(", ", n); }
  @Override public void changed() { main.post(() -> { if (me == this) { locks(); refresh(); } }); }

  // ---------- Notifications ----------
  private void channels() {
    NotificationManager nm = getSystemService(NotificationManager.class); NotificationChannel a = new NotificationChannel("pret", "App prête", NotificationManager.IMPORTANCE_LOW), b = new NotificationChannel("rec", "Enregistrement en cours", NotificationManager.IMPORTANCE_DEFAULT), c = new NotificationChannel("info", "Informations", NotificationManager.IMPORTANCE_DEFAULT);
    a.setDescription("Le bouton « Enregistrer » toujours à portée."); a.setShowBadge(false); b.setDescription("Durée, pause, repère et arrêt."); b.setSound(null, null); b.enableVibration(false); b.setShowBadge(false); b.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC); a.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC); nm.createNotificationChannels(Arrays.asList(a, b, c));
  }
  private PendingIntent tap(String a, int n) { return PendingIntent.getService(this, n, new Intent(this, Moteur.class).setAction("note." + a), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  private Notification.Action act(int ico, String t, PendingIntent p) { return new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this, ico), t, p).build(); }
  private Notification note() {
    Enregistreur e = enr; boolean on = e != null, wait = on && (e.paused() || e.muted); Notification.Builder b = new Notification.Builder(this, on ? "rec" : "pret").setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC).setLocalOnly(true).setShowWhen(false);
    if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
    if (on) {
      int n = marks(); b.setSmallIcon(R.drawable.ic_rec).setColor(Color.rgb(200, 55, 45)).setContentTitle(e.muted ? "Micro pris par une autre app" : e.paused() ? "En pause · " + Reg.time(e.ms()) : "Enregistrement en cours").setContentText(title() + (n > 0 ? " · " + n + " repère" + (n > 1 ? "s" : "") : "")).setContentIntent(Enregistrer.open(this, "voir"))
        .addAction(act(e.paused() ? R.drawable.ic_play : R.drawable.ic_pause, e.paused() ? "Reprendre" : "Pause", tap("pause", 11))).addAction(act(R.drawable.ic_repere, "Repère", tap("marque", 12))).addAction(act(R.drawable.ic_stop, "Arrêter", tap("stop", 13)));
      if (!wait) b.setUsesChronometer(true).setShowWhen(true).setWhen(System.currentTimeMillis() - e.ms());
      Bundle x = new Bundle(); x.putBoolean("android.requestPromotedOngoing", true); b.addExtras(x); // Android 16 et plus : durée visible en haut de l'écran
    } else {
      String l = link(); b.setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.or)).setContentTitle(!toFile ? "Prêt à enregistrer" : "Enregistrement gardé (" + Reg.time(lastMs) + ")").setContentText(!error.isEmpty() ? error : Calme.on(this) ? "Mode scène : appels et notifications silencieux" : l.startsWith("Relié") ? "Logic · " + l : !toFile ? "Même écran éteint" : "Il t'attend dans Sets & Notes").setContentIntent(Accueil.open(this, toFile ? "sauvages" : ""))
        .addAction(act(R.drawable.ic_rec, "Enregistrer", micOk ? tap("start", 14) : Enregistrer.open(this, "bascule"))).addAction(act(R.drawable.ic_stop, "Fermer", tap("fermer", 15)));
    }
    return b.build();
  }
  private void refresh() {
    if (me != this || !front) return; if (toFile) { JSONObject o = boite.get(lastSaved); toFile = o != null && o.optLong("pris") == 0; } // rangé dans Sets & Notes : la notification redevient « Prêt »
    Enregistreur e = enr; String s = (e == null ? "-" : e.paused() + "" + e.muted) + marks() + link() + error + lastSaved + toFile + micOk + Calme.on(this); if (s.equals(shown)) return; shown = s; getSystemService(NotificationManager.class).notify(NOTE, note());
  }
  private void info(String t, String s) { Reg.log(this, t); getSystemService(NotificationManager.class).notify(INFO, new Notification.Builder(this, "info").setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.or)).setContentTitle(t).setContentText(s).setStyle(new Notification.BigTextStyle().bigText(s)).setAutoCancel(true).setContentIntent(Accueil.open(this, "sauvages")).build()); }
}
