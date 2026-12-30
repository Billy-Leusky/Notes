package app.setsnotes;

import android.annotation.SuppressLint;
import android.content.Context;
import android.media.*;
import android.media.audiofx.AutomaticGainControl;
import android.media.audiofx.NoiseSuppressor;
import android.os.Process;
import java.io.*;
import java.nio.ByteBuffer;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

/**
 * Micro → AAC, sur son propre fil : continue écran éteint et pendant qu'on utilise une autre app. Chaque trame est écrite
 * tout de suite dans le téléphone. Mode musique : son brut en stéréo, comme dans Sets & Notes ; mode voix : bruit réduit.
 */
final class Enregistreur extends Thread {
  interface Suivi { void ready(); void mute(boolean on); void ended(String why); }
  static final int RATE = 48000; private static final Executor SUIVI = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "micro-suivi"); t.setDaemon(true); return t; });
  private final Context c; private final File out; private final boolean music, ext; private final Suivi on;
  private volatile boolean paused, stop; private volatile long frames; private volatile Stereo st; private int hot, acc; volatile boolean muted; volatile String mic = "", why = ""; volatile int channels;

  Enregistreur(Context c, File out, boolean music, boolean ext, Suivi on) { super("enregistreur"); this.c = c; this.out = out; this.music = music; this.ext = ext; this.on = on; }
  long ms() { return frames * 1000 / RATE; }
  void pause(boolean p) { paused = p; }
  boolean paused() { return paused; }
  /** Fin demandée ; rend la main quand le fichier est complet. */
  void end() { stop = true; try { join(8000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
  int kept() { Stereo s = st; return s == null ? -1 : s.kept(); }
  /** Appel, ou autre app au premier plan : Android ne nous donne plus que du silence. */
  private synchronized void silent(boolean s) { if (s == muted) return; muted = s; on.mute(s); }
  /** Ce qu'Android dit de notre micro ; vrai s'il le sait déjà. */
  private boolean ask(AudioRecord r) { try { AudioRecordingConfiguration k = r.getActiveRecordingConfiguration(); if (k != null) silent(k.isClientSilenced()); return k != null; } catch (RuntimeException e) { return true; } }
  /** Niveau du son, une valeur toutes les 66,7 ms depuis le début : 0 à 100 (−54 dB à 0), 127 si ça sature. */
  final byte[] hist = new byte[4096]; volatile int histN; static final int STEP = RATE / 15;
  int level() { int n = histN; return n == 0 || paused || muted ? 0 : hist[(n - 1) & 4095]; }
  private void meter(Stereo s, int n) { // un morceau lu = 20 ms : la crête de trois morceaux fait une valeur
    acc += n; if (acc < STEP) return; acc -= STEP; int p = s.level(); if (p > 31800) hot = 14; int v; if (hot > 0) { hot--; v = 127; } else { double db = 20 * Math.log10(Math.max(1, p) / 32768.0); v = (int) Math.max(0, Math.min(100, (db + 54) / 54 * 100)); } hist[histN & 4095] = (byte) v; histN++;
  }

  @SuppressLint("MissingPermission") private AudioRecord open() {
    int[][] tries = music ? new int[][] {{MediaRecorder.AudioSource.CAMCORDER, 2}, {MediaRecorder.AudioSource.MIC, 2}, {MediaRecorder.AudioSource.MIC, 1}} : new int[][] {{MediaRecorder.AudioSource.MIC, 1}, {MediaRecorder.AudioSource.DEFAULT, 1}};
    AudioDeviceInfo dev = ext ? external(c) : null;
    for (int[] t : tries) {
      if (channels != 0 && t[1] != channels) continue; // reprise après une coupure : même format qu'au départ
      int mask = t[1] == 2 ? AudioFormat.CHANNEL_IN_STEREO : AudioFormat.CHANNEL_IN_MONO, min = AudioRecord.getMinBufferSize(RATE, mask, AudioFormat.ENCODING_PCM_16BIT); if (min <= 0) continue;
      AudioRecord r = null;
      try {
        AudioRecord.Builder b = new AudioRecord.Builder().setAudioSource(t[0]).setAudioFormat(new AudioFormat.Builder().setSampleRate(RATE).setChannelMask(mask).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build()).setBufferSizeInBytes(Math.max(min * 2, RATE * 2 * t[1])); // 1 s d'avance : aucun trou si le téléphone est occupé
        if (android.os.Build.VERSION.SDK_INT >= 30) b.setPrivacySensitive(false);
        r = b.build(); if (r.getState() != AudioRecord.STATE_INITIALIZED) { r.release(); continue; }
        if (dev != null) r.setPreferredDevice(dev);
        r.startRecording(); if (r.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) { r.release(); continue; }
        channels = t[1]; AudioDeviceInfo d = r.getRoutedDevice(); mic = d == null || d.getType() == AudioDeviceInfo.TYPE_BUILTIN_MIC ? "Micro du téléphone" : "Micro : " + d.getProductName(); return r;
      } catch (RuntimeException e) { why = e.toString(); if (r != null) r.release(); }
    }
    return null;
  }
  /** Micro ou carte son branchés (USB, casque) : préférés au micro du téléphone. */
  static AudioDeviceInfo external(Context c) {
    AudioDeviceInfo best = null; int rank = 0;
    for (AudioDeviceInfo d : c.getSystemService(AudioManager.class).getDevices(AudioManager.GET_DEVICES_INPUTS)) { int t = d.getType(), k = t == AudioDeviceInfo.TYPE_USB_DEVICE ? 3 : t == AudioDeviceInfo.TYPE_USB_HEADSET ? 2 : t == AudioDeviceInfo.TYPE_WIRED_HEADSET ? 1 : 0; if (k > rank) { rank = k; best = d; } }
    return best;
  }

  @Override public void run() {
    Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);
    AudioRecord rec = open(); if (rec == null) { on.ended("micro"); return; }
    final int ch = channels; AudioManager.AudioRecordingCallback cb = null; NoiseSuppressor ns = null; AutomaticGainControl ag = null; MediaCodec enc = null; String end = "";
    try (FileOutputStream f = new FileOutputStream(out)) {
      if (!music) { if (NoiseSuppressor.isAvailable()) { ns = NoiseSuppressor.create(rec.getAudioSessionId()); if (ns != null) ns.setEnabled(true); } if (AutomaticGainControl.isAvailable()) { ag = AutomaticGainControl.create(rec.getAudioSessionId()); if (ag != null) ag.setEnabled(true); } }
      MediaFormat m = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, RATE, ch); m.setInteger(MediaFormat.KEY_BIT_RATE, music ? ch == 2 ? 192000 : 128000 : 96000); m.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC); m.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 1 << 14);
      enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC); enc.configure(m, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); enc.start();
      final AudioRecord[] cur = {rec}; cb = new AudioManager.AudioRecordingCallback() {
        @Override public void onRecordingConfigChanged(List<AudioRecordingConfiguration> l) { for (AudioRecordingConfiguration k : l) if (k.getClientAudioSessionId() == cur[0].getAudioSessionId()) silent(k.isClientSilenced()); }
      };
      rec.registerAudioRecordingCallback(SUIVI, cb);
      Stereo s = st = new Stereo(RATE); short[] b = new short[960 * ch]; MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo(); boolean told = false, sure = false; int bad = 0, reads = 0; long check = 0;
      while (!stop) {
        if (paused) { if (rec.getRecordingState() == AudioRecord.RECORDSTATE_RECORDING) rec.stop(); Thread.sleep(30); continue; } // en pause : micro vraiment coupé
        if (rec.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) rec.startRecording();
        int n = rec.read(b, 0, b.length);
        if (n <= 0) { if (++bad > 40) { end = "micro"; break; } if (n == AudioRecord.ERROR_DEAD_OBJECT) { rec.release(); AudioRecord z = open(); if (z == null) { end = "micro"; break; } rec = cur[0] = z; rec.registerAudioRecordingCallback(SUIVI, cb); } else Thread.sleep(25); continue; }
        bad = 0; if (!told || ++reads % 50 == 0) sure |= ask(rec); if (muted) continue; // au départ, puis chaque seconde : au cas où le message d'Android se perdrait
        s.run(b, n / ch, ch); meter(s, n / ch); feed(enc, b, n, ch, false); drain(enc, bi, f, ch, false); frames += n / ch;
        if (!told && frames >= (sure ? RATE / 10 : RATE)) { told = true; on.ready(); } // le son arrive vraiment, et pas du silence : c'est seulement là qu'on le confirme (vibration)
        if (frames - check > RATE * 10L) { check = frames; if (out.getUsableSpace() < out.length() + (60L << 20)) { end = "place"; break; } f.getFD().sync(); } // il faut encore la place de fabriquer le .m4a
      }
      feed(enc, b, 0, ch, true); drain(enc, bi, f, ch, true); f.getFD().sync();
    } catch (IOException e) { end = out.getUsableSpace() < 60L << 20 ? "place" : "ecriture"; why = e.toString(); }
    catch (InterruptedException e) { /* fin demandée */ }
    catch (RuntimeException e) { end = "micro"; why = e.toString(); }
    finally {
      if (cb != null) try { rec.unregisterAudioRecordingCallback(cb); } catch (RuntimeException e) { /* déjà retiré */ }
      try { rec.stop(); } catch (RuntimeException e) { /* déjà arrêté */ } if (ns != null) ns.release(); if (ag != null) ag.release(); rec.release(); if (enc != null) { try { enc.stop(); } catch (RuntimeException e) { /* en erreur */ } enc.release(); }
    }
    if (!stop) on.ended(end); // arrêt non demandé : plus de place, micro perdu
  }
  private long fed;
  private void feed(MediaCodec enc, short[] b, int n, int ch, boolean last) {
    int at = 0;
    do {
      int i = enc.dequeueInputBuffer(200_000); if (i < 0) return; ByteBuffer x = enc.getInputBuffer(i); x.clear(); int k = Math.min(n - at, x.remaining() / 2); x.asShortBuffer().put(b, at, k);
      enc.queueInputBuffer(i, 0, k * 2, fed * 1_000_000 / RATE, last ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0); fed += k / ch; at += k;
    } while (at < n);
  }
  private void drain(MediaCodec enc, MediaCodec.BufferInfo bi, OutputStream f, int ch, boolean last) throws IOException {
    for (int idle = 0; ; ) {
      int o = enc.dequeueOutputBuffer(bi, last ? 50_000 : 0); if (o == MediaCodec.INFO_TRY_AGAIN_LATER) { if (!last || ++idle > 20) return; continue; } if (o < 0) continue;
      if (bi.size > 0 && (bi.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0) { byte[] a = new byte[bi.size + 7]; System.arraycopy(Mp4.adts(bi.size, RATE, ch), 0, a, 0, 7); ByteBuffer x = enc.getOutputBuffer(o); x.position(bi.offset); x.get(a, 7, bi.size); f.write(a); }
      enc.releaseOutputBuffer(o, false); if ((bi.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) return;
    }
  }
}
