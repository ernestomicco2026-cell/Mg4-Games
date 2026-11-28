import com.android.tools.smali.dexlib2.Opcodes;
import com.android.tools.smali.dexlib2.dexbacked.CDexBackedDexFile;
import com.android.tools.smali.dexlib2.iface.ClassDef;
import com.android.tools.smali.dexlib2.writer.pool.DexPool;
import java.nio.file.*;
public class Cdex2Dex {
  public static void main(String[] a) throws Exception {
    byte[] b = Files.readAllBytes(Paths.get(a[0]));
    CDexBackedDexFile d = new CDexBackedDexFile(Opcodes.forApi(28), b);
    int n = 0, m = 0;
    for (ClassDef c : d.getClasses()) { n++; for (Object x : c.getMethods()) m++; }
    System.out.println("classi " + n + ", metodi " + m);
    DexPool.writeTo(a[1], d);
    System.out.println("scritto " + a[1]);
  }
}
