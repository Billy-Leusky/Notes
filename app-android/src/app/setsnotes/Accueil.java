package app.setsnotes;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;

/** L'icône « Sets & Notes » : démarre l'app et ouvre Sets & Notes en plein écran. Reste invisible dessous, pour s'effacer quand on quitte. */
public class Accueil extends Activity {
  private Navigateur nav; private boolean opened;

  /** Ouvre Sets & Notes à un endroit précis : note, prochain, accordeur, sauvages, partage, set:ID… */
  static Intent intent(Context c, String what) { return new Intent(Intent.ACTION_VIEW, Uri.parse("setsnotes://ouvrir/" + Uri.encode(what)), c, Accueil.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); }
  static PendingIntent open(Context c, String what) { return PendingIntent.getActivity(c, 0, intent(c, what), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); if (b != null && b.getBoolean("opened")) { finish(); return; } // Android avait effacé cet écran : Sets & Notes vient d'être quitté
    Intent i = getIntent(); Uri u = i.getData(); String what = u != null && "ouvrir".equals(u.getHost()) && u.getPath() != null && u.getPath().length() > 1 ? u.getPath().substring(1) : "";
    if ((i.getFlags() & Intent.FLAG_ACTIVITY_NEW_TASK) == 0) { startActivity(new Intent(i).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish(); return; }
    if (Reg.get(this, "vu", "").isEmpty()) { startActivity(new Intent(this, Reglages.class)); finish(); return; } // première ouverture : autorisations et explications
    StringBuilder h = new StringBuilder("#k=").append(Reg.key(this)); if (!what.isEmpty()) h.append("&ouvrir=").append(Uri.encode(what)); h.append("&n=").append(Long.toString(System.currentTimeMillis(), 36)); // jamais deux fois la même adresse : la page ouverte réagit sans se recharger
    nav = new Navigateur(this, Navigateur.SITE + h, () -> { opened = true; overridePendingTransition(0, 0); });
  }
  @Override protected void onResume() { super.onResume(); Reg.icon(this); if (nav != null && !opened) { Moteur.go(this, null); if (!asked) { asked = true; nav.open(); } } }
  private boolean asked;
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putBoolean("opened", opened); }
  @Override protected void onRestart() { super.onRestart(); if (opened) finish(); }
  @Override protected void onDestroy() { if (nav != null) nav.close(); super.onDestroy(); }
}
