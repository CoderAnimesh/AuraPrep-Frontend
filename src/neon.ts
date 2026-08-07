import { createAuthClient } from '@neondatabase/auth';

export const NEON_AUTH_URL = (
  import.meta.env.VITE_NEON_AUTH_URL || 'https://ep-odd-heart-aderlj5b.neonauth.c-2.us-east-1.aws.neon.tech/neondb/auth'
).replace(/\/$/, '');

export const neonAuth = createAuthClient(NEON_AUTH_URL);
