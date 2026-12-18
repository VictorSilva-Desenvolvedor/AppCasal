package com.appcasal.mobile;

import androidx.annotation.NonNull;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;

/**
 * Recebe as mensagens do Firebase no lugar da peça do plugin (a declaração
 * dela é retirada no AndroidManifest.xml). Herda dela para o registro do
 * aparelho e o aviso às telas continuarem funcionando; quando a mensagem é
 * "só dados", monta o aviso com os botões (Notices.show), mesmo com o app
 * fechado.
 */
public class NoticeMessagingService extends MessagingService {

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);
        if (remoteMessage.getNotification() == null && Notices.isDataOnly(remoteMessage.getData())) {
            Notices.show(getApplicationContext(), remoteMessage.getData());
        }
    }
}
