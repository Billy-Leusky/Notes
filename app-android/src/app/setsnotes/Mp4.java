package app.setsnotes;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Fichiers MP4, sans jamais ré-encoder (aucune perte de qualité) :
 * - film() : une vidéo filmée par Chrome est un MP4 « en morceaux », que la galerie lit mal (durée, avance rapide, vignette) ;
 *   on en refait un MP4 normal, daté du jour du tournage.
 * - son() : l'enregistrement brut (ADTS, écrit au fil de l'eau) devient un .m4a normal.
 * Java pur, sans Android : testé sur un PC.
 */
final class Mp4 {
  static final class Ints { int[] a = new int[256]; int n; void add(int v) { if (n == a.length) a = Arrays.copyOf(a, n * 2); a[n++] = v; } }
  static final class Longs { long[] a = new long[64]; int n; void add(long v) { if (n == a.length) a = Arrays.copyOf(a, n * 2); a[n++] = v; } }
  static final class Track {
    int id, scale = 1, defDur, defSize, defFlags, lang = 0x55c4; boolean video, ctts; int glue = 1; byte[] stsd, hdlr, mhd, dinf, view; // view : fin de « tkhd » (rotation, largeur, hauteur)
    long start = -1, sum; final Ints size = new Ints(), dur = new Ints(), cts = new Ints(); final BitSet key = new BitSet();
    final Longs from = new Longs(), to = new Longs(), len = new Longs(); final Ints per = new Ints(); // morceaux : place dans l'ancien et le nouveau fichier, octets, images
    void add(int s, int d, int c, boolean k) { if (k) key.set(size.n); size.add(s); dur.add(d); cts.add(c); if (c != 0) ctts = true; sum += d; }
    void piece(long off, long bytes, int n) { from.add(off); to.add(0); len.add(bytes); per.add(n); }
    long ms() { return sum * 1000 / scale; }
  }
  private static final long T1904 = 2082844800L; // les dates MP4 partent de 1904
  static final int[] RATES = {96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350};

  // ---------- Son ----------
  /** En-tête d'une trame AAC (7 octets). */
  static byte[] adts(int len, int rate, int ch) {
    int f = 0; while (f < RATES.length - 1 && RATES[f] != rate) f++;
    int n = len + 7; return new byte[] {(byte) 0xff, (byte) 0xf1, (byte) (1 << 6 | f << 2 | ch >> 2), (byte) ((ch & 3) << 6 | n >> 11), (byte) (n >> 3), (byte) ((n & 7) << 5 | 0x1f), (byte) 0xfc};
  }
  /** ADTS → .m4a ; rend la durée en ms (0 : rien d'utilisable). Une dernière trame coupée est simplement laissée de côté. */
  static long son(File in, File out, long dateMs) throws IOException {
    Track t = new Track(); t.id = 1; int rate = 0, ch = 0, fi = 0; long max = 0, bytes = 0;
    try (DataInputStream d = new DataInputStream(new BufferedInputStream(new FileInputStream(in), 1 << 16))) {
      long pos = 0, end = in.length(); byte[] h = new byte[7];
      while (pos + 7 < end) {
        d.readFully(h); if ((h[0] & 0xff) != 0xff || (h[1] & 0xf6) != 0xf0) break;
        int n = (h[3] & 3) << 11 | (h[4] & 0xff) << 3 | (h[5] & 0xff) >> 5, skip = (h[1] & 1) == 0 ? 9 : 7; if (n <= skip || pos + n > end) break;
        if (rate == 0) { fi = h[2] >> 2 & 15; if (fi >= RATES.length) break; rate = RATES[fi]; ch = (h[2] & 1) << 2 | (h[3] & 0xff) >> 6; }
        for (int left = n - 7; left > 0; ) { int k = d.skipBytes(left); if (k <= 0) throw new EOFException(); left -= k; }
        t.add(n - skip, 1024, 0, true); t.piece(pos + skip, n - skip, 1); bytes += n - skip; max = Math.max(max, n - skip); pos += n;
      }
    }
    if (t.size.n == 0) return 0;
    t.scale = rate; long bps = bytes * 8 * rate / (t.sum == 0 ? 1 : t.sum), peak = max * 8 * rate / 1024;
    byte[] asc = {(byte) (2 << 3 | fi >> 1), (byte) ((fi & 1) << 7 | ch << 3)}; // AAC-LC
    byte[] dec = new Atom().u8(0x40, 0x15, 0).u16((int) Math.min(0xffff, max * 2)).u32(peak).u32(bps).u8(5, asc.length).raw(asc).toByteArray();
    byte[] es = new Atom().u32(0).u8(3, 3 + 2 + dec.length + 3).u16(1).u8(0).u8(4, dec.length).raw(dec).u8(6, 1, 2).in("esds");
    byte[] mp4a = Atom.box("mp4a", new Atom().zero(6).u16(1).zero(8).u16(ch).u16(16).u32(0).u32((long) rate << 16).toByteArray(), es);
    t.stsd = Atom.box("stsd", new Atom().u32(0).u32(1).toByteArray(), mp4a);
    t.hdlr = new Atom().u32(0).u32(0).txt("soun").zero(12).txt("Son\0").in("hdlr"); t.mhd = new Atom().u32(0).u32(0).in("smhd"); t.dinf = dinf();
    t.glue = 47; write(in, () -> new FileOutputStream(out), Collections.singletonList(t), 1000, dateMs, "M4A "); return t.ms(); // ≈ 1 s par morceau
  }

