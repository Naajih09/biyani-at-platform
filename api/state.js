const c=require('../lib/core');
module.exports=(req,res)=>{if(req.method==='POST'&&req.body&&req.body.reset)c.reset();res.status(200).json({sales:c.db().sales,stock:c.db().stock,messages:c.db().messages,owed:c.owed(),profit:c.profit(),collected:c.collected(),sandbox:!process.env.AT_API_KEY});};
