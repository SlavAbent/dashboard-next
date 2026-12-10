import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const keyLength = 64;
const algorithm = 'scrypt';

const deriveKey = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });

export const hashRoomPassword = async (password: string) => {
  const salt = randomBytes(16);
  const derivedKey = await deriveKey(password, salt);
  return `${algorithm}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
};

export const verifyRoomPassword = async (
  password: string,
  storedHash: string
) => {
  const [storedAlgorithm, saltHex, keyHex, ...rest] = storedHash.split('$');
  if (storedAlgorithm !== algorithm || !saltHex || !keyHex || rest.length > 0) {
    return false;
  }

  const salt = Buffer.from(saltHex, 'hex');
  const storedKey = Buffer.from(keyHex, 'hex');
  if (salt.length !== 16 || storedKey.length !== keyLength) return false;

  const derivedKey = await deriveKey(password, salt);
  return timingSafeEqual(storedKey, derivedKey);
};