  // ---------- Vidéo ----------
  /** Où écrire le résultat : ouvert seulement si la vidéo est bien à refaire. */
  interface Out { FileOutputStream open() throws IOException; }
  private static final class Box { String type; long start, body, end; }
  private static int u32(byte[] b, int o) { return ByteBuffer.wrap(b).getInt(o); }
  private static long u64(byte[] b, int o) { return ByteBuffer.wrap(b).getLong(o); }
  /** Boîtes contenues dans b entre deux positions : {type, début, contenu, fin}. */
  private static List<int[]> kids(byte[] b, int from, int to) {
    List<int[]> l = new ArrayList<>(); int o = from;
    while (o + 8 <= to) { long n = u32(b, o) & 0xffffffffL; int h = 8; if (n == 1 && o + 16 <= to) { n = u64(b, o + 8); h = 16; } else if (n == 0) n = to - o; if (n < h || o + n > to) break; l.add(new int[] {u32(b, o + 4), o, o + h, (int) (o + n)}); o += (int) n; }
    return l;
  }
  private static int code(String s) { return ByteBuffer.wrap(s.getBytes(StandardCharsets.ISO_8859_1)).getInt(); }
  private static int[] kid(byte[] b, int[] p, String t) { if (p == null) return null; int c = code(t); for (int[] k : kids(b, p[2], p[3])) if (k[0] == c) return k; return null; }
  private static byte[] cut(byte[] b, int[] k) { return k == null ? null : Arrays.copyOfRange(b, k[1], k[3]); }
  private static byte[] dinf() { return Atom.box("dinf", Atom.box("dref", new Atom().u32(0).u32(1).toByteArray(), new Atom().u32(1).in("url "))); }

  /** Vidéo en morceaux → MP4 normal. false : déjà un fichier normal (ou un autre format), à garder tel quel. */
  static boolean film(File in, Out out, long dateMs) throws IOException {
    try (RandomAccessFile f = new RandomAccessFile(in, "r")) {
      long size = f.length(), pos = 0; List<Track> tr = null; int scale = 1000; boolean frag = false; byte[] h = new byte[16];
      while (pos + 8 <= size) {
        f.seek(pos); f.readFully(h, 0, 8); long n = u32(h, 0) & 0xffffffffL; int hd = 8; String type = new String(h, 4, 4, StandardCharsets.ISO_8859_1);
        if (pos == 0 && !type.equals("ftyp") && !type.equals("styp") && !type.equals("moov")) return false;
        if (n == 1) { if (pos + 16 > size) break; f.readFully(h, 8, 8); n = u64(h, 8); hd = 16; } else if (n == 0) n = size - pos;
        if (n < hd) break;
        boolean head = type.equals("moov"), piece = type.equals("moof");
        if (head || piece) {
          if (pos + n > size || n > 64 << 20) break; // coupé au milieu : on garde ce qui précède
          byte[] b = new byte[(int) n]; f.seek(pos); f.readFully(b); int[] all = {0, 0, hd, (int) n};
          if (head) { tr = tracks(b, all); int[] mv = kid(b, all, "mvhd"); if (mv != null) scale = u32(b, mv[2] + (b[mv[2]] == 1 ? 20 : 12)); }
          else if (tr != null) { frag = true; fragment(b, all, pos, size, tr); }
        }
        pos += n;
      }
      if (!frag) return false;
      List<Track> l = new ArrayList<>(); for (Track t : tr) if (t.size.n > 0 && t.stsd != null) l.add(t); if (l.isEmpty()) return false;
      write(in, out, l, scale <= 0 ? 1000 : scale, dateMs, "isom"); return true;
    }
  }

