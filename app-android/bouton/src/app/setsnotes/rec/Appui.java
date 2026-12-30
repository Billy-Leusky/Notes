package app.setsnotes.rec;

import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.widget.Toast;

/** Passe la main à l'écran d'enregistrement de Sets & Notes, puis s'efface une fois recouvert : plus tôt, l'écran verrouillé d'Android 11 repasserait devant. */
public class Appui extends Activity {
 
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); if (b != null) { finish(); return; }
    try { startActivity(new Intent(Intent.ACTION_MAIN).setClassName("app.setsnotes", "app.setsnotes.Enregistrer").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); overridePendingTransition(0, 0); }
    catch (ActivityNotFoundException | SecurityException e) { Toast.makeText(this, "Installe d'abord l'app « Sets & Notes ».", Toast.LENGTH_LONG).show(); finish(); }
    getWindow().getDecorView().postDelayed(this::finish, 3000); // jamais de voile invisible qui reste
  }
  @Override protected void onStop() { super.onStop(); finish(); }
}
