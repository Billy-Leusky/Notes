package app.setsnotes;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.*;
import android.content.pm.*;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.*;
import android.util.SparseArray;
import java.util.*;

/**
 * Ouvre Sets & Notes en plein écran dans le navigateur du téléphone (« Trusted Web Activity ») : même compte, mêmes notes et mêmes
 * vidéos gardées que dans Chrome. Dialogue direct avec le navigateur, sans bibliothèque extérieure.
 */
final class Navigateur implements ServiceConnection {
  static final String SITE = "https://billy-leusky.github.io/Notes/?app=android", ACTION = "android.support.customtabs.action.CustomTabsService", CHROME = "com.android.chrome";
  private static final String SERVICE = "android.support.customtabs.ICustomTabsService", X = "android.support.customtabs.extra.", Y = "androidx.browser.customtabs.extra."; private static final int WARMUP = 2, NEW_SESSION = 3, SESSION_EXTRAS = 10;
  /** Identité de notre fenêtre côté navigateur : la même tant que l'app vit, pour retrouver la page déjà ouverte au lieu d'en ouvrir une autre. */
  private static final Binder CB = new Binder() {
    { attachInterface(null, "android.support.customtabs.ICustomTabsCallback"); }
    @Override protected boolean onTransact(int code, Parcel d, Parcel r, int f) { if (code == INTERFACE_TRANSACTION) { if (r != null) r.writeString("android.support.customtabs.ICustomTabsCallback"); return true; } if (r != null) { r.writeNoException(); r.writeInt(0); } return true; }
  };
  private final Activity a; private final String pkg, url; private final Runnable done; private final Handler h = new Handler(Looper.getMainLooper()); private boolean bound, gone;

  Navigateur(Activity a, String url, Runnable done) { this.a = a; this.url = url; this.done = done; pkg = choose(a); }
  void open() {
    if (pkg != null) try { bound = a.bindService(new Intent(ACTION).setPackage(pkg), this, Context.BIND_AUTO_CREATE | Context.BIND_WAIVE_PRIORITY); } catch (RuntimeException e) { bound = false; }
    if (!bound) { go(false); return; } h.postDelayed(() -> { if (!gone) { Reg.log(a, "navigateur trop lent : ouverture simple"); go(false); } }, 6000);
  }
  void close() { gone = true; h.removeCallbacksAndMessages(null); if (bound) { bound = false; try { a.unbindService(this); } catch (RuntimeException e) { /* déjà détaché */ } } }
  @Override public void onServiceDisconnected(ComponentName n) { }
  @Override public void onNullBinding(ComponentName n) { go(false); }
  @Override public void onServiceConnected(ComponentName n, IBinder b) {
    if (gone) return; call(b, WARMUP, p -> p.writeLong(0));
    boolean ok = call(b, SESSION_EXTRAS, p -> { p.writeStrongBinder(CB); Bundle x = new Bundle(); x.putParcelable(X + "SESSION_ID", id()); p.writeInt(1); x.writeToParcel(p, 0); }) || call(b, NEW_SESSION, p -> p.writeStrongBinder(CB)); go(ok);
  }
  private interface Args { void put(Parcel p); }
  private static boolean call(IBinder b, int code, Args x) { Parcel d = Parcel.obtain(), r = Parcel.obtain(); try { d.writeInterfaceToken(SERVICE); x.put(d); if (!b.transact(code, d, r, 0)) return false; r.readException(); return r.readInt() != 0; } catch (RemoteException | RuntimeException e) { return false; } finally { d.recycle(); r.recycle(); } }
  private PendingIntent id() { return PendingIntent.getActivity(a, 96375, new Intent(), PendingIntent.FLAG_IMMUTABLE); }

