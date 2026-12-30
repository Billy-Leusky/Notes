package app.setsnotes.midi;

import java.io.IOException;
import java.util.List;

/** Ce que fait la mini-app : reçoit « départ / arrêt » de Sets & Notes et l'envoie à Logic en MIDI. */
public final class Bridge {
  public static final int MIDI = 6604, LOCAL = 47816, V = 1;
  // mêmes notes que TouchDAW (boutons Mackie Control) : Enregistrer 95, Lecture 94, Stop 93
  static int note(String m) { switch (m) { case "rec": return 95; case "play": return 94; case "stop": return 93; default: return -1; } }
  public final RtpMidi rtp; final LocalHttp http; private String lastId = ""; volatile String last = ""; volatile long lastAt; public volatile boolean vpn;
  private final RtpMidi.Listener on;

  public Bridge(String name, RtpMidi.Listener on) { this.on = on; rtp = new RtpMidi(name, MIDI, on); http = new LocalHttp(LOCAL, this::handle); }
  public void start() throws IOException { rtp.start(); try { http.start(); } catch (IOException e) { rtp.stop(); throw e; } }
  public void stop() { http.stop(); rtp.stop(); }

  public int press(String m) {
    int n = note(m); if (n < 0) return 0;
    int k = rtp.midi(0x90, n, 127, true); last = m; lastAt = System.currentTimeMillis();
    try { Thread.sleep(70); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    rtp.midi(0x90, n, 0, false); on.changed(); return k; // bouton relâché
  }
  private static String arg(String q, String k) { for (String p : q.split("&")) if (p.startsWith(k + "=")) return p.substring(k.length() + 1); return ""; }
  static String js(String s) { StringBuilder b = new StringBuilder("\""); for (char c : s.toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32) b.append(' '); else b.append(c); } return b.append('"').toString(); }

  String handle(String path, String q) {
    if (path.equals("/etat")) {
      StringBuilder l = new StringBuilder(); List<String> ns = rtp.names(); for (String s : ns) l.append(l.length() > 0 ? "," : "").append(js(s));
      return "{\"ok\":true,\"v\":" + V + ",\"ipad\":[" + l + "],\"last\":" + js(last) + ",\"at\":" + lastAt + ",\"vpn\":" + vpn + ",\"recu\":" + rtp.acked() + "}";
    }
    if (path.equals("/envoi")) {
      String m = arg(q, "m"), id = arg(q, "id"); if (note(m) < 0) return null;
      synchronized (this) { if (!id.isEmpty() && id.equals(lastId)) return "{\"ok\":true,\"double\":true,\"n\":" + rtp.names().size() + "}"; lastId = id; } // même ordre arrivé par deux chemins
      int n = press(m); return "{\"ok\":" + (n > 0) + ",\"n\":" + n + "}";
    }
    return null;
  }
}
