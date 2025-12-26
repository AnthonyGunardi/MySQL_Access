const secretKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.ENCRYPTION_KEY = secretKey;

const { encrypt, decrypt } = require('../utils/encryption');

describe('Encryption Utility', () => {
  const text = 'Hello World';

  beforeAll(() => {
    // Already set above
  });

  test('should encrypt data correctly', () => {
    const encrypted = encrypt(text);
    expect(encrypted).toHaveProperty('iv');
    expect(encrypted).toHaveProperty('encryptedData');
    expect(typeof encrypted.iv).toBe('string');
    expect(typeof encrypted.encryptedData).toBe('string');
  });

  test('should decrypt data correctly', () => {
    const encrypted = encrypt(text);
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(text);
  });

  test('should produce different outputs for same input (due to random IV)', () => {
    const enc1 = encrypt(text);
    const enc2 = encrypt(text);
    expect(enc1.iv).not.toBe(enc2.iv);
    expect(enc1.encryptedData).not.toBe(enc2.encryptedData);
  });
});
