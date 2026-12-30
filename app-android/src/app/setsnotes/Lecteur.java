package app.setsnotes;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.media.*;
import android.media.session.*;
import android.os.*;
import java.io.File;
import java.util.*;
import org.json.*;

/** Joue un chant du prochain set depuis le widget « À travailler », sans ouvrir Sets & Notes : écran éteint, casque, écran verrouillé. */
public class Lecteur extends Service {
  static volatile Lecteur me; private static final int NOTE = 3; private static final long WAIT = 10 * 60_000L;
  private MediaPlayer mp; private MediaSession ses; private boolean ready, want; private String id = "", set = ""; private final Handler h = new Handler(Looper.getMainLooper()); private AudioFocusRequest focus; private final List<JSONObject> l = new ArrayList<>(); private String nom = "";
  private final BroadcastReceiver out = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { pause(); } }; // casque débranché
  private final Runnable end = this::quit;

  static File dir(Context c) { return new File(c.getFilesDir(), "travail"); }
  static boolean on(String a) { Lecteur s = me; return s != null && s.want && s.id.equals(a); }
  static void go(Context c, String action, String a) { c.startForegroundService(new Intent(c, Lecteur.class).setAction(action).putExtra("a", a)); }
  /** Un enregistrement commence : le chant se tait. */
  static void hush() { Lecteur s = me; if (s != null) s.h.post(s::pause); }
  @Override public IBinder onBind(Intent i) { return null; }

  @Override public void onCreate() {
    super.onCreate(); me = this; NotificationChannel k = new NotificationChannel("lire", "Écoute", NotificationManager.IMPORTANCE_LOW); k.setDescription("Le chant lancé depuis le widget « À travailler »."); k.setShowBadge(false); k.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC); getSystemService(NotificationManager.class).createNotificationChannel(k);
    ses = new MediaSession(this, "Sets & Notes"); ses.setCallback(new MediaSession.Callback() {
      @Override public void onPlay() { resume(); } @Override public void onPause() { pause(); } @Override public void onStop() { quit(); } @Override public void onSkipToNext() { step(1); } @Override public void onSkipToPrevious() { step(-1); }
      @Override public void onSeekTo(long t) { if (mp != null && ready) { mp.seekTo(t, MediaPlayer.SEEK_CLOSEST); show(); } }
    }); ses.setActive(true);
    focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()).setWillPauseWhenDucked(true).setOnAudioFocusChangeListener(f -> { if (f != AudioManager.AUDIOFOCUS_GAIN) pause(); }, h).build();
    IntentFilter f = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY); if (Build.VERSION.SDK_INT >= 33) registerReceiver(out, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(out, f);
  }
  @Override public int onStartCommand(Intent i, int flags, int n) {
    String a = i == null || i.getAction() == null ? "" : i.getAction(); if (a.equals("joue")) { String x = i.getStringExtra("a"); if (x != null && x.equals(id) && mp != null) { if (want) pause(); else resume(); } else play(x == null ? "" : x); }
    else if (a.equals("pause")) { if (want) pause(); else resume(); } else if (a.equals("suite")) step(1); else if (a.equals("avant")) step(-1); else if (a.equals("fin")) { front(); quit(); return START_NOT_STICKY; }
    if (!front() || mp == null) quit(); return START_NOT_STICKY;
  }
  private boolean front() { try { if (Build.VERSION.SDK_INT >= 29) startForeground(NOTE, note(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); return true; } catch (RuntimeException e) { Reg.log(this, "écoute refusée : " + e.getClass().getSimpleName()); return false; } }

  private void load() { l.clear(); JSONObject s = Widgets.next(this); if (s == null) return; set = s.optString("id"); nom = s.optString("n"); JSONArray c = s.optJSONArray("c"); for (int i = 0; c != null && i < c.length(); i++) { JSONObject x = c.optJSONObject(i); if (x != null && Travail.has(dir(this), x.optString("a"))) l.add(x); } }
  private int at() { for (int i = 0; i < l.size(); i++) if (l.get(i).optString("a").equals(id)) return i; return -1; }
  private JSONObject cur() { int i = at(); return i < 0 ? new JSONObject() : l.get(i); }
  private void play(String a) {
    drop(); load(); id = a; if (!Travail.has(dir(this), a)) { id = ""; return; } MediaPlayer p = mp = new MediaPlayer(); ready = false; want = true; h.removeCallbacks(end);
    try {
      p.setAudioAttributes(focus.getAudioAttributes()); p.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK); p.setDataSource(new File(dir(this), a).getPath());
      p.setOnPreparedListener(x -> { if (mp != x) return; ready = true; if (want) resume(); else show(); }); p.setOnCompletionListener(x -> { if (mp == x) quit(); }); p.setOnErrorListener((x, e, f) -> { if (mp == x) { Reg.log(this, "son illisible (" + e + ")"); quit(); } return true; }); p.prepareAsync();
    } catch (java.io.IOException | RuntimeException e) { Reg.log(this, "écoute : " + e); drop(); }
    show();
  }
  private void resume() { if (mp == null) return; want = true; h.removeCallbacks(end); if (ready) { if (getSystemService(AudioManager.class).requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED) mp.start(); else { want = false; h.postDelayed(end, WAIT); } } show(); }
  private void pause() { if (mp == null || !want) return; want = false; if (ready && mp.isPlaying()) mp.pause(); h.removeCallbacks(end); h.postDelayed(end, WAIT); show(); }
  private void step(int d) { int i = at(); if (i < 0) return; if (d < 0 && mp != null && ready && mp.getCurrentPosition() > 3000 || i + d < 0) { if (mp != null && ready) mp.seekTo(0); show(); return; } if (i + d < l.size()) { play(l.get(i + d).optString("a")); front(); } }
  private void drop() { MediaPlayer p = mp; mp = null; ready = false; want = false; if (p != null) p.release(); }
  private void quit() { drop(); id = ""; stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); Widgets.work(this); }
  @Override public void onTaskRemoved(Intent root) { if (!want) quit(); }
  @Override public void onDestroy() { me = null; h.removeCallbacksAndMessages(null); drop(); getSystemService(AudioManager.class).abandonAudioFocusRequest(focus); ses.release(); unregisterReceiver(out); Widgets.work(this); super.onDestroy(); }

  /** Commandes de l'écran verrouillé et du casque, notification, widget. */
  private void show() {
    JSONObject o = cur(); long pos = mp != null && ready ? mp.getCurrentPosition() : 0;
    ses.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, o.optString("t")).putString(MediaMetadata.METADATA_KEY_ARTIST, nom).putLong(MediaMetadata.METADATA_KEY_DURATION, mp != null && ready ? mp.getDuration() : -1).build());
    ses.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP | PlaybackState.ACTION_SEEK_TO | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS).setState(want ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, pos, want ? 1 : 0).build());
    if (mp != null) getSystemService(NotificationManager.class).notify(NOTE, note()); Widgets.work(this);
  }
  private Notification.Action act(int ico, String t, String a, int n) { return new Notification.Action.Builder(Icon.createWithResource(this, ico), t, PendingIntent.getForegroundService(this, n, new Intent(this, Lecteur.class).setAction(a), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build(); }
  private Notification note() {
    JSONObject o = cur(); String k = o.optString("k"); return new Notification.Builder(this, "lire").setSmallIcon(R.drawable.ic_note).setColor(getColor(R.color.or)).setContentTitle(o.optString("t", "À travailler")).setContentText(k.isEmpty() ? nom : nom + " · " + k).setVisibility(Notification.VISIBILITY_PUBLIC).setOnlyAlertOnce(true).setShowWhen(false).setOngoing(want)
      .setContentIntent(Accueil.open(this, set.isEmpty() ? "" : "set:" + set)).setDeleteIntent(PendingIntent.getForegroundService(this, 34, new Intent(this, Lecteur.class).setAction("fin"), PendingIntent.FLAG_IMMUTABLE))
      .addAction(act(R.drawable.ic_avant, "Précédent", "avant", 31)).addAction(want ? act(R.drawable.ic_pause, "Pause", "pause", 32) : act(R.drawable.ic_play, "Reprendre", "pause", 32)).addAction(act(R.drawable.ic_suite, "Suivant", "suite", 33)).setStyle(new Notification.MediaStyle().setMediaSession(ses.getSessionToken()).setShowActionsInCompactView(0, 1, 2)).build();
  }
}
