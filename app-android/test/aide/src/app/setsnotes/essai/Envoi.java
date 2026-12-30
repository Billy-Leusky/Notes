package app.setsnotes.essai;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import java.util.ArrayList;

/** am start -n app.setsnotes.essai/.Envoi --es f "photo.jpg|chant.pdf" --es t image/jpeg [--es x texte] */
public class Envoi extends Activity {
  private boolean sent;
  @Override protected void onResume() {
    super.onResume(); if (sent) { finish(); return; } sent = true; String f = getIntent().getStringExtra("f"), t = getIntent().getStringExtra("t"), x = getIntent().getStringExtra("x"); ArrayList<Uri> l = new ArrayList<>();
    if (f != null) for (String n : f.split("\\|")) l.add(Uri.parse("content://app.setsnotes.essai.fichiers/" + Uri.encode(n)));
    Intent i = new Intent(l.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(t == null ? "text/plain" : t).setClassName("app.setsnotes", "app.setsnotes.Partage").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    if (x != null) i.putExtra(Intent.EXTRA_TEXT, x); if (l.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, l); else if (l.size() == 1) i.putExtra(Intent.EXTRA_STREAM, l.get(0)); startActivity(i);
  }
}
