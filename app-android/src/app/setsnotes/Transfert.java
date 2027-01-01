package app.setsnotes;

import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import javax.crypto.*;
import javax.crypto.spec.*;
import org.json.*;

/**
 * Fait passer les vidéos d'un appareil à l'autre (même compte), page fermée comprise : en direct sur le Wi-Fi quand les deux
 * téléphones se voient, sinon par le cloud, le temps du passage. Reprend là où il en était. Java pur : testé sur un PC.
 * Lien direct : chaque bloc est chiffré (AES-GCM) avec une clé que seul le compte peut obtenir ; sans elle, on n'obtient rien.
 */
final class Transfert {
  static final int PART = 8 << 20, BLOC = 1 << 20; static final long GROS = 50L << 20;
  interface Source extends Closeable { long size(); String type(); void read(long at, byte[] b, int n) throws IOException; }
  /** Le téléphone autour ; remplacé par un faux dans les tests. */
  interface Hote {
    String base(); String jeton(); String nom(); File dir();
    Source source(String id) throws IOException; // null : vidéo absente de ce téléphone
    boolean cher(); // connexion au forfait, ou partage de connexion
    List<String> ips(); boolean retenu(String id); // la page s'en occupe en direct
    boolean arrivee(JSONObject r, File f) throws Exception; void question(JSONObject r); void parti(Vue v); void change(); void journal(String s); void fini();
  }
  /** Ce qu'on montre : sens (« recoit », « envoie »), voie (« direct », « internet », « attente », « question »), avancement. */
  static final class Vue { final String id, sens, t; volatile String voie = "attente"; volatile int pct; volatile long size; long dit; Vue(String i, String s, String t) { id = i; sens = s; this.t = t; } }
  final Map<String, Vue> vues = new ConcurrentHashMap<>(); long patience = 25 * 60_000L, grace = 25_000L, rythme = 1000L; private final Hote h; private Thread fil; private volatile boolean stop; private volatile long demande; private boolean nudge;
  private ServerSocket srv; private final Map<String, Ouvert> offerts = new ConcurrentHashMap<>(); private final Map<String, Long> vus = new HashMap<>(); private final Set<String> demandes = new HashSet<>(); private ExecutorService pool;
  private static final class Ouvert { String id; byte[] k; Source s; Vue v; volatile long last; boolean dit; final AtomicInteger n = new AtomicInteger(); }

  Transfert(Hote h) { this.h = h; }
  synchronized boolean busy() { return fil != null; }
  /** Il y a peut-être quelque chose à faire (demande, réveil régulier, page ouverte). longtemps : rester joignable un moment. */
  synchronized void go(boolean longtemps) { if (h.jeton().isEmpty()) return; if (longtemps) demande = System.currentTimeMillis(); nudge = true; notifyAll(); if (fil == null) { stop = false; fil = new Thread(this::run, "transfert"); fil.start(); } }
  synchronized void stop() { stop = true; notifyAll(); if (fil != null) fil.interrupt(); ServerSocket s = srv; if (s != null) try { s.close(); } catch (IOException e) { /* fermé */ } }
  private synchronized void attends(long ms) throws InterruptedException { if (!nudge && !stop) wait(ms); nudge = false; }

