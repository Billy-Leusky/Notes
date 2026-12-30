package app.setsnotes.midi;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.net.*;
import android.net.nsd.*;
import android.net.wifi.WifiManager;
import android.os.*;

/** Reste active tant qu'elle est allumée : garde la liaison avec l'iPad, même écran éteint ou dans une autre app. */
public class MidiService extends Service implements RtpMidi.Listener {
  static volatile MidiService me; static volatile String error = ""; static volatile Runnable ui;
  Bridge bridge; private NsdManager nsd; private NsdManager.RegistrationListener reg;
  private PowerManager.WakeLock wake; private WifiManager.WifiLock wifi; private WifiManager.MulticastLock multi;
  private ConnectivityManager cm; private ConnectivityManager.NetworkCallback net; private String shown = "";
  private final Handler main = new Handler(Looper.getMainLooper());

  @Override public IBinder onBind(Intent i) { return null; }

  @Override public int onStartCommand(Intent i, int flags, int id) {
    if (i != null && "stop".equals(i.getAction())) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return START_NOT_STICKY; }
    try {
      if (Build.VERSION.SDK_INT >= 29) startForeground(1, note(), ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE); else startForeground(1, note());
    } catch (RuntimeException e) { error = "Android n'a pas permis de rester actif."; stopSelf(); return START_NOT_STICKY; }
    if (bridge == null) open();
    return bridge == null ? START_NOT_STICKY : START_STICKY;
  }

  private void open() {
    Bridge b = new Bridge("Sets & Notes", this);
    try { b.start(); } catch (Exception e) { error = "Impossible de démarrer : " + e.getMessage(); changed(); stopSelf(); return; }
    bridge = b; me = this; error = "";
    wake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "setsnotes:midi"); wake.acquire();
    WifiManager wm = getApplicationContext().getSystemService(WifiManager.class);
    wifi = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "setsnotes:midi"); wifi.acquire();
    multi = wm.createMulticastLock("setsnotes:midi"); multi.acquire();
    announce();
    cm = getSystemService(ConnectivityManager.class);
    net = new ConnectivityManager.NetworkCallback() {
      @Override public void onAvailable(Network n) { vpn(); } @Override public void onLost(Network n) { vpn(); }
      @Override public void onCapabilitiesChanged(Network n, NetworkCapabilities c) { vpn(); }
    };
    cm.registerNetworkCallback(new NetworkRequest.Builder().removeCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN).build(), net); vpn(); changed();
  }

  /** Se fait voir sur le Wi-Fi : c'est ainsi que l'iPad trouve « Sets & Notes » dans sa liste. */
  private void announce() {
    nsd = getSystemService(NsdManager.class);
    NsdServiceInfo s = new NsdServiceInfo(); s.setServiceName("Sets & Notes"); s.setServiceType("_apple-midi._udp"); s.setPort(Bridge.MIDI);
    reg = new NsdManager.RegistrationListener() {
      @Override public void onServiceRegistered(NsdServiceInfo i) { }
      @Override public void onRegistrationFailed(NsdServiceInfo i, int e) { reg = null; error = "Invisible sur le Wi-Fi : ajoute l'adresse à la main sur l'iPad."; changed(); }
      @Override public void onServiceUnregistered(NsdServiceInfo i) { }
      @Override public void onUnregistrationFailed(NsdServiceInfo i, int e) { }
    };
    try { nsd.registerService(s, NsdManager.PROTOCOL_DNS_SD, reg); } catch (RuntimeException e) { reg = null; }
  }

  @SuppressWarnings("deprecation") private void vpn() {
    boolean v = false;
    for (Network n : cm.getAllNetworks()) { NetworkCapabilities c = cm.getNetworkCapabilities(n); if (c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) v = true; }
    Bridge b = bridge; if (b != null && b.vpn != v) { b.vpn = v; changed(); }
  }

  static String state() {
    MidiService s = me; if (s == null || s.bridge == null) return "Arrêté";
    java.util.List<String> n = s.bridge.rtp.names();
    return n.isEmpty() ? "En attente de l'iPad" : "Relié : " + android.text.TextUtils.join(", ", n);
  }
  @Override public void changed() { main.post(() -> { if (bridge != null && me == this) { String s = state(); if (!s.equals(shown)) { shown = s; getSystemService(NotificationManager.class).notify(1, note()); } } Runnable r = ui; if (r != null) r.run(); }); }

  private Notification note() {
    NotificationManager nm = getSystemService(NotificationManager.class);
    nm.createNotificationChannel(new NotificationChannel("midi", "Liaison avec Logic", NotificationManager.IMPORTANCE_LOW));
    PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, MidiService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
    return new Notification.Builder(this, "midi").setSmallIcon(R.drawable.note).setContentTitle("Sets & Notes MIDI").setContentText(state()).setOngoing(true).setContentIntent(open)
      .addAction(new Notification.Action.Builder(null, "Arrêter", stop).build()).build();
  }

  @Override public void onDestroy() {
    if (bridge != null) {
      me = null; Bridge b = bridge; bridge = null; new Thread(b::stop).start(); // réseau : jamais sur le fil de l'écran
      if (reg != null) try { nsd.unregisterService(reg); } catch (RuntimeException e) { /* déjà retiré */ }
      if (net != null) try { cm.unregisterNetworkCallback(net); } catch (RuntimeException e) { /* déjà retiré */ }
      if (wake.isHeld()) wake.release(); if (wifi.isHeld()) wifi.release(); if (multi.isHeld()) multi.release();
    }
    Runnable r = ui; if (r != null) main.post(r); super.onDestroy();
  }
}
