package com.appcasal.mobile;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.RemoteInput;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Avisos com botões (botoes-no-aviso): monta o aviso "só dados" que o
 * servidor manda (backend/src/services/fcmService.js) e chama a rota
 * POST /api/notifications/:id/action quando um botão é tocado.
 *
 * O servidor só manda "só dados" para o app com versão 2 ou maior; o app
 * antigo continua recebendo "aviso pronto", sem botões.
 */
final class Notices {

    // Um aviso por etiqueta: o novo do mesmo item substitui o anterior.
    static final int NOTICE_ID = 1;

    static final String EXTRA_ID = "id";
    static final String EXTRA_ACTION = "action";
    static final String EXTRA_TAG = "tag";
    static final String EXTRA_LINK = "link";
    static final String EXTRA_EXPIRES_AT = "expiresAt";
    static final String EXTRA_CHANNEL = "soundGroup";
    static final String REPLY_KEY = "reply_text";
    // Ação do aviso arrastado para fora (medir-avisos).
    static final String ACTION_DISMISSED = "com.appcasal.mobile.AVISO_DISPENSADO";

    static final String MSG_OFFLINE = "Sem internet. Vou registrar quando a conexão voltar.";
    static final String MSG_SESSION = "Abra o app para concluir.";
    static final String MSG_GONE = "Esse aviso não vale mais.";
    static final String MSG_FAILED = "Não deu para registrar. Toque para abrir.";

    // Os mesmos nomes de frontend/src/services/session.js e da gaveta nativa
    // do plugin Preferences (arquivo CapacitorStorage).
    private static final String PREFS = "CapacitorStorage";
    private static final String TOKEN_KEY = "calendario_token";
    // Usado só se o capacitor.config.json não puder ser lido.
    private static final String FALLBACK_SERVER = "https://app-casal-puce.vercel.app";
    // O Android dá poucos segundos ao receptor do botão; estourou, vai para a
    // nova tentativa automática.
    private static final int CONNECT_TIMEOUT_MS = 4000;
    private static final int READ_TIMEOUT_MS = 4000;

    private Notices() {}

    // ------------------------------------------------------------------
    // Montar o aviso

    static boolean isDataOnly(Map<String, String> data) {
        return data.containsKey("title") && data.containsKey("id") && !isEmpty(data.get("id"));
    }

