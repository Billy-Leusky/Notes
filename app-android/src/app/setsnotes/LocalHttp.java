package app.setsnotes;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import org.json.JSONObject;

/** Petit serveur à l'intérieur du téléphone (127.0.0.1, invisible du réseau) : seule la page Sets & Notes peut lui parler. */
final class LocalHttp {
  interface Handler { void handle(Req q, Rep r) throws Exception; }
  static final String ORIGIN = "https://billy-leusky.github.io";
  static final class Req {
    String method, path; final Map<String, String> q = new HashMap<>(); long len; private InputStream in; private long read;
    String arg(String k) { String v = q.get(k); return v == null ? "" : v; }
    long num(String k) { try { return Long.parseLong(arg(k)); } catch (NumberFormatException e) { return 0; } }
    /** Contenu envoyé par la page (vidéo, liste des sets…) : écrit au fur et à mesure, sans tout garder en mémoire. */
    void to(OutputStream o) throws IOException { byte[] b = new byte[1 << 16]; while (read < len) { int n = in.read(b, 0, (int) Math.min(b.length, len - read)); if (n < 0) throw new EOFException("envoi interrompu"); read += n; if (o != null) o.write(b, 0, n); } }
    String text(int max) throws IOException { if (len > max) throw new IOException("trop long"); ByteArrayOutputStream o = new ByteArrayOutputStream(); to(o); return new String(o.toByteArray(), StandardCharsets.UTF_8); }
  }
  static final class Rep {
    private final Socket s; private boolean sent; Rep(Socket s) { this.s = s; }
    private OutputStream head(String st, String type, long len) throws IOException {
      sent = true; String h = "HTTP/1.1 " + st + "\r\n" + (type.isEmpty() ? "" : "Content-Type: " + type + "\r\nX-Content-Type-Options: nosniff\r\n") + (len >= 0 ? "Content-Length: " + len + "\r\n" : "")
        + "Cache-Control: no-store\r\nConnection: close\r\nAccess-Control-Allow-Origin: " + ORIGIN + "\r\nVary: Origin\r\nAccess-Control-Allow-Methods: GET, POST\r\nAccess-Control-Allow-Headers: content-type\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Allow-Local-Network: true\r\nAccess-Control-Max-Age: 600\r\n\r\n";
      OutputStream o = s.getOutputStream(); o.write(h.getBytes(StandardCharsets.US_ASCII)); return o;
    }
    void say(String st, String body) throws IOException { byte[] b = body.getBytes(StandardCharsets.UTF_8); OutputStream o = head(st, "application/json; charset=utf-8", b.length); o.write(b); o.flush(); }
    void json(JSONObject j) throws IOException { say("200 OK", j.toString()); }
    void file(File f, String type) throws IOException { try (InputStream i = new FileInputStream(f)) { OutputStream o = head("200 OK", type.matches("[\\w.+-]+/[\\w.+-]+") ? type : "application/octet-stream", f.length()); byte[] b = new byte[1 << 16]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); o.flush(); } }
    /** Réponse au fil de l'eau (niveau du micro), jusqu'à ce que l'un des deux raccroche. */
    OutputStream live() throws IOException { OutputStream o = head("200 OK", "application/octet-stream", -1); o.flush(); return o; }
  }
  private final int port; private final Handler h; private ServerSocket srv; private ExecutorService pool;
  LocalHttp(int port, Handler h) { this.port = port; this.h = h; }

  void start() throws IOException {
    srv = new ServerSocket(); srv.setReuseAddress(true);
    try { srv.bind(new InetSocketAddress(InetAddress.getByAddress(new byte[] {127, 0, 0, 1}), port), 32); } catch (IOException e) { srv.close(); throw e; }
    pool = new ThreadPoolExecutor(1, 24, 20, TimeUnit.SECONDS, new SynchronousQueue<>());
    Thread t = new Thread(() -> { while (!srv.isClosed()) { try { Socket s = srv.accept(); try { pool.execute(() -> one(s)); } catch (RejectedExecutionException e) { s.close(); } } catch (IOException e) { /* arrêt */ } } }, "local"); t.setDaemon(true); t.start();
  }
  void stop() { try { if (srv != null) srv.close(); } catch (IOException e) { /* déjà fermé */ } if (pool != null) pool.shutdownNow(); }

  private static String line(InputStream in) throws IOException {
    StringBuilder b = new StringBuilder(); int c; while ((c = in.read()) >= 0 && c != '\n') { if (c != '\r') b.append((char) c); if (b.length() > 8192) throw new IOException("trop long"); } return b.toString();
  }
  private static String dec(String s) { try { return URLDecoder.decode(s, "UTF-8"); } catch (UnsupportedEncodingException | IllegalArgumentException e) { return ""; } }
  private void one(Socket s) {
    try (Socket x = s) {
      x.setSoTimeout(4000); x.setTcpNoDelay(true); InputStream in = new BufferedInputStream(x.getInputStream(), 1 << 16);
      String[] rq = line(in).split(" "); String origin = "", host = "", l; int n = 0; long len = 0;
      while (!(l = line(in)).isEmpty() && n++ < 80) {
        String k = l.toLowerCase(Locale.ROOT); if (k.startsWith("origin:")) origin = l.substring(7).trim(); else if (k.startsWith("host:")) host = l.substring(5).trim();
        else if (k.startsWith("content-length:")) { try { len = Long.parseLong(k.substring(15).trim()); } catch (NumberFormatException e) { len = 0; } }
      }
      if (rq.length < 2) return; Rep r = new Rep(x);
      if (!origin.equals(ORIGIN) || !host.equals("127.0.0.1:" + port)) { byte[] b = "HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes(StandardCharsets.US_ASCII); x.getOutputStream().write(b); return; }
      if (rq[0].equals("OPTIONS")) { r.head("204 No Content", "", 0).flush(); return; }
      Req q = new Req(); q.method = rq[0]; q.len = Math.max(0, len); q.in = in; int i = rq[1].indexOf('?'); q.path = i < 0 ? rq[1] : rq[1].substring(0, i);
      if (i >= 0) for (String p : rq[1].substring(i + 1).split("&")) { int e = p.indexOf('='); if (e > 0) q.q.put(dec(p.substring(0, e)), dec(p.substring(e + 1))); }
      x.setSoTimeout(30_000);
      try { h.handle(q, r); if (!r.sent) r.say("404 Not Found", "{\"ok\":false}"); }
      catch (InterruptedException e) { /* arrêt */ }
      catch (Exception e) { if (!r.sent) r.say("200 OK", "{\"ok\":false,\"why\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}"); }
      x.setSoTimeout(500); if (q.read < q.len && q.len < 1 << 24) q.to(null); // finir de lire : sinon la page croit à une coupure
    } catch (IOException e) { /* la page a coupé */ }
  }
}
