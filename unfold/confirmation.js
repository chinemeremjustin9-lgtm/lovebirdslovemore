/* UNFOLD confirmation page. It only DISPLAYS what the server has recorded.
   Payment is confirmed by the webhook, never by arriving on this page. */
(function () {
  "use strict";

  const cfg = window.UNFOLD_CONFIG || {};
  const el = (id) => document.getElementById(id);
  const card = el("ufConfCard");
  const icon = el("ufConfIcon");
  const title = el("ufConfTitle");
  const text = el("ufConfText");
  const refBox = el("ufConfRefBox");
  const refValue = el("ufConfRef");
  const steps = el("ufConfSteps");
  const copyBtn = el("ufConfCopy");

  const ICONS = {
    loading: "fa-circle-notch fa-spin",
    paid: "fa-check",
    review: "fa-hourglass-half",
    waiting: "fa-clock",
    failed: "fa-circle-exclamation"
  };

  function setState(state, heading, body) {
    card.setAttribute("data-state", state);
    icon.className = "fa-solid " + ICONS[state];
    title.textContent = heading;
    text.textContent = body;
    steps.hidden = state !== "paid";
  }

  const params = new URLSearchParams(window.location.search);
  const reference = (params.get("reference") || params.get("trxref") || "").trim();

  if (!/^UNF-PAY-[A-Z0-9]{20}$/.test(reference)) {
    setState("failed", "We couldn't find your booking",
      "This page needs the payment reference Paystack sends you back with. If you were charged, please contact us.");
    return;
  }

  copyBtn.addEventListener("click", function () {
    const value = refValue.textContent;
    const done = function () {
      copyBtn.textContent = "Copied";
      setTimeout(function () { copyBtn.textContent = "Copy"; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(done).catch(function () {});
    }
  });

  async function status() {
    const headers = { "Content-Type": "application/json", apikey: cfg.anonKey };
    if (String(cfg.anonKey).startsWith("eyJ")) headers.Authorization = "Bearer " + cfg.anonKey;
    const r = await fetch(cfg.url + "/rest/v1/rpc/unfold_get_order_status", {
      method: "POST", headers: headers, body: JSON.stringify({ p_payment_reference: reference })
    });
    if (!r.ok) throw new Error("status " + r.status);
    return r.json();
  }

  let tries = 0;
  const maxTries = 20; // about 1 minute

  async function check() {
    tries++;
    let s = null;
    try { s = await status(); } catch (e) { console.error(e); }

    if (s && s.order_reference) {
      refValue.textContent = s.order_reference;
      refBox.hidden = false;
    }

    if (s && s.status === "paid") {
      setState("paid", "You're in. Booking confirmed.",
        "Your payment has been confirmed for " + s.quantity + (s.quantity === 1 ? " ticket." : " tickets."));
      return;
    }
    if (s && s.status === "needs_review") {
      setState("review", "We're reviewing your booking",
        "Your payment was received, but our team needs to check your order. We will contact you by email. Please do not pay again.");
      return;
    }
    if (s && (s.status === "expired" || s.status === "cancelled")) {
      setState("failed", "This booking was not completed",
        "No ticket was issued. You can start a new booking from the tickets page.");
      return;
    }
    if (tries >= maxTries) {
      setState("waiting", "Still confirming your payment",
        "If you were charged, please do not pay again. Your tickets will be emailed once the payment is confirmed. Keep your booking reference and contact us if you don't hear from us.");
      return;
    }
    setTimeout(check, 3000);
  }

  check();
})();
