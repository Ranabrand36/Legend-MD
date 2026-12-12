'use strict';
const crypto = require('node:crypto');
const { firestore, FieldValue, hash, send, sameOrigin, allowConnect } = require('./_firebase');
module.exports = async function handler(req,res) {
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed.'},{allow:'POST'});
 if(!sameOrigin(req))return send(res,403,{error:'Request origin rejected.'});
 const phoneNumber=String(req.body?.phoneNumber||'').replace(/\D/g,'');
 if(phoneNumber.length<7||phoneNumber.length>15)return send(res,400,{error:'Country code ke sath valid phone number enter karein.'});
 try {
  const ip=String(req.headers['x-real-ip']||req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();
  if(!await allowConnect(ip))return send(res,429,{error:'Too many pairing requests. Please try again after 15 minutes.'});
  const db=firestore(); const sessionId=crypto.randomBytes(24).toString('base64url'); const ownerToken=crypto.randomBytes(32).toString('base64url');
  const ownerTokenHash=hash(ownerToken); const batch=db.batch();
  batch.create(db.collection('legendSessions').doc(sessionId),{ownerTokenHash,status:'queued',createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});
  batch.create(db.collection('legendPairingRequests').doc(sessionId),{state:'queued',phoneNumber,ownerTokenHash,createdAt:FieldValue.serverTimestamp()});
  await batch.commit();
  const cookie=Buffer.from(JSON.stringify({sessionId,ownerToken})).toString('base64url');
  return send(res,201,{sessionId,status:'queued'},{'set-cookie':`legend_session=${cookie}; HttpOnly; Secure; SameSite=Strict; Path=/api/; Max-Age=2592000`});
 } catch(e) { console.error('[LEGEND-MD web] Firebase connect request failed:',e.message); return send(res,503,{error:'Firebase bridge is unavailable. Please try again later.'}); }
};
