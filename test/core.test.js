const test=require('node:test'),assert=require('node:assert'),c=require('../lib/core');
test('ussd menu + sale flow',()=>{c.reset();assert.match(c.ussd(''),/Biyani Books/);assert.match(c.ussd('1'),/Customer/);assert.match(c.ussd('1*Zainab*20000*5000'),/balance NGN 15,000/);});
test('owed + profit',()=>{c.reset();assert.equal(c.owed().length,2);assert.ok(c.profit()>0);assert.match(c.ussd('2'),/Amina/);});
test('parser pidgin/hausa',()=>{c.reset();let p=c.parseSale('I sold 2 bags rice to Amina for 84000, she paid 50000');assert.equal(p.amount,84000);assert.equal(p.paid,50000);assert.match(c.answerQuery('who owes me'),/Amina/);});
test('debt agent replies',()=>{assert.equal(c.handleReply('PAID').action,'mark-paid');assert.equal(c.handleReply('gobe').action,'promise-tomorrow');assert.match(c.debtMessage(c.owed()[0],'ha'),/Sannu/);});
test('voice xml',()=>{assert.match(c.voiceXml({}),/GetDigits/);assert.match(c.voiceXml({dtmfDigits:'1'}),/Amina/);});
test('at send simulated no spend',async()=>{let r=await c.atSend('sms','+234800','hi');assert.equal(r.simulated,true);});