  private static List<Track> tracks(byte[] b, int[] moov) {
    List<Track> l = new ArrayList<>(); int[] mvex = null;
    for (int[] k : kids(b, moov[2], moov[3])) {
      if (k[0] == code("mvex")) mvex = k; if (k[0] != code("trak")) continue;
      int[] tk = kid(b, k, "tkhd"), md = kid(b, k, "mdia"), mh = kid(b, md, "mdhd"), hd = kid(b, md, "hdlr"), mi = kid(b, md, "minf"), sd = kid(b, kid(b, mi, "stbl"), "stsd"); if (tk == null || mh == null || hd == null || sd == null) continue;
      Track t = new Track(); t.id = u32(b, tk[2] + (b[tk[2]] == 1 ? 20 : 12)); int p = mh[2] + (b[mh[2]] == 1 ? 20 : 12); t.scale = Math.max(1, u32(b, p)); int lg = p + (b[mh[2]] == 1 ? 12 : 8); if (lg + 2 <= mh[3]) t.lang = (b[lg] & 0xff) << 8 | b[lg + 1] & 0xff;
      t.view = Arrays.copyOfRange(b, tk[3] - 60, tk[3]); t.video = u32(b, hd[2] + 8) == code("vide"); if (!t.video && u32(b, hd[2] + 8) != code("soun")) continue;
      t.hdlr = cut(b, hd); t.mhd = cut(b, kid(b, mi, t.video ? "vmhd" : "smhd")); t.dinf = cut(b, kid(b, mi, "dinf")); t.stsd = cut(b, sd);
      if (t.mhd == null) t.mhd = t.video ? new Atom().u32(1).zero(8).in("vmhd") : new Atom().u32(0).u32(0).in("smhd"); if (t.dinf == null) t.dinf = dinf();
      l.add(t);
    }
    if (mvex != null) for (int[] x : kids(b, mvex[2], mvex[3])) if (x[0] == code("trex")) for (Track t : l) if (u32(b, x[2] + 4) == t.id) { t.defDur = u32(b, x[2] + 12); t.defSize = u32(b, x[2] + 16); t.defFlags = u32(b, x[2] + 20); }
    return l;
  }

  private static void fragment(byte[] b, int[] moof, long at, long size, List<Track> tr) {
    for (int[] tf : kids(b, moof[2], moof[3])) {
      if (tf[0] != code("traf")) continue; int[] th = kid(b, tf, "tfhd"); if (th == null) continue;
      int fl = u32(b, th[2]) & 0xffffff, p = th[2] + 4, id = u32(b, p); p += 4; Track t = null; for (Track x : tr) if (x.id == id) t = x; if (t == null) continue;
      long base = at; int dDur = t.defDur, dSize = t.defSize, dFl = t.defFlags;
      if ((fl & 1) != 0) { base = u64(b, p); p += 8; } if ((fl & 2) != 0) p += 4; if ((fl & 8) != 0) { dDur = u32(b, p); p += 4; } if ((fl & 16) != 0) { dSize = u32(b, p); p += 4; } if ((fl & 32) != 0) dFl = u32(b, p);
      int[] td = kid(b, tf, "tfdt");
      if (td != null) { // heure du morceau : recale la durée de l'image d'avant (trou ou arrondi)
        long when = b[td[2]] == 1 ? u64(b, td[2] + 4) : u32(b, td[2] + 4) & 0xffffffffL;
        if (t.start < 0) t.start = when; else if (t.dur.n > 0) { long gap = when - t.start - t.sum, d = t.dur.a[t.dur.n - 1] + gap; if (gap != 0 && d >= 0 && d < Integer.MAX_VALUE) { t.dur.a[t.dur.n - 1] = (int) d; t.sum += gap; } }
      } else if (t.start < 0) t.start = 0;
      long next = base;
      for (int[] r : kids(b, tf[2], tf[3])) {
        if (r[0] != code("trun")) continue; int rf = u32(b, r[2]) & 0xffffff, n = u32(b, r[2] + 4), q = r[2] + 8; long off = next; int first = -1; boolean has1 = false;
        if ((rf & 1) != 0) { off = base + u32(b, q); q += 4; } if ((rf & 4) != 0) { first = u32(b, q); has1 = true; q += 4; }
        long o = off; int k = 0;
        for (int i = 0; i < n; i++) {
          int d = dDur, s = dSize, g = i == 0 && has1 ? first : dFl, c = 0;
          if ((rf & 0x100) != 0) { d = u32(b, q); q += 4; } if ((rf & 0x200) != 0) { s = u32(b, q); q += 4; } if ((rf & 0x400) != 0) { g = u32(b, q); q += 4; } if ((rf & 0x800) != 0) { c = u32(b, q); q += 4; }
          if (s < 0 || o < 0 || o + s > size) break; // fin du fichier manquante
          t.add(s, d, c, (g & 0x10000) == 0); o += s; k++;
        }
        if (k > 0) t.piece(off, o - off, k); next = o;
      }
    }
  }

