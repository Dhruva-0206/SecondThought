// Pure helpers shared by the content script and the tests (a classic script: it sets globalThis.STParse).
(() => {
  const PRICE = "(?:₹|\\bRs\\.?|\\bINR)\\s*[0-9][0-9,]*(?:\\.[0-9]{1,2})?";

  // Rupees only: a price in another currency is not guessed, the user types the amount instead.
  const parsePrice = (text) => {
    const m = new RegExp(PRICE, "i").exec(text ?? "");
    const n = m ? Number(m[0].replace(/^[^0-9]*/, "").replace(/,/g, "")) : NaN;
    return n > 0 ? n : undefined;
  };

  // Order matters: the most specific label wins. Within one label the last hit wins (summaries sit under the items).
  const TOTAL_LABELS = ["order total", "grand total", "total payable", "amount payable", "payable amount", "total amount", "to pay"];
  const findTotal = (text) => {
    for (const label of TOTAL_LABELS) {
      const hits = [...(text ?? "").matchAll(new RegExp(`\\b${label}\\b[^0-9₹]{0,30}?(${PRICE})`, "gi"))];
      if (hits.length) return parsePrice(hits.at(-1)[1]);
    }
    return undefined;
  };

  // The whole label must match, so "Buy now, pay later" or a wrapper div with more text is left alone.
  const isCheckoutLabel = (label) =>
    /^(place (your )?order( and pay)?|buy now|buy (now )?at (₹|rs\.?)\s*[0-9][0-9,]*)$/i.test((label ?? "").replace(/\s+/g, " ").trim());

  const siteName = (host) =>
    /(^|\.)amazon\./.test(host) ? "Amazon" : /(^|\.)flipkart\./.test(host) ? "Flipkart" : /(^|\.)zomato\./.test(host) ? "Zomato" : "Demo shop";

  globalThis.STParse = { parsePrice, findTotal, isCheckoutLabel, siteName };
})();
