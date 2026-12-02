package com.tabledd.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;

import org.json.JSONObject;

/**
 * Ouvre la table de jeu (GitHub Pages) en plein écran, pilotable à la manette.
 */
public class MainActivity extends Activity {

    private static final int CHOIX_FICHIER = 42;
    private static final int RECONNAISSANCE_VOCALE = 43;

    private WebView webView;
    private ValueCallback<Uri[]> rappelFichier;
    private String hoteTable;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        hoteTable = Uri.parse(BuildConfig.TABLE_URL).getHost();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        setContentView(webView);

        WebSettings r = webView.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);              // sauvegarde de la partie (localStorage)
        r.setDatabaseEnabled(true);
        r.setMediaPlaybackRequiresUserGesture(false); // voix et ambiance sans clic
        r.setLoadWithOverviewMode(true);
        r.setUseWideViewPort(true);
        r.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new PontAndroid(), "AndroidApp");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                // On reste sur la table : les autres liens sont ignorés
                String hote = req.getUrl().getHost();
                return hote == null || !hote.equals(hoteTable);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) afficherErreur();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> rappel, FileChooserParams params) {
                if (rappelFichier != null) rappelFichier.onReceiveValue(null);
                rappelFichier = rappel;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(intent, "Choisir une sauvegarde"), CHOIX_FICHIER);
                } catch (ActivityNotFoundException e) {
                    rappelFichier = null;
                    Toast.makeText(MainActivity.this, "Aucun gestionnaire de fichiers sur cette TV", Toast.LENGTH_LONG).show();
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl(BuildConfig.TABLE_URL);
        webView.requestFocus(View.FOCUS_DOWN);
    }

    private void afficherErreur() {
        String page = "<html><body style='background:#120f0c;color:#efe6d6;font-family:Georgia,serif;"
                + "display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center'>"
                + "<div><h1 style='color:#d8b25a'>Les brumes obscurcissent la table…</h1>"
                + "<p style='font-size:1.4em'>Impossible de joindre la table de jeu.<br>Vérifie la connexion Internet de la TV.</p>"
                + "<button autofocus onclick='location.href=\"" + BuildConfig.TABLE_URL + "\"' "
                + "style='font-size:1.4em;padding:.6em 1.4em;margin-top:1em;background:#2a221a;color:#efe6d6;"
                + "border:3px solid #d8b25a;border-radius:.5em'>Réessayer</button></div></body></html>";
        webView.loadDataWithBaseURL(BuildConfig.TABLE_URL, page, "text/html", "UTF-8", null);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            // La page ferme d'abord les Réglages / la saisie ; sinon on quitte l'application
            webView.evaluateJavascript("(window.toucheRetour && window.toucheRetour()) ? 'oui' : 'non'", resultat -> {
                if (resultat == null || !resultat.contains("oui")) {
                    if (webView.canGoBack()) webView.goBack(); else finish();
                }
            });
            return true;
        }
        // Touches micro / recherche de la manette (si la TV les transmet à l'application)
        if (keyCode == KeyEvent.KEYCODE_SEARCH || keyCode == KeyEvent.KEYCODE_VOICE_ASSIST) {
            lancerReconnaissance();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    /** Ouvre la reconnaissance vocale de la TV, puis envoie le texte à la page. */
    private void lancerReconnaissance() {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "fr-FR");
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Que faites-vous, aventuriers ?");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(intent, RECONNAISSANCE_VOCALE);
        } catch (ActivityNotFoundException e) {
            appelerPage("erreurVoix", "Reconnaissance vocale introuvable sur cette TV.");
        }
    }

    private void appelerPage(String fonction, String texte) {
        String js = "window." + fonction + " && window." + fonction + "(" + JSONObject.quote(texte) + ")";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == RECONNAISSANCE_VOCALE) {
            ArrayList<String> textes = (resultCode == RESULT_OK && data != null)
                    ? data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
            if (textes != null && !textes.isEmpty() && !textes.get(0).trim().isEmpty()) {
                appelerPage("resultatVoix", textes.get(0));
            } else {
                appelerPage("erreurVoix", "Je n'ai rien entendu, réessaie.");
            }
            return;
        }
        if (requestCode == CHOIX_FICHIER && rappelFichier != null) {
            Uri[] resultat = (resultCode == RESULT_OK && data != null && data.getData() != null)
                    ? new Uri[]{data.getData()} : null;
            rappelFichier.onReceiveValue(resultat);
            rappelFichier = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        webView.saveState(etat);
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onDestroy() {
        webView.destroy();
        super.onDestroy();
    }

    /** Fonctions appelables depuis la page : ecouter(), exporter(texte, nom), sauvegardeAuto(texte, nom) */
    private class PontAndroid {
        /**
         * Sauvegarde automatique : un fichier par campagne dans Téléchargements/TableDnD, réécrit à chaque fois.
         * Silencieux ; renvoie true si l'écriture a réussi.
         */
        @JavascriptInterface
        public boolean sauvegardeAuto(String texte, String nomFichier) {
            try {
                byte[] octets = texte.getBytes(StandardCharsets.UTF_8);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                    String dossier = Environment.DIRECTORY_DOWNLOADS + "/TableDnD/";
                    Uri uri = null;
                    try (Cursor c = getContentResolver().query(collection,
                            new String[]{MediaStore.MediaColumns._ID},
                            MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?",
                            new String[]{nomFichier, dossier}, null)) {
                        if (c != null && c.moveToFirst()) uri = ContentUris.withAppendedId(collection, c.getLong(0));
                    }
                    if (uri == null) {
                        ContentValues v = new ContentValues();
                        v.put(MediaStore.MediaColumns.DISPLAY_NAME, nomFichier);
                        v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                        v.put(MediaStore.MediaColumns.RELATIVE_PATH, dossier);
                        uri = getContentResolver().insert(collection, v);
                    }
                    if (uri == null) return false;
                    try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                        if (out == null) return false;
                        out.write(octets);
                    }
                } else {
                    File dossier = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "TableDnD");
                    if (!dossier.exists() && !dossier.mkdirs()) return false;
                    try (FileOutputStream out = new FileOutputStream(new File(dossier, nomFichier))) { out.write(octets); }
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void ecouter() {
            runOnUiThread(MainActivity.this::lancerReconnaissance);
        }

        @JavascriptInterface
        public void exporter(String texte, String nomFichier) {
            String message;
            try {
                byte[] octets = texte.getBytes(StandardCharsets.UTF_8);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, nomFichier);
                    v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) throw new Exception("stockage indisponible");
                    try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                        if (out == null) throw new Exception("stockage indisponible");
                        out.write(octets);
                    }
                    message = "Sauvegarde exportée dans Téléchargements : " + nomFichier;
                } else {
                    File dossier = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    File f = new File(dossier, nomFichier);
                    try (FileOutputStream out = new FileOutputStream(f)) { out.write(octets); }
                    message = "Sauvegarde exportée : " + f.getAbsolutePath();
                }
            } catch (Exception e) {
                message = "Export impossible : " + e.getMessage();
            }
            final String m = message;
            runOnUiThread(() -> Toast.makeText(MainActivity.this, m, Toast.LENGTH_LONG).show());
        }
    }
}
