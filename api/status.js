'use strict';
const { firestore, hash, safeEqual, send, readCookie } = require('./_firebase');
module.exports=async function handler(req,res){
 if(req.method!=='GET')return send(res,405,{error:'Method not allowed.'},{allow:'GET'});
 const session=readCookie(req); if(!session)return send(res,401,{error:'Is browser mein active connection nahi mila.'});
 try {
  const snap=await firestore().collection('legendSessions').doc(session.sessionId).get();
  if(!snap.exists)return send(res,404,{error:'Session not found.'});
  const data=snap.data(); if(!safeEqual(data.ownerTokenHash,hash(session.ownerToken)))return send(res,404,{error:'Session not found.'});
  const expires=Number(data.pairingCodeExpiresAt||0); const validCode=typeof data.pairingCode==='string'&&expires>Date.now()&&data.status!=='online';
  return send(res,200,{sessionId:session.sessionId,status:data.status||'queued',phoneNumber:data.phoneNumberMasked||null,connectedAt:data.connectedAt||null,pairingCode:validCode?data.pairingCode:null,pairingCodeExpiresAt:validCode?new Date(expires).toISOString():null,lastError:data.lastError||null});
 } catch(e){console.error('[LEGEND-MD web] Firebase status failed:',e.message);return send(res,503,{error:'Status temporarily unavailable.'});}
};
