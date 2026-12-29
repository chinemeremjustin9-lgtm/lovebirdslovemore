// Security codes and withdrawal PIN on the partner dashboard.
(function () {

    const $ = function (id) { return document.getElementById(id); };

    async function sendCode(purpose, button, message) {
        button.disabled = true;
        message.textContent = "Sending code...";
        try {
            const { data, error } = await partnerDashboardClient.functions.invoke(
                "partner-security-code", { body: { purpose: purpose } });
            if (error) throw error;
            message.textContent = data.message;
        } catch (error) {
            console.error(error);
            message.textContent = "We couldn't send the code. Please try again.";
        }
        setTimeout(function () { button.disabled = false; }, 60000);
    }

    async function loadStatus() {
        const { data, error } = await partnerDashboardClient.rpc("partner_security_status");
        if (error || !data) return;
        const rows = [
            ["Phone", data.phone],
            ["Bank", data.bank_name],
            ["Account name", data.account_name],
            ["Account number", "****** " + data.account_ending],
            ["Email", data.email]
        ];
        $("pd-details-current").replaceChildren.apply($("pd-details-current"), rows.map(function (row) {
            const line = document.createElement("span");
            const label = document.createElement("small");
            const value = document.createElement("strong");
            label.textContent = row[0];
            value.textContent = row[1] || "Not set";
            line.append(label, value);
            return line;
        }));
        $("pd-current-pin-box").hidden = !data.has_pin;
        $("pd-pin-status").textContent = data.locked
            ? "Your PIN is locked. Please contact us."
            : data.has_pin ? "Your withdrawal PIN is set."
            : "Set a PIN before your first withdrawal.";
    }

    $("pd-withdrawal-send-code").addEventListener("click", function () {
        sendCode("withdraw", this, $("pd-withdrawal-message"));
    });

    $("pd-pin-send-code").addEventListener("click", function () {
        sendCode("set_pin", this, $("pd-pin-message"));
    });

    $("pd-pin-form").addEventListener("submit", async function (event) {
        event.preventDefault();
        const message = $("pd-pin-message");

        if ($("pd-new-pin").value !== $("pd-confirm-pin").value) {
            message.textContent = "The two new PINs do not match.";
            return;
        }

        const { data, error } = await partnerDashboardClient.rpc("partner_set_pin", {
            p_code: $("pd-pin-code").value,
            p_pin: $("pd-new-pin").value,
            p_current_pin: $("pd-current-pin").value || null
        });

        message.textContent = error ? "Unable to save your PIN. Please try again." : data.message;

        if (!error && data.success) {
            event.target.reset();
        }
        loadStatus();
    });

    $("pd-details-send-code").addEventListener("click", function () {
        sendCode("change_details", this, $("pd-details-message"));
    });

    $("pd-details-form").addEventListener("submit", async function (event) {
        event.preventDefault();
        const message = $("pd-details-message");
        message.textContent = "Saving...";

        const { data, error } = await partnerDashboardClient.functions.invoke("partner-security-code", {
            body: {
                action: "save_details",
                details: {
                    p_code: $("pd-details-code").value,
                    p_pin: $("pd-details-pin").value,
                    p_phone: $("pd-phone").value,
                    p_bank_name: $("pd-bank").value,
                    p_account_name: $("pd-account-name").value,
                    p_account_number: $("pd-account-number").value
                }
            }
        });

        message.textContent = error ? "Unable to save. Please try again." : data.message;

        if (!error && data.success) {
            event.target.reset();
            loadStatus();
        }
    });

    $("pd-email-form").addEventListener("submit", async function (event) {
        event.preventDefault();
        const message = $("pd-email-message");

        const { error } = await partnerDashboardClient.auth.updateUser(
            { email: $("pd-new-email").value.trim() },
            { emailRedirectTo: new URL("partner-login.html", window.location.href).href }
        );

        message.textContent = error
            ? error.message
            : "Check both your old and new inboxes and confirm the change.";
    });

    loadStatus();

})();


// Sign-in activity, sign out everywhere, and reporting
(function () {
    const settings = document.getElementById("settings");
    if (!settings) return;

    const card = document.createElement("div");
    card.className = "pd-withdrawal-card";
    const title = document.createElement("h3");
    title.textContent = "Sign-In Activity";
    const list = document.createElement("div");
    const message = document.createElement("p");
    message.setAttribute("role", "status");

    function button(label, action) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.style.cssText = "width:100%;border:0;border-radius:10px;padding:14px;margin-top:12px;background:#0b1730;color:#fff;font:inherit";
        b.addEventListener("click", action);
        return b;
    }

    card.append(title, list,
        button("Sign Out All Devices", async function () {
            if (!confirm("Sign out on every device, including this one?")) return;
            const { error } = await partnerDashboardClient.auth.signOut({ scope: "global" });
            if (error) {
                message.textContent = "We couldn't do that. Please try again.";
                return;
            }
            window.location.href = "partner-login.html";
        }),
        button("This Wasn't Me - Report It", async function () {
            const { error } = await partnerDashboardClient.rpc("partner_report_access");
            message.textContent = error
                ? "We couldn't send the report. Please contact us."
                : "Reported. Now sign out all devices and change your password.";
        }),
        message);
    settings.append(card);

    partnerDashboardClient.rpc("partner_get_sessions").then(function (result) {
        (result.data || []).forEach(function (s) {
            const ua = s.device || "";
            const kind = /iPhone|iPad/.test(ua) ? "iPhone or iPad" : /Android/.test(ua) ? "Android phone"
                : /Windows/.test(ua) ? "Windows computer" : /Mac/.test(ua) ? "Mac" : "Unknown device";
            const line = document.createElement("p");
            line.textContent = kind + " \u00B7 " + new Date(s.started).toLocaleString("en-NG");
            list.append(line);
        });
    });
})();


// New-device alert: email, plus a warning on the partner's other devices
(async function () {
    const { data: auth } = await partnerDashboardClient.auth.getSession();
    if (!auth.session || !window.crypto.randomUUID) return;

    let id = localStorage.getItem("lbDeviceId");
    if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem("lbDeviceId", id);
    }

    const ua = navigator.userAgent;
    const kind = /iPhone|iPad/.test(ua) ? "iPhone or iPad" : /Android/.test(ua) ? "Android phone"
        : /Windows/.test(ua) ? "Windows computer" : /Mac/.test(ua) ? "Mac" : "Unknown device";

    const { data } = await partnerDashboardClient.functions.invoke("partner-security-code", {
        body: { action: "device_check", deviceId: id, device: kind }
    });
    if (!data || !data.others || !data.others.length) return;

    const banner = document.createElement("div");
    banner.setAttribute("role", "alert");
    banner.style.cssText = "margin:16px;padding:16px;border-radius:12px;background:#fff4e0;border:1px solid #e0a94a;color:#5a3d07";
    const text = document.createElement("p");
    text.textContent = "A new device signed in: " + data.others[0].device + ", " +
        new Date(data.others[0].at).toLocaleString("en-NG") + ". Was this you? If not, report it under Settings.";
    const link = document.createElement("a");
    link.href = "#settings";
    link.textContent = "Go to Settings";
    banner.append(text, link);
    const settings = document.getElementById("settings");
    settings.parentNode.prepend(banner);
})();
