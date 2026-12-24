package com.draborneagle.draborndubai;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.util.ArrayList;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT = "https://" + HOST + "/";
    private WebView web;
    private ValueCallback<Uri[]> pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.WHITE);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR |
                View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        WebSettings cfg = web.getSettings();
        cfg.setJavaScriptEnabled(true);
        cfg.setDomStorageEnabled(true);
        cfg.setAllowFileAccess(false);
        cfg.setAllowContentAccess(false);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        cfg.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri uri = r.getUrl();
                if (!HOST.equals(uri.getHost())) return null;
                String path = uri.getPath();
                if ("/".equals(path)) path = "/index.html";
                if (path == null || !path.matches("/(media/)?[a-zA-Z0-9_-]+[.][a-zA-Z0-9]+"))
                    return new WebResourceResponse("text/plain","utf-8",null);
                String ext = path.substring(path.lastIndexOf('.')+1);
                String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                if ("js".equals(ext)) mime = "application/javascript";
                if ("woff2".equals(ext)) mime = "font/woff2";
                if ("webmanifest".equals(ext)) mime = "application/manifest+json";
                if ("webp".equals(ext)) mime = "image/webp";
                try {
                    return new WebResourceResponse(mime, mime!=null && (mime.startsWith("font")||mime.startsWith("image")) ? null:"utf-8", getAssets().open(path.substring(1)));
                } catch (IOException e) {return new WebResourceResponse("text/plain","utf-8",null);}
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri uri = r.getUrl();
                if (!r.isForMainFrame() || !"https".equals(uri.getScheme())) return true;
                if (HOST.equals(uri.getHost())) return false;
                if ("chat.whatsapp.com".equals(uri.getHost()) || "centralbank.ae".equals(uri.getHost())) {
                    try {startActivity(new Intent(Intent.ACTION_VIEW,uri));}
                    catch (ActivityNotFoundException ex) {Toast.makeText(MainActivity.this,"Tarayıcı bulunamadı",Toast.LENGTH_SHORT).show();}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if(pending!=null) pending.onReceiveValue(null);
                pending=cb;
                Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*")
                    .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
                try { startActivityForResult(picker, 71); }
                catch (ActivityNotFoundException ex) {pending.onReceiveValue(null); pending=null;}
                return true;
            }
        });
        web.loadUrl(ROOT);
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::handleBack);
    }
    private void handleBack(){
        web.evaluateJavascript("Boolean(window.dbdBack && window.dbdBack())", used -> {
            if(!"true".equals(used)) finish();
        });
    }
    @Override public void onBackPressed(){handleBack();}
    @Override protected void onActivityResult(int code,int result,Intent i){
        super.onActivityResult(code,result,i);
        if (code!=71 || pending==null) return;
        ArrayList<Uri> files=new ArrayList<>();
        if (result==RESULT_OK && i!=null) {
            if (i.getClipData()!=null) {
                for(int n=0;n<i.getClipData().getItemCount() && n<4;n++)
                    accept(files,i.getClipData().getItemAt(n).getUri());
            } else accept(files,i.getData());
        }
        pending.onReceiveValue(files.isEmpty()?null:files.toArray(new Uri[0])); pending=null;
    }
    private void accept(ArrayList<Uri> files, Uri uri){
        if (uri==null || !"content".equals(uri.getScheme())) return;
        try {String type=getContentResolver().getType(uri);if(type!=null&&type.startsWith("image/")) files.add(uri);}
        catch(SecurityException ignored) {}
    }
    @Override protected void onDestroy(){
        if (pending!=null) pending.onReceiveValue(null);
        if (web!=null) { ((ViewGroup)web.getParent()).removeView(web);web.destroy(); }
        super.onDestroy();
    }
}
