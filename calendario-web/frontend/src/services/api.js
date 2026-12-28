import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { createRequest } from './http.js';
import { createRefresher, createSessionEvents, createSessionStore } from './session.js';
import { createSharedSession } from './sharedSession.js';

const API_BASE_URL = `${import.meta.env.VITE_API_URL || window.location.origin}/api`;

// Sessão (passe + pessoa) no navegador e, no Android, também na gaveta nativa
// (Preferences), que o sistema não despeja. As regras moram em session.js.
const nativeStorage = Capacitor.isNativePlatform()
  ? {
      get: async (key) => (await Preferences.get({ key })).value,
      set: (key, value) => Preferences.set({ key, value }),
      remove: (key) => Preferences.remove({ key }),
    }
  : null;

// Cópia do passe para o programa do navegador (botões do aviso).
const sharedSession = createSharedSession({
  cacheStorage: typeof caches === 'undefined' ? null : caches,
  apiBase: API_BASE_URL,
});

const sessionStore = createSessionStore({ local: localStorage, native: nativeStorage, shared: sharedSession });
sessionStore.syncShared();
const sessionEvents = createSessionEvents();

const request = createRequest({
  baseUrl: API_BASE_URL,
  store: sessionStore,
  events: sessionEvents,
  fetchImpl: (...args) => fetch(...args),
  isVisible: () => typeof document !== 'undefined' && document.visibilityState === 'visible',
});

function getToken() {
  return sessionStore.getToken();
}

function getCurrentUser() {
  return sessionStore.getCurrentUser();
}

// Gravar uma sessão nova reativa o aviso de "sessão acabou" para a próxima.
async function saveSession(token, user) {
  await sessionStore.save(token, user);
  sessionEvents.reset();
}

function logout() {
  return sessionStore.clear();
}

// No Android, se o navegador embutido perdeu a memória, restaura a sessão da
// gaveta nativa.
function bootstrapSession() {
  return sessionStore.bootstrap();
}

function onSessionExpired(listener) {
  return sessionEvents.onExpired(listener);
}

// Troca o passe por um novo quando ele já tem mais de 1 dia. Silencioso:
// falha de rede mantém a sessão; recusa desloga pela função de chamadas.
const refresher = createRefresher({
  store: sessionStore,
  call: () => request('/auth/refresh', { method: 'POST' }),
});

function refreshSession() {
  return refresher.refreshIfNeeded();
}

async function register({ name, password, coupleCode }) {
  const body = coupleCode ? { name, password, coupleCode } : { name, password };
  const data = await request('/auth/register', { method: 'POST', body });
  await saveSession(data.token, data.user);
  return data;
}

// Código do casal: gerar (quem já tem conta) e usar (o parceiro).
function createCoupleCode() {
  return request('/couple/code', { method: 'POST' });
}

async function joinCouple(code) {
  const data = await request('/couple/join', { method: 'POST', body: { code } });
  await saveSession(data.token, data.user);
  return data;
}

async function login({ name, password }) {
  const data = await request('/auth/login', { method: 'POST', body: { name, password } });
  await saveSession(data.token, data.user);
  return data;
}

function getEvents() {
  return request('/events');
}

function createEvent(event) {
  return request('/events', { method: 'POST', body: event });
}

function updateEvent(id, event) {
  return request(`/events/${id}`, { method: 'PUT', body: event });
}

// Mudança parcial: só os campos enviados mudam (calendario-enxuto).
function patchEvent(id, changes) {
  return request(`/events/${id}`, { method: 'PATCH', body: changes });
}

// Uma vez de um compromisso que se repete: { day, scope: 'one' | 'following',
// remove?, changes? }.
function changeEventOccurrence(id, body) {
  return request(`/events/${id}/occurrence`, { method: 'POST', body });
}

function deleteEvent(id) {
  return request(`/events/${id}`, { method: 'DELETE' });
}

function getUpcomingReminders() {
  return request('/events/upcoming-reminders');
}

function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  return request('/upload', { method: 'POST', body: form, isForm: true });
}

function getSettings() {
  return request('/settings');
}

