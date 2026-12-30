package app.setsnotes;

import java.io.*;
import java.util.*;
import org.json.*;

/** Les sons des deux prochains sets, gardés dans le téléphone pour le widget « À travailler ». Java pur : testé sur un PC. */
final class Travail {
  /** Le premier set à venir parmi ceux que Sets & Notes a donnés ; skip : ceux d'avant à passer. */
  static JSONObject next(JSONObject all, String today, int skip) throws JSONException {
    List<JSONObject> l = new ArrayList<>(); JSONArray a = all.getJSONArray("sets"); for (int i = 0; i < a.length(); i++) if (a.getJSONObject(i).optString("d").compareTo(today) >= 0) l.add(a.getJSONObject(i));
    l.sort(Comparator.comparing(s -> s.optString("d") + s.optString("h"))); return skip < l.size() ? l.get(skip) : null;
  }
  /** Efface les sons devenus inutiles et rend ceux qui manquent (la page les envoie ensuite un par un). */
  static JSONArray sync(File dir, JSONObject all, String today) throws JSONException {
    Set<String> want = new LinkedHashSet<>(); for (int k = 0; k < 2; k++) { JSONObject s = next(all, today, k); JSONArray c = s == null ? null : s.optJSONArray("c"); for (int i = 0; c != null && i < c.length(); i++) { String a = c.getJSONObject(i).optString("a"); if (Boite.good(a)) want.add(a); } }
    File[] f = dir.listFiles(); if (f != null) for (File x : f) if (!want.contains(x.getName())) x.delete();
    JSONArray no = new JSONArray(); for (String a : want) if (!has(dir, a)) no.put(a); return no;
  }
  static boolean has(File dir, String id) { return Boite.good(id) && new File(dir, id).length() > 0; }
  static boolean put(File dir, File f, String id) throws IOException {
    if (!Boite.good(id) || f.length() == 0) return false; dir.mkdirs(); File t = new File(dir, id + ".tmp"), z = new File(dir, id);
    try (InputStream i = new FileInputStream(f); OutputStream o = new FileOutputStream(t)) { byte[] b = new byte[1 << 16]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); } catch (IOException e) { t.delete(); throw e; } return t.renameTo(z);
  }
}
