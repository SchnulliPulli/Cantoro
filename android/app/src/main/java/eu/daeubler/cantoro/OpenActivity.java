package eu.daeubler.cantoro;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** „Öffnen mit“: Eine angetippte Datei geht denselben Weg in die App wie eine geteilte. */
public class OpenActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Uri file = getIntent().getData();
        Intent go = new Intent(this, LauncherActivity.class);
        if (file != null) {
            String type = getIntent().getType() != null ? getIntent().getType() : getContentResolver().getType(file);
            go.setAction(Intent.ACTION_SEND);
            go.setType(type != null ? type : "application/octet-stream");
            go.putExtra(Intent.EXTRA_STREAM, file);
            go.setClipData(ClipData.newRawUri(null, file));
            go.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        }
        startActivity(go);
        finish();
    }
}
