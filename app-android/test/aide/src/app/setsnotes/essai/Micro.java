package app.setsnotes.essai;

import android.app.Activity;
import android.media.*;
import android.os.*;

/** am start -n app.setsnotes.essai/.Micro --ei s 8 : une autre app, au premier plan, prend le micro pendant s secondes. */
public class Micro extends Activity {
  private volatile boolean end;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); final int s = getIntent().getIntExtra("s", 8);
    new Thread(() -> {
      int n = AudioRecord.getMinBufferSize(48000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT) * 2; AudioRecord r = new AudioRecord(MediaRecorder.AudioSource.MIC, 48000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, n);
      short[] x = new short[960]; long t = SystemClock.elapsedRealtime(); r.startRecording(); while (!end && SystemClock.elapsedRealtime() - t < s * 1000L) r.read(x, 0, x.length);
      r.stop(); r.release(); runOnUiThread(this::finish);
    }, "essai-micro").start();
  }
  @Override protected void onDestroy() { end = true; super.onDestroy(); }
}
