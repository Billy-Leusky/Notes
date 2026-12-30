package app.setsnotes;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Base64;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Réglages gardés sur le téléphone, et petites questions qu'on se pose partout. */
final class Reg {
  static SharedPreferences p(Context c) { return c.getSharedPreferences("reglages", Context.MODE_PRIVATE); }
  static String get(Context c, String k, String d) { return p(c).getString(k, d); }
  static void set(Context c, String k, String v) { p(c).edit().putString(k, v).apply(); }
  /** Code secret de cette installation : donné à la page à l'ouverture, il l'autorise à utiliser l'enregistreur, la galerie et les widgets. */
  static synchronized String key(Context c) {
    String k = get(c, "k", ""); if (!k.isEmpty()) return k;
    byte[] b = new byte[24]; new SecureRandom().nextBytes(b); k = Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); p(c).edit().putString("k", k).commit(); return k;
  }
  private static Boite box;
  /** La boîte de réception, une seule pour toute l'app. */
  static synchronized Boite box(Context c) { if (box == null) box = new Boite(new java.io.File(c.getFilesDir(), "boite")); return box; }
  static boolean may(Context c, String perm) { return c.checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED; }
  static boolean mic(Context c) { return may(c, android.Manifest.permission.RECORD_AUDIO); }
  static boolean notes(Context c) { return Build.VERSION.SDK_INT < 33 || may(c, android.Manifest.permission.POST_NOTIFICATIONS); }
  static final String BOUTON = "app.setsnotes.rec";
  /** Une seule icône « Enregistrer » : la nôtre s'efface quand la petite app est installée, et revient sinon. */
  static void icon(Context c) { ComponentName n = new ComponentName(c, "app.setsnotes.Icone"); int w = installed(c, BOUTON) ? PackageManager.COMPONENT_ENABLED_STATE_DISABLED : PackageManager.COMPONENT_ENABLED_STATE_DEFAULT; PackageManager m = c.getPackageManager(); if (m.getComponentEnabledSetting(n) != w) m.setComponentEnabledSetting(n, w, PackageManager.DONT_KILL_APP); }
  static boolean installed(Context c, String pkg) { try { c.getPackageManager().getPackageInfo(pkg, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; } }
  static String version(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return ""; } }
  /** Petit journal (20 lignes) montré dans « Diagnostic » : utile pour comprendre à distance un téléphone qu'on n'a pas en main. */
  static synchronized void log(Context c, String s) {
    String t = new SimpleDateFormat("d/M HH:mm:ss", Locale.FRANCE).format(new Date()) + " " + s + "\n" + get(c, "journal", ""); int n = -1; for (int i = 0; i < 20 && (n = t.indexOf('\n', n + 1)) >= 0; i++) { /* 20 lignes */ }
    set(c, "journal", n >= 0 ? t.substring(0, n + 1) : t);
  }
  /** « 3:07 » ou « 1:02:45 » */
  static String time(long ms) { long s = ms / 1000; return s >= 3600 ? String.format(Locale.ROOT, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format(Locale.ROOT, "%d:%02d", s / 60, s % 60); }
}
