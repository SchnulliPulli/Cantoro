package eu.daeubler.cantoro;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/** Der einmal gewählte Ordner. Die Seite nennt Pfade darin („Bibliothek/Lied.musicxml“), nie etwas außerhalb. */
final class Folder {
    private static final int READ = 72 * 1024; // a message may hold about 1 MB, this stays far below
    private static final class Entry { String id, type; long time, size; }

    private final Context app;
    private final ContentResolver files;
    private final SharedPreferences keep;
    /** Inhalt je Ordner, damit nicht jeder Zugriff neu sucht. list liest ihn frisch. */
    private final Map<String, Map<String, Entry>> known = new HashMap<>();
    private Uri tree;
    private InputStream in;
    private String inPath = "";
    private long inAt;
    private FileOutputStream out;
    private File temp;

    Folder(Context c) {
        app = c;
        files = c.getContentResolver();
        keep = c.getSharedPreferences("ordner", Context.MODE_PRIVATE);
        String s = keep.getString("tree", null);
        tree = s == null ? null : Uri.parse(s);
    }

    void choose(Uri t) {
        int rw = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
        files.takePersistableUriPermission(t, rw);
        for (UriPermission p : files.getPersistedUriPermissions()) if (!p.getUri().equals(t)) files.releasePersistableUriPermission(p.getUri(), rw);
        tree = t;
        known.clear();
        keep.edit().putString("tree", t.toString()).apply();
    }

    private boolean allowed() {
        if (tree != null) for (UriPermission p : files.getPersistedUriPermissions()) if (p.getUri().equals(tree) && p.isWritePermission()) return true;
        return false;
    }

