'use strict';
const crypto = require('node:crypto');
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
let db;
function firestore() {
  if (db) return db;
  const encoded = String(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '').trim();
  if (!encoded) throw new Error('Firebase service account is not configured.');
  let account;
  try { account = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')); }
  catch { throw new Error('Firebase service account configuration is invalid.'); }
  if (!account.project_id || !account.client_email || !account.private_key) throw new Error('Firebase service account is incomplete.');
  if (!getApps().length) initializeApp({ credential: cert(account), projectId: process.env.FIREBASE_PROJECT_ID || account.project_id });
  db = getFirestore(); return db;
}
function hash(value) { return crypto.createHash('sha256').update(String(value)).digest('hex'); }
async function allowConnect(ip) {
 const db=firestore(); const id=hash(ip || 'unknown'); const ref=db.collection('legendRateLimits').doc(id); const now=Date.now();
 return db.runTransaction(async tx=>{ const snap=await tx.get(ref); const d=snap.exists?snap.data():{}; const start=Number(d.windowStartedAt||0); const count=now-start<15*60*1000?Number(d.count||0):0; if(count>=3)return false; tx.set(ref,{windowStartedAt:now,count:count+1,expiresAt:now+24*60*60*1000},{merge:true}); return true; });
}
function safeEqual(a,b) { const x=Buffer.from(String(a||'')); const y=Buffer.from(String(b||'')); return x.length===y.length && crypto.timingSafeEqual(x,y); }
function send(res,status,payload,headers={}) { res.statusCode=status; res.setHeader('content-type','application/json; charset=utf-8'); res.setHeader('cache-control','no-store, max-age=0'); res.setHeader('x-content-type-options','nosniff'); for(const [k,v] of Object.entries(headers))res.setHeader(k,v); res.end(JSON.stringify(payload)); }
function sameOrigin(req) { const o=req.headers.origin,h=req.headers.host; if(!o||!h)return false; try{return new URL(o).host.toLowerCase()===String(h).toLowerCase();}catch{return false;} }
function readCookie(req) { const c=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('legend_session=')); if(!c)return null; try { const v=JSON.parse(Buffer.from(c.slice(15),'base64url').toString('utf8')); if(!/^[A-Za-z0-9_-]{20,80}$/.test(v.sessionId||'')||typeof v.ownerToken!=='string'||v.ownerToken.length<32)return null; return v; } catch{return null;} }
module.exports={firestore,FieldValue,hash,safeEqual,send,sameOrigin,readCookie,allowConnect};
