package app.setsnotes;

import android.content.*;
import android.widget.*;
import java.util.*;
import org.json.*;

/** Les lignes du widget « À travailler » (la liste se fait défiler). */
public class ListeTravail extends RemoteViewsService {
  @Override public RemoteViewsFactory onGetViewFactory(Intent i) {
    final Context c = getApplicationContext();
    return new RemoteViewsFactory() {
      private List<JSONObject> l = new ArrayList<>(); private String set = "";
      @Override public void onCreate() { } @Override public void onDestroy() { }
      @Override public void onDataSetChanged() { List<JSONObject> n = new ArrayList<>(); JSONObject s = Widgets.next(c); JSONArray a = s == null ? null : s.optJSONArray("c"); set = s == null ? "" : s.optString("id"); for (int i = 0; a != null && i < a.length(); i++) if (a.optJSONObject(i) != null) n.add(a.optJSONObject(i)); l = n; }
      @Override public int getCount() { return l.size(); }
      @Override public RemoteViews getViewAt(int i) {
        if (i >= l.size()) return null; JSONObject x = l.get(i); String a = x.optString("a"), y = x.optString("y"), t = x.optString("t"); boolean son = Travail.has(Lecteur.dir(c), a), on = son && Lecteur.on(a);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_travail_l); v.setTextViewText(R.id.titre, t); v.setTextColor(R.id.titre, c.getColor(on ? R.color.or : R.color.encre)); v.setTextViewText(R.id.ton, x.optString("k"));
        v.setImageViewResource(R.id.lire, on ? R.drawable.w_pause : son ? R.drawable.w_lire : y.isEmpty() ? R.drawable.w_vide : R.drawable.w_video); v.setContentDescription(R.id.lire, (on ? "Pause : " : son ? "Écouter : " : y.isEmpty() ? "Pas de son : " : "Voir sur YouTube : ") + t);
        v.setOnClickFillInIntent(R.id.ligne, new Intent().putExtra("a", son ? a : "").putExtra("y", y).putExtra("s", set)); return v;
      }
      @Override public RemoteViews getLoadingView() { return null; } @Override public int getViewTypeCount() { return 1; } @Override public long getItemId(int i) { return i; } @Override public boolean hasStableIds() { return false; }
    };
  }
}
