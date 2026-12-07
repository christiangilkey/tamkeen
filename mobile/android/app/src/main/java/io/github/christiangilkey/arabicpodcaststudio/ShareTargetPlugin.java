package io.github.christiangilkey.arabicpodcaststudio;

import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * "Share → Tamkeen" on a reel in the Instagram app (prototype reel_share, the owner's choice B, 2026-12-07).
 * Android lists Tamkeen in the Share menu through the ShareReel entry in AndroidManifest.xml, which is off when
 * the app is installed: the app switches it on here only while the prototype is on (mobile/src/js/app.js
 * syncShareTarget), so other people's Share menus don't change.
 */
@CapacitorPlugin(name = "ShareTarget")
public class ShareTargetPlugin extends Plugin {
    /** The Share menu entry (an activity-alias of MainActivity). */
    static final String ALIAS = MainActivity.class.getPackage().getName() + ".ShareReel";

    @PluginMethod
    public void setEnabled(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        PackageManager pm = getContext().getPackageManager();
        ComponentName entry = new ComponentName(getContext(), ALIAS);
        int want = on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DEFAULT;
        if (pm.getComponentEnabledSetting(entry) != want) pm.setComponentEnabledSetting(entry, want, PackageManager.DONT_KILL_APP);
        call.resolve();
    }

    /**
     * Text shared to Tamkeen (ACTION_SEND, text/plain: Instagram sends the reel's address) as the link the app already
     * hears, tamkeen://share?text=…, so Capacitor's App plugin hands it to the page like a tamkeen://watch link
     * ("appUrlOpen", or the launch link when it started the app). Any other intent is returned as it was.
     */
    static Intent asLink(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return intent;
        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if (text == null || text.length() == 0) return intent;
        Intent link = new Intent(intent);
        link.setAction(Intent.ACTION_VIEW);
        link.setData(new Uri.Builder().scheme("tamkeen").authority("share")
                .appendQueryParameter("text", text.toString().substring(0, Math.min(text.length(), 2000))).build());
        return link;
    }
}