  private void go(boolean session) {
    if (gone) return; gone = true; h.removeCallbacksAndMessages(null); int c = a.getColor(R.color.fond); Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
    if (pkg != null) {
      i.setPackage(pkg); Bundle x = new Bundle(); x.putBinder(X + "SESSION", session ? CB : null); if (session) x.putParcelable(X + "SESSION_ID", id()); SparseArray<Bundle> tints = new SparseArray<>(); tints.put(1, tint(false)); tints.put(2, tint(true)); x.putSparseParcelableArray(Y + "COLOR_SCHEME_PARAMS", tints); i.putExtras(x);
      if (session) i.putExtra(X + "LAUNCH_AS_TRUSTED_WEB_ACTIVITY", true); i.putExtra(X + "TOOLBAR_COLOR", c).putExtra(Y + "NAVIGATION_BAR_COLOR", c).putExtra(Y + "COLOR_SCHEME", 0).putExtra(Y + "SHARE_STATE", 2).putExtra(X + "ENABLE_URLBAR_HIDING", true);
    }
    try { a.startActivity(i); } catch (RuntimeException e) { try { a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (RuntimeException f) { Reg.log(a, "aucun navigateur : " + f); android.widget.Toast.makeText(a, "Installe ou active Chrome pour ouvrir Sets & Notes.", android.widget.Toast.LENGTH_LONG).show(); } }
    done.run();
  }

  /** Couleur des barres du téléphone en clair (1) et en sombre (2) : le navigateur choisit, et change si le téléphone change. */
  private Bundle tint(boolean dark) {
    Configuration f = new Configuration(a.getResources().getConfiguration()); f.uiMode = f.uiMode & ~Configuration.UI_MODE_NIGHT_MASK | (dark ? Configuration.UI_MODE_NIGHT_YES : Configuration.UI_MODE_NIGHT_NO);
    int c = a.createConfigurationContext(f).getColor(R.color.fond); Bundle b = new Bundle(); b.putInt(X + "TOOLBAR_COLOR", c); b.putInt(Y + "NAVIGATION_BAR_COLOR", c); return b;
  }

  /** Navigateurs capables d'ouvrir le site en plein écran. */
  static List<String> all(Context c) { List<String> l = new ArrayList<>(); for (ResolveInfo r : c.getPackageManager().queryIntentServices(new Intent(ACTION), 0)) if (!l.contains(r.serviceInfo.packageName)) l.add(r.serviceInfo.packageName); return l; }
  static String name(Context c, String pkg) { try { PackageManager m = c.getPackageManager(); return m.getApplicationLabel(m.getApplicationInfo(pkg, 0)).toString(); } catch (PackageManager.NameNotFoundException e) { return pkg; } }
  /** Celui où tu utilises déjà Sets & Notes : choisi à la main, sinon celui qui a installé l'app web, sinon Chrome, sinon celui par défaut. */
  static String choose(Context c) {
    List<String> l = all(c); String s = Reg.get(c, "nav", ""); if (l.contains(s)) return s; s = host(c); if (l.contains(s)) return s; if (l.contains(CHROME)) return CHROME;
    ResolveInfo d = c.getPackageManager().resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com/")).addCategory(Intent.CATEGORY_BROWSABLE), PackageManager.MATCH_DEFAULT_ONLY); s = d == null ? "" : d.activityInfo.packageName; return l.contains(s) ? s : l.isEmpty() ? null : l.get(0);
  }
  private static String host(Context c) {
    for (ResolveInfo r : c.getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_VIEW, Uri.parse("https://billy-leusky.github.io/Notes/")).addCategory(Intent.CATEGORY_BROWSABLE), PackageManager.GET_META_DATA)) {
      String p = r.activityInfo.packageName; if (!p.startsWith("org.chromium.webapk") && !p.startsWith("com.sec.android.app.sbrowser.webapk")) continue;
      try { Bundle m = c.getPackageManager().getApplicationInfo(p, PackageManager.GET_META_DATA).metaData; String x = m == null ? null : m.getString("org.chromium.webapk.shell_apk.runtimeHost"); if (x != null) return x; } catch (PackageManager.NameNotFoundException e) { /* suivant */ }
    }
    return "";
  }
}
