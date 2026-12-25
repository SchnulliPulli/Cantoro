package eu.daeubler.cantoro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;

/** Das Auswahlfenster von Android für den Ordner. Nur hier wird gefragt, danach gilt die Erlaubnis dauerhaft. */
public class PickActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) return; // turned while the window is open
        try {
            startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                    | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION), 1);
        } catch (ActivityNotFoundException e) {
            Bridge.get(this).picked(null);
            finish();
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Bridge.get(this).picked(result == RESULT_OK && data != null ? data.getData() : null);
        finish();
    }
}
