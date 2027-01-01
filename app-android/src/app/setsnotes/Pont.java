package app.setsnotes;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

/** Ce que la page Sets & Notes peut demander à l'app. Java pur : testé sur un PC avec un faux iPad et un vrai Chrome. */
final class Pont {
  static final int MIDI = 6604, LOCAL = 47816, V = 2;
  /** Côté téléphone (micro, galerie, widgets) ; remplacé par un faux dans les tests. */
  interface Tel {
    void etat(JSONObject o) throws JSONException;
    JSONObject rec(String go, Map<String, String> q) throws Exception;
    int niveau(); // 0 à 100, 127 : ça sature, -1 : pas d'enregistrement
    JSONObject galerie(File f, Map<String, String> q) throws Exception;
    JSONArray sets(String json) throws Exception; // rend les sons qui manquent pour le widget « À travailler »
    boolean son(File f, String id) throws Exception;
    void scene(boolean on);
    JSONObject sauves() throws Exception;
    JSONObject sauve(File f, Map<String, String> q) throws Exception; // avec id : un son ; sans : chants, sets et notes
    void regle(Map<String, String> q);
    JSONObject copie(Map<String, String> q) throws Exception; // vidéos d'un appareil à l'autre
    File temp();
  }
  final Boite boite; private final Tel tel; private final byte[] key; private final LocalHttp http; private final RtpMidi.Listener on; volatile RtpMidi rtp;
  volatile boolean vpn; volatile String last = ""; volatile long lastAt, web; private String lastId = ""; private int vu = (int) (System.currentTimeMillis() / 1000) & 0xfffffff;

  /** k : code secret de cette installation, donné à la page à l'ouverture (une autre app du téléphone ne l'a pas). */
  Pont(String k, Boite b, Tel t, RtpMidi.Listener on) { key = k.getBytes(StandardCharsets.UTF_8); boite = b; tel = t; this.on = on; http = new LocalHttp(LOCAL, this::handle); }
  void start() throws IOException { http.start(); }
  void stop() { http.stop(); midi(false, ""); moved(); }
  /** Liaison avec Logic (iPad) : allumée ou éteinte sans toucher au reste. */
  synchronized boolean midi(boolean want, String name) {
    RtpMidi r = rtp; if (!want) { rtp = null; if (r != null) r.stop(); return true; } if (r != null) return true;
    r = new RtpMidi(name, MIDI, () -> { moved(); on.changed(); }); try { r.start(); } catch (IOException e) { return false; } rtp = r; return true;
  }
  /** Quelque chose a changé : prévient la page, qui attend. */
  void moved() { synchronized (key) { vu++; key.notifyAll(); } }

