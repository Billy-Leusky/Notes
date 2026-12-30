package app.setsnotes;

import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import java.io.*;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

/** Copie de sécurité dans un dossier du téléphone, visible dans « Mes fichiers » : Documents › Sets & Notes. */
final class Sauve {
  static final String DIR = Environment.DIRECTORY_DOCUMENTS + "/Sets & Notes"; private static final int KEEP = 14;
  private static SharedPreferences p(Context c) { return c.getSharedPreferences("sauve", Context.MODE_PRIVATE); }
  private static JSONObject no(String why) throws JSONException { return new JSONObject().put("ok", false).put("why", why); }
  static long at(Context c) { return p(c).getLong("at", 0); }

  /** Sons déjà copiés, pour que la page n'envoie que les nouveaux ; ceux effacés du dossier sont oubliés, donc recopiés. */
  static synchronized JSONObject list(Context c) throws JSONException {
    Set<String> there = null; try (Cursor k = c.getContentResolver().query(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), new String[] {MediaStore.MediaColumns._ID}, MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?", new String[] {"%Sets & Notes/%"}, null)) { if (k != null) { there = new HashSet<>(); while (k.moveToNext()) there.add(k.getString(0)); } } catch (RuntimeException e) { Reg.log(c, "dossier illisible : " + e); }
    JSONArray l = new JSONArray(); SharedPreferences.Editor e = p(c).edit(); for (Map.Entry<String, ?> x : p(c).getAll().entrySet()) if (x.getKey().startsWith("s:")) { if (there == null || there.contains(Uri.parse(String.valueOf(x.getValue())).getLastPathSegment())) l.put(x.getKey().substring(2)); else e.remove(x.getKey()); } e.apply(); return new JSONObject().put("ok", true).put("at", at(c)).put("l", l);
  }

  /** Chants, sets et notes : un fichier par jour, les 14 derniers gardés. */
  static synchronized JSONObject data(Context c, File f) throws Exception {
    if (f.length() < 20) return no("vide"); try (RandomAccessFile r = new RandomAccessFile(f, "r")) { int a = r.read(); r.seek(f.length() - 1); if (a != '{' || r.read() != '}') return no("abime"); }
    SharedPreferences p = p(c); Date d = new Date(); String n = "Sauvegarde " + new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(d);
    if (f.length() < p.getLong("t:" + n, 0) * 6 / 10) n += " (" + new SimpleDateFormat("HH'h'mm", Locale.ROOT).format(d) + ")"; // bien plus petite que la précédente du jour : on garde les deux
    String old = p.getString("j:" + n, ""); Uri u = old.isEmpty() ? null : Uri.parse(old); boolean ok = false;
    if (u != null) try { copy(c, f, u); ok = true; } catch (IOException | RuntimeException e) { /* effacée à la main : on la refait */ }
    if (!ok) u = add(c, f, n + ".json", "application/json", DIR); if (u == null) return no("dossier");
    p.edit().putString("j:" + n, u.toString()).putLong("t:" + n, f.length()).putLong("at", d.getTime()).apply();
    List<String> l = new ArrayList<>(); for (String k : p.getAll().keySet()) if (k.startsWith("j:")) l.add(k); Collections.sort(l);
    for (int i = 0; i < l.size() - KEEP; i++) { try { c.getContentResolver().delete(Uri.parse(p.getString(l.get(i), "")), null, null); } catch (RuntimeException e) { /* déjà effacée */ } p.edit().remove(l.get(i)).remove("t:" + l.get(i).substring(2)).apply(); }
    return new JSONObject().put("ok", true).put("at", d.getTime());
  }
  /** Un enregistrement, sous son vrai nom ; jamais deux fois le même. */
  static synchronized JSONObject sound(Context c, File f, Map<String, String> q) throws Exception {
    String id = q.getOrDefault("id", ""); if (!Boite.good(id) || f.length() == 0) return no("vide"); SharedPreferences p = p(c); if (p.contains("s:" + id)) return new JSONObject().put("ok", true).put("double", true);
    String type = q.getOrDefault("type", "").split(";")[0].trim(); if (!type.matches("(audio|video)/[\\w.+-]+")) type = "audio/mp4"; type = type.replace("video/", "audio/"); // le son seul d'un navigateur s'annonce parfois « video »
    String x = type.endsWith("webm") ? ".webm" : type.endsWith("mpeg") || type.endsWith("mp3") ? ".mp3" : type.endsWith("ogg") || type.endsWith("opus") ? ".ogg" : type.contains("wav") ? ".wav" : type.endsWith("flac") ? ".flac" : ".m4a", n = Galerie.clean(q.get("nom"), "Enregistrement") + x;
    Uri u = add(c, f, n, type, DIR + "/Enregistrements"); if (u == null) u = add(c, f, n, type, Galerie.SONS); if (u == null) return no("dossier"); // vieux Android : les sons ne vont que dans Musique
    p.edit().putString("s:" + id, u.toString()).apply(); return new JSONObject().put("ok", true);
  }
  private static Uri add(Context c, File f, String name, String type, String dir) {
    ContentResolver r = c.getContentResolver(); ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, type); v.put(MediaStore.MediaColumns.RELATIVE_PATH, dir); v.put(MediaStore.MediaColumns.IS_PENDING, 1); Uri u = null;
    try { u = r.insert(dir.startsWith("Music") ? MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) : MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v); if (u == null) return null; copy(c, f, u); v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); r.update(u, v, null, null); return u; }
    catch (IOException | RuntimeException e) { Reg.log(c, "sauvegarde : " + e); if (u != null) try { r.delete(u, null, null); } catch (RuntimeException x) { /* tant pis */ } return null; }
  }
  private static void copy(Context c, File f, Uri u) throws IOException { try (InputStream i = new FileInputStream(f); OutputStream o = c.getContentResolver().openOutputStream(u, "rwt")) { if (o == null) throw new IOException("fermé"); byte[] b = new byte[1 << 16]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); } }
}
