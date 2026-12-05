# Judge Q&A: the 15 hardest questions

**1. Why does this need a blockchain at all?**
Three things we should not be trusted with alone: your friend's yes (a contract limits what they can write), the record of each decision (a hash we cannot quietly edit) and the cooling-off (Hedera runs it even if our server is down).

**2. Why an LLM, when rules decide?**
Rules say no; a debate in your own numbers, plus you at 60, is what changes a mind, and the model also reads cart screenshots. It can only make a decision stricter, and templates take over if it fails.

**3. What stops a user from just turning it off?**
Today, nothing: this is a commitment device, and you can remove the extension or pay another way. The cost is social (your friend sees your score and streak); an on-chain spend cap that binds the wallet is the next step and is not built.

**4. Can the AI approve something the rules would block?**
No. The code accepts only one change from the model: allow to block.
Over-limit buys always go to the friend, whatever it says.

**5. What about privacy?**
Item and merchant never go on-chain; HCS gets a salted hash. Rules, budget and score are public ENS records, and the item text goes to our server and the LLM, so this is not private from us.

**6. How do you make money?**
Not yet. The honest candidates: a small monthly subscription, a share of yield on the saved money, or licensing the check to banks and exchanges that want fewer regretted transactions.

**7. Who holds the keys?**
In this demo the server holds all testnet keys, including the friend's for the Telegram and judge buttons. A friend with their own wallet writes the record directly; a real product must be non-custodial.

**8. Is any of this real, or a mock?**
The shop is simulated. Payments, swaps, schedules, ENS writes and HCS messages are real testnet transactions, each with an explorer link in the app.

**9. Why is a ₹800 order only 0.8 HBAR?**
It is a fixed demo rate (₹1,000 per HBAR) so testnet funds last. Payments are capped at 20 HBAR and swaps at 0.005 ETH.

**10. Your calm market is fake. Why?**
Real volatility is usually far above our 50% limit, so without it nobody would see an allowed swap. It is labelled, works only on the demo account, and the swap it triggers is real.

**11. Why your own ENS resolver instead of ENSv2's access control?**
ENSv2 grants one exact text key; every approval is a new key, so each would need an extra grant, and a grant covers every name on the resolver. Ours lets one friend write one key prefix on one name.

**12. The ENS app says your name does not exist?**
Our subnames are wildcard records served by our resolver (ENSIP-10), so the manager app does not list them. Standard ENS resolution returns them; our /ens page reads them live in your browser.

**13. Does /verify prove anything if you hold the salt?**
It proves the decision we show is the one committed at that time: we cannot change it later without breaking the hash. It does not prove we recorded every decision, and checking needs our stored opening.

**14. Where does "₹800 is ₹66,000 at 60" come from?**
800 × 1.12^39, for a 21-year-old at 12% a year. It is an illustration with a generous rate, not a promise or advice.

**15. Does it work on real shops?**
On 5 Dec the extension caught Buy Now on public Amazon.in and Flipkart product pages and read item and price (logged out, API stubbed). Checkout pages behind a login and mobile apps are not covered.
