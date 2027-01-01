package app.taaruf.scanner;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import android.content.ActivityNotFoundException;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

@CapacitorPlugin(name = "ContactEditor")
public class ContactEditorPlugin extends Plugin {
    private boolean presenting;
    private static final long SHARE_LIFETIME = 10 * 60 * 1000L;

    private File outgoing() {
        return new File(getContext().getCacheDir(), "contact-share");
    }

    private void discardCaptures(String name) {
        File pictures = getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        if (pictures == null) return;
        File[] photos = pictures.listFiles((dir, file) ->
            file.matches("JPEG_[0-9]{8}_[0-9]{6}_[0-9-]+[.]jpg") && (name == null || file.equals(name)));
        if (photos != null) for (File photo : photos) photo.delete();
    }

    @Override
    public void load() {
        // Recover abandoned captures and expired outgoing files after process death.
        discardCaptures(null);
        File[] files = outgoing().listFiles();
        if (files != null) for (File file : files) expire(file);
    }

    private void expire(File file) {
        long remaining = file.lastModified() + SHARE_LIFETIME - System.currentTimeMillis();
        if (remaining <= 0) file.delete();
        else new Handler(Looper.getMainLooper()).postDelayed(file::delete, Math.min(remaining, SHARE_LIFETIME));
    }

    @PluginMethod
    public void discardCapture(PluginCall call) {
        discardCaptures(call.getString("name", ""));
        call.resolve();
    }

    @PluginMethod
    public void share(PluginCall call) {
        String text = call.getString("text", "");
        String vcard = call.getString("vcard", "");
        Intent send = new Intent(Intent.ACTION_SEND);
        try {
            if (!vcard.isEmpty()) {
                File folder = outgoing();
                if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException();
                File file = File.createTempFile("contact-", ".vcf", folder);
                expire(file);
                try (FileOutputStream stream = new FileOutputStream(file)) {
                    stream.write(vcard.getBytes(StandardCharsets.UTF_8));
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
                send.setType("text/x-vcard").putExtra(Intent.EXTRA_STREAM, uri);
                send.setClipData(ClipData.newRawUri("Contact", uri));
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else if (!text.trim().isEmpty()) {
                send.setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            } else {
                call.reject("Nothing to share");
                return;
            }
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        } catch (IOException | RuntimeException error) {
            call.reject("Sharing unavailable");
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (presenting || call.getString("name", "").trim().isEmpty()) {
                call.reject("Cannot open contact");
                return;
            }
            try {
                presenting = true;
                startActivityForResult(call, ContactDraft.create(call.getData()), "editorClosed");
            } catch (ActivityNotFoundException | SecurityException | JSONException error) {
                presenting = false;
                call.reject("Contact editor unavailable");
            }
        });
    }

    @ActivityCallback
    private void editorClosed(PluginCall call, ActivityResult result) {
        presenting = false;
        if (call == null) return;
        JSObject response = new JSObject();
        // Some editors return no result on exit. Never retry automatically.
        response.put("status", result.getResultCode() == Activity.RESULT_OK ? "saved" : "unknown");
        call.resolve(response);
    }
}
