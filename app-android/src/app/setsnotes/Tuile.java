package app.setsnotes;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.*;

/** Bouton « Enregistrer » du volet rapide (en balayant depuis le haut de l'écran, même téléphone verrouillé). L'app le met à jour dès que ça change (Moteur.tile). */
public class Tuile extends TileService {
  private static Tuile me; // déjà à l'écoute : Android n'appelle plus onStartListening, on met à jour directement

  /** Remet le bouton à jour s'il est à l'écoute. À appeler sur le fil principal. */
  static void refresh() { if (me != null) me.show(); }

  @Override public void onStartListening() { me = this; show(); }
  @Override public void onStopListening() { if (me == this) me = null; }
  @Override public void onDestroy() { if (me == this) me = null; super.onDestroy(); }

  private void show() {
    Tile t = getQsTile(); if (t == null) return; Moteur m = Moteur.me; boolean on = m != null && m.recording(), pause = on && (m.paused() || m.muted());
    t.setState(on ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE); t.setLabel(getString(on ? R.string.arreter : R.string.enregistrer)); t.setSubtitle(on ? pause ? "En pause" : "En cours" : null); t.updateTile();
  }

  @SuppressLint("StartActivityAndCollapseDeprecated") @Override public void onClick() {
    if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(Enregistrer.open(this, "bascule")); else startActivityAndCollapse(Enregistrer.intent(this, "bascule").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
  }
}
