package app.setsnotes;

import android.appwidget.*;
import android.content.Context;

/** « À travailler » : les chants du prochain set, avec un bouton pour écouter chacun. */
public class WidgetTravail extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.work(c); }
}
