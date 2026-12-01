package com.tabledd.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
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

/**
 * Ouvre la table de jeu (GitHub Pages) en plein écran, pilotable à la manette.
 */
public class MainActivity extends Activity {

    private static final int CHOIX_FICHIER = 42;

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
        if (keyCode == KeyEvent.KEYCODE_BACK && webView.canGoBack()) {
            webView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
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

    /** Fonctions appelables depuis la page : window.AndroidApp.exporter(texte, nom) */
    private class PontAndroid {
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
