import app.setsnotes.midi.*;
/** Lance le pont sur un PC, pour le test avec un faux iPad (faux_ipad.py). */
public class Banc { public static void main(String[] a) throws Exception { Bridge b = new Bridge("Sets & Notes", () -> {}); b.start(); System.out.println("pret"); System.in.read(); b.stop(); } }
