package eu.daeubler.cantoro;

import android.app.Activity;

import androidx.annotation.Nullable;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntent;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

import com.google.androidbrowserhelper.trusted.FocusActivity;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.TwaLauncher;
import com.google.androidbrowserhelper.trusted.TwaProviderPicker;
import com.google.androidbrowserhelper.trusted.splashscreens.SplashScreenStrategy;

/** Startet die Website in Chrome, über eine Verbindung, die Nachrichten der Seite empfängt ({@link Bridge}). */
public class StartActivity extends LauncherActivity {
    @Override
    protected TwaLauncher createTwaLauncher() {
        return new Launcher(this);
    }

    private static class Launcher extends TwaLauncher {
        private final Activity activity;

        Launcher(Activity a) {
            super(a);
            activity = a;
        }

        @Override
        public void launch(TrustedWebActivityIntentBuilder builder, CustomTabsCallback callback,
                @Nullable SplashScreenStrategy splash, @Nullable Runnable done, FallbackStrategy fallback) {
            TwaProviderPicker.Action how = TwaProviderPicker.pickProvider(activity.getPackageManager());
            if (how.launchMode != TwaProviderPicker.LaunchMode.TRUSTED_WEB_ACTIVITY || how.provider == null) {
                super.launch(builder, callback, splash, done, fallback);
                return;
            }
            if (splash != null) splash.onTwaLaunchInitiated(how.provider, builder);
            Bridge.get(activity).connect(how.provider, callback, session -> {
                if (activity.isFinishing() || activity.isDestroyed()) return;
                if (session == null) {
                    fallback.launch(activity, builder, how.provider, done);
                    return;
                }
                Runnable go = () -> open(builder, session, done);
                if (splash != null) splash.configureTwaBuilder(builder, session, go);
                else go.run();
            });
        }

        private void open(TrustedWebActivityIntentBuilder builder, CustomTabsSession session, @Nullable Runnable done) {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            TrustedWebActivityIntent intent = builder.build(session);
            FocusActivity.addToIntent(intent.getIntent(), activity);
            intent.launchTrustedWebActivity(activity);
            if (done != null) done.run();
        }
    }
}
