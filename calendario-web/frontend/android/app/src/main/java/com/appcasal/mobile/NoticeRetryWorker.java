package com.appcasal.mobile;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.BackoffPolicy;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.util.concurrent.TimeUnit;

/**
 * Nova tentativa sem internet (botoes-no-aviso, Missão 13). Roda pelo
 * agendador de trabalhos do Android, só quando há rede. Cada aviso guarda só
 * o próprio pedido (identificador, botão e, no "Responder", o texto).
 *
 * Para quando o servidor responde (qualquer resposta) ou quando a validade do
 * aviso acaba; a rota dá o mesmo resultado se for chamada duas vezes, então
 * repetir é seguro.
 */
public class NoticeRetryWorker extends Worker {

    private static final String KEY_ID = "id";
    private static final String KEY_ACTION = "action";
    private static final String KEY_TEXT = "text";
    private static final String KEY_TAG = "tag";
    private static final String KEY_LINK = "link";
    private static final String KEY_CHANNEL = "channel";
    private static final String KEY_EXPIRES_AT = "expiresAt";
    private static final String KEY_AT = "at";

    public NoticeRetryWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    static void enqueue(Context context, String id, String action, String text, String tag, String link, String channel, long expiresAt, long touchedAt) {
        Data input = new Data.Builder()
            .putString(KEY_ID, id)
            .putString(KEY_ACTION, action)
            .putString(KEY_TEXT, text)
            .putString(KEY_TAG, tag)
            .putString(KEY_LINK, link)
            .putString(KEY_CHANNEL, channel)
            .putLong(KEY_EXPIRES_AT, expiresAt)
            .putLong(KEY_AT, touchedAt)
            .build();
        OneTimeWorkRequest request = new OneTimeWorkRequest.Builder(NoticeRetryWorker.class)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .setInputData(input)
            .build();
        // Um pedido por aviso: tocar de novo troca o pedido guardado.
        WorkManager.getInstance(context).enqueueUniqueWork("aviso-" + id, ExistingWorkPolicy.REPLACE, request);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        Data input = getInputData();
        String id = input.getString(KEY_ID);
        String action = input.getString(KEY_ACTION);
        String text = input.getString(KEY_TEXT);
        String tag = Notices.tagOf(input.getString(KEY_TAG), id);
        String link = Notices.orEmpty(input.getString(KEY_LINK));
        String channel = input.getString(KEY_CHANNEL);
        long expiresAt = input.getLong(KEY_EXPIRES_AT, 0);
        long touchedAt = input.getLong(KEY_AT, 0);
        if (Notices.isEmpty(id) || Notices.isEmpty(action)) return Result.failure();

        // Tocado depois da validade: nada é marcado, e o aviso diz que não vale
        // mais. Tocado antes, vale mesmo chegando depois (o servidor confere a
        // hora do toque).
        long reference = touchedAt > 0 ? touchedAt : System.currentTimeMillis();
        if (expiresAt > 0 && reference >= expiresAt) {
            Notices.showMessage(context, id, tag, link, channel, Notices.MSG_GONE);
            return Result.success();
        }

        Notices.Result result = Notices.postAction(context, id, action, text, touchedAt);
        if (!Notices.applyResult(context, result, id, tag, link, channel)) return Result.retry();
        return Result.success();
    }
}