    JSONObject info() throws JSONException {
        boolean ok = allowed();
        String name = "";
        if (ok) try (Cursor c = files.query(doc(DocumentsContract.getTreeDocumentId(tree)), new String[] { Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
            else ok = false;
        } catch (RuntimeException e) { ok = false; } // the folder is gone
        return new JSONObject().put("v", 1).put("ok", ok).put("name", name).put("id", ok ? tree.toString() : "");
    }

    Object run(JSONObject q) throws Exception {
        String op = q.getString("op");
        if (op.equals("info")) return info();
        if (op.equals("forget")) {
            if (allowed()) files.releasePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            tree = null;
            known.clear();
            keep.edit().clear().apply();
            return null;
        }
        if (!allowed()) throw new SecurityException("kein Ordner gewählt");
        String path = q.optString("p", "");
        try { return file(op, path, q); } catch (FileNotFoundException | IllegalArgumentException e) {
            // changed from outside: look again, once
            if (known.isEmpty() || op.equals("part")) throw gone(e);
            known.clear();
            try { return file(op, path, q); } catch (IllegalArgumentException x) { throw gone(x); }
        }
    }

    private static Exception gone(Exception e) { return e instanceof FileNotFoundException ? e : new FileNotFoundException(String.valueOf(e.getMessage())); }

    private Object file(String op, String path, JSONObject q) throws Exception {
        switch (op) {
            case "list": {
                String id = dir(path, false);
                known.remove(id);
                JSONArray a = new JSONArray();
                for (Map.Entry<String, Entry> x : inside(id).entrySet()) a.put(row(x.getKey(), x.getValue()));
                return a;
            }
            case "stat": return row(name(path), entry(path));
            case "mkdir": dir(path, true); return null;
            case "read": return read(path, q.getLong("at"));
            case "part": { // one piece of a file; the first one starts it anew
                if (q.optBoolean("new") || out == null) {
                    if (!q.optBoolean("new")) throw new IOException("Schreiben unterbrochen");
                    drop();
                    temp = File.createTempFile("teil", null, app.getCacheDir());
                    out = new FileOutputStream(temp);
                }
                out.write(Base64.decode(q.getString("d"), Base64.DEFAULT));
                return null;
            }
            case "save": return save(path);
            case "rm": {
                Entry e = entry(path);
                if (Document.MIME_TYPE_DIR.equals(e.type)) {
                    known.remove(e.id);
                    if (!inside(e.id).isEmpty()) throw new IOException("Ordner ist nicht leer");
                    known.remove(e.id);
                }
                DocumentsContract.deleteDocument(files, doc(e.id));
                inside(dir(parent(path), false)).remove(name(path));
                return null;
            }
            default: throw new IOException("unbekannt: " + op);
        }
    }

    private Object save(String path) throws Exception {
        if (temp == null || out == null) throw new IOException("nichts zu schreiben");
        out.close();
        out = null;
        String up = dir(parent(path), true), name = name(path);
        Entry e = inside(up).get(name);
        Uri u = e != null ? doc(e.id) : DocumentsContract.createDocument(files, doc(up), "application/octet-stream", name);
        if (u == null) throw new IOException("Datei lässt sich nicht anlegen: " + name);
        // "wt": without it the end of a longer old file would stay
        try (InputStream i = new FileInputStream(temp); OutputStream o = files.openOutputStream(u, "wt")) {
            if (o == null) throw new IOException("Datei lässt sich nicht schreiben: " + name);
            byte[] b = new byte[65536];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
        }
        if (e == null) {
            e = new Entry();
            e.id = DocumentsContract.getDocumentId(u);
            e.type = "";
            inside(up).put(name, e);
        }
        e.size = temp.length();
        e.time = System.currentTimeMillis();
        drop();
        return null;
    }

    private void drop() {
        try { if (out != null) out.close(); } catch (IOException e) { /* is thrown away */ }
        if (temp != null) temp.delete();
        out = null;
        temp = null;
    }

    private JSONObject read(String path, long at) throws Exception {
        if (in == null || !inPath.equals(path) || inAt != at) {
            if (in != null) in.close();
            in = files.openInputStream(doc(entry(path).id));
            if (in == null) throw new FileNotFoundException(path);
            for (long left = at; left > 0; ) { long n = in.skip(left); if (n <= 0) break; left -= n; }
            inPath = path;
            inAt = at;
        }
        byte[] b = new byte[READ];
        int n = 0;
        for (int k; n < READ && (k = in.read(b, n, READ - n)) > 0; ) n += k;
        inAt += n;
        boolean end = n < READ;
        if (end) { in.close(); in = null; }
        return new JSONObject().put("d", Base64.encodeToString(b, 0, n, Base64.NO_WRAP)).put("end", end);
    }

    private static JSONArray row(String name, Entry e) {
        return new JSONArray().put(name).put(Document.MIME_TYPE_DIR.equals(e.type) ? 1 : 0).put(e.time).put(e.size);
    }

    private static String parent(String p) { int i = p.lastIndexOf('/'); return i < 0 ? "" : p.substring(0, i); }
    private static String name(String p) { return p.substring(p.lastIndexOf('/') + 1); }
    private Uri doc(String id) { return DocumentsContract.buildDocumentUriUsingTree(tree, id); }

    private Entry entry(String path) throws IOException {
        Entry e = inside(dir(parent(path), false)).get(name(path));
        if (e == null) throw new FileNotFoundException(path);
        return e;
    }

    private String dir(String path, boolean create) throws IOException {
        String id = DocumentsContract.getTreeDocumentId(tree);
        if (path.isEmpty()) return id;
        for (String part : path.split("/")) {
            Map<String, Entry> in = inside(id);
            Entry e = in.get(part);
            if (e == null) {
                if (!create) throw new FileNotFoundException(path);
                Uri u = DocumentsContract.createDocument(files, doc(id), Document.MIME_TYPE_DIR, part);
                if (u == null) throw new IOException("Ordner lässt sich nicht anlegen: " + part);
                e = new Entry();
                e.id = DocumentsContract.getDocumentId(u);
                e.type = Document.MIME_TYPE_DIR;
                in.put(part, e);
            }
            id = e.id;
        }
        return id;
    }

    private Map<String, Entry> inside(String id) throws IOException {
        Map<String, Entry> m = known.get(id);
        if (m != null) return m;
        m = new LinkedHashMap<>();
        String[] want = { Document.COLUMN_DISPLAY_NAME, Document.COLUMN_DOCUMENT_ID, Document.COLUMN_MIME_TYPE, Document.COLUMN_LAST_MODIFIED, Document.COLUMN_SIZE };
        try (Cursor c = files.query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, id), want, null, null, null)) {
            if (c == null) throw new IOException("Ordner lässt sich nicht lesen");
            while (c.moveToNext()) {
                Entry e = new Entry();
                e.id = c.getString(1);
                e.type = c.getString(2);
                e.time = c.getLong(3);
                e.size = c.getLong(4);
                m.put(c.getString(0), e);
            }
        }
        known.put(id, m);
        return m;
    }
}
