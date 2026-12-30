package app.setsnotes.midi;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.net.*;
import java.util.*;

/** Un seul écran : l'état de la liaison, les boutons d'essai, le mode d'emploi. */
public class MainActivity extends Activity {
  private static final int BG = 0xFF0B0806, CARD = 0xFF1C1813, INK = 0xFFF5EFE6, MUTE = 0xFFB9AD9C, GOLD = 0xFFDDB56E, OK = 0xFF7FD6A4, BAD = 0xFFFF8A80;
  private TextView state, hint, addr, sent; private Button power, batt; private LinearLayout box; private final List<Button> tests = new ArrayList<>();
  private final Handler h = new Handler(Looper.getMainLooper()); private final Runnable tick = new Runnable() { public void run() { draw(); h.postDelayed(this, 1500); } };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(BG); getWindow().setNavigationBarColor(BG);
    ScrollView sc = new ScrollView(this); sc.setBackgroundColor(BG); sc.setFitsSystemWindows(true); sc.setFillViewport(true);
    box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(18), dp(20), dp(18), dp(28)); sc.addView(box); setContentView(sc);
    text("Sets & Notes MIDI", 24, INK, true); text("Fait démarrer Logic Pro sur l'iPad avec « Tout filmer ».", 15, MUTE, false);
    LinearLayout c = card(); state = add(c, "", 20, INK, true); hint = add(c, "", 15, MUTE, false); addr = add(c, "", 13, MUTE, false);
    power = button(box, "", GOLD, BG); power.setOnClickListener(v -> { if (MidiService.me == null) on(); else startService(new Intent(this, MidiService.class).setAction("stop")); });
    text("Essayer", 17, INK, true);
    LinearLayout r = new LinearLayout(this); box.addView(r, new LinearLayout.LayoutParams(-1, -2));
    test(r, "● Départ", "rec"); test(r, "■ Arrêt", "stop"); test(r, "▶ Lecture", "play"); sent = text("", 14, MUTE, false);
    batt = button(box, "Garder active écran éteint", CARD, INK); batt.setOnClickListener(v -> { try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); } catch (RuntimeException e) { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } });
    text("Première utilisation", 17, INK, true);
    c = card(); add(c, "1.  iPad et téléphone sur le même Wi-Fi, sans VPN. Ferme TouchDAW.\n\n2.  Sur l'iPad, ouvre RTP-MIDI et coche « Sets & Notes ».\n\n3.  Dans Logic : ⋯ › Learn MIDI. Dans la fenêtre, ⋯ : désactive « Ignore MIDI Notes While Learning ».\n\n4.  Start Learning, touche Enregistrer dans Logic, puis « Départ » ici. Refais-le avec Stop et « Arrêt ».\n\n5.  Dans Sets & Notes : Réglages › Logic Pro (iPad), puis « Relier ».", 15, INK, false);
    Button w = button(box, "Ouvrir Sets & Notes", CARD, INK); w.setOnClickListener(v -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://billy-leusky.github.io/Notes/"))); } catch (RuntimeException e) { /* pas de navigateur */ } });
    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1);
    if (b == null) on();
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); on(); }
  @Override protected void onResume() { super.onResume(); MidiService.ui = this::draw; tick.run(); }
  @Override protected void onPause() { MidiService.ui = null; h.removeCallbacks(tick); super.onPause(); }

  private void on() { if (MidiService.me == null) try { startForegroundService(new Intent(this, MidiService.class)); } catch (RuntimeException e) { MidiService.error = "Android n'a pas permis de démarrer."; } }
  private void test(LinearLayout r, String t, String m) {
    Button x = button(r, t, CARD, INK); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, dp(56), 1); p.setMargins(dp(3), dp(6), dp(3), dp(6)); x.setLayoutParams(p); tests.add(x);
    x.setOnClickListener(v -> { MidiService s = MidiService.me; if (s == null || s.bridge == null) return; Bridge g = s.bridge; new Thread(() -> { int n = g.press(m); h.post(() -> sent.setText(n > 0 ? "Signal envoyé : regarde si Logic réagit." : "Aucun iPad relié : signal non envoyé.")); }).start(); });
  }
  private void draw() {
    MidiService s = MidiService.me; Bridge g = s == null ? null : s.bridge; boolean on = g != null, link = on && !g.rtp.names().isEmpty();
    state.setText((link ? "● " : "○ ") + MidiService.state()); state.setTextColor(link ? OK : on ? GOLD : MUTE);
    boolean vpn = on && g.vpn; String e = MidiService.error;
    hint.setText(!e.isEmpty() ? e : vpn ? "Un VPN est actif sur ce téléphone : coupe-le, il empêche la liaison." : link ? "Prêt. Garde le téléphone sur le même Wi-Fi que l'iPad." : on ? "Sur l'iPad, ouvre RTP-MIDI et coche « Sets & Notes »." : "Touche « Démarrer ».");
    hint.setTextColor(vpn || !e.isEmpty() ? BAD : MUTE);
    addr.setText(on ? "Ajout à la main : " + ip() + "  ·  port " + Bridge.MIDI : ""); power.setText(on ? "Arrêter" : "Démarrer");
    for (Button x : tests) { x.setEnabled(link); x.setAlpha(link ? 1f : .45f); }
    batt.setVisibility(getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()) ? View.GONE : View.VISIBLE);
  }
  private static String ip() {
    String r = "adresse inconnue";
    try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) { if (!n.isUp() || n.isLoopback() || !n.getName().matches("(wlan|ap|swlan|eth).*")) continue; for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address) r = a.getHostAddress(); } } catch (SocketException e) { /* pas de réseau */ }
    return r;
  }

  private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
  private TextView add(ViewGroup g, String s, int sp, int col, boolean bold) { TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(col); if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); t.setPadding(0, dp(4), 0, dp(4)); g.addView(t); return t; }
  private TextView text(String s, int sp, int col, boolean bold) { TextView t = add(box, s, sp, col, bold); if (bold && sp < 20) t.setPadding(0, dp(18), 0, dp(4)); return t; }
  private GradientDrawable round(int col) { GradientDrawable d = new GradientDrawable(); d.setColor(col); d.setCornerRadius(dp(14)); return d; }
  private LinearLayout card() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setBackground(round(CARD)); l.setPadding(dp(16), dp(12), dp(16), dp(12)); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.setMargins(0, dp(10), 0, dp(6)); box.addView(l, p); return l; }
  private Button button(ViewGroup g, String s, int bg, int fg) { Button x = new Button(this); x.setText(s); x.setAllCaps(false); x.setTextSize(16); x.setTextColor(fg); x.setTypeface(Typeface.DEFAULT_BOLD); x.setBackground(round(bg)); x.setStateListAnimator(null); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(54)); p.setMargins(0, dp(8), 0, dp(6)); g.addView(x, p); return x; }
}
