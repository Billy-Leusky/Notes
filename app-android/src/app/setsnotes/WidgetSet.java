package app.setsnotes;

/** « Prochain set » : date, lieu, chants et tonalités ; toucher ouvre le set. */
import android.appwidget.*;
import android.content.Context;
import android.os.Bundle;

public class WidgetSet extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.sets(c); }
  @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { Widgets.set(c, id); }
}
