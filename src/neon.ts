import { createAuthClient } from '@neondatabase/auth';

export const neonAuth = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL);
