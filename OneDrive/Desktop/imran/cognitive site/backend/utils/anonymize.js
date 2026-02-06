import crypto from 'crypto';

/**
 * Pseudonymize identifiers using a one-way hash with salt.
 * This supports analytics anonymization while keeping within-session linking possible.
 */
export function hashId(input, salt) {
  const s = salt || process.env.ANON_SALT || 'dev-anon-salt-change';
  return crypto.createHash('sha256').update(`${s}:${String(input || '')}`).digest('hex').slice(0, 24);
}

