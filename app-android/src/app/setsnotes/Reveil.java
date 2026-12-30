package app.setsnotes;

import android.app.Activity;
import android.os.*;

/** Réveille l'app en arrière-plan depuis la page (bouton touché), puis rend aussitôt la main. */
public class Reveil extends Activity {
  private boolean done;
  @Override protected void onResume() { super.onResume(); if (done) return; done = true; Moteur.go(this, null); new Handler(Looper.getMainLooper()).postDelayed(() -> { finish(); overridePendingTransition(0, 0); }, 250); }
}