  // ---------- Écriture ----------
  private static byte[] moov(List<Track> l, int scale, long date, boolean big) {
    long movie = 0, first = Long.MAX_VALUE; for (Track t : l) first = Math.min(first, Math.max(0, t.start) * 1000 / t.scale);
    byte[][] tk = new byte[l.size()][]; int i = 0;
    for (Track t : l) {
      long wait = (Math.max(0, t.start) * 1000 / t.scale - first) * scale / 1000, len = t.sum * scale / t.scale, all = wait + len; movie = Math.max(movie, all);
      Atom ts = new Atom(), tc = new Atom(); int ns = 0, nc = 0;
      for (int a = 0, z; a < t.dur.n; a = z) { z = a; while (z < t.dur.n && t.dur.a[z] == t.dur.a[a]) z++; ts.u32(z - a).u32(t.dur.a[a]); ns++; }
      if (t.ctts) for (int a = 0, z; a < t.cts.n; a = z) { z = a; while (z < t.cts.n && t.cts.a[z] == t.cts.a[a]) z++; tc.u32(z - a).u32(t.cts.a[a]); nc++; }
      Atom sz = new Atom().u32(0).u32(0).u32(t.size.n); for (int a = 0; a < t.size.n; a++) sz.u32(t.size.a[a]);
      Atom sc = new Atom(), co = new Atom(); int nn = 0, nm = 0;
      for (int a = 0, was = -1; a < t.per.n; a += t.glue) { // « glue » : trames de son qui se suivent, réunies en un seul morceau
        int k = 0; for (int z = a; z < Math.min(t.per.n, a + t.glue); z++) k += t.per.a[z];
        nm++; if (k != was) { sc.u32(nm).u32(k).u32(1); nn++; was = k; } if (big) co.u64(t.to.a[a]); else co.u32(t.to.a[a]);
      }
      Atom ks = new Atom(); int nk = t.key.cardinality(); if (t.video && nk < t.size.n) for (int k = t.key.nextSetBit(0); k >= 0; k = t.key.nextSetBit(k + 1)) ks.u32(k + 1);
      byte[] stbl = Atom.box("stbl", t.stsd, Atom.box("stts", new Atom().u32(0).u32(ns).toByteArray(), ts.toByteArray()), t.ctts ? Atom.box("ctts", new Atom().u32(1 << 24).u32(nc).toByteArray(), tc.toByteArray()) : null,
        t.video && nk < t.size.n ? Atom.box("stss", new Atom().u32(0).u32(nk).toByteArray(), ks.toByteArray()) : null, Atom.box("stsc", new Atom().u32(0).u32(nn).toByteArray(), sc.toByteArray()), sz.in("stsz"), Atom.box(big ? "co64" : "stco", new Atom().u32(0).u32(nm).toByteArray(), co.toByteArray()));
      byte[] mdhd = t.sum >>> 32 == 0 ? new Atom().u32(0).u32(date).u32(date).u32(t.scale).u32(t.sum).u16(t.lang).u16(0).in("mdhd") : new Atom().u32(1 << 24).u64(date).u64(date).u32(t.scale).u64(t.sum).u16(t.lang).u16(0).in("mdhd");
      byte[] view = t.view != null ? t.view : new Atom().zero(12).u16(0x100).u16(0).u32(0x10000).zero(12).u32(0x10000).zero(12).u32(0x40000000).zero(8).toByteArray();
      byte[] tkhd = new Atom().u32(7).u32(date).u32(date).u32(i + 1).u32(0).u32(all).raw(view).in("tkhd");
      byte[] edts = wait <= 0 ? null : Atom.box("edts", new Atom().u32(0).u32(2).u32(wait).u32(0xffffffffL).u32(0x10000).u32(len).u32(0).u32(0x10000).in("elst")); // piste qui commence un peu après l'autre
      tk[i++] = Atom.box("trak", tkhd, edts, Atom.box("mdia", mdhd, t.hdlr, Atom.box("minf", t.mhd, t.dinf, stbl)));
    }
    byte[] mvhd = new Atom().u32(0).u32(date).u32(date).u32(scale).u32(movie).u32(0x10000).u16(0x100).zero(10).u32(0x10000).zero(12).u32(0x10000).zero(12).u32(0x40000000).zero(24).u32(i + 1).in("mvhd");
    Atom all = new Atom(); all.raw(mvhd); for (byte[] b : tk) all.raw(b); return all.in("moov");
  }

