package app.setsnotes;

import android.app.*;
import android.content.*;
import android.os.Build;

/** « Ne pas déranger » pendant le mode scène : appels et notifications se taisent, puis tout redevient comme avant. */
final class Calme {
  private static final int MODE = NotificationManager.INTERRUPTION_FILTER_ALARMS, ALL = NotificationManager.INTERRUPTION_FILTER_ALL; private static final long SILENCE = 90 * 60_000L;
  static boolean may(Context c) { return c.getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted(); }
  static boolean on(Context c) { return !Reg.get(c, "calme", "").isEmpty(); }
  static synchronized void set(Context c, boolean want) {
    String was = Reg.get(c, "calme", ""); if (want == !was.isEmpty()) return; NotificationManager nm = c.getSystemService(NotificationManager.class);
    if (want) {
      if (!may(c)) return; int f = nm.getCurrentInterruptionFilter(); Reg.p(c).edit().putString("calme", String.valueOf(f)).commit(); // écrit avant : même coupée net, l'app saura quoi remettre
      if (f != NotificationManager.INTERRUPTION_FILTER_NONE) nm.setInterruptionFilter(MODE); watch(c); Reg.log(c, "ne pas déranger");
    } else {
      // Android 15 et plus : c'est notre propre règle qu'on retire, celles de la personne restent. Avant : on remet ce qui y était, sauf si elle l'a changé entre-temps.
      if (may(c)) { int f = ALL; try { f = Integer.parseInt(was); } catch (NumberFormatException e) { /* inconnu */ } if (Build.VERSION.SDK_INT >= 35) nm.setInterruptionFilter(ALL); else if (nm.getCurrentInterruptionFilter() == MODE) nm.setInterruptionFilter(f == NotificationManager.INTERRUPTION_FILTER_UNKNOWN ? ALL : f); }
      Reg.p(c).edit().remove("calme").commit(); c.getSystemService(AlarmManager.class).cancel(alarm(c)); Reg.log(c, "sonnerie remise");
    }
  }
  /** Mode scène oublié ouvert, téléphone éteint puis rangé : au bout d'une heure et demie sans la page, on remet la sonnerie. */
  static void check(Context c) { if (!on(c)) return; Moteur m = Moteur.me; if (m == null || System.currentTimeMillis() - m.pont.web >= SILENCE) { set(c, false); if (m != null) m.changed(); } else watch(c); }
  private static void watch(Context c) { c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + SILENCE + 60_000, alarm(c)); }
  private static PendingIntent alarm(Context c) { return PendingIntent.getBroadcast(c, 0, new Intent(c, Demarrage.class).setAction("calme"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
}
