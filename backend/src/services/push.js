const { Expo } = require('expo-server-sdk');
const expo = new Expo();

async function enviarPush(tokens, titulo, corpo, data = {}) {
  const mensagens = [];
  for (const token of tokens) {
    if (!token || !Expo.isExpoPushToken(token)) continue;
    mensagens.push({ to: token, sound: 'default', title: titulo, body: corpo, data, priority: 'high' });
  }
  if (!mensagens.length) return;
  const chunks = expo.chunkPushNotifications(mensagens);
  for (const chunk of chunks) {
    try { await expo.sendPushNotificationsAsync(chunk); }
    catch (e) { console.error('Erro push:', e); }
  }
}

module.exports = { enviarPush };