function updateSettings(settings) {
  return request('/settings', { method: 'PUT', body: settings });
}

// O que o motor dos avisos mudou (medir-avisos) e o "Desfazer".
function getNotifyAdjustments() {
  return request('/settings/notify/adjustments');
}

function undoNotifyAdjustment(id) {
  return request(`/settings/notify/adjustments/${encodeURIComponent(id)}/undo`, { method: 'POST' });
}

function getUsers() {
  return request('/users');
}

function getMyProfile() {
  return request('/users/me');
}

function updateProfile(payload) {
  return request('/users/me', { method: 'PUT', body: payload });
}

function updateCurrentUser(patch) {
  return sessionStore.updateUser(patch).user;
}

function getActivityLog(actorId) {
  return request(actorId ? `/activity-logs?actor=${actorId}` : '/activity-logs');
}

function getFinanceCategories() {
  return request('/finance-categories');
}

function createFinanceCategory(category) {
  return request('/finance-categories', { method: 'POST', body: category });
}

function updateFinanceCategory(id, category) {
  return request(`/finance-categories/${id}`, { method: 'PUT', body: category });
}

function deleteFinanceCategory(id) {
  return request(`/finance-categories/${id}`, { method: 'DELETE' });
}

function getFinanceEntries(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/finance-entries${query ? `?${query}` : ''}`);
}

function createFinanceEntry(entry) {
  return request('/finance-entries', { method: 'POST', body: entry });
}

function updateFinanceEntry(id, entry) {
  return request(`/finance-entries/${id}`, { method: 'PUT', body: entry });
}

function payFinanceEntry(id, paid = true) {
  return request(`/finance-entries/${id}/pagar`, { method: 'PUT', body: { paid } });
}

function moveFinanceEntry(id, patch) {
  return request(`/finance-entries/${id}/mover`, { method: 'PUT', body: patch });
}

function deleteFinanceEntry(id) {
  return request(`/finance-entries/${id}`, { method: 'DELETE' });
}

function getFinanceReport(month, year, paidBy) {
  const query = new URLSearchParams({ month, year, ...(paidBy && { paidBy }) }).toString();
  return request(`/finance-entries/report?${query}`);
}

function getFinanceHistory(month, year, months, paidBy) {
  const query = new URLSearchParams({
    month,
    year,
    ...(months && { months }),
    ...(paidBy && { paidBy }),
  }).toString();
  return request(`/finance-entries/report/history?${query}`);
}

function getReimbursements() {
  return request('/reimbursements');
}

function createReimbursement(payload) {
  return request('/reimbursements', { method: 'POST', body: payload });
}

function settleReimbursement(id) {
  return request(`/reimbursements/${id}/quitar`, { method: 'PUT' });
}

function deleteReimbursement(id) {
  return request(`/reimbursements/${id}`, { method: 'DELETE' });
}

function getFinanceGoals(creator) {
  const query = creator ? `?${new URLSearchParams({ creator }).toString()}` : '';
  return request(`/finance-goals${query}`);
}

function createFinanceGoal(goal) {
  return request('/finance-goals', { method: 'POST', body: goal });
}

function updateFinanceGoal(id, goal) {
  return request(`/finance-goals/${id}`, { method: 'PUT', body: goal });
}

function deleteFinanceGoal(id) {
  return request(`/finance-goals/${id}`, { method: 'DELETE' });
}

function getFinanceMonths() {
  return request('/finance-months');
}

function createFinanceMonth(payload) {
  return request('/finance-months', { method: 'POST', body: payload });
}

function closeFinanceMonth(id) {
  return request(`/finance-months/${id}/fechar`, { method: 'PUT' });
}

function reopenFinanceMonth(id) {
  return request(`/finance-months/${id}/reabrir`, { method: 'PUT' });
}

function previewFinanceImport(file, sheetRoles) {
  const form = new FormData();
  form.append('file', file);
  if (sheetRoles) form.append('sheetRoles', JSON.stringify(sheetRoles));
  return request('/finance-import/preview', { method: 'POST', body: form, isForm: true });
}

function commitFinanceImport(payload) {
  return request('/finance-import/commit', { method: 'POST', body: payload });
}

function getEmotionEntries(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/emotion-entries${query ? `?${query}` : ''}`);
}

