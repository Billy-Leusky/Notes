package app.setsnotes;

/**
 * Micro « stéréo » dont un canal est muet ou bien plus faible (micro arrière, main sur le téléphone) : le bon canal est
 * recopié des deux côtés, jusqu'à la fin. Même règle que dans Sets & Notes sur le web. Mesure aussi le niveau.
 */
final class Stereo {
  private final int block; private final double[] sum = new double[2]; private int at, zero, keep = -1; private boolean done; private double mix; // mix : 0 = tel quel, 1 = un seul canal
  private double ql, qr; private int pl, pr, n; volatile int peak; // plus forte valeur depuis la dernière lecture (0 à 32767)
  Stereo(int rate) { block = rate / 5; }
  /** 0 : gauche gardée, 1 : droite gardée, -1 : vraie stéréo. */
  int kept() { return keep; }

  void run(short[] b, int frames, int ch) {
    int top = 0;
    if (ch == 1) { for (int i = 0; i < frames; i++) top = Math.max(top, Math.abs((int) b[i])); }
    else for (int i = 0; i < frames; i++) {
      int l = b[2 * i], r = b[2 * i + 1], al = Math.abs(l), ar = Math.abs(r);
      if (!done) { ql += (double) l * l; qr += (double) r * r; pl = Math.max(pl, al); pr = Math.max(pr, ar); if (++at >= block) judge(); }
      if (keep >= 0) { if (mix < 1) mix = Math.min(1, mix + 1.0 / 2400); double k = keep == 0 ? l : r; l = (int) Math.round(l + (k - l) * mix); r = (int) Math.round(r + (k - r) * mix); b[2 * i] = (short) l; b[2 * i + 1] = (short) r; } // passage en douceur (50 ms)
      top = Math.max(top, Math.max(Math.abs(l), Math.abs(r)));
    }
    if (top > peak) peak = top;
  }
  int level() { int p = peak; peak = 0; return Math.min(32767, p); }

  private void judge() {
    double l = Math.sqrt(ql / at) / 32768, r = Math.sqrt(qr / at) / 32768; int a = pl, z = pr; at = 0; ql = qr = 0; pl = pr = 0;
    if (Math.max(a, z) < 66) return; // silence : rien à juger
    if (a == 0 || z == 0) { if (++zero >= 2) one(a > 0 ? 0 : 1); return; } // un canal strictement muet
    sum[0] += l; sum[1] += r; if (++n >= 12) { if (Math.min(sum[0], sum[1]) < Math.max(sum[0], sum[1]) * .18) one(sum[0] >= sum[1] ? 0 : 1); else if (n >= 40) done = true; }
  }
  private void one(int k) { keep = k; done = true; }
}
