// Cifra dos tokens do Google no banco: AES-256-GCM com a chave de
// GOOGLE_TOKEN_KEY (32 bytes em hexadecimal). Formato guardado:
// "iv:tag:texto", cada parte em base64.
const crypto = require('crypto');
const { requireConfig } = require('./config');

function keyBuffer() {
  const key = Buffer.from(requireConfig().tokenKey, 'hex');
  if (key.length !== 32) throw new Error('GOOGLE_TOKEN_KEY precisa ter 32 bytes em hexadecimal (64 caracteres)');
  return key;
}

function encrypt(plain) {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer(), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join(':');
}

function decrypt(stored) {
  if (!stored) return '';
  const [iv, tag, data] = stored.split(':').map((p) => Buffer.from(p, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuffer(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };
