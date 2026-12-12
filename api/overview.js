'use strict';
const { firestore, send } = require('./_firebase');
module.exports=async function handler(req,res){
 if(req.method!=='GET')return send(res,405,{error:'Method not allowed.'},{allow:'GET'});
 try {
  const snap=await firestore().collection('legendServers').get(); const now=Date.now(); let activeUsers=0,totalSessions=0,online=0;
  for(const doc of snap.docs){const d=doc.data();const fresh=d.lastHeartbeat?.toMillis?now-d.lastHeartbeat.toMillis()<60000:false;if(fresh){online++;activeUsers+=Number(d.activeUsers)||0;totalSessions+=Number(d.totalSessions)||0;}}
  return send(res,200,{serverStatus:online?'online':'offline',activeUsers,totalSessions,serverCount:online});
 }catch(e){console.error('[LEGEND-MD web] Firebase overview failed:',e.message);return send(res,503,{error:'Server statistics unavailable.'});}
};
