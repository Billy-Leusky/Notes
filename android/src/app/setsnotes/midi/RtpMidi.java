package app.setsnotes.midi;

import java.io.IOException;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * Session MIDI réseau (RTP-MIDI, protocole « AppleMIDI ») : c'est l'iPad qui ouvre la liaison, on lui répond.
 * Deux ports UDP qui se suivent : commandes (port) et données (port + 1). Java pur, sans Android : testable sur un PC.
 */
public class RtpMidi {
  public interface Listener { void changed(); }
  static class Peer { String name = ""; SocketAddress ctl, data; long seen; int ack = -1; }

  static final long LOST = 75_000; // l'iPad se resynchronise toutes les ~10 s ; au-delà, on le considère parti
  final String name; final int port; final int ssrc = new Random().nextInt();
  private final Map<Integer, Peer> peers = new HashMap<>();
  private DatagramSocket ctl, data; private volatile boolean run;
  private int seq = new Random().nextInt(0x7000), lastNote = -1; private final Listener on;

  public RtpMidi(String name, int port, Listener on) { this.name = name; this.port = port; this.on = on; }

  public void start() throws IOException {
    ctl = new DatagramSocket(port);
    try { data = new DatagramSocket(port + 1); } catch (IOException e) { ctl.close(); throw e; }
    run = true;
    loop(ctl, false); loop(data, true);
    Thread t = new Thread(() -> { while (run) { try { Thread.sleep(5000); } catch (InterruptedException e) { return; } sweep(); } }, "midi-veille"); t.setDaemon(true); t.start();
  }

  public void stop() {
    if (!run) return;
    List<Peer> l; synchronized (peers) { l = new ArrayList<>(peers.values()); peers.clear(); }
    for (Peer p : l) if (p.ctl != null) send(ctl, p.ctl, head("BY").putInt(2).putInt(0).putInt(ssrc)); // « au revoir »
    run = false; ctl.close(); data.close(); on.changed();
  }

  public List<String> names() { List<String> l = new ArrayList<>(); synchronized (peers) { for (Peer p : peers.values()) if (p.data != null) l.add(p.name.isEmpty() ? "Appareil" : p.name); } return l; }
  /** L'iPad a-t-il confirmé avoir reçu le dernier signal ? */
  public boolean acked() { synchronized (peers) { if (lastNote < 0) return false; for (Peer p : peers.values()) if (p.ack >= 0 && (short) (p.ack - lastNote) >= 0) return true; } return false; }

  /** Envoie un message MIDI à tous les appareils reliés ; rend leur nombre. */
  public int midi(int st, int d1, int d2, boolean main) {
    List<Peer> l = new ArrayList<>(); int n;
    synchronized (peers) { for (Peer p : peers.values()) if (p.data != null) l.add(p); if (l.isEmpty()) return 0; seq = (seq + 1) & 0xffff; n = seq; if (main) lastNote = n; }
    for (Peer p : l) send(data, p.data, ByteBuffer.allocate(64).put((byte) 0x80).put((byte) 0x61).putShort((short) n).putInt((int) clock()).putInt(ssrc)
      .put((byte) 3).put((byte) st).put((byte) d1).put((byte) d2));
    return l.size();
  }

  static long clock() { return System.nanoTime() / 100_000; } // horloge du protocole : 10 000 tops par seconde
  private static ByteBuffer head(String c) { return ByteBuffer.allocate(256).putShort((short) 0xffff).put(c.getBytes(StandardCharsets.US_ASCII)); }
  private void send(DatagramSocket s, SocketAddress to, ByteBuffer b) { try { s.send(new DatagramPacket(b.array(), b.position(), to)); } catch (IOException | RuntimeException e) { /* réseau coupé : l'iPad se reconnectera */ } }

  private void sweep() {
    boolean ch; long t = System.nanoTime() / 1_000_000;
    synchronized (peers) { ch = peers.values().removeIf(p -> t - p.seen > LOST); }
    if (ch) on.changed();
  }

  private void loop(DatagramSocket s, boolean isData) {
    Thread th = new Thread(() -> {
      byte[] buf = new byte[1500];
      while (run) {
        DatagramPacket p = new DatagramPacket(buf, buf.length);
        try { s.receive(p); } catch (IOException e) { if (run) { try { Thread.sleep(200); } catch (InterruptedException x) { return; } } continue; }
        try { handle(s, isData, ByteBuffer.wrap(buf, 0, p.getLength()), p.getSocketAddress()); } catch (RuntimeException e) { /* paquet illisible : ignoré */ }
      }
    }, isData ? "midi-données" : "midi-commandes");
    th.setDaemon(true); th.start();
  }

  private void handle(DatagramSocket s, boolean isData, ByteBuffer b, SocketAddress from) {
    long t = System.nanoTime() / 1_000_000;
    if (b.remaining() < 8 || (b.getShort() & 0xffff) != 0xffff) return; // notes jouées par l'iPad : rien à en faire
    String c = "" + (char) b.get() + (char) b.get();
    if (c.equals("IN")) {
      b.getInt(); int token = b.getInt(), id = b.getInt();
      StringBuilder n = new StringBuilder(); byte[] r = new byte[b.remaining()]; b.get(r); int k = 0; while (k < r.length && r[k] != 0) k++;
      n.append(new String(r, 0, k, StandardCharsets.UTF_8));
      synchronized (peers) { Peer p = peers.get(id); if (p == null) { if (peers.size() >= 8) return; peers.put(id, p = new Peer()); } p.name = n.toString(); p.seen = t; if (isData) p.data = from; else p.ctl = from; }
      send(s, from, head("OK").putInt(2).putInt(token).putInt(ssrc).put(name.getBytes(StandardCharsets.UTF_8)).put((byte) 0));
      if (isData) on.changed();
    } else if (c.equals("BY")) {
      b.getInt(); b.getInt(); int id = b.getInt(); synchronized (peers) { peers.remove(id); } on.changed();
    } else if (c.equals("CK")) {
      int id = b.getInt(); int cnt = b.get(); b.get(); b.getShort(); long t1 = b.getLong();
      synchronized (peers) { Peer p = peers.get(id); if (p == null) return; p.seen = t; }
      if (cnt == 0) send(s, from, head("CK").putInt(ssrc).put((byte) 1).put((byte) 0).putShort((short) 0).putLong(t1).putLong(clock()).putLong(0));
    } else if (c.equals("RS")) {
      int id = b.getInt(); int q = b.getShort() & 0xffff; synchronized (peers) { Peer p = peers.get(id); if (p != null) { p.ack = q; p.seen = t; } } on.changed();
    }
  }
}
