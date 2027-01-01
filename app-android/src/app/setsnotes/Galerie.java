package app.setsnotes;

import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

/** Copie une vidéo dans la galerie du téléphone, album « Sets & Notes ». */
final class Galerie {
  static final String VIDEOS = "Movies/Sets & Notes", SONS = "Music/Sets & Notes";

  static JSONObject save(Context c, File f, Map<String, String> q) throws Exception {
    String nom = clean(q.get("nom"), "Vidéo"), type = q.getOrDefault("type", "video/mp4"), id = q.getOrDefault("id", ""); long t0 = 0; try { t0 = Long.parseLong(q.getOrDefault("t0", "0")); } catch (NumberFormatException e) { /* date inconnue */ } if (t0 <= 0) t0 = System.currentTimeMillis();
    if (!type.matches("video/[\\w.+-]+")) type = "video/mp4"; SharedPreferences p = c.getSharedPreferences("galerie", Context.MODE_PRIVATE); String old = Boite.good(id) ? p.getString(id, "") : "";
    if (!old.isEmpty() && there(c, Uri.parse(old))) return new JSONObject().put("ok", true).put("double", true); // déjà dans la galerie
    ContentResolver r = c.getContentResolver(); ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, nom); v.put(MediaStore.MediaColumns.MIME_TYPE, type); v.put(MediaStore.MediaColumns.RELATIVE_PATH, VIDEOS); v.put(MediaStore.MediaColumns.DATE_TAKEN, t0); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
    Uri u = r.insert(MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v); if (u == null) return new JSONObject().put("ok", false).put("why", "galerie"); boolean done = false, normal = false;
    try {
      if (type.contains("mp4")) try { normal = Mp4.film(f, () -> new ParcelFileDescriptor.AutoCloseOutputStream(r.openFileDescriptor(u, "rwt")), t0); } catch (IOException | RuntimeException e) { Reg.log(c, "vidéo copiée telle quelle : " + e); }
      if (!normal) try (InputStream i = new FileInputStream(f); OutputStream o = r.openOutputStream(u, "rwt")) { byte[] b = new byte[1 << 17]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); }
      ContentValues w = new ContentValues(); w.put(MediaStore.MediaColumns.IS_PENDING, 0); r.update(u, w, null, null); done = true;
    } finally { if (!done) r.delete(u, null, null); }
    if (Boite.good(id)) p.edit().putString(id, u.toString()).apply(); return new JSONObject().put("ok", true).put("normal", normal).put("dossier", "Sets & Notes");
  }
  /** Copie un enregistrement gardé dans les fichiers du téléphone (Musique › Sets & Notes). */
  static boolean sound(Context c, File f, String title, long at) {
    ContentResolver r = c.getContentResolver(); ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, clean(title, "Enregistrement") + ".m4a"); v.put(MediaStore.MediaColumns.MIME_TYPE, "audio/mp4"); v.put(MediaStore.MediaColumns.RELATIVE_PATH, SONS); v.put(MediaStore.MediaColumns.DATE_TAKEN, at); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
    Uri u = null;
    try {
      u = r.insert(MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v); if (u == null) return false;
      try (InputStream i = new FileInputStream(f); OutputStream o = r.openOutputStream(u)) { byte[] b = new byte[1 << 16]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); }
      v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); r.update(u, v, null, null); return true;
    } catch (IOException | RuntimeException e) { Reg.log(c, "copie : " + e); if (u != null) r.delete(u, null, null); return false; }
  }
  /** La copie dans la galerie d'une vidéo de Sets & Notes, si elle y est encore. */
  static Uri of(Context c, String id) { String s = Boite.good(id) ? c.getSharedPreferences("galerie", Context.MODE_PRIVATE).getString(id, "") : ""; if (s.isEmpty()) return null; Uri u = Uri.parse(s); return there(c, u) ? u : null; }
  private static boolean there(Context c, Uri u) { try (Cursor k = c.getContentResolver().query(u, new String[] {MediaStore.MediaColumns._ID}, null, null, null)) { return k != null && k.moveToFirst(); } catch (RuntimeException e) { return false; } }
  static String clean(String s, String d) { s = s == null ? "" : s.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-").trim(); if (s.length() > 120) { int p = s.lastIndexOf('.'); String x = p > 0 && s.length() - p < 6 ? s.substring(p) : ""; s = s.substring(0, 110) + x; } return s.isEmpty() ? d : s; }
}
