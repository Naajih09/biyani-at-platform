const {handleReply,atSend}=require('../lib/core');
module.exports=async(req,res)=>{const b=req.body||{};const r=handleReply(b.text||b.message||'',b.from||'');if(b.from)await atSend('whatsapp',b.from,r.reply);res.status(200).json({ok:true,...r});};
