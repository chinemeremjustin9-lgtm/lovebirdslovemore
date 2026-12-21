/* UNFOLD check-in. This page holds no secrets. Every action is checked by the
   database, which decides who is staff. Hiding a button here is never the protection. */
(function () {
  "use strict";

  const cfg = window.UNFOLD_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const KEY = "unfold_checkin_session";
  const EDITION_KEY = "unfold_checkin_edition";

  class AuthError extends Error {}

  // ---------- session ----------
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } };
  const save = (s) => sessionStorage.setItem(KEY, JSON.stringify(s));
  const clear = () => sessionStorage.removeItem(KEY);

  async function authRequest(grant, body, knownEmail) {
    const r = await fetch(cfg.url + "/auth/v1/token?grant_type=" + grant, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
      body: JSON.stringify(body)
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || !d.access_token) {
      throw new AuthError((d && (d.error_description || d.msg || d.message)) || "Sign in failed.");
    }
    save({
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      email: (d.user && d.user.email) || knownEmail || ""
    });
  }

  async function refresh() {
    const s = load();
    if (!s || !s.refresh_token) throw new AuthError("Please sign in again.");
    await authRequest("refresh_token", { refresh_token: s.refresh_token }, s.email);
  }

  async function rpc(name, args, retry) {
    let s = load();
    if (!s) throw new AuthError("Please sign in again.");
    if (s.expires_at - 60 < Date.now() / 1000) { await refresh(); s = load(); }

    const r = await fetch(cfg.url + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.anonKey, Authorization: "Bearer " + s.access_token },
      body: JSON.stringify(args || {})
    });
    if (r.status === 401 && retry !== false) { await refresh(); return rpc(name, args, false); }

    const d = await r.json().catch(() => null);
    if (!r.ok) throw new Error((d && d.message) || "Something went wrong. Please try again.");
    return d;
  }

  // ---------- screens ----------
  function show(which, message, kind) {
    $("login").hidden = which !== "login";
    $("recovery").hidden = which !== "recovery";
    $("app").hidden = which !== "app";
    if (which !== "app") stopCamera();
    if (which === "login") setMsg($("login-msg"), message, kind);
  }

  function setMsg(box, text, kind) {
    box.textContent = text || "";
    box.className = "msg" + (kind === "ok" ? " ok" : "");
    box.hidden = !text;
  }

  function fail(error) {
    if (error instanceof AuthError) {
      clear();
      show("login", "Your session has ended. Please sign in again.");
      return true;
    }
    return false;
  }

  // ---------- sign in ----------
  $("login-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const btn = $("login-btn");
    const email = $("email").value.trim();
    btn.disabled = true;
    btn.textContent = "Signing in...";
    try {
      await authRequest("password", { email: email, password: $("password").value }, email);
      await start();
      $("password").value = "";
    } catch (err) {
      clear();
      show("login", err instanceof AuthError
        ? err.message
        : "We couldn't sign you in. Please check your connection and try again.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Sign in";
    }
  });

  $("signout").addEventListener("click", function () { clear(); show("login", ""); });

  // ---------- password reset ----------
  let recoveryToken = null;

  function readHash() {
    const raw = location.hash.replace(/^#/, "");
    return raw.indexOf("=") === -1 ? null : new URLSearchParams(raw);
  }

  function handleHash() {
    const h = readHash();
    if (!h) return false;
    if (h.get("type") === "recovery" && h.get("access_token")) {
      recoveryToken = h.get("access_token");
      history.replaceState(null, "", location.pathname + location.search);
      show("recovery");
      return true;
    }
    if (h.get("error")) {
      history.replaceState(null, "", location.pathname + location.search);
      show("login", "That reset link has expired or is not valid. Request a new one.");
      return true;
    }
    return false;
  }

  $("forgot").addEventListener("click", async function () {
    const email = $("email").value.trim();
    if (!email) { show("login", "Enter your email address first, then tap \"Forgot your password?\"."); return; }
    try {
      const r = await fetch(cfg.url + "/auth/v1/recover?redirect_to=" +
        encodeURIComponent(location.origin + location.pathname), {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
        body: JSON.stringify({ email: email })
      });
      show("login", r.ok
        ? "If that email has an account, a reset link is on its way. Check your inbox and spam folder."
        : "We couldn't send the reset email. Please try again later.", r.ok ? "ok" : "");
    } catch (e) {
      show("login", "We couldn't reach our servers. Please check your connection.");
    }
  });

  $("recovery-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const box = $("recovery-msg");
    const a = $("pw1").value;
    if (a.length < 10) { setMsg(box, "Please use at least 10 characters."); return; }
    if (a !== $("pw2").value) { setMsg(box, "The two passwords do not match."); return; }
    try {
      const r = await fetch(cfg.url + "/auth/v1/user", {
        method: "PUT",
        headers: { "Content-Type": "application/json", apikey: cfg.anonKey, Authorization: "Bearer " + recoveryToken },
        body: JSON.stringify({ password: a })
      });
      if (!r.ok) { setMsg(box, "We couldn't change your password. Request a new link."); return; }
      recoveryToken = null;
      $("pw1").value = ""; $("pw2").value = "";
      show("login", "Your password has been changed. Please sign in.", "ok");
    } catch (err) {
      setMsg(box, "We couldn't reach our servers. Please check your connection.");
    }
  });

  // ---------- editions and numbers ----------
  let edition = null;
  let statsTimer = null;

  async function loadEditions() {
    const list = await rpc("unfold_staff_list_editions");
    const select = $("edition");
    select.replaceChildren();
    list.forEach(function (e) {
      const o = document.createElement("option");
      o.value = e.slug;
      o.textContent = e.name + (e.is_test ? " (TEST)" : "");
      select.appendChild(o);
    });
    if (!list.length) throw new Error("No editions available.");
    const remembered = sessionStorage.getItem(EDITION_KEY);
    const first = list.find((e) => !e.is_test) || list[0];
    edition = list.some((e) => e.slug === remembered) ? remembered : first.slug;
    select.value = edition;
  }

  $("edition").addEventListener("change", function () {
    edition = $("edition").value;
    sessionStorage.setItem(EDITION_KEY, edition);
    $("results").replaceChildren();
    refreshStats();
  });

  async function refreshStats() {
    try {
      const s = await rpc("unfold_checkin_stats", { p_edition_slug: edition });
      $("s-sold").textContent = s.sold;
      $("s-in").textContent = s.checked_in;
      $("s-yet").textContent = s.yet_to_arrive;
      $("s-left").textContent = s.remaining;
    } catch (e) { fail(e); }
  }

  async function start() {
    try {
      await loadEditions();
    } catch (e) {
      clear();
      show("login", e instanceof AuthError ? e.message
        : e.message === "Not authorised" ? "This account does not have check-in access."
        : "We couldn't load the check-in page. Please try again.");
      return;
    }
    show("app");
    refreshStats();
    clearInterval(statsTimer);
    statsTimer = setInterval(refreshStats, 20000);
  }

  // ---------- result screen ----------
  const RESULTS = {
    checked_in:         { cls: "ok",   title: "CHECKED IN" },
    already_checked_in: { cls: "warn", title: "ALREADY CHECKED IN" },
    invalid:            { cls: "bad",  title: "TICKET NOT VALID" },
    not_found:          { cls: "bad",  title: "TICKET NOT FOUND" },
    wrong_edition:      { cls: "bad",  title: "WRONG EDITION" },
    test_ticket:        { cls: "bad",  title: "TEST TICKET - NOT VALID" },
    not_unfold:         { cls: "bad",  title: "NOT AN UNFOLD TICKET" },
    error:              { cls: "bad",  title: "NOT CHECKED IN" }
  };

  const timeFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true
  });

  let paused = false;
  let afterClose = null;

  function showResult(r) {
    const def = RESULTS[r.result] || RESULTS.error;
    const box = $("overlay");
    box.className = "overlay " + def.cls;
    $("o-title").textContent = def.title;
    $("o-who").textContent = r.attendee_name || r.ticket_number || "";

    let sub = "";
    if (r.result === "checked_in") sub = (r.ticket_number || "") + (r.category ? " \u00B7 " + r.category : "");
    else if (r.result === "already_checked_in") sub = (r.ticket_number || "") + " \u00B7 first checked in at " + timeFmt.format(new Date(r.checked_in_at));
    else if (r.result === "wrong_edition") sub = "This ticket is for: " + (r.ticket_edition || "another edition");
    else if (r.result === "not_found") sub = "No ticket matches this code.";
    else if (r.result === "invalid") sub = (r.ticket_number || "") + " \u00B7 cancelled or refunded";
    else if (r.result === "not_unfold") sub = "This QR code is not an UNFOLD ticket.";
    else if (r.result === "error") sub = r.message || "Please try again.";
    else sub = r.ticket_number || "";
    $("o-sub").textContent = sub;

    box.hidden = false;
    paused = true;
    if (navigator.vibrate) navigator.vibrate(def.cls === "ok" ? 120 : [200, 100, 200]);
    $("o-next").focus();
  }

  $("o-next").addEventListener("click", function () {
    $("overlay").hidden = true;
    paused = false;
    if (afterClose) { const f = afterClose; afterClose = null; f(); }
  });

  async function submit(args, method) {
    try {
      const r = await rpc("unfold_checkin_ticket", {
        p_edition_slug: edition,
        p_token: args.token || null,
        p_ticket_number: args.number || null,
        p_method: method
      });
      afterClose = method === "manual" ? runSearch : null;
      showResult(r);
      refreshStats();
    } catch (err) {
      if (fail(err)) return;
      showResult({
        result: "error",
        message: err.message === "Not authorised"
          ? "You do not have check-in access."
          : "Could not reach the server. The ticket was NOT checked in. Try again."
      });
    }
  }

  // ---------- scanner ----------
  const video = $("video");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let stream = null, scanning = false, detector = null, lastValue = "", lastAt = 0;

  function note(text) { $("scan-note").textContent = text || ""; }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      note("This browser can't open the camera here. Use the Manual tab.");
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } }, audio: false
      });
      video.srcObject = stream;
      await video.play();
      if ("BarcodeDetector" in window) {
        try { detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { detector = null; }
      }
      scanning = true;
      $("viewer").classList.add("on");
      $("cam-btn").textContent = "Stop camera";
      note("Point the camera at the QR code.");
      tick();
    } catch (e) {
      note("Couldn't open the camera. Allow camera access in your browser settings, or use the Manual tab.");
    }
  }

  function stopCamera() {
    scanning = false;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    video.srcObject = null;
    $("viewer").classList.remove("on");
    $("cam-btn").textContent = "Start camera";
  }

  async function tick() {
    if (!scanning) return;
    if (!paused && video.readyState >= 2 && video.videoWidth) {
      let value = null;
      try {
        if (detector) {
          const codes = await detector.detect(video);
          if (codes.length) value = codes[0].rawValue;
        } else if (window.jsQR) {
          const scale = Math.min(1, 640 / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = window.jsQR(img.data, img.width, img.height);
          if (code) value = code.data;
        }
      } catch (e) { /* keep scanning */ }
      if (value) onScan(String(value).trim().toLowerCase());
    }
    setTimeout(tick, 200);
  }

  function onScan(value) {
    if (value === lastValue && Date.now() - lastAt < 4000) return;
    lastValue = value;
    lastAt = Date.now();
    if (!/^[a-f0-9]{64}$/.test(value)) { showResult({ result: "not_unfold" }); return; }
    submit({ token: value }, "qr");
  }

  $("cam-btn").addEventListener("click", function () { scanning ? stopCamera() : startCamera(); });

  // ---------- tabs ----------
  function tab(which) {
    $("tab-scan").classList.toggle("on", which === "scan");
    $("tab-manual").classList.toggle("on", which === "manual");
    $("pane-scan").hidden = which !== "scan";
    $("pane-manual").hidden = which !== "manual";
    if (which !== "scan") stopCamera();
  }
  $("tab-scan").addEventListener("click", () => tab("scan"));
  $("tab-manual").addEventListener("click", () => tab("manual"));

  // ---------- manual search ----------
  let lastQuery = "";

  async function runSearch() {
    const box = $("results");
    if (lastQuery.length < 3) { box.replaceChildren(); return; }
    try {
      const rows = await rpc("unfold_search_tickets", { p_edition_slug: edition, p_query: lastQuery });
      box.replaceChildren();
      if (!rows.length) {
        const p = document.createElement("p");
        p.className = "note";
        p.textContent = "No matching tickets.";
        box.appendChild(p);
        return;
      }
      rows.forEach(function (row) {
        const item = document.createElement("div");
        item.className = "found";

        const left = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = row.attendee_name;
        const sm = document.createElement("small");
        sm.textContent = row.ticket_number;
        left.appendChild(name);
        left.appendChild(sm);
        item.appendChild(left);

        if (row.status === "valid") {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "btn";
          b.textContent = "Check in";
          b.addEventListener("click", function () { b.disabled = true; submit({ number: row.ticket_number }, "manual"); });
          item.appendChild(b);
        } else {
          const p = document.createElement("span");
          p.className = "pill";
          p.textContent = row.status === "checked_in" && row.checked_in_at
            ? "In at " + timeFmt.format(new Date(row.checked_in_at))
            : String(row.status).replace(/_/g, " ");
          item.appendChild(p);
        }
        box.appendChild(item);
      });
    } catch (err) {
      if (!fail(err)) {
        box.textContent = "Search failed. Check your connection and try again.";
      }
    }
  }

  $("search-form").addEventListener("submit", function (e) {
    e.preventDefault();
    lastQuery = $("query").value.trim();
    runSearch();
  });

  // ---------- start ----------
  (async function init() {
    if (handleHash()) return;
    if (!load()) { show("login", ""); return; }
    try { await start(); } catch (e) { clear(); show("login", ""); }
  })();
})();
