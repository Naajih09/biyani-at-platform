const {ussd}=require('../lib/core');
module.exports=(req,res)=>{const b=req.body||{};res.setHeader('Content-Type','text/plain');res.status(200).send(ussd(b.text||'',b.phoneNumber||''));};
