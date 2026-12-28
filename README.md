# Biyani AT Platform
One platform, three crazy channels on Africa's Talking APIs — for traders with no smartphone/data.
1. **USSD Biyani Books** `*384#`: record sale, who owes, profit, stock, debt reminder. `POST /api/ussd`
2. **Debt Collector Agent** SMS+WhatsApp in Hausa/Pidgin/English, replies PAID/TOMORROW/STOP. `POST /api/sms`, `POST /api/whatsapp`
3. **Voice Call Trader** speak a sale, hear balances. `POST /api/voice` (AT Voice XML)
Web simulator + dashboard at `/`. Sandbox-first: outbound SMS/WhatsApp simulated until `AT_USERNAME`+`AT_API_KEY` set (free AT sandbox username `sandbox`). No live shortcode purchased.
## Go live (free sandbox)
1. Register africastalking.com, create sandbox app. 2. Set USSD callback to `https://<domain>/api/ussd`, SMS to `/api/sms`, Voice to `/api/voice`. 3. Add env vars in Vercel. Test with AT simulator.
