import { createHash, timingSafeEqual } from 'node:crypto';

function hash(value: string) {
  return createHash('sha256').update(value).digest();
}

export function validCredentials(header: string | undefined, owner: string, password: string) {
  const encoded = header?.match(/^Basic ([A-Za-z0-9+/]+={0,2})$/i)?.[1];
  const credentials = encoded ? Buffer.from(encoded, 'base64').toString('utf8') : '';
  return timingSafeEqual(hash(credentials), hash(owner + ':' + password));
}
