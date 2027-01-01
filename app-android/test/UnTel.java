package app.setsnotes;
import java.io.File;
import java.util.List;
/** L'autre téléphone, joué par l'ordinateur : UnTel <nuage> <appareil> <adresse ou -> <cher 0|1> [vidéo=fichier…]. Écrit « recu <vidéo> <fichier> ». */
public class UnTel {
  public static void main(String[] a) throws Exception {
    DeuxTel.N = a[0]; DeuxTel.Tel t = new DeuxTel.Tel(a[1]) { @Override public List<String> ips() { return a[2].equals("-") ? List.of() : List.of(a[2]); } }; t.cher = a[3].equals("1"); t.t.rythme = 500; t.t.grace = 8000; for (int i = 4; i < a.length; i++) { int p = a[i].indexOf('='); t.v.put(a[i].substring(0, p), new File(a[i].substring(p + 1))); }
    int n = 0; for (;;) { t.t.go(true); Thread.sleep(700); if (t.arrives.size() > n) { n = t.arrives.size(); for (String k : t.arrives.keySet()) System.out.println("recu " + k + " " + t.arrives.get(k)); System.out.flush(); } }
  }
}
