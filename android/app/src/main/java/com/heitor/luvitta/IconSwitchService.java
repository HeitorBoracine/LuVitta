package com.heitor.luvitta;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/** Fica à espera de o app ser removido dos recentes; só então troca o ícone. */
public class IconSwitchService extends Service {
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        IconSwitcher.applyPending(this);
        stopSelf();
    }
}
