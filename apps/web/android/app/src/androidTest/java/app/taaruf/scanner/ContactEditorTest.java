package app.taaruf.scanner;

import static org.junit.Assert.*;

import android.content.ContentValues;
import android.content.Intent;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.ContactsContract.CommonDataKinds.Website;
import android.provider.ContactsContract.Contacts;
import android.provider.ContactsContract.Intents.Insert;
import org.json.JSONObject;
import java.util.ArrayList;
import org.junit.Test;

public class ContactEditorTest {
    @Test
    public void buildsDraftWithoutOpeningContacts() throws Exception {
        JSONObject fields = new JSONObject("""
            {"name":"نور Lee","email":"lee@example.org","title":"Director",
             "company":"Cedar Works","website":"https://example.org","address":"12 River Road",
             "notes":"Zone: East","raw":"never forward","phones":[
             {"label":"Mobile","number":"+923000000001","ext":""},
             {"label":"Fax","number":"+922130000001","ext":"42"}]}
            """);
        Intent draft = ContactDraft.create(fields);
        assertEquals(Intent.ACTION_INSERT, draft.getAction());
        assertEquals(Contacts.CONTENT_URI, draft.getData());
        assertEquals("نور Lee", draft.getStringExtra(Insert.NAME));
        assertEquals("Zone: East", draft.getStringExtra(Insert.NOTES));
        assertEquals("Director", draft.getStringExtra(Insert.JOB_TITLE));
        assertFalse(draft.hasExtra("raw"));
        ArrayList<ContentValues> rows = draft.getParcelableArrayListExtra(Insert.DATA);
        assertEquals(3, rows.size());
        assertEquals("+923000000001", rows.get(0).getAsString(Phone.NUMBER));
        assertEquals(Phone.TYPE_FAX_WORK, rows.get(1).getAsInteger(Phone.TYPE).intValue());
        assertEquals("+922130000001;42", rows.get(1).getAsString(Phone.NUMBER));
        assertEquals("https://example.org", rows.get(2).getAsString(Website.URL));
    }
}
