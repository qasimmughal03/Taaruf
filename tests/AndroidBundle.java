import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.zip.GZIPInputStream;
import java.util.zip.ZipFile;

// Run from the repo root with JDK 21 after mobile:android and assembleDebug.
class AndroidBundle {
    public static void main(String[] args) throws Exception {
        Path dist = Path.of(args.length == 0 ? "apps/web/dist" : args[0]);
        Path apk = Path.of("apps/web/android/app/build/outputs/apk/debug/app-debug.apk");
        int count = 0;
        try (ZipFile archive = new ZipFile(apk.toFile()); var paths = Files.walk(dist)) {
            for (Path file : paths.filter(Files::isRegularFile).toList()) {
                String name = dist.relativize(file).toString().replace('\\', '/');
                // AAPT expands this file. The installed reader requests eng.traineddata directly.
                boolean language = name.equals("ocr/eng.traineddata.gz");
                String asset = "assets/public/" + (language ? "ocr/eng.traineddata" : name);
                var entry = archive.getEntry(asset);
                if (entry == null) throw new AssertionError("Missing " + asset);
                try (var raw = Files.newInputStream(file);
                     InputStream expected = language ? new GZIPInputStream(raw) : raw;
                     var actual = archive.getInputStream(entry)) {
                    if (!Arrays.equals(expected.readAllBytes(), actual.readAllBytes()))
                        throw new AssertionError("Stale " + asset);
                }
                count++;
            }
            for (String required : new String[] {"index.html", "ocr/eng.traineddata.gz",
                    "ocr/PP-OCRv6_tiny_rec.tar", "ocr/PP-OCRv6_tiny_det.tar", "ocr/minilm.onnx"})
                if (!Files.isRegularFile(dist.resolve(required))) throw new AssertionError(required);
        }
        System.out.println("Verified " + count + " web assets in " + apk);
    }
}
