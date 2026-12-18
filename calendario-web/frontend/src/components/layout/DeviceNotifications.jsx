import { useFcmRegistration } from '../../hooks/useFcmRegistration.js';

// Registro do aparelho para receber avisos e o ouvinte do toque no aviso.
// Mora na raiz das telas protegidas (ProtectedRoute), e não na moldura interna
// (AppShell), para valer em qualquer tela depois de entrar, inclusive na
// inicial. Assim a tela inicial pode ser trocada sem pensar em avisos.
export function DeviceNotifications() {
  useFcmRegistration();
  return null;
}