  private void run() {
    long actif = System.currentTimeMillis(); int rate = 0; pool = Executors.newFixedThreadPool(3);
    try {
      while (!stop) {
        boolean avance = false, attend = false;
        synchronized (this) { nudge = false; }
        try {
          JSONObject v = tour(); rate = 0; JSONArray e = v.getJSONArray("envoie"), r = v.getJSONArray("recoit"); menage(e, r);
          for (int i = 0; i < e.length() && !stop; i++) { int k = envoie(e.getJSONObject(i)); avance |= k == 2; attend |= k == 1; }
          for (int i = 0; i < r.length() && !stop; i++) { attend = true; avance |= recoit(r.getJSONObject(i)); }
        } catch (Refus x) { h.journal("transfert : " + x.getMessage()); break; }
        catch (IOException | JSONException x) { if (stop) break; if (++rate > 40) break; attend = true; attends(Math.min(20_000, rythme * 2 * rate)); continue; }
        long t = System.currentTimeMillis(); if (avance) actif = t;
        if (!avance && t > (attend ? Math.max(demande + patience, actif + Math.min(patience, 180_000)) : actif + rythme * 5)) break;
        if (!avance) attends(attend ? t - Math.max(actif, demande) < 60_000 ? rythme * 3 : rythme * 12 : rythme * 2);
      }
    } catch (InterruptedException e) { /* arrêt */ } catch (RuntimeException e) { h.journal("transfert : " + e); }
    finally {
      pool.shutdownNow(); ferme(); vues.clear(); synchronized (this) { fil = null; if (nudge && !stop) { go(false); return; } } h.change(); h.fini();
    }
  }
  private void ferme() { ServerSocket s = srv; srv = null; if (s != null) try { s.close(); } catch (IOException e) { /* fermé */ } for (String t : new ArrayList<>(offerts.keySet())) retire(t); }
  private void parti(Ouvert o) { if (!o.dit) { o.dit = true; h.parti(o.v); } }
  private void retire(String tid) { Ouvert o = offerts.remove(tid); if (o != null) try { synchronized (o) { o.s.close(); } } catch (IOException e) { /* fermé */ } }
  private void menage(JSONArray e, JSONArray r) throws JSONException { // plus demandé (annulé, ou arrivé autrement) : on oublie
    Set<String> ids = new HashSet<>(), te = new HashSet<>(), tr = new HashSet<>(); for (int i = 0; i < e.length(); i++) { ids.add(e.getJSONObject(i).getString("id")); te.add(e.getJSONObject(i).optString("tid")); } for (int i = 0; i < r.length(); i++) { ids.add(r.getJSONObject(i).getString("id")); tr.add(r.getJSONObject(i).optString("tid")); }
    if (vues.keySet().retainAll(ids)) h.change(); for (String t : new ArrayList<>(offerts.keySet())) if (!te.contains(t) && !ids.contains(offerts.get(t).id)) { Ouvert o = offerts.get(t); if (o.n.get() > 0 && o.n.get() * (long) BLOC >= o.s.size()) { o.v.voie = "direct"; parti(o); } retire(t); }
    String[] l = h.dir().list(); if (l != null) for (String n : l) { int p = n.indexOf('.'); if (p > 0 && !tr.contains(n.substring(0, p)) && System.currentTimeMillis() - new File(h.dir(), n).lastModified() > (n.endsWith(".fini") ? 7 * 86400_000L : 0)) new File(h.dir(), n).delete(); }
  }
  private Vue vue(JSONObject o, String sens) { return vues.computeIfAbsent(o.optString("id"), i -> new Vue(i, sens, o.optString("t"))); }
  private void dit(Vue v, String voie, int pct, long size) { boolean neuf = !voie.equals(v.voie) || size != v.size; v.voie = voie; v.size = size; long t = System.currentTimeMillis(); if (neuf || pct != v.pct && t - v.dit > 700) { v.pct = pct; v.dit = t; h.change(); } else v.pct = pct; }

