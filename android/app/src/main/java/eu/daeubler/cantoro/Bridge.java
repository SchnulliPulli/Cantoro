package eu.daeubler.cantoro;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;

import org.json.JSONObject;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Die Leitung zwischen der Website und der App. Die Seite schickt kurze Aufträge für den gewählten Ordner
 * ({@link Folder}) und bekommt je eine Antwort. Chrome prüft die Herkunft über .well-known/assetlinks.json.
 */
final class Bridge {
    interface OnSession { void ready(@Nullable CustomTabsSession session); }

    static final Uri SITE = Uri.parse("https://piano.daeubler.eu");
    private static final String TAG = "Cantoro";
    private static final int SESSION = 96375;
    private static Bridge it;

    private final Context app;
    private final Folder folder;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private CustomTabsSession session;
    private String provider;
    private CustomTabsCallback extra;
    private OnSession waiting;
    private int pick = -1;

    static synchronized Bridge get(Context c) {
        if (it == null) it = new Bridge(c.getApplicationContext());
        return it;
    }

    private Bridge(Context c) {
        app = c;
        folder = new Folder(c);
    }

    private final CustomTabsServiceConnection link = new CustomTabsServiceConnection() {
        @Override
        public void onCustomTabsServiceConnected(@NonNull ComponentName name, @NonNull CustomTabsClient client) {
            // without warmup Chrome refuses the message channel
            client.warmup(0);
            try { session = client.newSession(callback, SESSION); } catch (RuntimeException e) { Log.w(TAG, e); session = null; }
            tell();
        }

        @Override
        public void onServiceDisconnected(ComponentName name) { session = null; }
    };

    void connect(String browser, CustomTabsCallback quality, OnSession then) {
        extra = quality;
        waiting = then;
        if (session != null && browser.equals(provider)) { tell(); return; }
        if (provider != null) try { app.unbindService(link); } catch (RuntimeException e) { Log.w(TAG, e); }
        session = null;
        provider = browser;
        if (!CustomTabsClient.bindCustomTabsServicePreservePriority(app, browser, link)) { provider = null; tell(); }
    }

    private void tell() {
        OnSession w = waiting;
        waiting = null;
        if (w != null) w.ready(session);
    }

    private final CustomTabsCallback callback = new CustomTabsCallback() {
        @Override
        public void onNavigationEvent(int event, @Nullable Bundle extras) {
            // a new document closes the channel, so every loaded page gets one of its own
            if (event == NAVIGATION_FINISHED) main.post(() -> {
                boolean ok = session != null && session.requestPostMessageChannel(SITE, SITE, new Bundle());
                Log.i(TAG, "Kanal angefragt: " + ok);
            });
        }

        @Override
        public void onMessageChannelReady(@Nullable Bundle extras) {
            Log.i(TAG, "Kanal offen");
            send("{\"app\":1}");
        }

        @Override
        public void onPostMessage(@NonNull String message, @Nullable Bundle extras) {
            // Chrome names the page the message comes from: another one gets nothing
            String from = extras == null ? null : extras.getString("androidx.browser.customtabs.POST_MESSAGE_ORIGIN");
            if (from != null && !SITE.getHost().equals(Uri.parse(from).getHost())) return;
            work.execute(() -> handle(message));
        }

        @Override
        public void onRelationshipValidationResult(int relation, @NonNull Uri origin, boolean result, @Nullable Bundle extras) {
            Log.i(TAG, "Herkunft geprüft: " + result);
        }

        @Nullable
        @Override
        public Bundle extraCallbackWithResult(@NonNull String name, @Nullable Bundle args) {
            return extra != null ? extra.extraCallbackWithResult(name, args) : null;
        }
    };

    private void send(String s) {
        CustomTabsSession to = session;
        if (to != null) to.postMessage(s, null);
    }

    private void handle(String message) {
        int id = -1;
        try {
            JSONObject q = new JSONObject(message);
            id = q.getInt("i");
            if ("pick".equals(q.getString("op"))) {
                pick = id;
                app.startActivity(new Intent(app, PickActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return;
            }
            answer(id, folder.run(q));
        } catch (Exception e) {
            Log.w(TAG, e);
            fail(id, e);
        }
    }

    private void answer(int id, Object r) {
        try { send(new JSONObject().put("i", id).put("r", r == null ? JSONObject.NULL : r).toString()); } catch (Exception e) { Log.w(TAG, e); }
    }

    private void fail(int id, Exception e) {
        String kind = e instanceof java.io.FileNotFoundException ? "NotFoundError" : e instanceof SecurityException ? "NotAllowedError" : "Error";
        try { send(new JSONObject().put("i", id).put("e", kind).put("m", String.valueOf(e.getMessage())).toString()); } catch (Exception x) { Log.w(TAG, x); }
    }

    /** Antwort des Auswahlfensters: der Ordner oder null bei Abbruch. */
    void picked(@Nullable Uri tree) {
        work.execute(() -> {
            int id = pick;
            pick = -1;
            try {
                if (tree != null) folder.choose(tree);
                if (id >= 0) answer(id, tree == null ? null : folder.info());
            } catch (Exception e) { Log.w(TAG, e); if (id >= 0) fail(id, e); }
        });
    }
}
