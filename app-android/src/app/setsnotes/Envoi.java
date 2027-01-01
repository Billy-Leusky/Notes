package app.setsnotes;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.*;
import java.util.*;

/** « Envoyer plusieurs vidéos » touché dans la page : ouvre le partage du téléphone avec les copies de la galerie. Chrome, lui, refuse plus de 50 Mo. */
public class Envoi extends Activity {
  static final int MAX = 100;
  static List<String> ids(String s) { List<String> l = new ArrayList<>(); if (s != null) for (String x : s.split(",")) if (Boite.good(x) && !l.contains(x) && l.size() < MAX) l.add(x); return l; }
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); Uri d = getIntent().getData(); ArrayList<Uri> l = new ArrayList<>();
    if (b == null && d != null) for (String id : ids(d.getQueryParameter("ids"))) { Uri u = Galerie.of(this, id); if (u != null) l.add(u); }
    if (!l.isEmpty()) try {
      Intent i = l.size() == 1 ? new Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, l.get(0)) : new Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, l);
      ClipData c = ClipData.newUri(getContentResolver(), "Vidéos", l.get(0)); for (int n = 1; n < l.size(); n++) c.addItem(new ClipData.Item(l.get(n)));
      i.setType("video/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).setClipData(c);
      startActivity(Intent.createChooser(i, null).putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new ComponentName[] {new ComponentName(this, Partage.class)}));
    } catch (RuntimeException e) { Reg.log(this, "envoi : " + e); }
    finish(); overridePendingTransition(0, 0);
  }
}
