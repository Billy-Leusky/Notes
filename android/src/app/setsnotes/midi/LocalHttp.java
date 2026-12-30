package app.setsnotes.midi;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;

/** Petit serveur à l'intérieur du téléphone (127.0.0.1) : seule la page Sets & Notes peut lui parler. */
public class LocalHttp {
  public interface Handler { String handle(String path, String query) throws Exception; } // réponse JSON, ou null si inconnu
  static final String ORIGIN = "https://billy-leusky.github.io";
  private final int port; private final Handler h; private ServerSocket srv; private ExecutorService pool;
  public LocalHttp(int port, Handler h) { this.port = port; this.h = h; }

  public void start() throws IOException {
    srv = new ServerSocket(); srv.setReuseAddress(true); srv.bind(new InetSocketAddress(InetAddress.getByAddress(new byte[] {127, 0, 0, 1}), port), 16);
    pool = Executors.newFixedThreadPool(4);
    Thread t = new Thread(() -> { while (!srv.isClosed()) { try { Socket s = srv.accept(); pool.execute(() -> one(s)); } catch (IOException | RejectedExecutionException e) { /* arrêt */ } } }, "local"); t.setDaemon(true); t.start();
  }
  public void stop() { try { if (srv != null) srv.close(); } catch (IOException e) { /* déjà fermé */ } if (pool != null) pool.shutdown(); }

  private static String line(InputStream in) throws IOException {
    StringBuilder b = new StringBuilder(); int c; while ((c = in.read()) >= 0 && c != '\n') { if (c != '\r') b.append((char) c); if (b.length() > 4096) throw new IOException("trop long"); } return b.toString();
  }
  private void one(Socket s) {
    try (Socket x = s) {
      x.setSoTimeout(3000); InputStream in = new BufferedInputStream(x.getInputStream());
      String[] rq = line(in).split(" "); String origin = "", host = "", l; int n = 0;
      while (!(l = line(in)).isEmpty() && n++ < 60) { String k = l.toLowerCase(); if (k.startsWith("origin:")) origin = l.substring(7).trim(); else if (k.startsWith("host:")) host = l.substring(5).trim(); }
      if (rq.length < 2) return;
      boolean ok = origin.equals(ORIGIN) && host.equals("127.0.0.1:" + port);
      if (!ok) { reply(x, "403 Forbidden", "{\"ok\":false}", false); return; }
      if (rq[0].equals("OPTIONS")) { reply(x, "204 No Content", "", true); return; }
      int q = rq[1].indexOf('?'); String path = q < 0 ? rq[1] : rq[1].substring(0, q), qs = q < 0 ? "" : rq[1].substring(q + 1);
      if (!rq[0].equals(path.equals("/etat") ? "GET" : "POST")) { reply(x, "405 Method Not Allowed", "{\"ok\":false}", true); return; }
      String r; try { r = h.handle(path, qs); } catch (Exception e) { r = "{\"ok\":false}"; }
      reply(x, r == null ? "404 Not Found" : "200 OK", r == null ? "{\"ok\":false}" : r, true);
    } catch (IOException e) { /* la page a coupé */ }
  }
  private void reply(Socket s, String st, String body, boolean cors) throws IOException {
    byte[] b = body.getBytes(StandardCharsets.UTF_8);
    String h = "HTTP/1.1 " + st + "\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: " + b.length + "\r\nCache-Control: no-store\r\nConnection: close\r\n"
      + (cors ? "Access-Control-Allow-Origin: " + ORIGIN + "\r\nVary: Origin\r\nAccess-Control-Allow-Methods: GET, POST\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Allow-Local-Network: true\r\n" : "") + "\r\n";
    OutputStream o = s.getOutputStream(); o.write(h.getBytes(StandardCharsets.US_ASCII)); o.write(b); o.flush();
  }
}
