package app.setsnotes;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.util.Locale;

/**
 * L'écran d'enregistrement, et ce que lancent les deux appuis sur le bouton d'alimentation, la deuxième icône, le widget et le
 * volet rapide. S'affiche par-dessus l'écran verrouillé : on peut poser un repère ou arrêter sans déverrouiller.
 */
public class Enregistrer extends Activity {
  static Intent intent(Context c, String what) { return new Intent(Intent.ACTION_VIEW, Uri.parse("setsnotes://" + what), c, Enregistrer.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); }
  /** bascule : démarre ou arrête ; voir : montre seulement l'enregistrement en cours. */
  static PendingIntent open(Context c, String what) { return PendingIntent.getActivity(c, 0, intent(c, what), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
  private static final int INK = 0xFFF5EFE6, MUTE = 0xFFB9AD9C, GOLD = 0xFFDDB56E, RED = 0xFFC8372D, DARK = 0xFF1C1813; private static long lastGo;

  private Ui ui; private TextView state, time, name, hint; private Onde wave; private LinearLayout live, after, pause, mark; private Button a1, a2, a3, ren; private EditText edit; private String id = "", titre = ""; private String want, mode = ""; private long asked, closeAt; private boolean stay;
  private final Handler h = new Handler(Looper.getMainLooper()); private final Runnable tick = new Runnable() { @Override public void run() { draw(); h.postDelayed(this, 66); } };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC); ui = new Ui(this); LinearLayout l = ui.col(); l.setBackgroundColor(0xFF000000); l.setFitsSystemWindows(true); l.setClipToPadding(false);
    LinearLayout in = ui.col(); in.setGravity(Gravity.CENTER_HORIZONTAL); in.setPadding(ui.dp(24), ui.dp(20), ui.dp(24), ui.dp(20)); l.addView(in, Ui.lp(-1, -1, 1));
    state = ui.text("", 15, MUTE, true); state.setGravity(Gravity.CENTER); state.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE); in.addView(state, Ui.lp(-1, -2, 0));
    time = ui.text("0:00", 68, INK, false); time.setTypeface(Typeface.create("sans-serif-light", Typeface.NORMAL)); time.setFontFeatureSettings("tnum"); time.setGravity(Gravity.CENTER); time.setIncludeFontPadding(false); time.setMaxLines(1); in.addView(time, ui.lp(-1, -2, 0, 0, 14, 0, 4));
    name = ui.text("", 15, MUTE, false); name.setGravity(Gravity.CENTER); name.setMaxLines(2); in.addView(name, Ui.lp(-1, -2, 0));
    edit = new EditText(this); edit.setTextColor(INK); edit.setTextSize(18); edit.setBackground(ui.round(DARK, 14)); edit.setPadding(ui.dp(16), ui.dp(14), ui.dp(16), ui.dp(14)); edit.setSingleLine(true); edit.setSelectAllOnFocus(true); edit.setContentDescription("Nom de l'enregistrement"); edit.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES); edit.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_DONE); edit.setFilters(new android.text.InputFilter[] {new android.text.InputFilter.LengthFilter(120)}); edit.setOnEditorActionListener((v, a, e) -> { named(true); return true; }); edit.setVisibility(View.GONE); in.addView(edit, ui.lp(-1, -2, 0, 0, 14, 0, 0)); wave = new Onde(this); in.addView(wave, ui.lp(-1, 0, 1, 0, 14, 0, 14));
    live = ui.row(); live.setGravity(Gravity.CENTER); live.setClipChildren(false); mark = ui.big(R.drawable.ic_repere, "Repère", 72, DARK, GOLD, v -> order("marque")); LinearLayout stop = ui.big(R.drawable.ic_stop, "Arrêter", 96, RED, 0xFFFFFFFF, v -> order("stop")); pause = ui.big(R.drawable.ic_pause, "Pause", 72, DARK, INK, v -> order(rec() && Moteur.me.paused() ? "resume" : "pause"));
    live.addView(mark, Ui.lp(0, -2, 1)); live.addView(stop, Ui.lp(0, -2, 1)); live.addView(pause, Ui.lp(0, -2, 1)); in.addView(live, Ui.lp(-1, -2, 0));
    after = ui.col(); a1 = ui.button("", GOLD, 0xFF2A1F08, null); a2 = ui.button("", DARK, INK, null); a3 = ui.button("Fermer", 0x00000000, MUTE, v -> finish()); after.addView(a1, ui.lp(-1, -2, 0, 0, 0, 0, 10)); ren = ui.button("Renommer", DARK, INK, v -> rename()); after.addView(ren, ui.lp(-1, -2, 0, 0, 0, 0, 10)); after.addView(a2, ui.lp(-1, -2, 0, 0, 0, 0, 4)); after.addView(a3, Ui.lp(-1, -2, 0)); in.addView(after, Ui.lp(-1, -2, 0));
    hint = ui.text("", 13, MUTE, false); hint.setGravity(Gravity.CENTER); in.addView(hint, ui.lp(-1, -2, 0, 0, 16, 0, 0)); setContentView(l);
    if (b == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) take(getIntent()); else mode = rec() ? "rec" : "pret";
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); if (hasWindowFocus() || resumed) go(); }
  private boolean resumed;
  @Override protected void onResume() { super.onResume(); resumed = true; go(); tick.run(); }
  @Override protected void onPause() { named(true); resumed = false; h.removeCallbacks(tick); super.onPause(); }
  @Override public void onUserInteraction() { stay = true; }

  /** Ce qu'on nous demande : l'icône et les deux appuis du bouton d'alimentation démarrent, ou font ce qui est choisi dans les réglages si ça enregistre déjà. */
  private void take(Intent i) {
    Uri u = i.getData(); String w = u != null ? u.getHost() : "icone"; closeAt = 0; stay = false; if (w == null) w = "voir";
    if (w.equals("icone")) w = rec() ? Reg.get(this, "deux", "stop") : "start"; else if (w.equals("bascule")) w = rec() ? "stop" : "start";
    if (!w.equals("voir")) { long t = SystemClock.elapsedRealtime(); if (t - lastGo < 1200) w = "voir"; else lastGo = t; } // deux ordres collés : un seul compte
    want = w;
  }
  /** Donner un nom à ce qu'on vient d'enregistrer. Quitter l'écran garde ce qui est écrit ; « Annuler » garde l'ancien nom. */
  private void rename() { stay = true; closeAt = 0; mode = "nom"; edit.setText(titre); edit.setVisibility(View.VISIBLE); draw(); edit.requestFocus(); edit.postDelayed(() -> { if (mode.equals("nom")) getSystemService(android.view.inputmethod.InputMethodManager.class).showSoftInput(edit, 0); }, 120); }
  private void named(boolean keep) {
    if (!mode.equals("nom")) return; mode = "garde"; getSystemService(android.view.inputmethod.InputMethodManager.class).hideSoftInputFromWindow(edit.getWindowToken(), 0); edit.setVisibility(View.GONE); String t = edit.getText().toString().trim();
    if (keep && !t.isEmpty() && !t.equals(titre)) { if (Reg.box(this).rename(id, t)) { titre = t; if (Moteur.me != null) Moteur.me.pont.moved(); } else Toast.makeText(this, "Le nom n'a pas pu être changé.", Toast.LENGTH_LONG).show(); }
  }
  private static boolean rec() { Moteur m = Moteur.me; return m != null && m.recording(); }
  private void go() {
    String w = want; want = null; if (w == null) return; mode = rec() ? "rec" : "pret"; if (w.equals("voir")) return;
    if (w.equals("start")) start(); else order(w);
  }
  private void start() {
    if (!Reg.mic(this)) { mode = "perm"; if (!locked()) ask(); return; }
    if (Moteur.me != null) Moteur.me.fail = ""; mode = "depart"; asked = SystemClock.elapsedRealtime(); Moteur.go(this, "start");
  }
  private void order(String w) { if (!rec()) return; if (w.equals("stop")) { mode = "fin"; asked = SystemClock.elapsedRealtime(); } Moteur.me.ask(w); }
  private void ask() { String[] p = Build.VERSION.SDK_INT >= 33 && !Reg.notes(this) ? new String[] {Manifest.permission.RECORD_AUDIO, Manifest.permission.POST_NOTIFICATIONS} : new String[] {Manifest.permission.RECORD_AUDIO}; requestPermissions(p, 1); }
  @Override public void onRequestPermissionsResult(int n, String[] p, int[] r) { super.onRequestPermissionsResult(n, p, r); if (Reg.mic(this)) want = "start"; else { mode = "perm"; if (r.length > 0 && !shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) refused = true; } if (resumed) go(); }
  private boolean refused;
  private boolean locked() { return getSystemService(KeyguardManager.class).isKeyguardLocked(); }
  /** Demande de déverrouiller si besoin, puis continue. */
  private void unlocked(Runnable r) { if (!locked()) { r.run(); return; } getSystemService(KeyguardManager.class).requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() { @Override public void onDismissSucceeded() { r.run(); } }); }

  private void draw() {
    Moteur m = Moteur.me; boolean on = rec(); long t = SystemClock.elapsedRealtime(); if (on) named(true); // un autre enregistrement commence
    if (on && !mode.equals("fin")) mode = "rec"; else if (!on && mode.equals("rec") || !on && mode.equals("fin")) { mode = m != null && !m.lastSaved.isEmpty() ? "garde" : "vide"; closeAt = stay ? 0 : t + (mode.equals("garde") ? 8000 : 4000); if (mode.equals("garde")) { id = m.lastSaved; org.json.JSONObject o = Reg.box(this).get(id); titre = o == null ? "" : o.optString("t"); } }
    else if (mode.equals("depart") && m != null && !m.fail.isEmpty()) mode = "rate"; else if (mode.equals("depart") && t - asked > 7000) mode = "rate";
    if (closeAt != 0 && !stay && t > closeAt) { finish(); return; }
    boolean go = mode.equals("rec") || mode.equals("depart") || mode.equals("fin"), hush = on && m.muted(), wait = on && m.paused(); live.setVisibility(go ? View.VISIBLE : View.GONE); after.setVisibility(go ? View.GONE : View.VISIBLE); boolean nom = mode.equals("nom"); time.setVisibility(nom ? View.GONE : View.VISIBLE); name.setVisibility(nom ? View.GONE : View.VISIBLE); a3.setVisibility(nom ? View.GONE : View.VISIBLE); ren.setVisibility(mode.equals("garde") ? View.VISIBLE : View.GONE); live.setAlpha(mode.equals("rec") ? 1 : .4f);
    Enregistreur e = on ? m.recorder() : null; if (e != null) wave.e = e; else if (mode.equals("pret") || mode.equals("perm") || mode.equals("depart")) wave.e = null; wave.dim = !on || wait || hush; wave.marks = on ? m.markTimes() : wave.marks; wave.invalidate();
    switch (mode) {
      case "depart": say("Démarrage…", MUTE, 0, "", ""); break;
      case "fin": say("Je range l'enregistrement…", MUTE, m == null ? 0 : m.ms(), "", ""); break;
      case "rec": { int n = m.marks(); say(hush ? "Micro pris par une autre app (appel ?)" : wait ? "En pause" : "●  Enregistrement en cours", hush || wait ? GOLD : 0xFFFF6B60, m.ms(), m.title() + (m.mic().isEmpty() ? "" : "\n" + m.mic()), "Tu peux éteindre l'écran : ça continue."); Ui.name(pause, wait ? R.drawable.ic_play : R.drawable.ic_pause, wait ? "Reprendre" : "Pause"); Ui.name(mark, R.drawable.ic_repere, n == 0 ? "Repère" : "Repère · " + n); break; }
      case "garde": { say("✓  Enregistrement gardé", 0xFF7FD6A4, m == null ? 0 : m.lastMs, titre + "\nIl t'attend dans Sets & Notes.", ""); buttons("Ouvrir dans Sets & Notes", v -> unlocked(() -> { startActivity(Accueil.intent(this, "sauvages")); finish(); }), "Nouvel enregistrement", v -> start()); break; }
      case "nom": say("Nom de l'enregistrement", MUTE, 0, "", ""); buttons("Valider", v -> named(true), "Annuler", v -> named(false)); break;
      case "vide": say("Rien n'a été enregistré", MUTE, 0, "", ""); buttons("Enregistrer", v -> start(), null, null); break;
      case "perm": say("Autorise le micro pour enregistrer", GOLD, 0, refused ? "Réglages › Autorisations › Microphone › « Autoriser »" : locked() ? "Déverrouille le téléphone une première fois." : "Une seule fois : ensuite, ça démarre tout de suite.", ""); buttons(refused ? "Ouvrir les autorisations" : "Autoriser le micro", v -> unlocked(() -> { if (refused) startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); else ask(); }), null, null); break;
      case "rate": { String f = m == null ? Moteur.error : m.fail; say(f.equals("place") ? "Plus assez de place sur le téléphone" : f.equals("micro") ? "Le micro est déjà pris" : "Ça n'a pas démarré", 0xFFFF8A80, 0, f.equals("place") ? "Libère au moins 150 Mo, puis réessaie." : f.equals("micro") ? "Un appel ou une autre app l'utilise sans doute. Ferme-la, puis réessaie." : f.length() > 6 ? f : "Réessaie ; si ça continue, ouvre Sets & Notes une fois.", ""); buttons("Réessayer", v -> start(), null, null); break; }
      default: say("Prêt à enregistrer", MUTE, 0, "Même écran éteint.", ""); buttons("Enregistrer", v -> start(), "Réglages de l'app", v -> unlocked(() -> { startActivity(new Intent(this, Reglages.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish(); }));
    }
  }
  private void say(String s, int c, long ms, String n, String x) { if (!s.contentEquals(state.getText())) { state.setText(s); state.setTextColor(c); } String t = Reg.time(ms); if (!t.contentEquals(time.getText())) time.setText(t); if (!n.contentEquals(name.getText())) name.setText(n); if (!x.contentEquals(hint.getText())) hint.setText(x); }
  private void buttons(String s1, View.OnClickListener o1, String s2, View.OnClickListener o2) { if (!s1.contentEquals(a1.getText())) a1.setText(s1); a1.setOnClickListener(o1); a2.setVisibility(s2 == null ? View.GONE : View.VISIBLE); if (s2 != null && !s2.contentEquals(a2.getText())) a2.setText(s2); a2.setOnClickListener(o2); }
}
