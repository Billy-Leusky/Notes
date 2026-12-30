package app.setsnotes;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import org.json.*;
/** L'app sans téléphone, pour les tests sur un PC : même serveur, même liaison MIDI ; le micro est remplacé par un son enregistré d'avance (args[1]). */
public class Banc implements Pont.Tel {
  final File dir; final byte[] son; final Boite b; final Pont p; volatile String id = ""; volatile boolean on, pause; volatile long ms; JSONObject o; int lvl; Thread t; FileOutputStream w; String logic = "1";
  Banc(File d, File s) throws Exception { dir = d; son = Files.readAllBytes(s.toPath()); b = new Boite(new File(d, "boite")); System.out.println("repris " + b.tidy("", System.currentTimeMillis())); p = new Pont("cle-de-test-pour-les-essais", b, this, () -> {}); p.start(); System.out.println(p.midi(true, "Sets & Notes") ? "pret" : "midi occupe"); }
  public void etat(JSONObject e) throws JSONException { e.put("rec", new JSONObject().put("on", on).put("pause", pause).put("ms", ms).put("id", id).put("t", o == null ? "" : o.optString("t"))).put("micro", true).put("perm", true).put("batterie", true).put("ver", "1.0").put("gal", true).put("logic", logic); }
  public int niveau() { if (!on) return -1; lvl = (lvl + 7) % 100; return pause ? 0 : lvl; }
  public File temp() { return dir; }
  public void sets(String j) throws Exception { new JSONObject(j); Files.write(new File(dir, "sets.json").toPath(), j.getBytes("UTF-8")); }
  public void regle(Map<String, String> q) { if (q.containsKey("logic")) { logic = q.get("logic"); p.midi(logic.equals("1"), "Sets & Notes"); } }
  public JSONObject galerie(File f, Map<String, String> q) throws Exception { File g = new File(dir, "galerie"); g.mkdirs(); File z = new File(g, q.get("nom")); boolean n = Mp4.film(f, () -> new FileOutputStream(z), Long.parseLong(q.getOrDefault("t0", "0"))); if (!n) Files.copy(f.toPath(), z.toPath(), StandardCopyOption.REPLACE_EXISTING); return new JSONObject().put("ok", true).put("normal", n).put("octets", z.length()); }
  public synchronized JSONObject rec(String go, Map<String, String> q) throws Exception {
    if (go.equals("start")) {
      if (on) return new JSONObject().put("ok", false).put("why", "deja").put("id", id);
      id = Boite.id(); o = new JSONObject().put("id", id).put("k", "son").put("t", q.getOrDefault("t", "Enregistrement")).put("at", System.currentTimeMillis()).put("brut", true).put("marks", new JSONArray()); b.put(o); w = new FileOutputStream(b.raw(id)); on = true; pause = false; ms = 0;
      t = new Thread(() -> { int a = 0; try { while (on) { Thread.sleep(21); if (pause) continue; int n = (son[a + 3] & 3) << 11 | (son[a + 4] & 255) << 3 | (son[a + 5] & 255) >> 5; w.write(son, a, n); ms += 21; a += n; if (a + 7 >= son.length) a = 0; } w.close(); } catch (Exception e) { e.printStackTrace(); } }); t.start(); p.moved(); return new JSONObject().put("ok", true).put("id", id);
    }
    if (!on) return new JSONObject().put("ok", false).put("why", "arret");
    if (go.equals("pause") || go.equals("resume")) { pause = go.equals("pause"); p.moved(); return new JSONObject().put("ok", true); }
    if (go.equals("marque")) { o.getJSONArray("marks").put(new JSONObject().put("t", ms / 1000.0).put("l", "Repère " + (o.getJSONArray("marks").length() + 1))); b.put(o); p.moved(); return new JSONObject().put("ok", true); }
    if (go.equals("stop")) { on = false; t.join(); boolean k = b.finish(o, false); if (!k) b.drop(id); p.moved(); return new JSONObject().put("ok", k).put("id", id).put("d", o.optDouble("d")); }
    return new JSONObject().put("ok", false);
  }
  public static void main(String[] a) throws Exception { Banc x = new Banc(new File(a[0]), new File(a[1])); int c; while ((c = System.in.read()) >= 0) { if (c == 'q') break; if (c == 'K') Runtime.getRuntime().halt(9); if (c == 's') x.rec("start", Map.of("t", "Enregistrement (2 appuis)")); if (c == 'a') x.rec("stop", Map.of()); if (c == 'p') { JSONObject o = new JSONObject().put("id", Boite.id()).put("k", "partage").put("at", System.currentTimeMillis()).put("txt", "Chant à voir https://youtu.be/dQw4w9WgXcQ").put("f", new JSONArray()); x.b.put(o); x.p.moved(); } if (c == 'm') x.p.moved(); } x.p.stop(); }
}
