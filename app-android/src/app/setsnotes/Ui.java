package app.setsnotes;

import android.app.Activity;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.*;
import android.view.*;
import android.widget.*;

/** De quoi dessiner les écrans de l'app sans bibliothèque : textes, cartes, boutons. */
final class Ui {
  final Context c; private final float d;
  Ui(Context c) { this.c = c; d = c.getResources().getDisplayMetrics().density; }
  int dp(float v) { return Math.round(v * d); }
  int col(int id) { return c.getColor(id); }
  LinearLayout col() { LinearLayout l = new LinearLayout(c); l.setOrientation(LinearLayout.VERTICAL); return l; }
  LinearLayout row() { LinearLayout l = new LinearLayout(c); l.setGravity(Gravity.CENTER_VERTICAL); return l; }
  static LinearLayout.LayoutParams lp(int w, int h, float weight) { return new LinearLayout.LayoutParams(w, h, weight); }
  LinearLayout.LayoutParams lp(int w, int h, float weight, int l, int t, int r, int b) { LinearLayout.LayoutParams p = lp(w, h, weight); p.setMargins(dp(l), dp(t), dp(r), dp(b)); return p; }
  TextView text(CharSequence s, float sp, int color, boolean bold) { TextView t = new TextView(c); t.setText(s); t.setTextSize(sp); t.setTextColor(color); if (bold) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL)); t.setLineSpacing(0, 1.12f); return t; }
  GradientDrawable round(int color, float r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(r)); return g; }
  /** Fond arrondi qui réagit au doigt. */
  Drawable touch(int color, float r) { return new RippleDrawable(ColorStateList.valueOf(col(R.color.appui)), round(color, r), round(0xFFFFFFFF, r)); }
  Button button(CharSequence s, int bg, int fg, View.OnClickListener on) {
    Button b = new Button(c); b.setText(s); b.setAllCaps(false); b.setTextSize(16); b.setTextColor(fg); b.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL)); b.setBackground(touch(bg, 14)); b.setStateListAnimator(null); b.setMinHeight(dp(50)); b.setMinimumHeight(dp(50)); b.setPadding(dp(14), dp(8), dp(14), dp(8)); b.setOnClickListener(on); return b;
  }
  /** Bouton rond avec son nom dessous (écran d'enregistrement). */
  LinearLayout big(int ico, String name, int size, int bg, int fg, View.OnClickListener on) {
    LinearLayout l = col(); l.setGravity(Gravity.CENTER_HORIZONTAL); ImageView i = new ImageView(c); i.setImageResource(ico); i.setImageTintList(ColorStateList.valueOf(fg)); int p = dp(size * .3f); i.setPadding(p, p, p, p); i.setBackground(new RippleDrawable(ColorStateList.valueOf(0x44FFFFFF), round(bg, size / 2f), round(0xFFFFFFFF, size / 2f)));
    i.setContentDescription(name); i.setOnClickListener(on); l.addView(i, lp(dp(size), dp(size), 0)); TextView t = text(name, 13, 0xFFB9AD9C, false); t.setGravity(Gravity.CENTER); t.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO); l.addView(t, lp(-2, -2, 0, 0, 8, 0, 0)); return l;
  }
  static void name(LinearLayout big, int ico, String name) { ImageView i = (ImageView) big.getChildAt(0); i.setImageResource(ico); i.setContentDescription(name); ((TextView) big.getChildAt(1)).setText(name); }
  static void run(Activity a, android.content.Intent i) { a.startActivity(i); }
}
