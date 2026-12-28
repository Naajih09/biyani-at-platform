const c=require('../lib/core');
module.exports=async(req,res)=>{const b=req.body||{};
 if(b.action==='remind'){const s=c.owed()[b.index||0];if(!s)return res.status(404).json({error:'no debt'});const msg=c.debtMessage(s,b.lang||'pidgin');const sms=await c.atSend('sms',b.to||s.customer,msg);const wa=await c.atSend('whatsapp',b.to||s.customer,msg);return res.json({msg,sms,wa});}
 if(b.action==='reply')return res.json(c.handleReply(b.text||''));
 return res.json({reply:c.answerQuery(b.text||'',b.lang||'en')});};