function createEmotionEntry(entry) {
  return request('/emotion-entries', { method: 'POST', body: entry });
}

function updateEmotionEntry(id, entry) {
  return request(`/emotion-entries/${id}`, { method: 'PUT', body: entry });
}

function deleteEmotionEntry(id) {
  return request(`/emotion-entries/${id}`, { method: 'DELETE' });
}

function getHabits(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/habits${query ? `?${query}` : ''}`);
}

function createHabit(payload) {
  return request('/habits', { method: 'POST', body: payload });
}

function updateHabit(id, payload) {
  return request(`/habits/${id}`, { method: 'PUT', body: payload });
}

function archiveHabit(id) {
  return request(`/habits/${id}`, { method: 'DELETE' });
}

function deleteHabit(id) {
  return request(`/habits/${id}/permanent`, { method: 'DELETE' });
}

function getHabitCheckins(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/habit-checkins${query ? `?${query}` : ''}`);
}

function createHabitCheckin(payload) {
  return request('/habit-checkins', { method: 'POST', body: payload });
}

function deleteHabitCheckin(id) {
  return request(`/habit-checkins/${id}`, { method: 'DELETE' });
}

// Google Agenda (agenda-google): a conexão da pessoa logada.
function getGoogleStatus() {
  return request('/google/status');
}

function connectGoogle() {
  return request('/google/connect', { method: 'POST' });
}

function disconnectGoogle() {
  return request('/google/disconnect', { method: 'POST' });
}

function resendGoogle() {
  return request('/google/resend', { method: 'POST' });
}

// Conversas do robô no Google Drive do dono (contexto-no-drive).
function getDriveStatus() {
  return request('/google/drive/status');
}

function connectDrive() {
  return request('/google/drive/connect', { method: 'POST' });
}

function disconnectDrive() {
  return request('/google/drive/disconnect', { method: 'POST' });
}

// WhatsApp do robô (whatsapp-na-vps). Só o espaço dono do número; para os
// outros, as rotas respondem 404.
function getWhatsappStatus() {
  return request('/whatsapp/status');
}

function pairWhatsapp(number) {
  return request('/whatsapp/pair', { method: 'POST', body: number ? { number } : {} });
}

function restartWhatsapp() {
  return request('/whatsapp/restart', { method: 'POST' });
}

function getWhatsappGroups() {
  return request('/whatsapp/groups');
}

function chooseWhatsappGroup(jid) {
  return request('/whatsapp/group', { method: 'POST', body: { jid } });
}

function getWhatsappParticipants() {
  return request('/whatsapp/participants');
}

function saveWhatsappMembers(owner, partner) {
  return request('/whatsapp/members', { method: 'POST', body: { owner, partner } });
}

function setWhatsappAppOnly(on) {
  return request('/whatsapp/app-only', { method: 'POST', body: { on } });
}

// O nome do robô depois do 🤖 no grupo (robo-no-grupo).
function setWhatsappRobotName(name) {
  return request('/whatsapp/robot-name', { method: 'POST', body: { name } });
}

// As mensagens automáticas no grupo (resumo-no-grupo): { enabled?, morningTime? }.
function setWhatsappGroupPosts(changes) {
  return request('/whatsapp/group-posts', { method: 'POST', body: changes });
}

// Rotina (habito-tarefa): compromisso, hábito e tarefa ligados.
function getRoutines() {
  return request('/routines');
}

function deleteRoutine(id) {
  return request(`/routines/${id}`, { method: 'DELETE' });
}

// Pula a semana do dia (sem dia: a semana corrente).
function skipRoutineWeek(id, day) {
  return request(`/routines/${id}/skip`, { method: 'POST', body: day ? { day } : {} });
}

// `week`: a segunda-feira da semana pulada.
function unskipRoutineWeek(id, week) {
  return request(`/routines/${id}/unskip`, { method: 'POST', body: { week } });
}

function freezeHabit(id, day) {
  return request(`/habits/${id}/freeze`, { method: 'POST', body: { day } });
}

