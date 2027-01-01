package app.setsnotes;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.database.Cursor;
import android.graphics.drawable.Icon;
import android.net.*;
import android.net.wifi.WifiManager;
import android.os.*;
import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.util.*;
import org.json.*;

/**
 * Vidéos qui passent d'un appareil à l'autre, app fermée et écran éteint compris. Le transfert lui-même est dans Transfert ;
 * ici : la galerie, le Wi-Fi, les notifications, et le petit réveil régulier qui regarde si une vidéo est demandée.
 */
public class Copies extends Service implements Transfert.Hote {
  static final String NUAGE = "https://hblqrpppbtljrncpjrsy.supabase.co/functions/v1/video-relay"; private static final int NOTE = 4, JOB = 41;
  private static volatile Copies svc; private static Transfert t; private static Copies hote; private static Runnable apres; private static PowerManager.WakeLock wake; private static WifiManager.WifiLock wifi;

  // ---------- Un seul transfert à la fois pour toute l'app ----------
  /** Le moteur de transfert ; « hote » est un Copies sans écran, attaché à l'app, qui vit même quand le service n'a pas pu démarrer. */
  static synchronized Transfert t(Context c) {
    if (t == null) { Context a = c.getApplicationContext(); hote = new Copies(); hote.attachBaseContext(a); hote.dir().mkdirs(); canaux(a); wake = a.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "setsnotes:copie"); wake.setReferenceCounted(false); wifi = a.getSystemService(WifiManager.class).createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "setsnotes:copie"); wifi.setReferenceCounted(false); t = new Transfert(hote); }
    return t;
  }
  private static void canaux(Context c) { NotificationChannel k = new NotificationChannel("copie", "Copie de vidéos en cours", NotificationManager.IMPORTANCE_LOW); k.setDescription("Une vidéo part vers un autre de tes appareils, ou en arrive."); k.setShowBadge(false); c.getSystemService(NotificationManager.class).createNotificationChannel(k); }
  static boolean actif(Context c) { return !Reg.get(c, "copie", "").isEmpty(); }
  /** Il y a quelque chose à copier. Avec le service (continue app fermée) ; s'il est refusé, tant que l'app reste en vie. */
  static void go(Context c, boolean longtemps) {
    if (!actif(c)) return; veille(c); Transfert x = t(c); wake.acquire(40 * 60_000L); if (!wifi.isHeld()) wifi.acquire(); x.go(longtemps);
    try { c.startForegroundService(new Intent(c, Copies.class)); } catch (RuntimeException e) { Reg.log(c, "copie sans notification : " + e.getClass().getSimpleName()); }
  }
  /** La page donne le jeton de cet appareil (compte connecté), le reprend à la déconnexion, ou demande quelque chose. */
  static JSONObject page(Context c, Map<String, String> q) throws JSONException {
    String go = q.getOrDefault("do", ""), id = q.getOrDefault("id", ""); boolean ok = true;
    switch (go) {
      case "jeton": { String j = q.getOrDefault("j", ""), n = q.getOrDefault("nuage", ""); if (!j.matches("[\\w-]+\\.\\w+\\.\\d+\\.\\w+")) { ok = false; break; } Reg.p(c).edit().putString("copie", j).putString("nuage", n.startsWith("http://127.0.0.1:") ? n : "").commit(); veille(c); break; }
      case "oublie": Reg.p(c).edit().remove("copie").remove("nuage").commit(); c.getSystemService(JobScheduler.class).cancel(JOB); if (t != null) t(c).stop(); break;
      case "go": go(c, true); break;
      case "voir": go(c, false); break;
      case "retenu": tenu = id; tenuA = System.currentTimeMillis(); break; // la page fait passer celle-ci elle-même, en direct
      case "net": net(c, id); break;
      case "galerie": { JSONArray l = new JSONArray(); for (String x : Envoi.ids(q.get("ids"))) if (Galerie.of(c, x) != null) l.put(x); return new JSONObject().put("ok", true).put("gal", l); } // celles que « Envoi » peut partager
      default: ok = false;
    }
    return new JSONObject().put("ok", ok);
  }
  static void etat(Context c, JSONObject o) throws JSONException {
    String j = Reg.get(c, "copie", ""); int p = j.lastIndexOf('.'); o.put("copie", new JSONObject().put("j", p < 0 ? "" : j.substring(0, p)).put("cher", cher(c) ? 1 : 0).put("on", t != null && t.busy()).put("l", t == null ? new JSONArray() : t.etat()));
  }
  private static volatile String tenu = ""; private static volatile long tenuA;
  private static void net(Context c, String id) { if (!Boite.good(id)) return; c.getSystemService(NotificationManager.class).cancel(id, NOTE); wakeFor(c); new Thread(() -> { for (int i = 0; i < 4; i++) try { t(c).op("net", id); break; } catch (IOException | JSONException e) { SystemClock.sleep(3000); } go(c, true); }, "accord").start(); }
  private static void wakeFor(Context c) { t(c); wake.acquire(60_000); }

  // ---------- Le petit réveil : toutes les 15 minutes, avec Internet ----------
  static void veille(Context c) {
    JobScheduler s = c.getSystemService(JobScheduler.class); if (!actif(c) || s.getPendingJob(JOB) != null) return;
    s.schedule(new JobInfo.Builder(JOB, new ComponentName(c, Veille.class)).setPeriodic(15 * 60_000L).setPersisted(true).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
  }
  /** Regarde une fois s'il y a quelque chose à faire maintenant (sinon, rien ne s'affiche). */
  static boolean utile(Context c) {
    Transfert x = t(c); if (x.busy()) return false;
    try {
      JSONObject v = x.tour(); JSONArray e = v.optJSONArray("envoie"), r = v.optJSONArray("recoit"); boolean cher = cher(c);
      for (int i = 0; r != null && i < r.length(); i++) { JSONObject o = r.getJSONObject(i); if (o.optString("tid").isEmpty()) continue; boolean gros = o.optLong("size") > Transfert.GROS, non = o.optInt("net") != 1; if (o.optJSONObject("lan") == null && non && (o.optInt("att") == 1 || gros && cher)) { hote.question(o); continue; } return true; }
      for (int i = 0; e != null && i < e.length(); i++) {
        JSONObject o = e.getJSONObject(i); if (o.optInt("ok") == 1) continue; boolean la = false, permis = true; JSONArray p = o.getJSONArray("pour"); for (int k = 0; k < p.length(); k++) { JSONObject w = p.getJSONObject(k); la |= w.optBoolean("la"); if (w.optInt("net") != 1 && (cher || w.optInt("cher", -1) != 0)) permis = false; }
        if (o.optInt("att") == 1 && !la && !permis) continue; try (Transfert.Source s = hote.source(o.getString("id"))) { if (s != null) return true; }
      }
    } catch (IOException | JSONException | RuntimeException e) { Reg.log(c, "copies : " + e.getMessage()); }
    return false;
  }
  public static class Veille extends JobService {
    @Override public boolean onStartJob(JobParameters p) {
      new Thread(() -> {
        if (!utile(this)) { jobFinished(p, false); return; }
        synchronized (Copies.class) { apres = () -> jobFinished(p, false); } go(this, false); // le réveil dure au moins autant que la copie, si Android refuse le service
      }, "veille").start(); return true;
    }
    @Override public boolean onStopJob(JobParameters p) { synchronized (Copies.class) { apres = null; } if (svc == null && t != null) t.stop(); return false; } // reprise au prochain réveil, là où on en était
  }

  // ---------- Service : montre l'avancement et garde l'app en vie ----------
  private final Handler main = new Handler(Looper.getMainLooper()); private boolean front;
  @Override public IBinder onBind(Intent i) { return null; }
  @Override public void onCreate() { super.onCreate(); svc = this; t(this); }
  @Override public int onStartCommand(Intent i, int flags, int n) {
    if (i != null && "net".equals(i.getAction())) net(this, i.getStringExtra("id"));
    try { startForeground(NOTE, note(), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE); front = true; } catch (RuntimeException e) { Reg.log(this, "copie en arrière-plan refusée : " + e.getClass().getSimpleName()); }
    if (!front || !t(this).busy() && (i == null || i.getAction() == null)) bye(); return START_NOT_STICKY;
  }
  private void bye() { front = false; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); }
  @Override public void onDestroy() { svc = null; main.removeCallbacksAndMessages(null); super.onDestroy(); }
  private Notification note() {
    Transfert.Vue v = null; int n = 0; for (Transfert.Vue x : t(this).vues.values()) { n++; if (v == null || !x.voie.equals("attente") && !x.voie.equals("question")) v = x; }
    Notification.Builder b = new Notification.Builder(this, "copie").setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.or)).setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false).setLocalOnly(true).setContentIntent(Accueil.open(this, ""));
    if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
    if (v == null) return b.setContentTitle("Copie de vidéos").setContentText("Recherche de tes autres appareils…").build();
    boolean q = v.voie.equals("question"), w = v.voie.equals("attente"), in = v.sens.equals("recoit"); if (!q && !w) b.setProgress(100, v.pct, false);
    return b.setContentTitle((in ? "Arrivée de « " : "Envoi de « ") + v.t + " »").setContentText((q ? "En attente d'une réponse : passer par Internet ?" : w ? "En attente de l'autre appareil…" : v.pct + " % · " + (v.voie.equals("direct") ? "en direct" : "par Internet")) + (n > 1 ? " · " + n + " vidéos" : "")).build();
  }

  // ---------- Ce que demande Transfert ----------
  @Override public String base() { String n = Reg.get(this, "nuage", ""); return n.isEmpty() ? NUAGE : n; }
  @Override public String jeton() { return Reg.get(this, "copie", ""); }
  @Override public String nom() { return "téléphone Android"; }
  @Override public File dir() { return new File(getFilesDir(), "copies"); }
  @Override public Transfert.Source source(String id) throws IOException {
    Uri u = Galerie.of(this, id); if (u == null) return null; ParcelFileDescriptor p; try { p = getContentResolver().openFileDescriptor(u, "r"); } catch (FileNotFoundException | RuntimeException e) { return null; } if (p == null) return null;
    String ty = getContentResolver().getType(u); long size = p.getStatSize(); if (size <= 0) { p.close(); return null; } FileInputStream in = new ParcelFileDescriptor.AutoCloseInputStream(p);
    return new Transfert.Source() { public long size() { return size; } public String type() { return ty == null ? "video/mp4" : ty; } public void read(long at, byte[] b, int n) throws IOException { ByteBuffer z = ByteBuffer.wrap(b, 0, n); while (z.hasRemaining()) { int k = in.getChannel().read(z, at + z.position()); if (k <= 0) throw new EOFException("vidéo raccourcie"); } } public void close() throws IOException { in.close(); } };
  }
  static boolean cher(Context c) { return c.getSystemService(ConnectivityManager.class).isActiveNetworkMetered(); }
  @Override public boolean cher() { return cher(this); }
  /** Adresses sur le Wi-Fi (ou le partage de connexion), jamais celles du réseau mobile. */
  @Override public List<String> ips() {
    List<String> l = new ArrayList<>(); try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) { if (!n.isUp() || n.isLoopback() || n.getName().matches("(rmnet|ccmni|pdp|ppp|tun|clat|v4-rmnet|dummy|ipsec).*")) continue; for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress()) l.add(a.getHostAddress()); } } catch (SocketException e) { /* pas de réseau */ } return l;
  }
  @Override public boolean retenu(String id) { return id.equals(tenu) && System.currentTimeMillis() - tenuA < 20_000; }
  @Override public boolean arrivee(JSONObject r, File f) throws Exception {
    String id = r.getString("id"), ty = r.optString("type", "video/mp4"), cam = r.optString("cam"), ext = ty.contains("webm") ? ".webm" : ty.contains("quicktime") ? ".mov" : ".mp4", nom = r.optString("t") + " - Prise " + Math.max(1, r.optInt("prise")) + (cam.isEmpty() ? "" : " [" + cam + "]"); long s = f.length(); Boite b = Reg.box(this);
    Map<String, String> q = new HashMap<>(); q.put("id", id); q.put("nom", nom + ext); q.put("type", ty); q.put("t0", String.valueOf(r.optLong("t0"))); boolean gal = false; try { gal = Galerie.save(this, f, q).optBoolean("ok"); } catch (IOException | RuntimeException e) { Reg.log(this, "galerie : " + e); }
    File g = b.file(id, 0); if (!f.renameTo(g)) throw new IOException("déplacement"); b.put(new JSONObject().put("id", id).put("k", "video").put("at", System.currentTimeMillis()).put("t", nom).put("type", ty).put("s", s).put("de", r.optString("from")).put("gal", gal)); // la page la range à sa prochaine ouverture
    getSystemService(NotificationManager.class).cancel(id, NOTE); dit(id, "Vidéo arrivée", "« " + nom + " »" + (gal ? " est dans ta galerie, et t'attend dans Sets & Notes." : " t'attend dans Sets & Notes."), null); Moteur m = Moteur.me; if (m != null) m.pont.moved(); return true;
  }
  @Override public void question(JSONObject r) {
    String id = r.optString("id"), tid = r.optString("tid"), k = (r.optBoolean("place") ? "place" : "") + tid, vus = Reg.get(this, "copieQ", ""); if (vus.contains(k + ";")) return; Reg.set(this, "copieQ", (k + ";" + vus).substring(0, Math.min(600, k.length() + 1 + vus.length()))); String n = "« " + r.optString("t") + " »"; long mo = Math.max(1, Math.round(r.optLong("size") / 1e6));
    if (r.optBoolean("place")) { dit(id, "Pas assez de place", n + " (" + mo + " Mo) ne peut pas arriver : libère de la place sur ce téléphone.", null); return; }
    PendingIntent p = PendingIntent.getForegroundService(this, id.hashCode(), new Intent(this, Copies.class).setAction("net").putExtra("id", id), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    dit(id, "Passer par Internet ?", n + " : pas de lien direct entre tes appareils. Par Internet, il faut envoyer puis recevoir " + mo + " Mo. Sinon, mets les deux appareils sur le même Wi-Fi.", new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_ok), "Passer par Internet", p).build());
  }
  @Override public void parti(Transfert.Vue v) { dit(v.id, "Vidéo envoyée", "« " + v.t + " » " + (v.voie.equals("direct") ? "est arrivée sur ton autre appareil." : "est prête : ton autre appareil la reçoit."), null); }
  private void dit(String id, String t, String s, Notification.Action a) {
    Reg.log(this, t); Notification.Builder b = new Notification.Builder(this, "info").setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.or)).setContentTitle(t).setContentText(s).setStyle(new Notification.BigTextStyle().bigText(s)).setAutoCancel(true).setContentIntent(Accueil.open(this, "")); if (a != null) b.addAction(a);
    NotificationManager m = getSystemService(NotificationManager.class); if (m.getNotificationChannel("info") == null) m.createNotificationChannel(new NotificationChannel("info", "Informations", NotificationManager.IMPORTANCE_DEFAULT)); m.notify(id, NOTE, b.build());
  }
  @Override public void change() { Copies s = svc; if (s != null) s.main.post(() -> { if (s.front) s.getSystemService(NotificationManager.class).notify(NOTE, s.note()); }); Moteur m = Moteur.me; if (m != null) m.pont.moved(); }
  @Override public void journal(String s) { Reg.log(this, s); }
  @Override public void fini() {
    Runnable r; synchronized (Copies.class) { if (t.busy()) return; r = apres; apres = null; } if (r != null) r.run(); if (wake.isHeld()) wake.release(); if (wifi.isHeld()) wifi.release(); Copies s = svc; if (s != null) s.main.post(() -> { if (!t.busy()) s.bye(); });
  }
}
