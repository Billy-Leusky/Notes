package app.setsnotes;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

/**
 * Ce qui attend Sets & Notes : enregistrements faits écran éteint, éléments partagés depuis d'autres apps.
 * Une fiche (id.json) par élément, et ses fichiers (id.0, id.1…). Une fois récupéré par Sets & Notes, un enregistrement
 * reste encore 7 jours ici, par sécurité.
 */
final class Boite {
  static final long KEEP = 7 * 86400_000L; private final File dir;
  Boite(File dir) { this.dir = dir; dir.mkdirs(); }
  static boolean good(String id) { return id != null && id.matches("[A-Za-z0-9-]{6,48}"); }
  static String id() { return UUID.randomUUID().toString(); }
  File file(String id, int n) { return new File(dir, id + "." + n); }
  File raw(String id) { return new File(dir, id + ".aac"); }

  synchronized JSONObject get(String id) {
    if (!good(id)) return null; File f = new File(dir, id + ".json"); if (!f.exists()) return null;
    try (InputStream i = new FileInputStream(f)) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); return new JSONObject(new String(o.toByteArray(), StandardCharsets.UTF_8)); }
    catch (IOException | JSONException e) { return null; }
  }
  synchronized void put(JSONObject o) throws IOException { // écrit à côté puis remplace : jamais de fiche à moitié écrite
    File f = new File(dir, o.optString("id") + ".json"), t = new File(dir, o.optString("id") + ".tmp");
    try (FileOutputStream w = new FileOutputStream(t)) { w.write(o.toString().getBytes(StandardCharsets.UTF_8)); w.getFD().sync(); }
    if (!t.renameTo(f)) throw new IOException("fiche non écrite");
  }
  private List<JSONObject> all() {
    List<JSONObject> l = new ArrayList<>(); String[] ns = dir.list(); if (ns == null) return l;
    for (String n : ns) if (n.endsWith(".json")) { JSONObject o = get(n.substring(0, n.length() - 5)); if (o != null) l.add(o); }
    l.sort((a, b) -> Long.compare(a.optLong("at"), b.optLong("at"))); return l;
  }
  /** À récupérer par Sets & Notes (ni en cours, ni déjà pris), ou renommé depuis. */
  synchronized JSONArray list() { JSONArray r = new JSONArray(); for (JSONObject o : all()) if (!o.optBoolean("brut") && (o.optLong("pris") == 0 || o.has("renom"))) r.put(o); return r; }
  /** Enregistrements encore gardés par sécurité. */
  synchronized List<JSONObject> kept() { List<JSONObject> l = new ArrayList<>(); for (JSONObject o : all()) if ("son".equals(o.optString("k")) && !o.optBoolean("brut")) l.add(o); return l; }
  /** Récupéré par Sets & Notes : un partage est effacé, un enregistrement est gardé encore quelques jours. */
  synchronized void taken(String id, String t) throws IOException { JSONObject o = get(id); if (o == null) return; if ("son".equals(o.optString("k"))) { if (t.isEmpty() || t.equals(o.optString("t"))) o.remove("renom"); try { o.put("pris", System.currentTimeMillis()); } catch (JSONException e) { throw new IOException(e); } put(o); } else drop(id); }
  /** Nouveau nom, donné sur le téléphone. Si Sets & Notes l'a déjà pris (ou est en train), il lui est redit. */
  synchronized boolean rename(String id, String t) { JSONObject o = get(id); t = t.replaceAll("\\s+", " ").trim(); if (o == null || t.isEmpty()) return false; if (t.equals(o.optString("t"))) return true; try { put(o.put("t", t).put("renom", 1)); return true; } catch (IOException | JSONException e) { return false; } }
  /** Redonne à Sets & Notes tous les enregistrements gardés (si l'un manque dans l'app). */
  synchronized int again() { int n = 0; for (JSONObject o : kept()) if (o.optLong("pris") != 0) { o.remove("pris"); try { put(o.put("encore", 1)); n++; } catch (IOException | JSONException e) { /* au suivant */ } } return n; }
  synchronized void drop(String id) { if (!good(id)) return; String[] ns = dir.list(); if (ns != null) for (String n : ns) if (n.startsWith(id + ".")) new File(dir, n).delete(); }

  /** Au démarrage : enregistrement coupé net (téléphone éteint, app fermée de force) → récupéré ; vieux éléments → effacés. */
  synchronized int tidy(String running, long now) {
    int n = 0;
    for (JSONObject o : all()) {
      String id = o.optString("id"); if (id.equals(running)) continue;
      if (o.optBoolean("brut")) { try { if (finish(o, true)) n++; else drop(id); } catch (IOException | JSONException e) { /* réessai au prochain démarrage */ } continue; }
      long t = o.optLong("pris"); if (t != 0 && now - t > KEEP) drop(id);
    }
    String[] ns = dir.list(); if (ns != null) for (String x : ns) { int p = x.indexOf('.'); if (p > 0 && !x.endsWith(".json") && !new File(dir, x.substring(0, p) + ".json").exists() && now - new File(dir, x).lastModified() > 86400_000L) new File(dir, x).delete(); }
    return n;
  }
  /** Enregistrement terminé : fabrique le .m4a et complète la fiche. false : rien d'audible (moins de 0,2 s). */
  boolean finish(JSONObject o, boolean saved) throws IOException, JSONException {
    String id = o.getString("id"); File a = raw(id), m = file(id, 0); long ms = a.exists() ? Mp4.son(a, m, o.optLong("at")) : 0; if (ms < 200) return false;
    o.remove("brut"); o.put("d", ms / 1000.0).put("s", m.length()).put("type", "audio/mp4"); if (saved) o.put("t", o.optString("t", "Enregistrement") + " (récupéré)");
    put(o); a.delete(); return true;
  }
}
