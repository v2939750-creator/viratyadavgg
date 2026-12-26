import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/database.ts';
import { getClientIp, logSecurityEvent, maskEmail } from './security.ts';
import { getSupabaseClient, isSupabasePrimary } from './supabase.ts';

// Keep ephemeral fallback secret purely in memory when no server env secrets are set
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const explicit = (process.env.SESSION_SECRET || '').trim();
  if (explicit.length >= 16) return explicit;

  // On Vercel serverless, multiple invocations must share the same HMAC key.
  // Derive deterministically from configured server-only secrets when SESSION_SECRET is omitted.
  const seedMaterial = [
    (process.env.ADMIN_PASSCODE || '').trim(),
    (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
    (process.env.SUPABASE_URL || '').trim(),
  ]
    .filter(Boolean)
    .join('|');

  if (seedMaterial.length > 0) {
    return crypto.createHash('sha256').update(`zevrn-session-v1:${seedMaterial}`).digest('hex');
  }

  return EPHEMERAL_SESSION_SECRET;
}

export function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'zevrn74@gmail.com').trim().toLowerCase();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

// In-memory cache of revoked token IDs for fast checks alongside SQLite persistence
const revokedJtiCache = new Map<string, number>();

export interface TokenPayload {
  jti: string;
  sub: number | 'admin';
  email: string;
  role: 'customer' | 'admin';
  ver?: number;
  exp: number;
}

function isTokenRevoked(jti: string): boolean {
  if (!jti) return true;
  const now = Date.now();
  const cachedExp = revokedJtiCache.get(jti);
  if (cachedExp !== undefined) {
    if (cachedExp > now) return true;
    revokedJtiCache.delete(jti);
  }
  try {
    const row = db
      .prepare('SELECT expires_at FROM revoked_tokens WHERE jti = ?')
      .get(jti) as { expires_at: number } | undefined;
    if (row && Number(row.expires_at) > now) {
      revokedJtiCache.set(jti, Number(row.expires_at));
      return true;
    }
  } catch {
    // ignore read error
  }
  return false;
}

export function revokeToken(token: string | null): boolean {
  if (!token) return false;
  const payload = verifyToken(token);
  if (!payload || !payload.jti) return false;

  const now = Date.now();
  revokedJtiCache.set(payload.jti, payload.exp);
  try {
    db.prepare('INSERT OR REPLACE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)').run(
      payload.jti,
      payload.exp
    );
    db.prepare('DELETE FROM revoked_tokens WHERE expires_at <= ?').run(now);
  } catch {
    // ignore persistence error; memory cache still blocks active instance
  }
  return true;
}

export function signToken(payload: Omit<TokenPayload, 'exp' | 'jti'>, ttlHours = 72): string {
  const fullPayload: TokenPayload = {
    ...payload,
    jti: crypto.randomUUID(),
    exp: Date.now() + ttlHours * 60 * 60 * 1000,
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  if (!token || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.role !== 'admin' && parsed.role !== 'customer') return null;
    if (!parsed.jti || isTokenRevoked(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  auth?: TokenPayload;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const tok = header.slice('Bearer '.length).trim();
  return tok.length > 0 ? tok : null;
}

function isCustomerTokenVersionValid(payload: TokenPayload): boolean {
  if (typeof payload.sub !== 'number') return false;
  try {
    const row = db
      .prepare('SELECT token_version, role FROM users WHERE id = ?')
      .get(payload.sub) as { token_version?: number; role?: string } | undefined;
    if (!row) return false;
    const expectedVer = Number(row.token_version || 0);
    return Number(payload.ver || 0) === expectedVer;
  } catch {
    return false;
  }
}

export function optionalCustomerAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (token) {
    const verified = verifyToken(token);
    if (verified && typeof verified.sub === 'number' && isCustomerTokenVersionValid(verified)) {
      req.auth = verified;
    }
  }
  next();
}

export function requireCustomerAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const verified = verifyToken(token);
  if (!verified || typeof verified.sub !== 'number' || !isCustomerTokenVersionValid(verified)) {
    logSecurityEvent({
      eventType: 'UNAUTHORIZED_CUSTOMER_ACCESS',
      severity: 'warning',
      ip: getClientIp(req),
      route: req.originalUrl || req.path,
      detail: 'Invalid, expired, or revoked customer session token',
    });
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
  req.auth = verified;
  next();
}

export function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    logSecurityEvent({
      eventType: 'UNAUTHENTICATED_ADMIN_ACCESS',
      severity: 'warning',
      ip: getClientIp(req),
      route: req.originalUrl || req.path,
      detail: 'Missing bearer token on admin endpoint',
    });
    return res.status(401).json({ error: 'Admin authentication required. Please sign in.' });
  }
  const verified = verifyToken(token);
  if (!verified) {
    logSecurityEvent({
      eventType: 'INVALID_ADMIN_TOKEN',
      severity: 'high',
      ip: getClientIp(req),
      route: req.originalUrl || req.path,
      detail: 'Invalid, expired, or revoked admin token rejected',
    });
    return res.status(401).json({ error: 'Admin session expired or invalid. Please sign in again.' });
  }
  if (verified.role !== 'admin') {
    logSecurityEvent({
      eventType: 'PRIVILEGE_ESCALATION_BLOCKED',
      severity: 'high',
      ip: getClientIp(req),
      identifier: maskEmail(verified.email),
      route: req.originalUrl || req.path,
      detail: 'Non-admin session attempted to access admin endpoint',
    });
    return res.status(403).json({ error: 'Forbidden: Administrator access required.' });
  }
  req.auth = verified;
  next();
}

export async function getClaimedAdminCredentials(): Promise<{ email: string; password_hash: string } | null> {
  if (isSupabasePrimary()) {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('admin_credentials')
          .select('email, password_hash')
          .eq('id', 1)
          .maybeSingle();
        if (!error && data && data.email && data.password_hash) {
          return { email: String(data.email), password_hash: String(data.password_hash) };
        }
      } catch {
        // fall through to local SQLite
      }
    }
  }

  const local = db
    .prepare('SELECT email, password_hash FROM admin_credentials WHERE id = 1')
    .get() as { email: string; password_hash: string } | undefined;
  return local || null;
}

export async function getAdminAuthStatus() {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const claimed = await getClaimedAdminCredentials();
  const envEmail = getConfiguredAdminEmail();

  return {
    envPasscodeConfigured: envPasscode.length > 0,
    setupRequired: envPasscode.length === 0 && !claimed,
    claimedEmail: envPasscode.length > 0 ? envEmail : claimed?.email || null,
    sessionSecretStable:
      Boolean((process.env.SESSION_SECRET || '').trim().length >= 16) ||
      Boolean(envPasscode) ||
      Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()),
  };
}
