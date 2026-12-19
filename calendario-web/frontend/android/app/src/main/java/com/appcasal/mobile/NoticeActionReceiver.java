package com.appcasal.mobile;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import androidx.core.app.RemoteInput;

/**
 * Toque num botão do aviso ("Feito", "Adiar 1h", "Responder"), sem abrir o
 * app: chama a rota com a sessão da gaveta nativa. Deu certo, o aviso some;
 * recusado, mostra o motivo e o toque abre o item; sem internet (ou prazo
 * estourado), diz que ainda não registrou e entrega o pedido à nova tentativa
 * automática (NoticeRetryWorker).
 */
public class NoticeActionReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        final Context app = context.getApplicationContext();
        // Aviso arrastado para fora: só relata (medir-avisos).
        if (Notices.ACTION_DISMISSED.equals(intent.getAction())) {
            final PendingResult dismissed = goAsync();
            final String dismissedId = intent.getStringExtra(Notices.EXTRA_ID);
            new Thread(() -> {
                try {
                    Notices.postEventNow(app, dismissedId, "dismissed");
                } finally {
                    dismissed.finish();
                }
            }).start();
            return;
        }
        // A hora do toque vai junto do pedido, inclusive na nova tentativa.
        final long touchedAt = System.currentTimeMillis();
        final String id = intent.getStringExtra(Notices.EXTRA_ID);
        final String action = intent.getStringExtra(Notices.EXTRA_ACTION);
        final String tag = Notices.tagOf(intent.getStringExtra(Notices.EXTRA_TAG), id);
        final String link = Notices.orEmpty(intent.getStringExtra(Notices.EXTRA_LINK));
        final String channel = intent.getStringExtra(Notices.EXTRA_CHANNEL);
        final long expiresAt = intent.getLongExtra(Notices.EXTRA_EXPIRES_AT, 0);
        if (Notices.isEmpty(id) || Notices.isEmpty(action)) return;

        String typed = "";
        Bundle replies = RemoteInput.getResultsFromIntent(intent);
        if (replies != null) {
            CharSequence value = replies.getCharSequence(Notices.REPLY_KEY);
            if (value != null) typed = value.toString().trim();
        }
        final String text = typed;
        if ("reply".equals(action) && text.isEmpty()) {
            Notices.showMessage(app, id, tag, link, channel, "Escreva a resposta antes de enviar.");
            return;
        }

        final PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                Notices.Result result = Notices.postAction(app, id, action, text, touchedAt);
                if (!Notices.applyResult(app, result, id, tag, link, channel)) {
                    Notices.showMessage(app, id, tag, link, channel, Notices.MSG_OFFLINE);
                    NoticeRetryWorker.enqueue(app, id, action, text, tag, link, channel, expiresAt, touchedAt);
                }
            } finally {
                pending.finish();
            }
        }).start();
    }
}
