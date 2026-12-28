module.exports=(req,res)=>res.status(200).json({ok:true,service:'biyani-at-platform',channels:['ussd','sms','whatsapp','voice'],sandbox:!process.env.AT_API_KEY});
