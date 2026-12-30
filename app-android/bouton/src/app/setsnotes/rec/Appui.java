package app.setsnotes.rec;

import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.widget.Toast;

/** Passe la main à l'écran d'enregistrement de Sets & Notes, puis s'efface. */
public class Appui extends Activity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    try { startActivity(new Intent(Intent.ACTION_MAIN).setClassName("app.setsnotes", "app.setsnotes.Enregistrer").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); overridePendingTransition(0, 0); }
    catch (ActivityNotFoundException | SecurityException e) { Toast.makeText(this, "Installe d'abord l'app « Sets & Notes ».", Toast.LENGTH_LONG).show(); }
    finish();
  }
}
