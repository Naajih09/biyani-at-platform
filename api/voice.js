const {voiceXml}=require('../lib/core');
module.exports=(req,res)=>{const b=req.body||{};res.setHeader('Content-Type','application/xml');res.status(200).send(voiceXml(b));};