    static void show(Context context, Map<String, String> data) {
        String id = data.get("id");
        String tag = tagOf(data.get("tag"), id);
        String link = orEmpty(data.get("link"));
        String channel = channelOf(data.get("soundGroup"));
        long expiresAt = parseLong(data.get("expiresAt"));
        long now = System.currentTimeMillis();
        // Chegou depois da validade (celular desligado, economia de bateria): não mostra.
        if (expiresAt > 0 && expiresAt <= now) return;

        ensureChannel(context, channel);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_stat_sapo)
            .setColor(context.getResources().getColor(R.color.ic_notification_color, null))
            .setContentTitle(orEmpty(data.get("title")))
            .setContentText(orEmpty(data.get("body")))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(orEmpty(data.get("body"))))
            .setAutoCancel(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(hasSound(channel) ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_LOW)
            .setContentIntent(openIntent(context, id, tag, link))
            .setDeleteIntent(dismissIntent(context, id, tag));
        if ("1".equals(data.get("silent"))) builder.setSilent(true);
        // Some da tela quando a validade acaba.
        if (expiresAt > 0) builder.setTimeoutAfter(expiresAt - now);

        JSONArray buttons = parseButtons(data.get("buttons"));
        for (int i = 0; i < buttons.length() && i < 3; i++) {
            JSONObject button = buttons.optJSONObject(i);
            if (button == null) continue;
            String code = button.optString("code", "");
            String label = button.optString("label", "");
            if (code.isEmpty() || label.isEmpty()) continue;
            builder.addAction(actionFor(context, code, label, id, tag, link, channel, expiresAt, i));
        }

        // O Firebase chama show() fora da linha principal: dá para relatar aqui.
        if (notify(context, tag, builder)) postEventNow(context, id, "shown");
    }

    // Arrastar o aviso para fora (ou limpar a gaveta) avisa o receptor, que
    // relata "dispensado" ao servidor.
    static PendingIntent dismissIntent(Context context, String id, String tag) {
        Intent intent = new Intent(context, NoticeActionReceiver.class);
        intent.setAction(ACTION_DISMISSED);
        intent.putExtra(EXTRA_ID, id);
        return PendingIntent.getBroadcast(
            context,
            ("dispensar:" + tag).hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static NotificationCompat.Action actionFor(
        Context context,
        String code,
        String label,
        String id,
        String tag,
        String link,
        String channel,
        long expiresAt,
        int index
    ) {
        // "Abrir" só leva ao item.
        if ("open".equals(code)) {
            return new NotificationCompat.Action.Builder(0, label, openIntent(context, id, tag, link)).build();
        }

        Intent intent = new Intent(context, NoticeActionReceiver.class);
        intent.setAction("com.appcasal.mobile.AVISO." + code);
        intent.putExtra(EXTRA_ID, id);
        intent.putExtra(EXTRA_ACTION, code);
        intent.putExtra(EXTRA_TAG, tag);
        intent.putExtra(EXTRA_LINK, link);
        intent.putExtra(EXTRA_CHANNEL, channel);
        intent.putExtra(EXTRA_EXPIRES_AT, expiresAt);
        int requestCode = (tag + ":" + index).hashCode();

        if ("reply".equals(code)) {
            // O campo de resposta precisa de um PendingIntent mutável.
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pending = PendingIntent.getBroadcast(context, requestCode, intent, flags);
            RemoteInput input = new RemoteInput.Builder(REPLY_KEY).setLabel("Escreva aqui").build();
            return new NotificationCompat.Action.Builder(0, label, pending).addRemoteInput(input).setAllowGeneratedReplies(false).build();
        }

        PendingIntent pending = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        return new NotificationCompat.Action.Builder(0, label, pending).build();
    }

    // Toque no corpo: abre a tela principal com o endereço do item, no mesmo
    // formato que o plugin de avisos já entende (handleOnNewIntent procura
    // "google.message_id" e repassa os outros extras como dados), para o
    // ouvinte de toque das telas (useFcmRegistration) levar ao item.
    static PendingIntent openIntent(Context context, String id, String tag, String link) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        intent.putExtra("google.message_id", "aviso-" + orEmpty(id));
        intent.putExtra("id", orEmpty(id));
        intent.putExtra("link", orEmpty(link));
        return PendingIntent.getActivity(
            context,
            ("abrir:" + tag).hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    // Troca o aviso por uma frase curta; o toque nela abre o item.
    static void showMessage(Context context, String id, String tag, String link, String channel, String message) {
        String ch = channelOf(channel);
        ensureChannel(context, ch);
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, ch)
            .setSmallIcon(R.drawable.ic_stat_sapo)
            .setColor(context.getResources().getColor(R.color.ic_notification_color, null))
            .setContentTitle("AppCasal")
            .setContentText(message)
            .setAutoCancel(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openIntent(context, id, tag, link));
        notify(context, tagOf(tag, id), builder);
    }

    static void dismiss(Context context, String tag) {
        NotificationManagerCompat.from(context).cancel(tag, NOTICE_ID);
    }

    private static boolean notify(Context context, String tag, NotificationCompat.Builder builder) {
        try {
            NotificationManagerCompat manager = NotificationManagerCompat.from(context);
            if (!manager.areNotificationsEnabled()) return false;
            manager.notify(tag, NOTICE_ID, builder.build());
            return true;
        } catch (SecurityException e) {
            // Sem permissão de avisos (Android 13+): nada a mostrar.
            return false;
        }
    }

    // Os canais são criados pelas telas (frontend/src/lib/notifyChannels.js).
    // Se o app ainda não abriu desde a instalação, cria aqui com os mesmos
    // ids e a mesma importância.
    private static void ensureChannel(Context context, String channel) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null || manager.getNotificationChannel(channel) != null) return;
        int importance = hasSound(channel) ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_LOW;
        NotificationChannel created = new NotificationChannel(channel, channelName(channel), importance);
        created.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(created);
    }

    private static String channelOf(String soundGroup) {
        if ("atencao".equals(soundGroup) || "casal".equals(soundGroup) || "conversa".equals(soundGroup) || "sistema".equals(soundGroup)) {
            return soundGroup;
        }
        return "atencao";
    }

    private static boolean hasSound(String channel) {
        return "atencao".equals(channel) || "casal".equals(channel);
    }

    private static String channelName(String channel) {
        switch (channel) {
            case "casal":
                return "Casal";
            case "conversa":
                return "Conversa";
            case "sistema":
                return "Sistema";
            default:
                return "Atenção";
        }
    }

    // ------------------------------------------------------------------
    // Chamar o servidor

    /** Resposta da rota. status 0 = não chegou ao servidor (sem internet ou prazo estourado). */
    static final class Result {

        final int status;
        final String message;

        Result(int status, String message) {
            this.status = status;
            this.message = message;
        }

        boolean offline() {
            return status == 0;
        }
    }

    static Result postAction(Context context, String id, String action, String text, long at) {
        JSONObject body = new JSONObject();
        try {
            body.put("action", action);
            if (!isEmpty(text)) body.put("text", text);
            if (at > 0) body.put("at", isoTime(at));
        } catch (JSONException e) {
            return new Result(0, "");
        }
        return post(context, "/notifications/" + id + "/action", body);
    }

    /**
     * Relato de medição (medir-avisos): "shown" ou "dismissed". Uma tentativa
     * só; sem internet, a marca fica vazia ("não sei"). Chamar fora da linha
     * principal (o recebimento do Firebase e o receptor com goAsync já são).
     */
    static void postEventNow(Context context, String id, String event) {
        if (isEmpty(id)) return;
        JSONObject body = new JSONObject();
        try {
            body.put("event", event);
            body.put("from", "android");
            body.put("at", isoTime(System.currentTimeMillis()));
        } catch (JSONException e) {
            return;
        }
        post(context.getApplicationContext(), "/notifications/" + id + "/event", body);
    }

    static String isoTime(long millis) {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        format.setTimeZone(TimeZone.getTimeZone("UTC"));
        return format.format(new Date(millis));
    }

    private static Result post(Context context, String path, JSONObject body) {
        String token = sessionToken(context);
        if (isEmpty(token)) return new Result(401, MSG_SESSION);

        HttpURLConnection connection = null;
        try {
            URL url = new URL(apiBase(context) + path);
            connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("POST");
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
            connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Authorization", "Bearer " + token);

            try (OutputStream out = connection.getOutputStream()) {
                out.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }

            int status = connection.getResponseCode();
            InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
            String message = "";
            if (stream != null) {
                try (InputStream in = stream) {
                    message = new JSONObject(readAll(in)).optString("message", "");
                } catch (JSONException ignored) {
                    // Resposta sem JSON (proxy fora do ar, por exemplo).
                }
            }
            return new Result(status, message);
        } catch (IOException e) {
            return new Result(0, "");
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    /**
     * O que o aviso mostra depois da resposta do servidor. Devolve true se o
     * pedido terminou (com ou sem sucesso) e false se ficou sem internet.
     */
    static boolean applyResult(Context context, Result result, String id, String tag, String link, String channel) {
        if (result.offline()) return false;
        if (result.status >= 200 && result.status < 300) {
            dismiss(context, tag);
        } else if (result.status == 401) {
            showMessage(context, id, tag, link, channel, MSG_SESSION);
        } else if (result.status == 410) {
            showMessage(context, id, tag, link, channel, MSG_GONE);
        } else {
            showMessage(context, id, tag, link, channel, isEmpty(result.message) ? MSG_FAILED : result.message);
        }
        return true;
    }

    private static String sessionToken(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return prefs.getString(TOKEN_KEY, null);
    }

    // O endereço das telas (capacitor.config.json, copiado para os assets pelo
    // `cap sync`) somado a /api: a Vercel repassa para o servidor.
    static String apiBase(Context context) {
        String server = FALLBACK_SERVER;
        try (InputStream in = context.getAssets().open("capacitor.config.json")) {
            JSONObject config = new JSONObject(readAll(in));
            JSONObject serverConfig = config.optJSONObject("server");
            if (serverConfig != null && !isEmpty(serverConfig.optString("url", ""))) {
                server = serverConfig.optString("url");
            }
        } catch (IOException | JSONException ignored) {
            // Fica o endereço padrão.
        }
        while (server.endsWith("/")) server = server.substring(0, server.length() - 1);
        return server + "/api";
    }

    // ------------------------------------------------------------------
    // Utilidades

    private static String readAll(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[4096];
        int read;
        while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
        return out.toString("UTF-8");
    }

    private static JSONArray parseButtons(String raw) {
        if (isEmpty(raw)) return new JSONArray();
        try {
            return new JSONArray(raw);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static long parseLong(String raw) {
        if (isEmpty(raw)) return 0;
        try {
            return Long.parseLong(raw);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    static String tagOf(String tag, String id) {
        return isEmpty(tag) ? "aviso-" + orEmpty(id) : tag;
    }

    static boolean isEmpty(String value) {
        return value == null || value.isEmpty();
    }

    static String orEmpty(String value) {
        return value == null ? "" : value;
    }
}
