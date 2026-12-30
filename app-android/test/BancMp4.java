package app.setsnotes;
import java.io.File;
/** Pour les tests sur un PC : convertit un fichier comme le fait l'app. */
public class BancMp4 { public static void main(String[] a) throws Exception { long t = Long.parseLong(a[3]); System.out.println(a[0].equals("son") ? Mp4.son(new File(a[1]), new File(a[2]), t) : Mp4.film(new File(a[1]), () -> new java.io.FileOutputStream(a[2]), t)); } }
