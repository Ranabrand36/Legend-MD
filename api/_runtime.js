'use strict';

function runtimeConfig() {
    const base = String(process.env.RUNTIME_API_URL || '').replace(/\/+$/, '');
    const key = String(process.env.RUNTIME_API_KEY || '');
    if (!base || !/^https:\/\//i.test(base) || key.length < 32) {
        throw new Error('Platform service is not configured.');
    }
    return { base, key };
}

function send(res, status, payload, extraHeaders = {}) {
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store, max-age=0');
    res.setHeader('x-content-type-options', 'nosniff');
    for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
    res.end(JSON.stringify(payload));
}

function sameOrigin(req) {
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (!origin || !host) return false;
    try { return new URL(origin).host.toLowerCase() === String(host).toLowerCase(); }
    catch { return false; }
}

function getSessionCookie(req) {
    const cookieHeader = String(req.headers.cookie || '');
    const entry = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('legend_session='));
    if (!entry) return null;
    try {
        const raw = entry.slice('legend_session='.length);
        const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
        if (!/^[A-Za-z0-9_-]{12,80}$/.test(parsed.sessionId || '') || typeof parsed.ownerToken !== 'string' || parsed.ownerToken.length < 32) return null;
        return parsed;
    } catch { return null; }
}

module.exports = { runtimeConfig, send, sameOrigin, getSessionCookie };
