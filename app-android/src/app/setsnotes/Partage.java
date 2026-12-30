package app.setsnotes;

import android.app.Activity;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.*;

/** « Partager vers Sets & Notes » depuis n'importe quelle app : texte, lien, audio, image, PDF, vidéo. Copie ici, puis ouvre Sets & Notes, qui demande où ranger. */
public class Partage extends Activity {
  private volatile boolean stop; private ProgressBar bar; private TextView what; private final Handler h = new Handler(Looper.getMainLooper());

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); if (b != null) { finish(); return; } Intent i = getIntent(); List<Uri> l = new ArrayList<>(); String a = i.getAction();
    if (Intent.ACTION_SEND_MULTIPLE.equals(a)) { ArrayList<Uri> x = list(i); if (x != null) for (Uri u : x) if (u != null) l.add(u); } else { Uri u = one(i); if (u != null) l.add(u); } l.removeIf(u -> !"content".equals(u.getScheme()));
    CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT); String txt = t == null ? "" : t.toString(), sub = i.getStringExtra(Intent.EXTRA_SUBJECT); if (l.isEmpty() && txt.trim().isEmpty()) { Toast.makeText(this, "Rien à ajouter dans Sets & Notes.", Toast.LENGTH_LONG).show(); finish(); return; }
    Ui u = new Ui(this); FrameLayout f = new FrameLayout(this); f.setBackgroundColor(0x99000000); LinearLayout c = u.col(); c.setBackground(u.round(u.col(R.color.carte), 24)); c.setPadding(u.dp(22), u.dp(20), u.dp(22), u.dp(12)); c.addView(u.text("Ajout dans Sets & Notes", 18, u.col(R.color.encre), true)); what = u.text("Copie…", 14, u.col(R.color.gris), false); what.setMaxLines(1); what.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE); c.addView(what, u.lp(-1, -2, 0, 0, 6, 0, 10));
    bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); bar.setMax(1000); bar.setProgressTintList(android.content.res.ColorStateList.valueOf(u.col(R.color.or_plein))); c.addView(bar, Ui.lp(-1, u.dp(6), 0)); Button no = u.button("Annuler", 0, u.col(R.color.or), v -> { stop = true; finish(); }); c.addView(no, u.lp(-1, -2, 0, 0, 8, 0, 0)); FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(Math.min(u.dp(380), getResources().getDisplayMetrics().widthPixels - u.dp(48)), -2, Gravity.CENTER); f.addView(c, p); f.setVisibility(View.INVISIBLE); h.postDelayed(() -> f.setVisibility(View.VISIBLE), 350); setContentView(f); // un petit partage passe sans rien afficher
    new Thread(() -> take(l, txt, sub == null ? "" : sub, i.getType())).start();
  }
  @SuppressWarnings("deprecation") private static Uri one(Intent i) { return Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class) : i.getParcelableExtra(Intent.EXTRA_STREAM); }
  @SuppressWarnings("deprecation") private static ArrayList<Uri> list(Intent i) { return Build.VERSION.SDK_INT >= 33 ? i.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri.class) : i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); }

  private void take(List<Uri> l, String txt, String sub, String type) {
    Boite box = Reg.box(this); String id = Boite.id(), err = null; JSONArray fs = new JSONArray(); int bad = 0;
    try {
      for (Uri u : l) {
        if (stop) break; String name = "", mime = getContentResolver().getType(u); long size = 0; if (mime == null || mime.contains("*") || mime.equals("application/octet-stream") && type != null && !type.contains("*")) mime = type == null || type.contains("*") ? "application/octet-stream" : type;
        try (Cursor k = getContentResolver().query(u, new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}, null, null, null)) { if (k != null && k.moveToFirst()) { name = k.getString(0); size = k.isNull(1) ? 0 : k.getLong(1); } } catch (RuntimeException e) { /* sans nom */ }
        if (name == null || name.isEmpty()) name = u.getLastPathSegment() == null ? "Fichier" : u.getLastPathSegment().replaceAll(".*/", ""); File out = box.file(id, fs.length()); if (size + (100L << 20) > getFilesDir().getUsableSpace()) { err = "Pas assez de place sur le téléphone."; break; }
        String n = name; h.post(() -> what.setText(n)); long done = 0, all = size;
        try (InputStream in = getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(out)) { if (in == null) throw new IOException("vide"); byte[] b = new byte[1 << 17]; int k; while (!stop && (k = in.read(b)) > 0) { o.write(b, 0, k); done += k; if (all > 0) { int v = (int) (done * 1000 / all); h.post(() -> bar.setProgress(v)); } } } catch (IOException | RuntimeException e) { Reg.log(this, "partage : " + e); out.delete(); bad++; continue; }
        if (done == 0) { out.delete(); bad++; continue; } fs.put(new JSONObject().put("n", name).put("type", mime).put("s", done));
      }
      if (!stop && err == null && fs.length() == 0 && txt.trim().isEmpty()) err = "Ce fichier n'a pas pu être lu."; if (stop || err != null) box.drop(id);
      else { box.put(new JSONObject().put("id", id).put("k", "partage").put("at", System.currentTimeMillis()).put("txt", txt.length() > 200_000 ? txt.substring(0, 200_000) : txt).put("sub", sub).put("f", fs)); if (Moteur.me != null) Moteur.me.pont.moved(); }
    } catch (IOException | JSONException e) { box.drop(id); err = "L'ajout n'a pas marché."; Reg.log(this, "partage : " + e); }
    String s = err != null ? err : bad > 0 ? bad + (bad > 1 ? " fichiers n'ont pas pu être lus." : " fichier n'a pas pu être lu.") : null; boolean ok = err == null && !stop;
    h.post(() -> { if (s != null) Toast.makeText(this, s, Toast.LENGTH_LONG).show(); if (ok && !isFinishing()) startActivity(Accueil.intent(this, "partage")); finish(); overridePendingTransition(0, 0); });
  }
}
