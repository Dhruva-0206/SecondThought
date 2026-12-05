// Catches the "Place order" / "Buy now" click, asks SecondThought, and shows the decision card over the page.
(() => {
  const P = globalThis.STParse;
  const DEMO_USER = "dhruva.secondthought.eth";
  const WEB = "https://secondthought-lemon.vercel.app";
  const BUTTONS = "#buy-now-button, #placeOrder, #submitOrderButtonId, input[name^='placeYourOrder']";

  const send = (msg) =>
    chrome.runtime.sendMessage(msg).then((r) => {
      if (!r?.ok) throw new Error(r?.error ?? "No answer from the extension. Reload the page.");
      return r.data;
    });

  let on = false; // unknown = off: a checkout is never touched unless the flag and the switch are both on
  const refresh = () => send({ type: "state" }).then((s) => (on = s.on), () => (on = false));
  refresh();
  chrome.storage.onChanged.addListener(refresh);
  addEventListener("focus", refresh);

  let letThroughUntil = 0;
  let host; // the open card

  function checkoutButton(el) {
    for (let i = 0; el && el !== document.body && i < 5; i++, el = el.parentElement) {
      if (el.matches?.(BUTTONS)) return el;
      const label = el.matches?.("input[type=submit], input[type=button]") ? el.value || el.getAttribute("aria-label") : el.textContent;
      if (label && label.length < 60 && P.isCheckoutLabel(label)) return el;
    }
  }

  // shortcut: only clicks (and the click a keyboard press fires) are caught; a script that submits the form itself is not.
  addEventListener(
    "click",
    (e) => {
      if (!on || Date.now() < letThroughUntil) return;
      const target = e.target instanceof Element ? e.target : e.target?.parentElement;
      if (!target || target === host) return;
      const button = checkoutButton(target);
      if (!button) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openCard(target, readPage(button));
    },
    true,
  );

  const firstPrice = (selectors) => {
    for (const el of document.querySelectorAll(selectors)) {
      const n = P.parsePrice(el.textContent);
      if (n) return n;
    }
  };

  function readPage(button) {
    const merchant = P.siteName(location.hostname);
    const title = ["[data-st-item]", "#productTitle", ".VU-ZEz", ".B_NuCI", "h1"].map((s) => document.querySelector(s)?.textContent?.trim()).find(Boolean);
    const amount =
      P.parsePrice(button.textContent) ??
      // product pages first (the main price), then the order summary of a cart or checkout
      firstPrice("#corePriceDisplay_desktop_feature_div .a-offscreen, #corePrice_feature_div .a-offscreen, #corePriceDisplay_mobile_feature_div .a-offscreen, .Nx9bqj.CxhGGd, ._30jeq3._16Jk6d") ??
      P.findTotal(document.body.innerText) ??
      firstPrice(".grand-total-price, .a-price .a-offscreen");
    return { merchant, item: (title || `${merchant} order`).replace(/\s+/g, " ").replace(/ ?(\.\.\.|…) ?more$/i, "").slice(0, 120), amount };
  }

  // Text only (never innerHTML): item names and server text end up on someone else's page.
  function h(tag, props = {}, ...kids) {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...kids.filter(Boolean));
    return el;
  }
  const btn = (text, cls, onclick) => h("button", { type: "button", className: cls, textContent: text, onclick });
  const link = (text, url) => (/^https:\/\//.test(url) ? h("a", { href: url, target: "_blank", rel: "noreferrer", textContent: text }) : null);

  const CSS = `
    :host { all: initial; }
    .veil { position: fixed; inset: 0; z-index: 2147483647; background: rgba(2,6,16,.72); display: flex; align-items: flex-end; justify-content: center; }
    @media (min-width: 640px) { .veil { align-items: center; } }
    .card { box-sizing: border-box; width: min(100%, 420px); max-height: 92vh; overflow: auto; background: #0b1120; color: #e2e8f0; border: 1px solid #24304a; border-radius: 18px; padding: 18px; font: 14px/1.45 system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; }
    .top { display: flex; justify-content: space-between; align-items: center; font-weight: 700; }
    .top em { color: #34d399; font-style: normal; }
    .muted { color: #94a3b8; font-size: 12px; }
    .price { font-size: 26px; font-weight: 800; }
    .badge { align-self: flex-start; border-radius: 99px; padding: 4px 12px; font-size: 12px; font-weight: 800; text-transform: uppercase; border: 1px solid; }
    .ALLOW { color: #6ee7b7; } .BLOCK_AND_SAVE { color: #fcd34d; } .NEEDS_APPROVAL { color: #7dd3fc; }
    .say { border: 1px solid #24304a; border-radius: 12px; padding: 8px 11px; } .say b { display: block; font-size: 11px; text-transform: uppercase; color: #94a3b8; }
    .future { border-color: #6d28d9; background: rgba(109,40,217,.15); }
    .links, .row { display: flex; flex-wrap: wrap; gap: 8px; } .row > button { flex: 1; }
    a { color: #7dd3fc; font-size: 12px; }
    button { cursor: pointer; font: 600 14px system-ui, sans-serif; border-radius: 12px; padding: 12px; border: 1px solid #334155; background: transparent; color: #e2e8f0; }
    button.go { background: #10b981; border-color: #10b981; color: #04130d; }
    button:disabled { opacity: .5; cursor: default; }
    button.small { border: 0; padding: 4px; font-size: 12px; color: #94a3b8; text-decoration: underline; }
    input { box-sizing: border-box; width: 100%; padding: 11px; border-radius: 10px; border: 1px solid #334155; background: #020617; color: #fff; font-size: 16px; }
  `;

  function openCard(target, page) {
    close();
    host = document.createElement("secondthought-card");
    const root = host.attachShadow({ mode: "open" });
    const body = h("div", { style: "display:contents" });
    const card = h("div", { className: "card", role: "dialog", ariaModal: "true", ariaLabel: "SecondThought decision" },
      h("div", { className: "top" }, h("span", {}, "Second", h("em", { textContent: "Thought" })), btn("✕", "small", close)),
      body);
    root.append(h("style", { textContent: CSS }), h("div", { className: "veil" }, card));
    // Shop pages listen for keys and clicks globally; keep ours inside the card.
    for (const type of ["click", "keydown", "keyup"]) host.addEventListener(type, (e) => e.stopPropagation());
    root.addEventListener("keydown", (e) => e.key === "Escape" && close());
    document.documentElement.append(host);
    const show = (...kids) => {
      body.replaceChildren(...kids.filter(Boolean));
      body.querySelector("input, button.go")?.focus();
    };

    // Replays the shop's own button once the user chooses to go on.
    const proceed = () => {
      close();
      if (target.isConnected) {
        letThroughUntil = Date.now() + 1000;
        target.click();
      } else letThroughUntil = Date.now() + 30_000; // the shop redrew the button: the next press goes through
    };

    const head = (amount) => [
      h("div", { className: "muted", textContent: `${page.merchant} · ${page.item}` }),
      amount ? h("div", { className: "price", textContent: `₹${amount.toLocaleString("en-IN")}` }) : null,
    ];

    function askAmount() {
      const input = h("input", { type: "number", min: "1", inputMode: "decimal", placeholder: "Order total in ₹", ariaLabel: "Order total in rupees" });
      const go = () => Number(input.value) > 0 && ask(Number(input.value));
      input.onkeydown = (e) => e.key === "Enter" && go();
      show(...head(), h("div", { textContent: "I could not read the price on this page. What is the order total?" }), input,
        btn("Get a second thought", "go", go), btn("Order without SecondThought", "small", proceed));
    }

    async function ask(amount) {
      const mine = host;
      show(...head(amount), h("div", { role: "status", textContent: "Your agents are debating… (about 10 seconds)" }));
      try {
        const { user, decision } = await send({ type: "decide", item: page.item, merchant: page.merchant, amount });
        if (host === mine) result(amount, user, decision);
      } catch (e) {
        if (host === mine)
          show(...head(amount), h("div", { role: "alert", textContent: `${e.message} Check History before you try again.` }),
            h("div", { className: "row" }, btn("Try again", "go", () => ask(amount)), btn("Cancel", "", close)),
            btn("Order without SecondThought", "small", proceed));
      }
    }

    function result(amount, user, d) {
      const label = { ALLOW: "Allowed", BLOCK_AND_SAVE: "Blocked, saved instead", NEEDS_APPROVAL: "Ask your friend" }[d.decision];
      const say = (who, text, cls = "") => (text ? h("div", { className: `say ${cls}` }, h("b", { textContent: who }), text) : null);
      const KIND = { PAYMENT: "Payment", SAVINGS: "Savings transfer", DEFI: "Savings swap", HCS: "HCS proof", SWAP: "Swap" };
      const actions = h("div", { style: "display:flex;flex-direction:column;gap:8px" });
      const links = h("div", { className: "links" }, ...d.txs.map((t) => link(`${KIND[t.kind] ?? t.kind} ↗`, t.url)), link("History ↗", `${WEB}/history`));
      show(...head(amount), h("span", { className: `badge ${d.decision}`, textContent: label }), h("div", { textContent: d.finalReason }),
        say("Spend agent", d.spendAgentSays), say("Save agent", d.saveAgentSays), say("Future you · at 60", d.futureYouSays, "future"),
        actions, links, h("div", { className: "muted", textContent: `Testnet demo for ${user}: money moves on test networks only, the shop is not charged by us.` }));

      if (d.decision === "ALLOW") actions.append(h("div", { className: "row" }, btn("Continue to checkout", "go", proceed), btn("Not now", "", close)));
      else if (d.decision === "BLOCK_AND_SAVE") actions.append(btn("Keep it saved ✓", "go", close), btn("Order anyway", "small", proceed));
      else waitForFriend(actions, user, d.requestId);
      actions.querySelector("button.go")?.focus();
    }

    function waitForFriend(actions, user, id) {
      const mine = host;
      const status = h("div", { role: "status", textContent: "Waiting for your friend to answer…" });
      const copy = btn("Ask friend: copy link", "go", async () => {
        const url = `${WEB}/friend?user=${encodeURIComponent(user)}`;
        try { await navigator.clipboard.writeText(url); copy.textContent = "Link copied ✓"; } catch { status.textContent = url; }
      });
      const demo = user !== DEMO_USER ? null : h("div", { className: "row" }, ...["APPROVED", "REFUSED"].map((value) => {
        const b = btn(value === "APPROVED" ? "Approve as demo friend" : "Refuse as demo friend", "", async () => {
          for (const x of demo.children) x.disabled = true;
          status.textContent = "Writing the answer to ENS…";
          try { await send({ type: "friend", id, value }); } catch (e) { status.textContent = e.message; for (const x of demo.children) x.disabled = false; }
        });
        return b;
      }));
      actions.append(status, copy, ...(demo ? [demo] : []), btn("Close, I can wait", "small", close));

      const poll = async () => {
        if (host !== mine) return;
        const r = await send({ type: "approval", id }).catch(() => undefined);
        if (host !== mine) return;
        if (r?.state === "REFUSED") return actions.replaceChildren(h("div", { role: "status", textContent: "Your friend said no. Nothing moved." }), btn("OK", "go", close));
        if (r?.state === "APPROVED" && r.outcome?.result === "EXECUTED")
          return actions.replaceChildren(h("div", { role: "status", textContent: "Your friend approved ✓" }),
            h("div", { className: "links" }, ...r.outcome.txs.map((t) => link(`${t.kind} ↗`, t.url))),
            h("div", { className: "row" }, btn("Continue to checkout", "go", proceed), btn("Not now", "", close)));
        setTimeout(poll, 3000);
      };
      setTimeout(poll, 3000);
    }

    if (page.amount) ask(page.amount);
    else askAmount();
  }

  function close() {
    host?.remove();
    host = undefined;
  }
})();
