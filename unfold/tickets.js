/* UNFOLD ticket registration + hand-off to secure payment.
   Prices and availability come from the database for DISPLAY only.
   The server recalculates the real price, so editing this page cannot change it. */
(function () {
  "use strict";

  const form = document.getElementById("ufTicketForm");
  if (!form) return;

  const cfg = window.UNFOLD_CONFIG || {};
  const requested = new URLSearchParams(window.location.search).get("edition");
const edition = /^[a-z0-9-]{3,60}$/.test(requested || "") ? requested : cfg.edition;
  const el = (id) => document.getElementById(id);

  const minusBtn = el("ufMinus");
  const plusBtn = el("ufPlus");
  const qtyDisplay = el("ufQuantity");
  const summaryQty = el("ufSummaryQuantity");
  const totalDisplay = el("ufTotal");
  const priceDisplay = el("ufPriceDisplay");
  const summaryPrice = el("ufSummaryPrice");
  const attendeeBox = el("ufAttendeeFields");
  const message = el("ufTicketMessage");
  const salesStatus = el("ufSalesStatus");
  const submitBtn = el("ufSubmit");
  const submitLabel = submitBtn.innerHTML;

  let category = null;   // set once the database says tickets are on sale
  let quantity = 1;
  let maxTickets = 1;
  let busy = false;

  const naira = (n) => "\u20A6" + Number(n).toLocaleString("en-NG");

  function show(box, text, type) {
    box.textContent = text;
    box.className = "uf-ticket-message" + (type ? " uf-message-" + type : "");
  }

  function apiHeaders() {
    const h = { "Content-Type": "application/json", apikey: cfg.anonKey };
    if (String(cfg.anonKey).startsWith("eyJ")) h.Authorization = "Bearer " + cfg.anonKey;
    return h;
  }

  async function rpc(name, args) {
    const r = await fetch(cfg.url + "/rest/v1/rpc/" + name, {
      method: "POST", headers: apiHeaders(), body: JSON.stringify(args)
    });
    if (!r.ok) throw new Error("rpc " + r.status);
    return r.json();
  }

  function lock(text) {
    show(salesStatus, text, "error");
    minusBtn.disabled = true;
    plusBtn.disabled = true;
    submitBtn.disabled = true;
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
  }

  function renderAttendees() {
    // keep anything already typed when the quantity changes
    const saved = [];
    attendeeBox.querySelectorAll(".uf-attendee-card").forEach((card) => {
      saved.push(Array.from(card.querySelectorAll("input")).map((i) => i.value));
    });
    attendeeBox.innerHTML = "";

    for (let i = 1; i <= quantity; i++) {
      const card = document.createElement("div");
      card.className = "uf-attendee-card";
      card.innerHTML = `
        <h3><i class="fa-solid fa-user"></i> ATTENDEE ${String(i).padStart(2, "0")}</h3>
        <div class="uf-attendee-fields">
          <div class="uf-attendee-field">
            <label for="ufAttendeeName${i}">Attendee Full Name</label>
            <input type="text" id="ufAttendeeName${i}" name="attendee_name_${i}"
              placeholder="Enter attendee's full name" required maxlength="120">
          </div>
          <div class="uf-attendee-field">
            <label for="ufAttendeeEmail${i}">Email Address</label>
            <input type="email" id="ufAttendeeEmail${i}" name="attendee_email_${i}"
              placeholder="attendee@example.com" required maxlength="254">
          </div>
          <div class="uf-attendee-field">
            <label for="ufAttendeePhone${i}">Phone Number (Optional)</label>
            <input type="tel" id="ufAttendeePhone${i}" name="attendee_phone_${i}"
              placeholder="Attendee's phone number" maxlength="30">
          </div>
        </div>`;
      const inputs = card.querySelectorAll("input");
      (saved[i - 1] || []).forEach((v, k) => { if (inputs[k]) inputs[k].value = v; });
      attendeeBox.appendChild(card);
    }
  }

  function updateSummary() {
    const price = category ? category.price : 0;
    qtyDisplay.textContent = quantity;
    summaryQty.textContent = quantity;
    totalDisplay.textContent = category ? naira(quantity * price) : "\u2014";
    minusBtn.disabled = !category || quantity <= 1;
    plusBtn.disabled = !category || quantity >= maxTickets;
  }

  function setQuantity(n) {
    quantity = Math.max(1, Math.min(maxTickets, n));
    renderAttendees();
    updateSummary();
    show(message, "", "");
  }

  minusBtn.addEventListener("click", () => setQuantity(quantity - 1));
  plusBtn.addEventListener("click", () => setQuantity(quantity + 1));

  async function loadAvailability() {
    try {
      const data = await rpc("unfold_get_public_availability", { p_edition_slug: edition });
      if (!data || !data.available || !data.sales_open) {
        lock("Ticket sales have not opened yet. Please check back soon.");
        return;
      }
      // One category today. A selector is added when a second category exists.
      category = (data.categories || []).find((c) => !c.sold_out);
      if (!category) {
        lock("Tickets for this edition are sold out.");
        return;
      }
      maxTickets = Math.max(1, category.max_per_order);
      priceDisplay.textContent = naira(category.price);
      summaryPrice.textContent = naira(category.price);
      salesStatus.textContent = "";
      salesStatus.className = "";
      updateSummary();
    } catch (err) {
      console.error("Availability error:", err);
      lock("We couldn't load ticket information. Please refresh the page.");
    }
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (busy || !category) return;
    show(message, "", "");

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const attendees = [];
    for (let i = 1; i <= quantity; i++) {
      attendees.push({
        full_name: el("ufAttendeeName" + i).value.trim(),
        email: el("ufAttendeeEmail" + i).value.trim(),
        phone: el("ufAttendeePhone" + i).value.trim() || null
      });
    }

    const payload = {
      edition: edition,
      category_id: category.id,          // no price is sent. The server prices the order.
      customer_name: el("ufBuyerName").value.trim(),
      customer_email: el("ufBuyerEmail").value.trim(),
      customer_phone: el("ufBuyerPhone").value.trim(),
      policy_accepted: el("ufAgreement").checked,
      marketing_consent: false,
      attendees: attendees
    };

    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Preparing secure payment\u2026";

    try {
      const r = await fetch(cfg.url + "/functions/v1/unfold-paystack-initialize", {
        method: "POST", headers: apiHeaders(), body: JSON.stringify(payload)
      });
      const data = await r.json().catch(() => null);
      if (!r.ok || !data || !data.authorization_url) {
        throw new Error((data && data.error) || "We couldn't start your payment. Please try again.");
      }
      submitBtn.textContent = "Redirecting to Paystack\u2026";
      window.location.href = data.authorization_url;
    } catch (err) {
      const text = err instanceof TypeError
        ? "Network problem. Please check your connection and try again."
        : err.message;
      show(message, text, "error");
      busy = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitLabel;
    }
  });

  // Coming back with the browser Back button must not leave the button stuck
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && category) {
      busy = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitLabel;
    }
  });

  renderAttendees();
  updateSummary();
  loadAvailability();
})();