function setHabitCheckinReaction(id, emoji) {
  return request(`/habit-checkins/${id}/reactions`, { method: 'POST', body: { emoji } });
}

function removeHabitCheckinReaction(id) {
  return request(`/habit-checkins/${id}/reactions`, { method: 'DELETE' });
}

function getVapidPublicKey() {
  return request('/push/vapid-public-key');
}

function subscribePush(subscription) {
  return request('/push/subscribe', { method: 'POST', body: subscription });
}

function unsubscribePush(endpoint) {
  return request('/push/unsubscribe', { method: 'POST', body: { endpoint } });
}

// appVersion: versão do app instalado (versionCode do Android); a partir da 2
// o servidor manda os avisos com botões.
function registerDeviceToken(token, appVersion) {
  return request('/push/device-token', { method: 'POST', body: { token, ...(appVersion ? { appVersion } : {}) } });
}

// Relato do aparelho sobre um aviso (medir-avisos): 'shown', 'opened' ou
// 'dismissed', com a hora em que aconteceu. Falha não incomoda ninguém.
function reportNoticeEvent(id, event, from, at = new Date()) {
  return request(`/notifications/${encodeURIComponent(id)}/event`, {
    method: 'POST',
    body: { event, from, at: at.toISOString() },
  });
}

// Estado do aparelho (medir-avisos): permissão e grupos calados no Android.
function reportDeviceState({ token, permission, mutedGroups }) {
  return request('/push/device-state', { method: 'POST', body: { token, permission, mutedGroups } });
}

function unregisterDeviceToken(token) {
  return request('/push/device-token', { method: 'DELETE', body: { token } });
}

function testPush() {
  return request('/push/test', { method: 'POST' });
}

function testQueuedPush() {
  return request('/push/test-queued', { method: 'POST' });
}

// Lista do sino: 30 por vez; `before` é o nextCursor da página anterior.
function getNotificationFeed(before) {
  const query = before ? `?${new URLSearchParams({ before }).toString()}` : '';
  return request(`/notifications/feed${query}`);
}

function markNotificationFeedSeen() {
  return request('/notifications/feed/seen', { method: 'PATCH' });
}

function getNotifications(limit) {
  const query = limit ? `?${new URLSearchParams({ limit }).toString()}` : '';
  return request(`/notifications${query}`);
}

function getUnreadNotificationCount() {
  return request('/notifications/unread-count');
}

function markNotificationRead(id) {
  return request(`/notifications/${id}/read`, { method: 'PATCH' });
}

function markAllNotificationsRead() {
  return request('/notifications/read-all', { method: 'PATCH' });
}

function getWatchlistItems(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/watchlist-items${query ? `?${query}` : ''}`);
}

function createWatchlistItem(payload) {
  return request('/watchlist-items', { method: 'POST', body: payload });
}

function updateWatchlistItem(id, payload) {
  return request(`/watchlist-items/${id}`, { method: 'PUT', body: payload });
}

function deleteWatchlistItem(id) {
  return request(`/watchlist-items/${id}`, { method: 'DELETE' });
}

function getWatchlistRatings(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/watchlist-ratings${query ? `?${query}` : ''}`);
}

function createWatchlistRating(payload) {
  return request('/watchlist-ratings', { method: 'POST', body: payload });
}

function updateWatchlistRating(id, payload) {
  return request(`/watchlist-ratings/${id}`, { method: 'PUT', body: payload });
}

function deleteWatchlistRating(id) {
  return request(`/watchlist-ratings/${id}`, { method: 'DELETE' });
}

