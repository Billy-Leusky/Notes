package app.setsnotes;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.*;

/** Appui sur un chant du widget « À travailler » : le joue (rien ne s'ouvre à l'écran), sinon ouvre sa vidéo YouTube, sinon le set. */
public class Ecouter extends Activity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); Intent i = getIntent(); String a = i.getStringExtra("a"), y = i.getStringExtra("y"), s = i.getStringExtra("s");
    try {
      if (a != null && Travail.has(Lecteur.dir(this), a)) Lecteur.go(this, "joue", a);
      else if (y != null && y.matches("[\\w-]{6,20}")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/watch?v=" + y)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
      else startActivity(Accueil.intent(this, s == null || s.isEmpty() ? "" : "set:" + s));
    } catch (RuntimeException e) { Reg.log(this, "écouter : " + e); }
    new Handler(Looper.getMainLooper()).postDelayed(() -> { finish(); overridePendingTransition(0, 0); }, 250);
  }
}
