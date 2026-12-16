package com.heitor.luvitta;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Pinta a barra de status e a de navegação com a cor de fundo do tema do app,
 * para tudo parecer uma tela só, e escolhe ícones claros/escuros para ficarem legíveis.
 */
@CapacitorPlugin(name = "ThemeBars")
public class ThemeBarsPlugin extends Plugin {

    @PluginMethod
    public void apply(final PluginCall call) {
        final String hex = call.getString("color", "#f7f5f6");
        final boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        final boolean tealHue = "teal".equals(call.getString("hue", "rose"));
        getActivity().runOnUiThread(() -> {
            try {
                // Android 13+: a tela de abertura da PRÓXIMA vez que o app abrir já sai com este tema
                if (Build.VERSION.SDK_INT >= 33) {
                    String name = (dark ? "SplashDark" : "SplashLight") + (tealHue ? "Teal" : "Rose");
                    int id = getContext().getResources().getIdentifier(name, "style", getContext().getPackageName());
                    if (id != 0) getActivity().getSplashScreen().setSplashScreenTheme(id);
                }
                int color = Color.parseColor(hex);
                Window w = getActivity().getWindow();
                // Fundo da janela: aparece atrás das barras quando o sistema recua o conteúdo.
                w.getDecorView().setBackgroundColor(color);
                w.setBackgroundDrawable(new ColorDrawable(color));
                if (Build.VERSION.SDK_INT < 35) {
                    w.setStatusBarColor(color);
                    w.setNavigationBarColor(color);
                }
                // Ícones: escuros em fundo claro, claros em fundo escuro.
                WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
                c.setAppearanceLightStatusBars(!dark);
                c.setAppearanceLightNavigationBars(!dark);
                call.resolve();
            } catch (Exception e) {
                call.reject("Falha ao aplicar cores das barras: " + e.getMessage());
            }
        });
    }

    /** Pede a troca do ícone do app: variant = "rose" ou "teal". Só é aplicada quando o app é fechado. */
    @PluginMethod
    public void setIcon(final PluginCall call) {
        String v = "teal".equals(call.getString("variant", "rose")) ? "teal" : "rose";
        IconSwitcher.setPending(getContext(), v);
        if (IconSwitcher.hasPending(getContext())) {
            try {
                getContext().startService(new android.content.Intent(getContext(), IconSwitchService.class));
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        // app fechado de propósito (voltar/encerrar): aplica a troca pendente
        if (getActivity() != null && getActivity().isFinishing()) IconSwitcher.applyPending(getContext());
    }
}
