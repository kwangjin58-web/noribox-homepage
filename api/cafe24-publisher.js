import { createCipheriv, createHash, publicEncrypt, randomBytes, verify, constants } from 'node:crypto';
import { get, put, del } from '@vercel/blob';

const signingKey = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAJbc2mc/hkTWAhVj3JfKDCsTVL1lB37BWkmoTaX3zGTs=
-----END PUBLIC KEY-----`;
const encryptionKey = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAk7ZqVuijxr8iUqhnN7DO
EftXF/IJPyNFktuGCIsHTOIKtJsT8hqEyFAZ12S/Kn11XmNxWosatZ2RHYG0OxU7
VInEHTM3Y/jCBW7MlFHeltt8j9SsPk2/mxowcIzDS/qPWzyOcwvNSmF4vzOuMslb
AVt6U1e3+aV7rPkXZ3N0kn4O4KPSbZBr/5cmcBITMfB7r8K1VeZ123Qftrjy8JKn
K947d7Mikigq4m0tQso5F79pWLWIufYrbL2yGye8hFPpKx9Hc6I6n5SQN6ZYuNCP
cJs5YGKhdeHWEvDx9EdI8EkDrB5KDaAM4fKMqo2mnz0p/7w2nD2lGS1F8dOS6MQ1
wQIDAQAB
-----END PUBLIC KEY-----`;

function validState(state) {
  if (!state || !/^\d{10}\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{86}$/.test(state)) return false;
  const [timestamp, nonce, signature] = state.split('.');
  const age = Math.floor(Date.now() / 1000) - Number(timestamp);
  return age >= -30 && age < 15 * 60 && verify(null, Buffer.from(`${timestamp}.${nonce}`), signingKey, Buffer.from(signature, 'base64url'));
}

function encrypt(payload) {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(payload)), cipher.final()]);
  const wrapped = publicEncrypt({ key: encryptionKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  return JSON.stringify({ key: wrapped.toString('base64url'), iv: iv.toString('base64url'), tag: cipher.getAuthTag().toString('base64url'), data: data.toString('base64url') });
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self' https://*.cafe24.com; base-uri 'none'");
  if (request.method !== 'GET') return response.status(405).end();
  const url = new URL(request.url, 'https://noribox.org');
  const state = url.searchParams.get('state');
  const code = url.searchParams.get('code');
  if (!state && !code) {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    return response.status(200).send('<!doctype html><html lang="ko"><meta charset="utf-8"><title>노리박스 콘텐츠 발행 연결</title><h1>노리박스 콘텐츠 발행 연결</h1><p>카페24 게시판 자동 발행을 위한 인증 연결 서비스입니다.</p><p>인증을 승인했다면 자동 발행 프로그램에서 연결 결과를 확인합니다.</p></html>');
  }
  if (!validState(state)) return response.status(403).json({ error: 'Invalid authorization state' });
  const objectPath = `cafe24-publisher/oauth/${createHash('sha256').update(state).digest('hex')}.json`;
  try {
    if (url.searchParams.get('ack') === '1') {
      await del(objectPath);
      return response.status(204).end();
    }
    if (url.searchParams.get('poll') === '1') {
      const result = await get(objectPath, { access: 'private', useCache: false });
      if (!result) return response.status(404).end();
      return response.status(200).json(await new Response(result.stream).json());
    }
    const mall = url.searchParams.get('mall_id') || 'noribox58';
    if (mall !== 'noribox58' || !code || code.length > 2048) return response.status(400).end();
    const secret = encrypt({ code, state, mall });
    await put(objectPath, secret, { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    response.setHeader('Location', '/api/cafe24-publisher');
    return response.status(303).end();
  } catch (error) {
    console.error('Cafe24 publisher callback unavailable', error.name);
    return response.status(503).json({ error: 'Authorization connection unavailable' });
  }
}
