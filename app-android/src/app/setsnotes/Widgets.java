package app.setsnotes;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.os.*;
import android.view.View;
import android.widget.RemoteViews;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.*;
import java.util.*;
import org.json.*;

/** Contenu des trois widgets de l'écran d'accueil : prochain set, enregistrer, raccourcis. */
final class Widgets {
  private static int[] ids(Context c, Class<?> k) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, k)); }
  static int count(Context c) { try { return ids(c, WidgetSet.class).length + ids(c, WidgetRec.class).length + ids(c, WidgetBoutons.class).length; } catch (RuntimeException e) { return 0; } }
  private static PendingIntent web(Context c, String what) { return Accueil.open(c, what); }

  // ---------- Prochain set ----------
  static void sets(Context c) { try { for (int i : ids(c, WidgetSet.class)) set(c, i); } catch (RuntimeException e) { Reg.log(c, "widget : " + e); } }
  /** Le premier set à venir, parmi ceux que Sets & Notes a donnés (il avance donc tout seul de jour en jour). */
  static JSONObject next(Context c) {
    File f = new File(c.getFilesDir(), "sets.json"); if (!f.exists()) return null;
    try (InputStream i = new FileInputStream(f)) {
      ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n);
      JSONArray l = new JSONObject(new String(o.toByteArray(), StandardCharsets.UTF_8)).getJSONArray("sets"); String today = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
      JSONObject best = null; for (int k = 0; k < l.length(); k++) { JSONObject s = l.getJSONObject(k); String d = s.optString("d"); if (d.compareTo(today) >= 0 && (best == null || (d + s.optString("h")).compareTo(best.optString("d") + best.optString("h")) < 0)) best = s; } return best == null ? new JSONObject() : best;
    } catch (IOException | JSONException e) { return null; }
  }
  static String when(String iso) {
    try {
      Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).parse(iso); Calendar a = Calendar.getInstance(), t = Calendar.getInstance(); a.setTime(d); for (Calendar k : new Calendar[] {a, t}) { k.set(Calendar.HOUR_OF_DAY, 12); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0); }
      long n = Math.round((a.getTimeInMillis() - t.getTimeInMillis()) / 86400_000.0); String day = new SimpleDateFormat("EEEE d MMMM", Locale.FRANCE).format(d); return (n == 0 ? "aujourd'hui" : n == 1 ? "demain · " + day : day).toUpperCase(Locale.FRANCE);
    } catch (ParseException e) { return ""; }
  }
  static void set(Context c, int id) {
    AppWidgetManager m = AppWidgetManager.getInstance(c); RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_set); JSONObject s = next(c); boolean no = s == null || s.length() == 0;
    Bundle o = m.getAppWidgetOptions(id); boolean land = c.getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE; int h = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 150); float fs = c.getResources().getConfiguration().fontScale;
    int room = (int) ((h - 22 - 40 - 6 - 24 * fs - 18 * fs) / 24); JSONArray l = no ? null : s.optJSONArray("c"); int n = l == null ? 0 : l.length(), show = Math.max(0, Math.min(n, room)); if (show < n && show > 0 && room < n) show--; // la dernière ligne dit combien il en reste
    v.setTextViewText(R.id.quand, no ? "PROCHAIN SET" : when(s.optString("d"))); v.setTextViewText(R.id.nom, s == null ? "Ouvre Sets & Notes" : no ? "Aucun set à venir" : s.optString("n", "Set"));
    String ou = no ? s == null ? "Le prochain set s'affichera ici." : "" : join(s.optString("h").replace(':', 'h'), s.optString("p"), n == 0 ? "" : n + (n > 1 ? " chants" : " chant")); v.setTextViewText(R.id.ou, ou); v.setViewVisibility(R.id.ou, ou.isEmpty() ? View.GONE : View.VISIBLE);
    v.removeAllViews(R.id.chants);
    for (int i = 0; i < show; i++) { JSONObject x = l.optJSONObject(i); if (x == null) continue; RemoteViews w = new RemoteViews(c.getPackageName(), R.layout.w_chant); w.setTextViewText(R.id.n, String.valueOf(i + 1)); w.setTextViewText(R.id.titre, x.optString("t")); w.setTextViewText(R.id.ton, x.optString("k")); v.addView(R.id.chants, w); }
    if (show > 0 && show < n) { RemoteViews w = new RemoteViews(c.getPackageName(), R.layout.w_chant); w.setTextViewText(R.id.n, "+"); w.setTextViewText(R.id.titre, (n - show) + (n - show > 1 ? " autres chants" : " autre chant")); w.setTextColor(R.id.titre, c.getColor(R.color.gris)); w.setTextViewText(R.id.ton, ""); v.addView(R.id.chants, w); }
    v.setOnClickPendingIntent(android.R.id.background, web(c, no ? "" : "set:" + s.optString("id"))); boolean on = Moteur.me != null && Moteur.me.recording();
    v.setImageViewResource(R.id.rec, on ? R.drawable.w_stop : R.drawable.w_rec); v.setContentDescription(R.id.rec, c.getString(on ? R.string.arreter : R.string.enregistrer)); v.setOnClickPendingIntent(R.id.rec, Enregistrer.open(c, "bascule")); m.updateAppWidget(id, v);
  }
  private static String join(String... p) { StringBuilder b = new StringBuilder(); for (String s : p) if (!s.isEmpty()) b.append(b.length() > 0 ? " · " : "").append(s); return b.toString(); }

  // ---------- Enregistrer, raccourcis ----------
  /** Montre l'enregistrement en cours (durée, bouton arrêter) sur tous les widgets. */
  static void recording(Context c, boolean on, long ms, boolean wait) { try { AppWidgetManager m = AppWidgetManager.getInstance(c); for (int i : ids(c, WidgetRec.class)) m.updateAppWidget(i, rec(c, on, ms, wait)); for (int i : ids(c, WidgetBoutons.class)) m.updateAppWidget(i, buttons(c, on)); sets(c); } catch (RuntimeException e) { Reg.log(c, "widget : " + e); } }
  static void refresh(Context c) { Moteur s = Moteur.me; recording(c, s != null && s.recording(), s == null ? 0 : s.ms(), s != null && (s.paused() || s.muted())); }
  private static RemoteViews rec(Context c, boolean on, long ms, boolean wait) {
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_rec); v.setImageViewResource(R.id.rond, on ? R.drawable.w_stop : R.drawable.w_rec); v.setContentDescription(R.id.rond, c.getString(on ? R.string.arreter : R.string.enregistrer));
    v.setViewVisibility(R.id.mot, on ? View.GONE : View.VISIBLE); v.setViewVisibility(R.id.temps, on ? View.VISIBLE : View.GONE); v.setChronometer(R.id.temps, SystemClock.elapsedRealtime() - ms, null, on && !wait); v.setOnClickPendingIntent(android.R.id.background, Enregistrer.open(c, "bascule")); return v;
  }
  private static RemoteViews buttons(Context c, boolean on) {
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_boutons); String s = c.getString(on ? R.string.arreter : R.string.enregistrer); v.setImageViewResource(R.id.b_rond, on ? R.drawable.w_stop : R.drawable.w_rec); v.setTextViewText(R.id.b_mot, s); v.setContentDescription(R.id.b_rec, s);
    v.setOnClickPendingIntent(R.id.b_rec, Enregistrer.open(c, "bascule")); v.setOnClickPendingIntent(R.id.b_note, web(c, "note")); v.setOnClickPendingIntent(R.id.b_set, web(c, "prochain")); v.setOnClickPendingIntent(R.id.b_acc, web(c, "accordeur")); return v;
  }
}
