package app.setsnotes;

import android.app.Application;

/** Garde la trace d'un éventuel plantage, visible dans Réglages › Diagnostic. */
public class Appli extends Application {
  @Override public void onCreate() {
    super.onCreate(); Thread.UncaughtExceptionHandler d = Thread.getDefaultUncaughtExceptionHandler();
    Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
      try { StackTraceElement[] s = e.getStackTrace(); StringBuilder b = new StringBuilder("ARRÊT IMPRÉVU " + e); for (int i = 0; i < Math.min(4, s.length); i++) b.append(" < ").append(s[i].getFileName()).append(':').append(s[i].getLineNumber()); Reg.log(this, b.toString().replace('\n', ' ')); Reg.p(this).edit().commit(); } catch (RuntimeException x) { /* tant pis */ }
      if (d != null) d.uncaughtException(t, e);
    });
  }
}
