package com.heitor.luvitta;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;

/** Guarda e aplica a troca do ícone do app (alias de lançamento rosa/turquesa). */
final class IconSwitcher {
    private static final String PREFS = "luvitta_icon";
    private static final String KEY = "wanted";

    private IconSwitcher() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static boolean isTealActive(Context c) {
        PackageManager pm = c.getPackageManager();
        String pkg = c.getPackageName();
        return pm.getComponentEnabledSetting(new ComponentName(pkg, pkg + ".LauncherTeal")) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
    }

    static void setPending(Context c, String variant) {
        prefs(c).edit().putString(KEY, variant).apply();
    }

    /** true se o ícone desejado é diferente do que está ativo. */
    static boolean hasPending(Context c) {
        String v = prefs(c).getString(KEY, null);
        return v != null && "teal".equals(v) != isTealActive(c);
    }

    static void applyPending(Context c) {
        try {
            if (!hasPending(c)) return;
            boolean teal = "teal".equals(prefs(c).getString(KEY, "rose"));
            PackageManager pm = c.getPackageManager();
            String pkg = c.getPackageName();
            ComponentName rose = new ComponentName(pkg, pkg + ".LauncherRose");
            ComponentName tealC = new ComponentName(pkg, pkg + ".LauncherTeal");
            ComponentName on = teal ? tealC : rose, off = teal ? rose : tealC;
            // liga o novo antes de desligar o antigo, para nunca ficar sem ícone
            pm.setComponentEnabledSetting(on, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            pm.setComponentEnabledSetting(off, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        } catch (Exception ignored) {
        }
    }
}