function getTaskItems(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/task-items${query ? `?${query}` : ''}`);
}

function createTaskItem(payload) {
  return request('/task-items', { method: 'POST', body: payload });
}

function reorderTaskItems(payload) {
  return request('/task-items/reorder', { method: 'PUT', body: payload });
}

function updateTaskItem(id, payload) {
  return request(`/task-items/${id}`, { method: 'PATCH', body: payload });
}

function toggleTaskItem(id) {
  return request(`/task-items/${id}/toggle`, { method: 'PATCH' });
}

function deleteTaskItem(id) {
  return request(`/task-items/${id}`, { method: 'DELETE' });
}

// Tela inicial (chat-inicio). Só aqui e em features/inicio/inicioUtils.js se
// conhece o formato das rotas do robô e do dia.

// O dia de hoje do casal: compromissos, hábitos, tarefas, "confira" e a
// pergunta em aberto de quem abriu.
function getToday() {
  return request('/today');
}

// `clientId` é gerado pela tela a cada envio e reenviado igual em caso de
// falha de rede, para o robô não fazer a mesma coisa duas vezes.
function sendBotMessage({ text, clientId, replyTo }) {
  const body = replyTo ? { text, clientId, replyTo } : { text, clientId };
  return request('/bot/message', { method: 'POST', body });
}

// A conversa em páginas, da mais nova para trás (`before`: id da mais antiga
// já mostrada).
function getBotConversation({ before, limit } = {}) {
  const query = new URLSearchParams(
    Object.entries({ before, limit }).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  return request(`/bot/conversation${query ? `?${query}` : ''}`);
}

// Desfaz tudo o que uma mensagem fez. Com mais de 3 dias, a primeira chamada
// devolve { status: 'needsConfirmation', changes } e a segunda leva confirm.
function undoBotMessage(messageId, { confirm = false } = {}) {
  return request(`/bot/undo/${messageId}`, { method: 'POST', body: confirm ? { confirm: true } : {} });
}

// "Está certo" num item "confira".
function confirmBotReview(actionId) {
  return request(`/bot/review/${actionId}`, { method: 'POST' });
}

// Listas marcáveis (resposta do robô e "Ver todas" do aviso): marca ou
// desmarca sem alternar. `kind`: 'task' | 'habit'.
function markChecklistItem({ kind, id, done }) {
  return request('/checklist/mark', { method: 'POST', body: { kind, id, done } });
}

// A folha aberta pelo aviso: `lista` = 'tarefas' | 'habitos'; `periodo`
// opcional (manha, tarde, noite).
function getChecklist({ lista, periodo } = {}) {
  const query = new URLSearchParams(Object.entries({ lista, periodo }).filter(([, v]) => v)).toString();
  return request(`/checklist?${query}`);
}

// A memória do robô (robo-autonomo): o que ele aprendeu sobre o casal.
function getBotMemory() {
  return request('/bot/memory');
}

function deleteBotMemory(id) {
  return request(`/bot/memory/${id}`, { method: 'DELETE' });
}

function getBotUsage(month) {
  return request(`/bot/usage${month ? `?month=${encodeURIComponent(month)}` : ''}`);
}

function getVehicles(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/vehicles${query ? `?${query}` : ''}`);
}

function createVehicle(payload) {
  return request('/vehicles', { method: 'POST', body: payload });
}

function updateVehicle(id, payload) {
  return request(`/vehicles/${id}`, { method: 'PUT', body: payload });
}

function deleteVehicle(id) {
  return request(`/vehicles/${id}`, { method: 'DELETE' });
}

