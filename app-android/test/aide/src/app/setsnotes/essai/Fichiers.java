package app.setsnotes.essai;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

public class Fichiers extends ContentProvider {
  private File f(Uri u) { return new File(getContext().getFilesDir(), new File(u.getLastPathSegment()).getName()); }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { String n = u.getLastPathSegment(); return n.endsWith(".jpg") ? "image/jpeg" : n.endsWith(".pdf") ? "application/pdf" : n.endsWith(".mp4") ? "video/mp4" : n.endsWith(".m4a") ? "audio/mp4" : "application/octet-stream"; }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}); c.addRow(new Object[] {u.getLastPathSegment(), f(u).length()}); return c; }
  @Override public ParcelFileDescriptor openFile(Uri u, String m) throws FileNotFoundException { return ParcelFileDescriptor.open(f(u), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