  // ---------- Cloud ----------
  static final class Refus extends IOException { Refus(String s) { super(s); } }
  private JSONObject nuage(JSONObject b) throws IOException, JSONException {
    HttpURLConnection c = (HttpURLConnection) new URL(h.base()).openConnection(); byte[] d = b.toString().getBytes(StandardCharsets.UTF_8); c.setConnectTimeout(12_000); c.setReadTimeout(30_000); c.setRequestMethod("POST"); c.setDoOutput(true); c.setFixedLengthStreamingMode(d.length); c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("x-appareil", h.jeton());
    try { try (OutputStream o = c.getOutputStream()) { o.write(d); } int s = c.getResponseCode(); JSONObject r; try (InputStream i = s < 400 ? c.getInputStream() : c.getErrorStream()) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] x = new byte[8192]; int n; while (i != null && (n = i.read(x)) > 0) o.write(x, 0, n); r = new JSONObject(o.size() == 0 ? "{}" : new String(o.toByteArray(), StandardCharsets.UTF_8)); }
      if (s == 401) throw new Refus("jeton refusé"); if (s >= 400 && !r.optBoolean("parti")) throw new IOException("cloud " + s + " " + r.optString("error")); return r; } finally { c.disconnect(); }
  }
  JSONObject tour() throws IOException, JSONException { ServerSocket s = srv; return nuage(new JSONObject().put("op", "voir").put("port", s == null ? 0 : s.getLocalPort()).put("ips", new JSONArray(s == null ? Collections.emptyList() : h.ips()))); }
  void op(String op, String id) throws IOException, JSONException { nuage(new JSONObject().put("op", op).put("id", id)); }

  // ---------- Envoyer ----------
  /** 0 : rien à faire ici ; 1 : on attend (lien direct, réponse) ; 2 : ça avance. */
  private int envoie(JSONObject o) throws IOException, JSONException, InterruptedException {
    String id = o.getString("id"); Ouvert v = null; for (Ouvert x : offerts.values()) if (x.id.equals(id)) v = x; long t = System.currentTimeMillis();
    if (v == null) {
      Source s = h.source(id); if (s == null) return 0; boolean garde = false;
      try {
        if (h.retenu(id)) return 1;
        JSONObject r = nuage(new JSONObject().put("op", "prend").put("id", id).put("size", s.size()).put("type", s.type()).put("nom", h.nom())); if (!r.optBoolean("ok")) return 0;
        v = new Ouvert(); v.id = id; v.s = s; v.k = hex(r.getString("k")); v.v = vue(o, "envoie"); o.put("tid", r.getString("tid")); if (r.optBoolean("fini")) o.put("ok", 1); offerts.put(r.getString("tid"), v); garde = true; vus.put(r.getString("tid"), t); ecoute();
      } finally { if (!garde) s.close(); }
      return 2;
    }
    String tid = o.optString("tid"); if (offerts.get(tid) != v) { for (Map.Entry<String, Ouvert> x : offerts.entrySet()) if (x.getValue() == v) { retire(x.getKey()); break; } return 2; } // un autre envoi a pris la place
    long size = v.s.size(); if (t - v.last < 15_000) { dit(v.v, "direct", (int) Math.min(99, v.n.get() * 100L * BLOC / size), size); return 1; }
    if (o.optInt("ok") == 1) { dit(v.v, "internet", 100, size); parti(v); return 0; } // tout est dans le cloud : plus besoin de nous
    if (h.retenu(id)) return 1;
    JSONArray p = o.getJSONArray("pour"); boolean pres = false, permis = true, cher = h.cher(); for (int i = 0; i < p.length(); i++) { JSONObject w = p.getJSONObject(i); pres |= w.optBoolean("la"); if (w.optInt("net") != 1 && (cher || w.optInt("cher", -1) != 0)) permis = false; }
    if (pres && t - vus.getOrDefault(tid, t) < grace) return 1; // l'autre téléphone est réveillé : il va sans doute se connecter en direct
    if (size > GROS && !permis) { if (o.optInt("att") != 1) op("attend", id); dit(v.v, "question", 0, size); return 1; }
    JSONObject r = nuage(new JSONObject().put("op", "liens").put("id", id).put("n", 6)); if (r.optBoolean("parti")) { retire(tid); return 2; }
    int total = r.getInt("parts"), reste = r.getInt("reste"); dit(v.v, "internet", (total - reste) * 100 / total, size); if (reste == 0) return 2;
    JSONObject u = r.getJSONObject("urls"); final Ouvert x = v; final AtomicInteger fait = new AtomicInteger(total - reste); List<Callable<Boolean>> l = new ArrayList<>();
    for (Iterator<String> i = u.keys(); i.hasNext(); ) { String n = i.next(); String url = u.getString(n); l.add(() -> { monte(x, Integer.parseInt(n), url); dit(x.v, "internet", fait.incrementAndGet() * 100 / total, size); return true; }); } tous(l); return 2;
  }
  private void tous(List<Callable<Boolean>> l) throws IOException, InterruptedException { IOException err = null; for (Future<Boolean> f : pool.invokeAll(l)) try { f.get(); } catch (ExecutionException e) { err = e.getCause() instanceof IOException ? (IOException) e.getCause() : new IOException(e.getCause()); } if (err != null) throw err; }
  private static HttpURLConnection web(String url, String m) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(12_000); c.setReadTimeout(60_000); c.setRequestMethod(m); return c; }
  private void monte(Ouvert x, int p, String url) throws IOException {
    long at = (long) p * PART; int len = (int) Math.min(PART, x.s.size() - at); HttpURLConnection c = web(url, "PUT"); c.setDoOutput(true); c.setFixedLengthStreamingMode(len);
    try { try (OutputStream o = c.getOutputStream()) { byte[] b = new byte[1 << 18]; for (int i = 0; i < len; ) { int n = Math.min(b.length, len - i); synchronized (x) { x.s.read(at + i, b, n); } o.write(b, 0, n); i += n; if (stop) throw new IOException("arrêt"); } } if (c.getResponseCode() / 100 != 2) throw new IOException("envoi " + c.getResponseCode()); } finally { c.disconnect(); }
  }

  // ---------- Lien direct ----------
  private synchronized void ecoute() throws IOException {
    if (srv != null) return; ServerSocket s = srv = new ServerSocket(0, 8);
    Thread t = new Thread(() -> { while (!s.isClosed()) try { Socket c = s.accept(); new Thread(() -> sers(c), "direct").start(); } catch (IOException e) { /* fermé */ } }, "ecoute"); t.setDaemon(true); t.start();
  }
  static byte[] hex(String s) { byte[] b = new byte[s.length() / 2]; for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(s.substring(2 * i, 2 * i + 2), 16); return b; }
  private static String mac(byte[] k, String s) throws GeneralSecurityException { Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(k, "HmacSHA256")); StringBuilder b = new StringBuilder(); for (byte x : m.doFinal(s.getBytes(StandardCharsets.US_ASCII))) b.append(String.format("%02x", x)); return b.toString(); }
  private static Cipher aes(int mode, byte[] k, byte[] iv, String aad) throws GeneralSecurityException { Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(mode, new SecretKeySpec(k, "AES"), new GCMParameterSpec(128, iv)); c.updateAAD(aad.getBytes(StandardCharsets.US_ASCII)); return c; }
  private static String ligne(InputStream in) throws IOException { StringBuilder b = new StringBuilder(); int c; while ((c = in.read()) >= 0 && c != '\n') { b.append((char) c); if (b.length() > 300) throw new IOException("trop long"); } if (c < 0) throw new EOFException(); return b.toString(); }
  private final Semaphore places = new Semaphore(6);
  /** Un autre téléphone demande des blocs : « tid nonce signature », puis un numéro de bloc par ligne. */
  private void sers(Socket c) {
    if (!places.tryAcquire()) { try { c.close(); } catch (IOException e) { /* fermé */ } return; }
    try (Socket x = c) {
      x.setSoTimeout(8000); InputStream in = new BufferedInputStream(x.getInputStream()); DataOutputStream o = new DataOutputStream(new BufferedOutputStream(x.getOutputStream(), 1 << 16)); String[] a = ligne(in).split(" "); Ouvert v = a.length == 3 ? offerts.get(a[0]) : null;
      if (v == null || a[1].length() != 32 || !MessageDigest.isEqual(mac(v.k, a[0] + "|" + a[1]).getBytes(), a[2].getBytes())) return;
      o.writeBytes("OK\n"); o.flush(); x.setSoTimeout(20_000); SecureRandom rnd = new SecureRandom(); byte[] b = new byte[BLOC];
      for (;;) { long n = Long.parseLong(ligne(in)), at = n * BLOC, size = v.s.size(); if (n < 0 || at >= size) return; int len = (int) Math.min(BLOC, size - at); synchronized (v) { v.s.read(at, b, len); } byte[] iv = new byte[12]; rnd.nextBytes(iv); byte[] d = aes(Cipher.ENCRYPT_MODE, v.k, iv, a[0] + "/" + n).doFinal(b, 0, len); o.writeInt(d.length); o.write(iv); o.write(d); o.flush(); v.last = System.currentTimeMillis(); v.n.incrementAndGet(); }
    } catch (IOException | GeneralSecurityException | RuntimeException e) { /* l'autre a fini ou coupé */ } finally { places.release(); }
  }
  /** Prend les morceaux qui manquent directement sur l'autre téléphone. false : pas joignable. */
  private boolean direct(JSONObject r, Bac b) throws IOException, JSONException {
    JSONObject lan = r.optJSONObject("lan"); if (lan == null || !r.has("k")) return false; byte[] k = hex(r.getString("k")), nb = new byte[16]; new SecureRandom().nextBytes(nb); StringBuilder nonce = new StringBuilder(); for (byte x : nb) nonce.append(String.format("%02x", x));
    JSONArray ips = lan.getJSONArray("ips"); boolean un = false;
    for (int i = 0; i < ips.length() && !stop && !un; i++) try (Socket s = new Socket()) {
      s.connect(new InetSocketAddress(ips.getString(i), lan.getInt("port")), 1500); s.setSoTimeout(10_000); s.setTcpNoDelay(true); OutputStream o = s.getOutputStream(); DataInputStream in = new DataInputStream(new BufferedInputStream(s.getInputStream(), 1 << 16));
      o.write((b.tid + " " + nonce + " " + mac(k, b.tid + "|" + nonce) + "\n").getBytes(StandardCharsets.US_ASCII)); if (!ligne(in).equals("OK")) continue;
      for (int p = 0; p < b.parts && !stop; p++) {
        if (b.a(p)) continue; long at = (long) p * PART; int len = b.len(p), nbl = (len + BLOC - 1) / BLOC; StringBuilder q = new StringBuilder(); for (int j = 0; j < nbl; j++) q.append((long) p * (PART / BLOC) + j).append('\n'); o.write(q.toString().getBytes(StandardCharsets.US_ASCII)); // tout le morceau d'un coup : pas d'attente entre les blocs
        for (int j = 0; j < nbl; j++) { int n = in.readInt(); if (n < 16 || n > BLOC + 16) throw new IOException("bloc"); byte[] iv = new byte[12], d = new byte[n]; in.readFully(iv); in.readFully(d); byte[] c = aes(Cipher.DECRYPT_MODE, k, iv, b.tid + "/" + ((long) p * (PART / BLOC) + j)).doFinal(d); if (c.length != Math.min(BLOC, len - j * BLOC)) throw new IOException("bloc"); b.ecris(at + (long) j * BLOC, c, c.length); }
        b.garde(p); un = true; dit(vue(r, "recoit"), "direct", b.pct(), b.size);
      }
    } catch (IOException e) { if (b.plein()) throw e; /* pas par là, ou coupé : on reprendra */ } catch (GeneralSecurityException e) { h.journal("lien direct refusé : " + e.getMessage()); }
    return un;
  }

  // ---------- Recevoir ----------
  /** Le fichier en train d'arriver, avec la liste des morceaux déjà là (gardée si on est coupé). */
  private final class Bac implements Closeable {
    final String tid; final int parts; final long size; final File f, l; final RandomAccessFile w; final BitSet got = new BitSet(); private boolean plein;
    Bac(String t, int n, long s) throws IOException { tid = t; parts = n; size = s; f = new File(h.dir(), t + ".part"); l = new File(h.dir(), t + ".liste"); if (f.exists() && l.exists()) try (BufferedReader r = new BufferedReader(new FileReader(l))) { String x; while ((x = r.readLine()) != null) if (x.matches("\\d{1,6}\\.")) got.set(Integer.parseInt(x.substring(0, x.length() - 1))); } else l.delete(); w = new RandomAccessFile(f, "rw"); }
    boolean a(int p) { synchronized (got) { return got.get(p); } } int n() { synchronized (got) { return got.cardinality(); } } int pct() { return n() * 100 / parts; } boolean plein() { return plein; }
    int len(int p) { return (int) Math.min(PART, size - (long) p * PART); }
    void ecris(long at, byte[] b, int n) throws IOException { synchronized (w) { try { w.seek(at); w.write(b, 0, n); } catch (IOException e) { plein = true; throw new IOException("écriture : " + e.getMessage(), e); } } }
    void garde(int p) throws IOException { synchronized (got) { synchronized (w) { w.getFD().sync(); } got.set(p); try (FileOutputStream o = new FileOutputStream(l, true)) { o.write((p + ".\n").getBytes(StandardCharsets.US_ASCII)); } } }
    JSONArray have() { JSONArray a = new JSONArray(); synchronized (got) { for (int p = got.nextSetBit(0); p >= 0; p = got.nextSetBit(p + 1)) a.put(p); } return a; }
    @Override public void close() throws IOException { w.close(); }
  }
  private boolean recoit(JSONObject r) throws IOException, JSONException, InterruptedException {
    String id = r.getString("id"), tid = r.optString("tid"); long size = r.optLong("size"); Vue v = vue(r, "recoit"); if (!tid.matches("[a-z0-9]{6,40}") || size <= 0 || r.optInt("parts") != Math.max(1, (size + PART - 1) / PART)) { dit(v, "attente", 0, 0); return false; }
    File fini = new File(h.dir(), tid + ".fini"); if (fini.exists()) { op("recu", id); return true; } // déjà rangée : il ne restait qu'à le dire
    if (h.retenu(id)) return false; Bac b = new Bac(tid, r.getInt("parts"), size);
    try {
      if (b.n() == 0 && h.dir().getUsableSpace() < size * 2 + (300L << 20)) { dit(v, "place", 0, size); if (demandes.add("place" + tid)) h.question(r.put("place", true)); return false; }
      boolean un = false;
      if (b.n() < b.parts) un = direct(r, b);
      if (b.n() < b.parts && !un) {
        boolean permis = r.optInt("net") == 1 || size <= GROS || !h.cher();
        if (r.optInt("net") != 1 && (r.optInt("att") == 1 || !permis)) { dit(v, "question", b.pct(), size); if (demandes.add(tid)) h.question(r); if (!permis) return false; }
        JSONObject u = nuage(new JSONObject().put("op", "morceaux").put("id", id).put("have", b.have()).put("n", 6)); if (u.optBoolean("parti")) return false; JSONObject l = u.optJSONObject("urls"); if (!tid.equals(u.optString("tid")) || l == null || l.length() == 0) { if (!v.voie.equals("question")) dit(v, b.n() > 0 ? v.voie : "attente", b.pct(), size); return false; }
        List<Callable<Boolean>> t = new ArrayList<>(); for (Iterator<String> i = l.keys(); i.hasNext(); ) { String n = i.next(); String url = l.getString(n); t.add(() -> { descend(b, Integer.parseInt(n), url); dit(v, "internet", b.pct(), size); return true; }); } tous(t); un = true;
      }
      if (b.n() < b.parts) return un; b.w.setLength(size); b.close();
      try { if (!h.arrivee(r, b.f)) return false; } catch (Exception e) { h.journal("rangement de la vidéo : " + e); return false; }
      new FileOutputStream(fini).close(); b.f.delete(); b.l.delete(); dit(v, "fini", 100, size); op("recu", id); return true;
    } finally { b.close(); }
  }
  private void descend(Bac b, int p, String url) throws IOException {
    HttpURLConnection c = web(url, "GET"); int len = b.len(p), i = 0; try { if (c.getResponseCode() != 200) throw new IOException("réception " + c.getResponseCode()); try (InputStream in = c.getInputStream()) { byte[] x = new byte[1 << 18]; int n; while (i < len && (n = in.read(x, 0, Math.min(x.length, len - i))) > 0) { b.ecris((long) p * PART + i, x, n); i += n; if (stop) throw new IOException("arrêt"); } } if (i != len) throw new EOFException("morceau incomplet"); b.garde(p); } finally { c.disconnect(); }
  }
  JSONArray etat() throws JSONException { JSONArray a = new JSONArray(); for (Vue v : vues.values()) a.put(new JSONObject().put("id", v.id).put("sens", v.sens).put("t", v.t).put("voie", v.voie).put("pct", v.pct).put("s", v.size)); return a; }
}
