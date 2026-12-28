// Biyani AT Platform core: shared books for USSD, SMS/WhatsApp debt agent, Voice.
// Sandbox-first: no Africa's Talking spend happens without AT_USERNAME + AT_API_KEY env.
const seed = () => ({
  sales: [
    { id: 'S1', customer: 'Amina', item: '2 bags rice', amount: 84000, paid: 50000, cost: 62000, channel: 'ussd', at: 'today' },
    { id: 'S2', customer: 'Musa', item: '1 carton oil', amount: 38000, paid: 38000, cost: 29000, channel: 'voice', at: 'today' },
    { id: 'S3', customer: 'Fatima', item: '3 wrappers', amount: 27000, paid: 10000, cost: 18000, channel: 'whatsapp', at: 'today' },
  ],
  stock: [ { item: 'Rice (bag)', qty: 14 }, { item: 'Oil (carton)', qty: 6 }, { item: 'Wrapper', qty: 22 } ],
  messages: [],
});
let db = seed();
const reset = () => { db = seed(); return db; };
const naira = n => 'NGN ' + Number(n).toLocaleString('en-NG');
const owed = () => db.sales.filter(s => s.amount > s.paid).map(s => ({ ...s, balance: s.amount - s.paid }));
const profit = () => db.sales.reduce((a, s) => a + (s.amount - s.cost), 0);
const collected = () => db.sales.reduce((a, s) => a + s.paid, 0);

function recordSale({ customer = 'Customer', item = 'goods', amount, paid = amount, cost = Math.round(amount * 0.75), channel = 'ussd' }) {
  amount = Number(amount); paid = Number(paid);
  if (!amount || amount <= 0) throw new Error('amount required');
  const sale = { id: 'S' + (db.sales.length + 1), customer, item, amount, paid: Math.min(paid, amount), cost: Number(cost), channel, at: 'today' };
  db.sales.push(sale);
  return sale;
}

// --- Trilingual parser: English / Pidgin / Hausa phrases ---
function parseSale(text = '') {
  const t = ' ' + text.toLowerCase().replace(/,/g, '') + ' ';
  const nums = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(k)?/g)].map(m => Number(m[1]) * (m[2] ? 1000 : 1)).filter(n => n >= 100);
  const amount = nums[0] || 0;
  let paid = amount;
  const paidMatch = t.match(/(?:paid|pay|ya biya|ta biya|don pay|biya)\D{0,20}(\d+(?:\.\d+)?)\s*(k)?/);
  if (paidMatch && nums.length > 1) paid = Number(paidMatch[1]) * (paidMatch[2] ? 1000 : 1);
  if (/full|complete|gaba daya|duka/.test(t)) paid = amount;
  const cust = t.match(/(?:to|for|wa|ga)\s+([a-z]+)/);
  const customer = cust ? cust[1][0].toUpperCase() + cust[1].slice(1) : 'Customer';
  const itemMatch = t.match(/(?:sold|sell|na sayar|sayar|sale of)\s+(.+?)(?:\s+to\s+|\s+for\s+|\s+wa\s+|\s+\d|$)/);
  return { customer, item: itemMatch ? itemMatch[1].trim() : 'goods', amount, paid };
}
const isOwedQuery = t => /who owes|owes me|debt|baki|bashi|who dey owe|kudi na/.test(t.toLowerCase());
const isProfitQuery = t => /profit|riba|gain|how much.*make/.test(t.toLowerCase());

function answerQuery(text, lang = 'en') {
  if (isOwedQuery(text)) {
    const o = owed();
    if (!o.length) return lang === 'ha' ? 'Babu baki. Kowa ya biya.' : 'No debt. Everybody don pay.';
    const lines = o.map(s => `${s.customer}: ${naira(s.balance)} balance (${s.item})`).join('; ');
    return (lang === 'ha' ? 'Masu baki: ' : 'People wey owe you: ') + lines + '. Total ' + naira(o.reduce((a, s) => a + s.balance, 0)) + '.';
  }
  if (isProfitQuery(text)) return `Today profit na ${naira(profit())}. You don collect ${naira(collected())}.`;
  const p = parseSale(text);
  if (p.amount) {
    const s = recordSale({ ...p, channel: 'voice' });
    return `Recorded: ${s.item} to ${s.customer}, ${naira(s.amount)}, paid ${naira(s.paid)}, balance ${naira(s.amount - s.paid)}. Receipt sent by SMS.`;
  }
  return 'Talk am like: "I sold 2 bags rice to Amina for 84000, she paid 50000" or ask "who owes me?"';
}