  /** Écrit le fichier : la table des matières d'abord (lecture immédiate), puis les données, dans leur ordre d'origine. */
  private static void write(File in, Out out, List<Track> l, int scale, long dateMs, String brand) throws IOException {
    long date = dateMs / 1000 + T1904, data = 0; int n = 0; for (Track t : l) { n += t.from.n; for (int k = 0; k < t.from.n; k++) data += t.len.a[k]; }
    long[] order = new long[n]; int[] who = new int[n], cur = new int[l.size()]; // morceaux des pistes, remis dans l'ordre du fichier d'origine
    for (int i = 0; i < n; i++) { int best = -1; for (int j = 0; j < cur.length; j++) { Track t = l.get(j); if (cur[j] < t.from.n && (best < 0 || t.from.a[cur[j]] < l.get(best).from.a[cur[best]])) best = j; } who[i] = best; order[i] = cur[best]++; }
    byte[] ftyp = new Atom().txt(brand).u32(brand.equals("isom") ? 0x200 : 0).txt(brand.equals("isom") ? "isomiso2mp41" : "M4A mp42isom").in("ftyp");
    boolean big = data > 0xf0000000L; long at = ftyp.length + (long) moov(l, scale, date, big).length + (big ? 16 : 8);
    for (int i = 0; i < n; i++) { Track t = l.get(who[i]); t.to.a[(int) order[i]] = at; at += t.len.a[(int) order[i]]; }
    try (FileInputStream fi = new FileInputStream(in); FileOutputStream fo = out.open()) {
      BufferedOutputStream bo = new BufferedOutputStream(fo, 1 << 16); bo.write(ftyp); bo.write(moov(l, scale, date, big));
      bo.write(big ? new Atom().u32(1).txt("mdat").u64(data + 16).toByteArray() : new Atom().u32(data + 8).txt("mdat").toByteArray());
      FileChannel c = fi.getChannel(); byte[] buf = new byte[1 << 18]; long bufAt = 0; int bufN = 0; // lecture par blocs de 256 Ko
      for (int i = 0; i < n; i++) {
        Track t = l.get(who[i]); long p = t.from.a[(int) order[i]], left = t.len.a[(int) order[i]];
        while (left > 0) {
          if (p < bufAt || p >= bufAt + bufN) { bufAt = p; bufN = c.read(ByteBuffer.wrap(buf), p); if (bufN <= 0) throw new EOFException("fichier plus court que prévu"); }
          int o = (int) (p - bufAt), k = (int) Math.min(bufN - o, left); bo.write(buf, o, k); p += k; left -= k;
        }
      }
      bo.flush(); fo.getFD().sync();
    }
  }
}