function getVehicleMaintenances(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/vehicle-maintenances${query ? `?${query}` : ''}`);
}

function createVehicleMaintenance(payload) {
  return request('/vehicle-maintenances', { method: 'POST', body: payload });
}

function updateVehicleMaintenance(id, payload) {
  return request(`/vehicle-maintenances/${id}`, { method: 'PUT', body: payload });
}

function completeVehicleMaintenance(id, completedOdometer, notes) {
  return request(`/vehicle-maintenances/${id}/complete`, { method: 'POST', body: { completedOdometer, notes } });
}

function applyVehicleMaintenancePreset(vehicleId, preset) {
  return request('/vehicle-maintenances/apply-preset', { method: 'POST', body: { vehicle: vehicleId, preset } });
}

function deleteVehicleMaintenance(id) {
  return request(`/vehicle-maintenances/${id}`, { method: 'DELETE' });
}

function getVehiclePayments(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
  ).toString();
  return request(`/vehicle-payments${query ? `?${query}` : ''}`);
}

function createVehiclePayment(payload) {
  return request('/vehicle-payments', { method: 'POST', body: payload });
}

function updateVehiclePayment(id, payload) {
  return request(`/vehicle-payments/${id}`, { method: 'PUT', body: payload });
}

function payVehiclePayment(id) {
  return request(`/vehicle-payments/${id}/pay`, { method: 'POST' });
}

function deleteVehiclePayment(id) {
  return request(`/vehicle-payments/${id}`, { method: 'DELETE' });
}

export const api = {
  register,
  login,
  createCoupleCode,
  joinCouple,
  logout,
  getCurrentUser,
  getToken,
  bootstrapSession,
  onSessionExpired,
  refreshSession,
  getEvents,
  createEvent,
  updateEvent,
  patchEvent,
  changeEventOccurrence,
  deleteEvent,
  getUpcomingReminders,
  uploadFile,
  getSettings,
  updateSettings,
  getNotifyAdjustments,
  undoNotifyAdjustment,
  getUsers,
  getMyProfile,
  updateProfile,
  updateCurrentUser,
  getActivityLog,
  getVapidPublicKey,
  subscribePush,
  unsubscribePush,
  registerDeviceToken,
  reportNoticeEvent,
  reportDeviceState,
  unregisterDeviceToken,
  testPush,
  testQueuedPush,
  getNotifications,
  getNotificationFeed,
  markNotificationFeedSeen,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  getEmotionEntries,
  createEmotionEntry,
  updateEmotionEntry,
  deleteEmotionEntry,
  getHabits,
  createHabit,
  updateHabit,
  archiveHabit,
  deleteHabit,
  getHabitCheckins,
  createHabitCheckin,
  deleteHabitCheckin,
  freezeHabit,
  setHabitCheckinReaction,
  removeHabitCheckinReaction,
  getFinanceCategories,
  createFinanceCategory,
  updateFinanceCategory,
  deleteFinanceCategory,
  getFinanceEntries,
  createFinanceEntry,
  updateFinanceEntry,
  payFinanceEntry,
  moveFinanceEntry,
  deleteFinanceEntry,
  getFinanceReport,
  getFinanceHistory,
  getReimbursements,
  createReimbursement,
  settleReimbursement,
  deleteReimbursement,
  getFinanceGoals,
  createFinanceGoal,
  updateFinanceGoal,
  deleteFinanceGoal,
  getFinanceMonths,
  createFinanceMonth,
  closeFinanceMonth,
  reopenFinanceMonth,
  previewFinanceImport,
  commitFinanceImport,
  getWatchlistItems,
  createWatchlistItem,
  updateWatchlistItem,
  deleteWatchlistItem,
  getWatchlistRatings,
  createWatchlistRating,
  updateWatchlistRating,
  deleteWatchlistRating,
  getTaskItems,
  createTaskItem,
  updateTaskItem,
  reorderTaskItems,
  toggleTaskItem,
  deleteTaskItem,
  getToday,
  getRoutines,
  getGoogleStatus,
  getWhatsappStatus,
  pairWhatsapp,
  restartWhatsapp,
  getWhatsappGroups,
  chooseWhatsappGroup,
  getWhatsappParticipants,
  saveWhatsappMembers,
  setWhatsappAppOnly,
  setWhatsappRobotName,
  setWhatsappGroupPosts,
  connectGoogle,
  disconnectGoogle,
  resendGoogle,
  getDriveStatus,
  connectDrive,
  disconnectDrive,
  deleteRoutine,
  skipRoutineWeek,
  unskipRoutineWeek,
  sendBotMessage,
  getBotConversation,
  undoBotMessage,
  confirmBotReview,
  getBotUsage,
  getBotMemory,
  deleteBotMemory,
  markChecklistItem,
  getChecklist,
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getVehicleMaintenances,
  createVehicleMaintenance,
  updateVehicleMaintenance,
  completeVehicleMaintenance,
  applyVehicleMaintenancePreset,
  deleteVehicleMaintenance,
  getVehiclePayments,
  createVehiclePayment,
  updateVehiclePayment,
  payVehiclePayment,
  deleteVehiclePayment,
};

export { API_BASE_URL };