// --- 1. USSD state machine (Africa's Talking: text is cumulative, *-joined) ---
function ussd(text = '', phone = '') {
  const parts = text ? text.split('*') : [];
  const main = 'CON Biyani Books\n1 Record sale\n2 Who owes me\n3 Profit today\n4 Stock\n5 Debt reminder SMS';
  if (!parts.length) return main;
  const [a, b, c, d] = parts;
  if (a === '1') {
    if (parts.length === 1) return 'CON Customer name?';
    if (parts.length === 2) return 'CON Amount (NGN)?';
    if (parts.length === 3) return 'CON Paid now (NGN)? 0 if none';
    const s = recordSale({ customer: b, item: 'goods', amount: c, paid: d, channel: 'ussd' });
    return `END Sale recorded ${s.id}. ${s.customer} ${naira(s.amount)}, balance ${naira(s.amount - s.paid)}. SMS receipt queued.`;
  }
  if (a === '2') { const o = owed(); return 'END ' + (o.length ? o.map(s => `${s.customer} ${naira(s.balance)}`).join('\n') : 'No debt.'); }
  if (a === '3') return `END Profit today ${naira(profit())}\nCollected ${naira(collected())}`;
  if (a === '4') return 'END ' + db.stock.map(s => `${s.item}: ${s.qty}`).join('\n');
  if (a === '5') {
    if (parts.length === 1) { const o = owed(); return 'CON Remind who?\n' + o.map((s, i) => `${i + 1} ${s.customer} ${naira(s.balance)}`).join('\n'); }
    const s = owed()[Number(b) - 1];
    if (!s) return 'END Invalid choice.';
    const msg = debtMessage(s, 'pidgin');
    db.messages.push({ to: s.customer, channel: 'sms', body: msg, simulated: !process.env.AT_API_KEY });
    return `END Reminder queued to ${s.customer} by SMS + WhatsApp.`;
  }
  return 'END Invalid option. Dial again.';
}

// --- 2. Debt collector agent (SMS + WhatsApp, Hausa/Pidgin, polite) ---
function debtMessage(sale, lang = 'pidgin') {
  const bal = naira(sale.amount - sale.paid);
  if (lang === 'ha') return `Sannu ${sale.customer}, Biyani ne. Bakin ${sale.item} ya rage ${bal}. Don Allah ka biya idan ka samu dama. Ka amsa PAID idan ka biya, ko TOMORROW idan gobe ne. Na gode.`;
  if (lang === 'en') return `Hello ${sale.customer}, friendly reminder from Biyani: balance for ${sale.item} is ${bal}. Reply PAID when paid, or TOMORROW if tomorrow. Thank you.`;
  return `Hello ${sale.customer}, na Biyani. Balance for ${sale.item} na ${bal}. Abeg pay when you fit. Reply PAID if you don pay, or TOMORROW if na tomorrow. Thank you.`;
}
function handleReply(text = '', from = '') {
  const t = text.trim().toLowerCase();
  if (/^(paid|na biya|ya biya|don pay)/.test(t)) return { action: 'mark-paid', reply: 'Thank you! We go confirm and update your balance. Biyani.' };
  if (/tomorrow|gobe/.test(t)) return { action: 'promise-tomorrow', reply: 'No wahala, we go remind you tomorrow. Thank you. Biyani.' };
  if (/stop/.test(t)) return { action: 'opt-out', reply: 'You don opt out. No more reminders. Biyani.' };
  return { action: 'chat', reply: answerQuery(text) };
}

// --- Africa's Talking outbound (only with env keys; otherwise simulated, $0) ---
async function atSend(channel, to, message) {
  const { AT_USERNAME, AT_API_KEY, AT_SENDER_ID } = process.env;
  if (!AT_USERNAME || !AT_API_KEY) { db.messages.push({ to, channel, body: message, simulated: true }); return { simulated: true, channel, to }; }
  const base = AT_USERNAME === 'sandbox' ? 'https://api.sandbox.africastalking.com' : 'https://api.africastalking.com';
  const body = new URLSearchParams({ username: AT_USERNAME, to, message, ...(AT_SENDER_ID ? { from: AT_SENDER_ID } : {}) });
  const r = await fetch(base + '/version1/messaging', { method: 'POST', headers: { apiKey: AT_API_KEY, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body });
  return { simulated: false, status: r.status, data: await r.json().catch(() => ({})) };
}

// --- 3. Voice XML (Africa's Talking Voice) ---
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function voiceXml({ dtmfDigits = '', isActive = '1' } = {}) {
  if (isActive === '0') return '<?xml version="1.0" encoding="UTF-8"?><Response/>';
  if (!dtmfDigits) return `<?xml version="1.0" encoding="UTF-8"?><Response><GetDigits timeout="15" numDigits="1" finishOnKey="#"><Say voice="woman">Welcome to Biyani Voice Books. Press 1 to hear who owes you. Press 2 for profit today. Press 3 for stock.</Say></GetDigits><Say>No input. Goodbye.</Say></Response>`;
  const say = dtmfDigits === '1' ? answerQuery('who owes me') : dtmfDigits === '2' ? answerQuery('profit') : db.stock.map(s => `${s.item}, ${s.qty} left`).join('. ');
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="woman">${esc(say)}</Say><Say>Thank you for using Biyani.</Say></Response>`;
}

module.exports = { db: () => db, reset, naira, owed, profit, collected, recordSale, parseSale, answerQuery, ussd, debtMessage, handleReply, atSend, voiceXml };
