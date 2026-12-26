import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/database.ts';

export const CURRENT_TERMS_VERSION = '2026-01';

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value: unknown): string {
  return escapeHtml(value);
}

export function isSafeHttpOrRelativeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  // Block protocol-relative URLs (//evil.com) and dangerous schemes
  if (trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSiteSettingsUrls<T>(input: T): T {
  const URL_KEY_PATTERN = /(url|href|image)$/i;
  const walk = (val: unknown, key?: string): unknown => {
    if (typeof val === 'string') {
      if (key && URL_KEY_PATTERN.test(key) && val.trim() !== '') {
        if (val.trim().startsWith('mailto:') || val.trim().startsWith('tel:')) {
          return val.trim();
        }
        return isSafeHttpOrRelativeUrl(val) ? val.trim() : '';
      }
      return val;
    }
    if (Array.isArray(val)) {
      return val.map((item) => walk(item));
    }
    if (val && typeof val === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        out[k] = walk(v, k);
      }
      return out;
    }
    return val;
  };
  return walk(input) as T;
}

/**
 * Verifies actual binary magic bytes for uploaded PNG, JPEG, and WEBP files
 * so renamed executables or SVG/HTML payloads cannot masquerade as images.
 */
export function detectImageMagicBytes(
  buffer: Buffer
): { ok: true; mime: 'image/png' | 'image/jpeg' | 'image/webp'; ext: 'png' | 'jpg' | 'webp' } | { ok: false } {
  if (buffer.length < 12) return { ok: false };

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ok: true, mime: 'image/png', ext: 'png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ok: true, mime: 'image/jpeg', ext: 'jpg' };
  }

  // WEBP: "RIFF" ???? "WEBP"
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { ok: true, mime: 'image/webp', ext: 'webp' };
  }

  return { ok: false };
}

export function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (!aHex || !bHex || aHex.length !== bHex.length) return false;
  try {
    const a = Buffer.from(aHex, 'hex');
    const b = Buffer.from(bHex, 'hex');
    if (a.length === 0 || a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function getClientIp(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return String(ip).replace(/[^a-fA-F0-9.:]/g, '').slice(0, 64) || 'unknown';
}

export function maskEmail(email: string): string {
  const clean = String(email || '').trim().toLowerCase();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '[masked]';
  const visible = local.length <= 2 ? local[0] || '*' : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export type SecuritySeverity = 'info' | 'warning' | 'high';

export function logSecurityEvent(params: {
  eventType: string;
  severity: SecuritySeverity;
  ip?: string;
  identifier?: string;
  route?: string;
  detail?: string;
}): void {
  const cleanType = String(params.eventType || 'SECURITY_EVENT').slice(0, 64);
  const cleanSeverity: SecuritySeverity =
    params.severity === 'high' || params.severity === 'warning' ? params.severity : 'info';
  const cleanIp = String(params.ip || 'unknown').slice(0, 64);
  const cleanIdentifier = String(params.identifier || '').slice(0, 120);
  const cleanRoute = String(params.route || '').slice(0, 160);
  const cleanDetail = String(params.detail || '').slice(0, 300);

  try {
    db.prepare(
      `INSERT INTO security_events (event_type, severity, ip_address, identifier, route, detail)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(cleanType, cleanSeverity, cleanIp, cleanIdentifier, cleanRoute, cleanDetail);

    // Keep table bounded so logs never exhaust local storage
    db.prepare(
      `DELETE FROM security_events WHERE id NOT IN (SELECT id FROM security_events ORDER BY id DESC LIMIT 1000)`
    ).run();
  } catch {
    // Logging must never crash request handling
  }

  if (cleanSeverity === 'high') {
    console.warn(`[SECURITY:${cleanType}] ip=${cleanIp} route=${cleanRoute} ${cleanDetail}`);
  }
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function pruneExpiredBuckets(now: number) {
  if (rateBuckets.size < 2000) return;
  for (const [k, bucket] of rateBuckets.entries()) {
    if (bucket.resetAt <= now) rateBuckets.delete(k);
  }
}

export function createRateLimiter(options: {
  keyPrefix: string;
  windowMs: number;
  max: number;
  message?: string;
  keyFn?: (req: Request) => string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    pruneExpiredBuckets(now);

    const ip = getClientIp(req);
    const extra = options.keyFn ? options.keyFn(req) : '';
    const key = `${options.keyPrefix}:${ip}:${extra}`;
    const existing = rateBuckets.get(key);

    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      if (existing.count === options.max + 1) {
        logSecurityEvent({
          eventType: 'RATE_LIMIT_TRIGGERED',
          severity: options.keyPrefix.includes('admin') ? 'high' : 'warning',
          ip,
          route: req.originalUrl || req.path,
          detail: `Limiter "${options.keyPrefix}" exceeded (${options.max}/${Math.round(options.windowMs / 1000)}s)`,
        });
      }
      return res.status(429).json({
        error: options.message || 'Too many requests. Please wait a moment and try again.',
      });
    }

    next();
  };
}

export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  if (isProductionRuntime()) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  next();
}
