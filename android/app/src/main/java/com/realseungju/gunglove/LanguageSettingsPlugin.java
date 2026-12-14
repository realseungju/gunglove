package com.realseungju.gunglove;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LanguageSettings")
public class LanguageSettingsPlugin extends Plugin {
    private static final String PREFERENCES_NAME = "gunglove_language";
    private static final String LANGUAGE_KEY = "language";

    private SharedPreferences preferences() {
        return getContext().getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void getLanguage(PluginCall call) {
        JSObject result = new JSObject();
        String language = preferences().getString(LANGUAGE_KEY, null);
        if (language != null) {
            result.put("language", language);
        }
        call.resolve(result);
    }

    @PluginMethod
    public void setLanguage(PluginCall call) {
        String language = call.getString("language");
        if (!"ko".equals(language) && !"en".equals(language)) {
            call.reject("Unsupported language");
            return;
        }

        // Capacitor dispatches plugin methods off the UI thread. Reply only after the write.
        if (preferences().edit().putString(LANGUAGE_KEY, language).commit()) {
            call.resolve();
        } else {
            call.reject("Could not save language");
        }
    }
}
