package app.taaruf.scanner;

import android.content.ContentValues;
import android.content.Intent;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.ContactsContract.CommonDataKinds.Website;
import android.provider.ContactsContract.Contacts;
import android.provider.ContactsContract.Data;
import android.provider.ContactsContract.Intents.Insert;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class ContactDraft {
    static Intent create(JSONObject fields) throws JSONException {
        Intent intent = new Intent(Intent.ACTION_INSERT, Contacts.CONTENT_URI)
            .putExtra("finishActivityOnSaveCompleted", true)
            .putExtra(Insert.NAME, fields.optString("name"))
            .putExtra(Insert.COMPANY, fields.optString("company"))
            .putExtra(Insert.JOB_TITLE, fields.optString("title"))
            .putExtra(Insert.EMAIL, fields.optString("email"))
            .putExtra(Insert.POSTAL, fields.optString("address"))
            .putExtra(Insert.NOTES, fields.optString("notes"));

        ArrayList<ContentValues> data = new ArrayList<>();
        JSONArray phones = fields.getJSONArray("phones");
        for (int i = 0; i < phones.length(); i++) {
            JSONObject phone = phones.getJSONObject(i);
            ContentValues row = new ContentValues();
            row.put(Data.MIMETYPE, Phone.CONTENT_ITEM_TYPE);
            int type = switch (phone.getString("label")) {
                case "Mobile" -> Phone.TYPE_MOBILE;
                case "Work" -> Phone.TYPE_WORK;
                case "Fax" -> Phone.TYPE_FAX_WORK;
                default -> Phone.TYPE_OTHER;
            };
            row.put(Phone.TYPE, type);
            String ext = phone.optString("ext");
            // Android's wait separator prompts before dialing the extension.
            row.put(Phone.NUMBER, phone.getString("number") + (ext.isEmpty() ? "" : ";" + ext));
            data.add(row);
        }
        String website = fields.optString("website", "");
        if (!website.isEmpty()) {
            ContentValues row = new ContentValues();
            row.put(Data.MIMETYPE, Website.CONTENT_ITEM_TYPE);
            row.put(Website.URL, website);
            row.put(Website.TYPE, Website.TYPE_WORK);
            data.add(row);
        }
        return intent.putParcelableArrayListExtra(Insert.DATA, data);
    }
}
