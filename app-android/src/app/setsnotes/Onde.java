package app.setsnotes;

import android.content.Context;
import android.graphics.*;
import android.view.View;

/** Le son qui défile pendant l'enregistrement (15 barres par seconde) ; un trait doré pour chaque repère. */
final class Onde extends View {
  private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); private final float d; private final RectF r = new RectF(); Enregistreur e; float[] marks = {}; boolean dim;
  Onde(Context c) { super(c); d = c.getResources().getDisplayMetrics().density; setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); }
  @Override protected void onDraw(Canvas g) {
    float w = getWidth(), mid = getHeight() / 2f, step = 5 * d, bar = 3 * d, top = Math.min(mid, 70 * d); int n = (int) (w / step), last = e == null ? 0 : e.histN;
    for (int i = 0; i < n; i++) {
      int k = last - 1 - i; float x = w - (i + 1) * step; int v = e != null && k >= 0 && k > last - 4096 ? e.hist[k & 4095] : 0; float a = Math.max(1.5f * d, (v == 127 ? 100 : v) / 100f * top);
      p.setColor(k < 0 || e == null ? 0xFF2A2622 : v == 127 ? 0xFFFF6B60 : dim ? 0xFF6B6052 : 0xFFDDB56E); r.set(x, mid - a, x + bar, mid + a); g.drawRoundRect(r, bar / 2, bar / 2, p);
    }
    p.setColor(0xFFFFFFFF);
    for (float t : marks) { float k = last - t * 15; if (k < 0 || k > n) continue; float x = w - k * step; g.drawRect(x - d * .75f, mid - top, x + d * .75f, mid + top, p); g.drawCircle(x, mid - top, 4 * d, p); }
  }
}
