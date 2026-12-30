package app.setsnotes;

import android.Manifest;
import android.app.Activity;
import android.app.StatusBarManager;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.content.pm.*;
import android.content.res.ColorStateList;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.net.*;
import java.util.*;
import java.util.function.*;
import org.json.JSONObject;

/** Première ouverture (autorisations, deux appuis, widgets) et réglages propres au téléphone. */
public class Reglages extends Activity {
  private Ui u; private LinearLayout box; private final List<Runnable> live = new ArrayList<>(); private int ink, mute, gold, card, green, red; private boolean first; private ScrollView sc;
  private final Handler h = new Handler(Looper.getMainLooper()); private final Runnable tick = new Runnable() { @Override public void run() { for (Runnable r : live) r.run(); h.postDelayed(this, 1000); } };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); u = new Ui(this); ink = u.col(R.color.encre); mute = u.col(R.color.gris); gold = u.col(R.color.or); card = u.col(R.color.carte); green = u.col(R.color.vert); red = u.col(R.color.rouge); first = Reg.get(this, "vu", "").isEmpty();
    LinearLayout root = u.col(); root.setFitsSystemWindows(true); root.setBackgroundColor(u.col(R.color.fond)); sc = new ScrollView(this); sc.setClipToPadding(false); box = u.col(); box.setPadding(u.dp(18), u.dp(18), u.dp(18), u.dp(18)); sc.addView(box); root.addView(sc, Ui.lp(-1, 0, 1));
    TextView t = u.text(first ? "Bienvenue" : "Réglages de l'app", 28, ink, true); box.addView(t); box.addView(u.text(first ? "Ton compte, tes sets et tes notes sont là, comme sur le web. En plus, sur ce téléphone : l'enregistrement écran éteint, tes vidéos dans la galerie, les widgets et Logic Pro." : "Ce qui est propre à ce téléphone. Le reste se règle dans Sets & Notes.", 15, mute, false), u.lp(-1, -2, 0, 0, 4, 0, 6));

    LinearLayout c = card(first ? "Trois autorisations" : "Autorisations");
    step(c, "Micro", "Pour enregistrer, même écran éteint.", "Autoriser", () -> Reg.mic(this), v -> perm(Manifest.permission.RECORD_AUDIO));
    if (Build.VERSION.SDK_INT >= 33) step(c, "Notifications", "Le bouton « Enregistrer » et la durée, toujours visibles.", "Autoriser", () -> Reg.notes(this), v -> perm(Manifest.permission.POST_NOTIFICATIONS));
    step(c, "Batterie", "Empêche le téléphone de couper l'app écran éteint.", "Autoriser", () -> getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()), v -> open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())), new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)));
    if (Reg.installed(this, "app.setsnotes.midi")) step(c, "Ancienne app « Sets & Notes MIDI »", "Celle-ci la remplace : elles ne peuvent pas marcher ensemble.", "Désinstaller", () -> !Reg.installed(this, "app.setsnotes.midi"), v -> open(new Intent(Intent.ACTION_DELETE, Uri.parse("package:app.setsnotes.midi")), new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:app.setsnotes.midi"))));

    if (!first) { c = card("Mode culte"); step(c, "Ne pas déranger", "En mode scène, appels et notifications se taisent. La sonnerie revient quand tu en sors.", "Autoriser", () -> Calme.may(this), v -> open(new Intent("android.settings.NOTIFICATION_POLICY_ACCESS_DETAIL_SETTINGS", Uri.parse("package:" + getPackageName())), new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))); }

    c = card("Deux appuis sur le bouton d'alimentation"); p(c, "Une fois réglé, deux appuis rapides lancent un enregistrement, où que tu sois.");
    step(c, "1.  Le bouton « Enregistrer »", "Une toute petite app à part : la liste de Samsung n'en montre qu'une ligne chacune.", "Installer", () -> Reg.installed(this, Reg.BOUTON), v -> { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/Billy-Leusky/Notes/releases/download/app-android/Enregistrer.apk")); open(i, i); });
    p(c, "2.  Ouvre Paramètres › Fonctions avancées › Bouton latéral (ou « Touche latérale »).\n3.  Active « Double appui » (ou « Double pression »).\n4.  Choisis « Ouvrir une application » (ou « Applications »), puis « Enregistrer », l'icône ronde au micro rouge."); act(c, "Ouvrir les paramètres", v -> sideKey());
    LinearLayout two = choice(c, "Deux appuis pendant un enregistrement", "deux", "stop", "Arrêter", "stop", "Repère", "marque", "Voir", "voir"); two.setTag("deux"); p(c, "Sans regarder l'écran : une vibration franche, ça enregistre ; une double vibration qui finit longue, c'est gardé.");

    c = card("À portée de main"); boolean pin = AppWidgetManager.getInstance(this).isRequestPinAppWidgetSupported();
    if (pin) { tool(c, "Prochain set", "Widget : date, lieu, chants et tonalités.", v -> pin(WidgetSet.class)); tool(c, "À travailler", "Widget : écouter chaque chant du prochain set.", v -> pin(WidgetTravail.class)); tool(c, "Enregistrer", "Widget : un bouton rouge, avec la durée.", v -> pin(WidgetRec.class)); tool(c, "Raccourcis", "Widget : enregistrer, note, set, accordeur.", v -> pin(WidgetBoutons.class)); } else p(c, "Widgets : appui long sur l'écran d'accueil › Widgets › Sets & Notes.");
    if (Build.VERSION.SDK_INT >= 33) tool(c, "Volet rapide", "Un bouton « Enregistrer » en balayant depuis le haut.", v -> tile()); p(c, "Autre raccourci : garde le doigt sur l'icône de l'app (nouvelle note, prochain set, accordeur).");

    if (!first) {
      c = card("Enregistrement"); choice(c, "Son", "mode", "music", "Musique", "music", "Voix", "voice"); p(c, "Musique : son brut en stéréo. Voix : bruit de fond réduit."); choice(c, "Micro branché (USB, casque)", "ext", "1", "L'utiliser", "1", "L'ignorer", "0");
      TextView k = p(c, ""); Button r = act(c, "Les renvoyer dans Sets & Notes", v -> { int n = Reg.box(this).again(); if (Moteur.me != null) Moteur.me.pont.moved(); say(n == 0 ? "Ils y sont déjà en attente." : n + (n > 1 ? " enregistrements renvoyés." : " enregistrement renvoyé.")); }), w = act(c, "Les copier dans le téléphone", v -> copy());
      Runnable kept = () -> { List<JSONObject> l = Reg.box(this).kept(); long s = 0; for (JSONObject o : l) s += o.optLong("s"); k.setText(l.isEmpty() ? "Après chaque enregistrement, une copie reste 7 jours sur le téléphone, par sécurité." : l.size() + (l.size() > 1 ? " enregistrements gardés" : " enregistrement gardé") + " par sécurité (" + Math.max(1, s >> 20) + " Mo) : 7 jours après leur arrivée dans Sets & Notes."); r.setVisibility(l.isEmpty() ? View.GONE : View.VISIBLE); w.setVisibility(l.isEmpty() ? View.GONE : View.VISIBLE); }; fresh.add(kept);

      c = card("Logic Pro (iPad)"); logicSwitch(c); TextView s = p(c, ""); live.add(() -> { Moteur m = Moteur.me; boolean on = m != null && m.logic(), rel = on && !m.pont.peers().isEmpty(); s.setText(m == null ? "App arrêtée." : !on ? "Liaison éteinte." : m.pont.vpn ? "Un VPN est actif : coupe-le, il empêche la liaison avec l'iPad." : rel ? "● " + m.link() : "Sur l'iPad, ouvre RTP-MIDI et coche « Sets & Notes ». Même Wi-Fi que ce téléphone.\nAjout à la main : " + ip() + ", port " + Pont.MIDI); s.setTextColor(on && m.pont.vpn ? red : rel ? green : mute); });

      List<String> l = Navigateur.all(this); if (l.size() > 1) { c = card("Navigateur"); p(c, "Sets & Notes s'ouvre avec celui où ton compte et tes vidéos sont gardés."); String now = Navigateur.choose(this); RadioGroup g = new RadioGroup(this); for (String x : l) { RadioButton b1 = new RadioButton(this); b1.setText(Navigateur.name(this, x)); b1.setTextColor(ink); b1.setTextSize(16); b1.setButtonTintList(ColorStateList.valueOf(gold)); b1.setMinHeight(u.dp(48)); b1.setId(View.generateViewId()); g.addView(b1); b1.setChecked(x.equals(now)); b1.setOnClickListener(v -> Reg.set(this, "nav", x)); } c.addView(g); }

      c = card("Diagnostic"); TextView d = p(c, ""); d.setTextIsSelectable(true); live.add(() -> { String x = diag(); if (!x.contentEquals(d.getText())) d.setText(x); }); act(c, "Copier", v -> { getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Diagnostic", diag())); if (Build.VERSION.SDK_INT < 33) say("Copié"); });
    }
    LinearLayout foot = u.col(); foot.setPadding(u.dp(18), u.dp(8), u.dp(18), u.dp(12)); foot.addView(u.button(first ? "Ouvrir Sets & Notes" : "Revenir à Sets & Notes", u.col(R.color.or_plein), u.col(R.color.sur_or), v -> leave()), Ui.lp(-1, -2, 0)); root.addView(foot, Ui.lp(-1, -2, 0)); setContentView(root);
  }
  private final List<Runnable> fresh = new ArrayList<>();
  @Override protected void onResume() { super.onResume(); Reg.icon(this); Moteur.go(this, null); for (Runnable r : fresh) r.run(); tick.run(); }
  @Override protected void onPause() { h.removeCallbacks(tick); super.onPause(); }
  private void leave() { Reg.set(this, "vu", "1"); startActivity(Accueil.intent(this, "")); finish(); }

  // ---------- Morceaux d'écran ----------
  private LinearLayout card(String title) { TextView t = u.text(title, 17, ink, true); if (Build.VERSION.SDK_INT >= 28) t.setAccessibilityHeading(true); box.addView(t, u.lp(-1, -2, 0, 4, 18, 0, 8)); LinearLayout l = u.col(); l.setBackground(u.round(card, 18)); l.setPadding(u.dp(16), u.dp(8), u.dp(16), u.dp(12)); box.addView(l, Ui.lp(-1, -2, 0)); return l; }
  private TextView p(LinearLayout c, String s) { TextView t = u.text(s, 14, mute, false); t.setPadding(0, u.dp(6), 0, u.dp(4)); c.addView(t); return t; }
  private Button act(LinearLayout c, String s, View.OnClickListener on) { Button b = u.button(s, u.col(R.color.fond), gold, on); c.addView(b, u.lp(-1, -2, 0, 0, 6, 0, 4)); return b; }
  private LinearLayout line(LinearLayout c, String title, String sub, View end) { LinearLayout r = u.row(), t = u.col(); r.setPadding(0, u.dp(8), 0, u.dp(8)); t.addView(u.text(title, 16, ink, true)); t.addView(u.text(sub, 13.5f, mute, false)); r.addView(t, u.lp(0, -2, 1, 0, 0, 12, 0)); r.addView(end, Ui.lp(-2, -2, 0)); c.addView(r); return r; }
  /** Une autorisation : bouton tant qu'elle manque, coche verte ensuite. */
  private void step(LinearLayout c, String title, String sub, String go, BooleanSupplier ok, View.OnClickListener on) {
    FrameLayout f = new FrameLayout(this); Button b = small(go, on); TextView y = u.text("✓", 22, green, true); y.setContentDescription("Fait"); y.setPadding(u.dp(12), 0, u.dp(8), 0); f.addView(b); f.addView(y); line(c, title, sub, f); live.add(() -> { boolean k = ok.getAsBoolean(); b.setVisibility(k ? View.GONE : View.VISIBLE); y.setVisibility(k ? View.VISIBLE : View.GONE); });
  }
  private Button small(String s, View.OnClickListener on) { Button b = u.button(s, u.col(R.color.or_plein), u.col(R.color.sur_or), on); b.setTextSize(14); b.setMinHeight(u.dp(44)); b.setMinimumHeight(u.dp(44)); b.setMinWidth(0); b.setMinimumWidth(0); return b; }
  private void tool(LinearLayout c, String title, String sub, View.OnClickListener on) { Button b = u.button("Ajouter", u.col(R.color.fond), gold, on); b.setTextSize(14); b.setMinHeight(u.dp(44)); b.setMinimumHeight(u.dp(44)); b.setMinWidth(0); b.setMinimumWidth(0); b.setContentDescription("Ajouter : " + title); line(c, title, sub, b); }
  /** Choix entre deux ou trois possibilités, gardé tout de suite. */
  private LinearLayout choice(LinearLayout c, String title, String key, String def, String... kv) {
    TextView t = u.text(title, 15, ink, true); t.setPadding(0, u.dp(10), 0, u.dp(6)); c.addView(t); LinearLayout r = u.row(); r.setBackground(u.round(u.col(R.color.fond), 14)); r.setPadding(u.dp(3), u.dp(3), u.dp(3), u.dp(3)); List<Button> l = new ArrayList<>(); Runnable[] show = {null};
    for (int i = 0; i < kv.length; i += 2) { String v = kv[i + 1]; Button b = u.button(kv[i], 0, ink, x -> { Reg.set(this, key, v); if (key.equals("mode") && Moteur.me != null) Moteur.me.pont.moved(); show[0].run(); }); b.setTextSize(14); b.setMinHeight(u.dp(44)); b.setMinimumHeight(u.dp(44)); b.setTag(v); l.add(b); r.addView(b, Ui.lp(0, -2, 1)); }
    show[0] = () -> { String now = Reg.get(this, key, def); for (Button b : l) { boolean on = now.equals(b.getTag()); b.setBackground(u.touch(on ? u.col(R.color.or_plein) : 0, 12)); b.setTextColor(on ? u.col(R.color.sur_or) : ink); b.setSelected(on); } }; show[0].run(); fresh.add(show[0]); c.addView(r); return r;
  }
  @SuppressWarnings("deprecation") private void logicSwitch(LinearLayout c) { Switch s = new Switch(this); s.setMinHeight(u.dp(48)); s.setContentDescription("Liaison avec Logic Pro"); s.setChecked(!Reg.get(this, "logic", "1").equals("0")); s.setOnCheckedChangeListener((v, on) -> { if (Moteur.me != null) Moteur.me.logic(on); else Reg.set(this, "logic", on ? "1" : "0"); }); fresh.add(() -> s.setChecked(!Reg.get(this, "logic", "1").equals("0"))); line(c, "Liaison Wi-Fi", "« Tout filmer » démarre aussi l'enregistrement dans Logic.", s); }
  private void say(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }

  // ---------- Actions ----------
  private void perm(String p) { if (asked.contains(p) && !shouldShowRequestPermissionRationale(p)) open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())), new Intent(Settings.ACTION_SETTINGS)); else { asked.add(p); requestPermissions(new String[] {p}, 1); } } // refusé deux fois : Android ne redemande plus, on ouvre la page des autorisations
  private final Set<String> asked = new HashSet<>();
  @Override public void onRequestPermissionsResult(int n, String[] p, int[] r) { super.onRequestPermissionsResult(n, p, r); Moteur.go(this, null); for (Runnable x : live) x.run(); }
  private void open(Intent i, Intent or) { try { startActivity(i); } catch (RuntimeException e) { try { startActivity(or); } catch (RuntimeException f) { say("Ouvre les Paramètres du téléphone."); } } }
  private void pin(Class<?> k) { if (!AppWidgetManager.getInstance(this).requestPinAppWidget(new ComponentName(this, k), null, null)) say("Appui long sur l'écran d'accueil › Widgets › Sets & Notes."); }
  @android.annotation.TargetApi(33) private void tile() { getSystemService(StatusBarManager.class).requestAddTileService(new ComponentName(this, Tuile.class), getString(R.string.enregistrer), Icon.createWithResource(this, R.drawable.ic_micro), getMainExecutor(), r -> { if (r == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED) say("Il y est déjà : balaie depuis le haut de l'écran."); }); }
  private void copy() { say("Copie…"); new Thread(() -> { int n = 0; Boite b = Reg.box(this); for (JSONObject o : b.kept()) if (Galerie.sound(this, b.file(o.optString("id"), 0), o.optString("t"), o.optLong("at"))) n++; int k = n; h.post(() -> say(k == 0 ? "Rien n'a pu être copié." : k + (k > 1 ? " enregistrements copiés" : " enregistrement copié") + " dans Musique › Sets & Notes.")); }).start(); }
  /** Samsung ne documente pas l'adresse de cette page : on la cherche dans les Paramètres, sinon on ouvre les Paramètres. */
  private void sideKey() {
    for (String w : new String[] {"functionkey", "sidekey", "sidebutton", "usefulfeature", "advancedfeature"}) for (String a : settings()) if (a.toLowerCase(Locale.ROOT).contains(w)) try { startActivity(new Intent().setClassName("com.android.settings", a).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); Reg.log(this, "bouton latéral : " + a); return; } catch (RuntimeException e) { /* fermée aux autres apps : suivante */ }
    open(new Intent(Settings.ACTION_SETTINGS), new Intent(Settings.ACTION_SETTINGS));
  }
  private List<String> settings() { List<String> l = new ArrayList<>(); try { ActivityInfo[] a = getPackageManager().getPackageInfo("com.android.settings", PackageManager.GET_ACTIVITIES).activities; if (a != null) for (ActivityInfo x : a) if (x.exported && x.enabled) l.add(x.name); } catch (PackageManager.NameNotFoundException | RuntimeException e) { /* illisible */ } return l; }

  private String diag() { Moteur m = Moteur.me; String n = Navigateur.choose(this); return "Version " + Reg.version(this) + " · Android " + Build.VERSION.RELEASE + " · " + Build.MODEL + "\nApp " + (m == null ? "arrêtée" : "active") + (Moteur.error.isEmpty() ? "" : " · " + Moteur.error) + " · " + (n == null ? "aucun navigateur" : Navigateur.name(this, n)) + "\n\n" + Reg.get(this, "journal", ""); }
  static String ip() {
    String r = "adresse inconnue"; try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) { if (!n.isUp() || n.isLoopback() || !n.getName().matches("(wlan|ap|swlan|eth).*")) continue; for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address) r = a.getHostAddress(); } } catch (SocketException e) { /* pas de réseau */ } return r;
  }
}
