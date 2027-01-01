package app.setsnotes;

import android.content.*;

/** Téléphone rallumé ou app mise à jour, ou page silencieuse depuis longtemps : le téléphone ne doit pas rester muet. */
public class Demarrage extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Calme.check(c); Copies.veille(c); }
}
