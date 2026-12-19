import { useFcmRegistration } from '../../hooks/useFcmRegistration.js';
import { WebPushInvite } from './WebPushInvite.jsx';
import { BlockedNoticesBanner } from './BlockedNoticesBanner.jsx';

// Registro do aparelho para receber avisos e o ouvinte do toque no aviso.
// Mora na raiz das telas protegidas (ProtectedRoute), e não na moldura interna
// (AppShell), para valer em qualquer tela depois de entrar, inclusive na
// inicial. Assim a tela inicial pode ser trocada sem pensar em avisos.
// No Android registra o celular (Firebase); no navegador, reinscreve ou
// convida (WebPushInvite).
export function DeviceNotifications() {
  useFcmRegistration();
  return (
    <>
      <WebPushInvite />
      <BlockedNoticesBanner />
    </>
  );
}
