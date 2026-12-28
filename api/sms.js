const {handleReply,atSend}=require('../lib/core');
module.exports=async(req,res)=>{const b=req.body||{};const r=handleReply(b.text||'',b.from||'');if(b.from)await atSend('sms',b.from,r.reply);res.status(200).json({ok:true,...r});};
