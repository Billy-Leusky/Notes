package app.setsnotes;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

/** Petit assembleur de « boîtes » MP4 (chaque boîte : taille, nom de 4 lettres, contenu). */
final class Atom extends ByteArrayOutputStream {
  Atom u8(int... v) { for (int x : v) write(x); return this; }
  Atom u16(int v) { write(v >> 8); write(v); return this; }
  Atom u32(long v) { write((int) (v >> 24)); write((int) (v >> 16)); write((int) (v >> 8)); write((int) v); return this; }
  Atom u64(long v) { return u32(v >>> 32).u32(v); }
  Atom raw(byte[] b) { write(b, 0, b.length); return this; }
  Atom txt(String s) { return raw(s.getBytes(StandardCharsets.ISO_8859_1)); }
  Atom zero(int n) { for (int i = 0; i < n; i++) write(0); return this; }
  /** Boîte « t » qui contient ce qui a été écrit ici. */
  byte[] in(String t) { return box(t, toByteArray()); }
  static byte[] box(String t, byte[]... p) {
    int n = 8; for (byte[] b : p) if (b != null) n += b.length;
    Atom a = new Atom(); a.u32(n).txt(t); for (byte[] b : p) if (b != null) a.raw(b); return a.toByteArray();
  }
}
