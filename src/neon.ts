import { createAuthClient } from '@neondatabase/auth';

export const NEON_AUTH_URL = (
  import.meta.env.VITE_NEON_AUTH_URL || ''
).replace(/\/$/, '');

export const neonAuth = createAuthClient(NEON_AUTH_URL);
