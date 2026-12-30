package app.setsnotes;

import android.appwidget.*;
import android.content.Context;
import android.os.Bundle;

public class WidgetBoutons extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.refresh(c); }
  @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { Widgets.refresh(c); }
}