  static int note(String m) { switch (m) { case "rec": return 95; case "play": return 94; case "stop": return 93; default: return -1; } } // boutons Mackie Control, comme TouchDAW
  int press(String m) {
    int n = note(m); RtpMidi r = rtp; if (n < 0 || r == null) return 0;
    int k = r.midi(0x90, n, 127, true); last = m; lastAt = System.currentTimeMillis();
    try { Thread.sleep(70); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    r.midi(0x90, n, 0, false); moved(); on.changed(); return k; // bouton relâché
  }
  List<String> peers() { RtpMidi r = rtp; return r == null ? Collections.emptyList() : r.names(); }

  private JSONObject etat(boolean mine) throws JSONException {
    RtpMidi r = rtp; JSONObject o = new JSONObject().put("ok", true).put("v", V).put("app", true).put("ipad", new JSONArray(peers())).put("last", last).put("at", lastAt).put("vpn", vpn).put("recu", r != null && r.acked()).put("midi", r != null);
    if (mine) { synchronized (key) { o.put("vu", vu); } o.put("boite", boite.list().length()); tel.etat(o); } return o;
  }
  private static JSONObject ok(boolean b) throws JSONException { return new JSONObject().put("ok", b); }

  void handle(LocalHttp.Req q, LocalHttp.Rep r) throws Exception {
    boolean get = q.method.equals("GET"), mine = MessageDigest.isEqual(q.arg("k").getBytes(StandardCharsets.UTF_8), key); String p = q.path; if (!get && !q.method.equals("POST")) { r.say("405 Method Not Allowed", "{\"ok\":false}"); return; }
    if (mine) web = System.currentTimeMillis();
    if (p.equals("/etat") && get) { r.json(etat(mine)); return; }
    if (p.equals("/envoi") && !get) { // signal pour Logic
      String m = q.arg("m"), id = q.arg("id"); if (note(m) < 0) return;
      synchronized (this) { if (!id.isEmpty() && id.equals(lastId)) { r.json(ok(true).put("double", true).put("n", peers().size())); return; } lastId = id; } // même ordre arrivé par deux chemins
      int n = press(m); r.json(ok(n > 0).put("n", n)); return;
    }
    if (p.equals("/etat") || p.equals("/envoi")) { r.say("405 Method Not Allowed", "{\"ok\":false}"); return; }
    if (!mine) { r.say("401 Unauthorized", "{\"ok\":false,\"why\":\"cle\"}"); return; }
    if (get) {
      if (p.equals("/attente")) { // répond dès que quelque chose change, au plus tard après 25 s
        long end = System.currentTimeMillis() + 25_000, want = q.num("vu"); synchronized (key) { long left; while (vu == want && (left = end - System.currentTimeMillis()) > 0) key.wait(left); } web = System.currentTimeMillis(); r.json(etat(true));
      } else if (p.equals("/niveau")) { OutputStream o = r.live(); int n; while ((n = tel.niveau()) >= 0) { o.write(n); o.flush(); Thread.sleep(66); } }
      else if (p.equals("/sauve")) r.json(tel.sauves());
      else if (p.equals("/boite")) r.json(ok(true).put("l", boite.list()));
      else if (p.startsWith("/boite/")) {
        String[] a = p.substring(7).split("/"); JSONObject o = boite.get(a[0]); int n = a.length > 1 && a[1].matches("\\d{1,3}") ? Integer.parseInt(a[1]) : 0; if (o == null || o.optBoolean("brut")) return;
        JSONArray fs = o.optJSONArray("f"); String type = fs != null && n < fs.length() ? fs.getJSONObject(n).optString("type") : o.optString("type"); File f = boite.file(a[0], n); if (f.exists()) r.file(f, type);
      }
      return;
    }
    switch (p) {
      case "/rec": r.json(tel.rec(q.arg("do"), q.q)); return;
      case "/recu": if (Boite.good(q.arg("id"))) { boite.taken(q.arg("id"), q.arg("t")); moved(); on.changed(); r.json(ok(true)); } return;
      case "/sets": r.json(ok(true).put("manque", tel.sets(q.text(1 << 19)))); return;
      case "/copie": r.json(tel.copie(q.q)); return;
      case "/scene": tel.scene(q.arg("on").equals("1")); moved(); r.json(etat(true)); return;
      case "/regle": tel.regle(q.q); r.json(etat(true)); return;
      case "/galerie": case "/sauve": case "/son": { // gros contenu : écrit d'abord à part, puis rangé
        if (q.len <= 0) { r.json(ok(false).put("why", "vide")); return; }
        File f = File.createTempFile("recu", ".tmp", tel.temp());
        try { if (f.getUsableSpace() < q.len * 2 + ((p.equals("/galerie") ? 100L : 500L) << 20)) { r.json(ok(false).put("why", "place")); return; } try (OutputStream o = new FileOutputStream(f)) { q.to(o); } web = System.currentTimeMillis(); r.json(p.equals("/galerie") ? tel.galerie(f, q.q) : p.equals("/sauve") ? tel.sauve(f, q.q) : ok(tel.son(f, q.arg("id")))); } finally { f.delete(); }
        return;
      }
      default:
    }
  }
}
