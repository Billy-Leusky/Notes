package app.setsnotes;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import org.json.*;
/** L'app sans téléphone, pour les tests sur un PC : même serveur, même liaison MIDI ; le micro est remplacé par un son enregistré d'avance (args[1]). */
public class Banc implements Pont.Tel {
  final File dir; final byte[] son; final Boite b; final Pont p; volatile String id = ""; volatile boolean on, pause; volatile long ms; JSONObject o; int lvl; Thread t; FileOutputStream w; String logic = "1";
  Banc(File d, File s) throws Exception { dir = d; son = Files.readAllBytes(s.toPath()); b = new Boite(new File(d, "boite")); System.out.println("repris " + b.tidy("", System.currentTimeMillis())); p = new Pont("cle-de-test-pour-les-essais", b, this, () -> {}); p.start(); System.out.println(p.midi(true, "Sets & Notes") ? "pret" : "midi occupe"); }
  public void etat(JSONObject e) throws JSONException { e.put("rec", new JSONObject().put("on", on).put("pause", pause).put("ms", ms).put("id", id).put("t", o == null ? "" : o.optString("t"))).put("micro", true).put("perm", true).put("batterie", true).put("ver", "1.0").put("gal", true).put("calme", new JSONObject().put("acces", acces).put("on", calme)).put("sauve", sauve).put("logic", logic).put("copie", new JSONObject().put("j", jeton.isEmpty() ? "" : jeton.substring(0, jeton.lastIndexOf('.'))).put("cher", 0).put("on", false).put("l", new JSONArray())); }
  public int niveau() { if (!on) return -1; lvl = (lvl + 7) % 100; return pause ? 0 : lvl; }
  public File temp() { return dir; }
  public JSONArray sets(String j) throws Exception { JSONObject x = new JSONObject(j); Files.write(new File(dir, "sets.json").toPath(), j.getBytes("UTF-8")); return Travail.sync(new File(dir, "travail"), x, java.time.LocalDate.now().toString()); }
  boolean calme, acces = true; long sauve; final Set<String> copies = Collections.synchronizedSet(new LinkedHashSet<>());
  public boolean son(File f, String i) throws Exception { return Travail.put(new File(dir, "travail"), f, i); }
  public JSONObject copie(Map<String, String> q) throws Exception { System.err.println("copie " + q); if ("jeton".equals(q.get("do"))) jeton = q.get("j"); if ("oublie".equals(q.get("do"))) jeton = ""; if ("galerie".equals(q.get("do")) && !vieille) { JSONArray l = new JSONArray(); for (String x : q.get("ids").split(",")) if (!x.equals(absente)) l.put(x); return new JSONObject().put("ok", true).put("gal", l); } return new JSONObject().put("ok", true); } String jeton = "", absente = System.getProperty("absente", ""); final boolean vieille = Boolean.getBoolean("vieille");
  public void scene(boolean k) { calme = k && acces; System.err.println("scene " + k); }
  public JSONObject sauves() throws Exception { return new JSONObject().put("ok", true).put("at", sauve).put("l", new JSONArray(copies)); }
  public JSONObject sauve(File f, Map<String, String> q) throws Exception { String i = q.get("id"); File d = new File(dir, "sauve"); d.mkdirs(); Files.copy(f.toPath(), new File(d, i == null ? "donnees.json" : i + " " + q.get("nom")).toPath(), StandardCopyOption.REPLACE_EXISTING); if (i != null) copies.add(i); else sauve = System.currentTimeMillis(); return new JSONObject().put("ok", true).put("at", sauve); }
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
  public static void main(String[] a) throws Exception { Banc x = new Banc(new File(a[0]), new File(a[1])); int c; while ((c = System.in.read()) >= 0) { if (c == 'q') break; if (c == 'K') Runtime.getRuntime().halt(9); if (c == 's') x.rec("start", Map.of("t", "Enregistrement (2 appuis)")); if (c == 'a') x.rec("stop", Map.of()); if (c == 'p') { JSONObject o = new JSONObject().put("id", Boite.id()).put("k", "partage").put("at", System.currentTimeMillis()).put("txt", "Chant à voir https://youtu.be/dQw4w9WgXcQ").put("f", new JSONArray()); x.b.put(o); x.p.moved(); } if (c == 'm') x.p.moved(); if (c == 'n') { JSONObject o = x.b.kept().get(x.b.kept().size() - 1); x.b.rename(o.getString("id"), "  Idée  de pont "); x.p.moved(); } if (c == 'd') { x.acces = !x.acces; x.p.moved(); } } x.p.stop(); }
}
