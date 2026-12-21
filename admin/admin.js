// LOVEBIRDSLOVEMORE ADMIN DASHBOARD
//
// Security notes:
//  - This page contains NO secret keys. Only the public (publishable) key.
//  - Every action calls a database function that checks you are a signed-in admin.
//    Hiding a button here is never the protection. The database decides.
//  - The sign-in session is kept in sessionStorage, so it ends when the browser closes.
//  - Customer text is always inserted as plain text (never as HTML).

(function() {
"use strict";

// ---------------------------------------------------------
// SETTINGS (the only lines you need to edit)
// ---------------------------------------------------------

// Your Supabase project URL
const SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_). Safe in website code.
// NEVER paste your secret or service_role key here.
const SUPABASE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

const PAGE_SIZE = 20;


// ---------------------------------------------------------
// SMALL HELPERS
// ---------------------------------------------------------

function $(id) {
    return document.getElementById(id);
}

// Builds an element safely. Text is always added as plain text.
function el(tag, props, children) {

    const node = document.createElement(tag);

    Object.keys(props || {}).forEach(function(key) {

        const value = props[key];

        if (value === null || value === undefined || value === false) return;

        if (key === "class") {
            node.className = value;
        } else if (key === "text") {
            node.textContent = value;
        } else if (key.indexOf("on") === 0) {
            node.addEventListener(key.slice(2).toLowerCase(), value);
        } else {
            node.setAttribute(key, value === true ? "" : value);
        }

    });

    (children || []).forEach(function(child) {

        if (child === null || child === undefined || child === false) return;

        node.appendChild(
            typeof child === "string" ? document.createTextNode(child) : child
        );

    });

    return node;

}
function actionButton(label, handler, cssClass = "adm-btn-light") {

    return el("button", {
        type: "button",
        class: "adm-btn " + cssClass,
        text: label,
        onClick: handler
    });

}

function prettyStatus(status) {

    const labels = {
        pending: "Pending",
        claimed: "Claimed",
        revoked: "Revoked"
    };

    return labels[status] || status;

}
function money(amount) {
    return "\u20A6" + Number(amount || 0).toLocaleString("en-NG");
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Lagos",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
});

// "Sun, 29 Nov 2026, 8:00 AM - 8:30 AM" (always Nigerian time)
function formatWhen(startIso, endIso) {

    const start = new Date(startIso);
    const end = new Date(endIso);

    return dateFormat.format(start) + ", " +
        timeFormat.format(start) + " \u2013 " + timeFormat.format(end);

}

function formatStamp(iso) {

    const date = new Date(iso);

    return dateFormat.format(date) + ", " + timeFormat.format(date);

}

function toast(message, isError) {

    const box = $("toast");

    box.textContent = message;
    box.className = "adm-toast" + (isError ? " error" : "");
    box.hidden = false;

    clearTimeout(toast.timer);

    toast.timer = setTimeout(function() {
        box.hidden = true;
    }, 4500);

}


// ---------------------------------------------------------
// SIGN IN SESSION
// ---------------------------------------------------------

const SESSION_KEY = "lbm_admin_session";

function loadSession() {
    try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch (error) {
        return null;
    }
}

function saveSession(session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
}

class AuthError extends Error {}

async function authRequest(grantType, body, knownEmail) {

    const response = await fetch(
        SUPABASE_URL + "/auth/v1/token?grant_type=" + grantType,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_KEY
            },
            body: JSON.stringify(body)
        }
    );

    const data = await response.json().catch(function() {
        return null;
    });

    if (!response.ok || !data || !data.access_token) {
        throw new AuthError(
            (data && (data.error_description || data.msg || data.message)) ||
            "Sign in failed."
        );
    }

    saveSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at ||
            (Math.floor(Date.now() / 1000) + (data.expires_in || 3600)),
        email: (data.user && data.user.email) || knownEmail || ""
    });

}

async function refreshSession() {

    const session = loadSession();

    if (!session || !session.refresh_token) throw new AuthError("Please sign in again.");

    await authRequest(
        "refresh_token",
        { refresh_token: session.refresh_token },
        session.email
    );

}

// Calls a database function as the signed-in admin
async function rpc(name, args, retry) {

    let session = loadSession();

    if (!session) throw new AuthError("Please sign in again.");

    // Renew the session a minute before it expires
    if (session.expires_at - 60 < Date.now() / 1000) {
        await refreshSession();
        session = loadSession();
    }

    const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY,
            "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify(args || {})
    });

    if (response.status === 401 && retry !== false) {
        await refreshSession();
        return rpc(name, args, false);
    }

    const data = await response.json().catch(function() {
        return null;
    });

    if (!response.ok) {
        throw new Error((data && data.message) || "Something went wrong. Please try again.");
    }

    // =====================================================
// REFERRAL PARTNER STATUS NOTIFICATIONS
// =====================================================

if (name === "admin_review_referral_partner") {
    
    const notificationEvents = {
    approve: "application_approved",
    reject: "application_rejected",
    suspend: "account_suspended",
    reactivate: "account_reactivated"
};
    
    const event = notificationEvents[args.p_action];
    
    if (event) {
        
        try {
            
            const notificationResponse = await fetch(
                SUPABASE_URL +
                "/functions/v1/referral-partner-notifications",
                {
                    method: "POST",
                    
                    headers: {
                        "Content-Type": "application/json",
                        "apikey": SUPABASE_KEY,
                        "Authorization": "Bearer " + session.access_token
                    },
                    
                    body: JSON.stringify({
                        event: event,
                        partner_id: args.p_partner_id
                    })
                }
            );
            
            if (!notificationResponse.ok) {
                
                const notificationError =
                    await notificationResponse.text();
                
                console.error(
                    "Referral notification failed:",
                    notificationError
                );
                setTimeout(function() {
    toast("Status saved, but the email failed: " + notificationError, true);
}, 1500);
                
            }
            
        } catch (notificationError) {
            
            console.error(
                "Referral notification error:",
                notificationError
                
            );
            setTimeout(function() {
    toast("Status saved, but the email could not be sent.", true);
}, 1500);
        }
        
    }
    
}

return data;

}

// Shows the right screen when a call fails
function handleError(error) {

    if (error instanceof AuthError) {
        clearSession();
        showLogin("Your session has ended. Please sign in again.");
        return;
    }

    toast(error.message || "Something went wrong.", true);

}


// ---------------------------------------------------------
// SCREENS
// ---------------------------------------------------------

function showLogin(message, kind) {

    $("app").hidden = true;
    $("recovery-screen").hidden = true;
    $("login-screen").hidden = false;

    const errorBox = $("login-error");

    errorBox.className = kind === "ok" ? "adm-form-ok" : "adm-form-error";
    errorBox.hidden = !message;
    errorBox.textContent = message || "";

}

function showApp() {

    $("login-screen").hidden = true;
    $("recovery-screen").hidden = true;
    $("app").hidden = false;

    const session = loadSession();

    $("user-email").textContent = session ? session.email : "";

}

async function verifyAdmin() {

    try {
        await rpc("admin_get_dashboard_overview");
    } catch (error) {

        if (error instanceof AuthError) throw error;

        throw new AuthError("This account does not have admin access.");

    }

}


// ---------------------------------------------------------
// POP-UP (confirmations and reasons)
// ---------------------------------------------------------

function openModal(options) {

    const modal = $("modal");
    const fields = $("modal-fields");
    const errorBox = $("modal-error");
    const confirmButton = $("modal-confirm");

    $("modal-title").textContent = options.title;
    $("modal-message").textContent = options.message || "";

    fields.replaceChildren();
    errorBox.hidden = true;

    confirmButton.textContent = options.confirmText || "Confirm";
    confirmButton.disabled = false;

    let reasonBox = null;

    if (options.reasonLabel) {

        reasonBox = el("textarea", { id: "modal-reason", maxlength: "500" });

        fields.appendChild(el("label", { for: "modal-reason", text: options.reasonLabel }));
        fields.appendChild(reasonBox);

    }

    function close() {
        modal.hidden = true;
        confirmButton.onclick = null;
        $("modal-cancel").onclick = null;
    }

    $("modal-cancel").onclick = close;

    confirmButton.onclick = async function() {

        const reason = reasonBox ? reasonBox.value.trim() : "";

        if (reasonBox && reason.length < 3) {
            errorBox.textContent = "Please enter a reason.";
            errorBox.hidden = false;
            return;
        }

        confirmButton.disabled = true;
        confirmButton.textContent = "Please wait...";
        errorBox.hidden = true;

        try {

            await options.onConfirm(reason);

            close();

            if (options.onDone) options.onDone();

        } catch (error) {

            if (error instanceof AuthError) {
                close();
                handleError(error);
                return;
            }

            errorBox.textContent = error.message;
            errorBox.hidden = false;
            confirmButton.disabled = false;
            confirmButton.textContent = options.confirmText || "Confirm";

        }

    };

    modal.hidden = false;

}


// ---------------------------------------------------------
// OVERVIEW
// ---------------------------------------------------------

function statCard(label, value) {

    return el("div", { class: "adm-stat" }, [
        el("span", { text: label }),
        el("strong", { text: String(value) })
    ]);

}

async function renderOverview() {

    const view = $("view");

    view.replaceChildren(
        el("h1", { class: "adm-page-title", text: "Overview" }),
        el("p", { class: "adm-page-sub", text: "A snapshot of your business." }),
        el("p", { class: "adm-muted", text: "Loading..." })
    );

    let data;

    try {
        data = await rpc("admin_get_dashboard_overview");
    } catch (error) {
        handleError(error);
        return;
    }

    const bookings = data.bookings || {};
    const orders = data.orders || {};
    const revenue = data.revenue || {};
    const refunds = data.refunds || {};
    const payments = data.payments || {};

    view.replaceChildren(

        el("h1", { class: "adm-page-title", text: "Overview" }),
        el("p", { class: "adm-page-sub", text: "A snapshot of your business." }),

        el("h2", { class: "adm-section-title", text: "Bookings" }),
        el("div", { class: "adm-grid" }, [
            statCard("Pending", bookings.pending || 0),
            statCard("Confirmed", bookings.confirmed || 0),
            statCard("Completed", bookings.completed || 0),
            statCard("Cancelled", bookings.cancelled || 0)
        ]),

        el("h2", { class: "adm-section-title", text: "Money" }),
        el("div", { class: "adm-grid" }, [
            statCard("Net revenue", money(revenue.net_revenue)),
            statCard("Gross payments", money(revenue.gross_payments)),
            statCard("Refunded", money(revenue.total_refunded)),
            statCard("Paid orders", orders.paid || 0)
        ]),

        el("h2", { class: "adm-section-title", text: "Needs attention" }),
        el("div", { class: "adm-grid" }, [
            statCard("Refunds to review", refunds.pending_review || 0),
            statCard("Refunds processing", refunds.processing || 0),
            statCard("Payments pending", payments.pending || 0),
            statCard("Payments failed", payments.failed || 0)
        ]),

        el("p", { class: "adm-muted" }, [
            "Revenue counts only payments processed through Paystack. ",
            "Surprise Delivery payments are handled by the partner and are not included."
        ])

    );

}


// ---------------------------------------------------------
// BOOKINGS
// ---------------------------------------------------------

const bookingState = {
    status: "pending",
    search: "",
    offset: 0,
    showUnpaid: false
};

let paymentMap = { loadedAt: 0, map: {} };

// Which orders are paid (so we never confirm an unpaid hold)
async function loadPaymentMap() {

    if (Date.now() - paymentMap.loadedAt < 30000) return paymentMap.map;

    const result = await rpc("admin_get_customer_orders", {
        p_status: null,
        p_limit: 200,
        p_offset: 0
    });

    const map = {};

    (result.orders || []).forEach(function(order) {
        map[order.id] = order.payment_status;
    });

    paymentMap = { loadedAt: Date.now(), map: map };

    return map;

}

function statusBadge(status) {

    const kind = {
        pending: "warn",
        confirmed: "info",
        completed: "ok",
        cancelled: "bad",
        declined: "bad",
        expired: "bad"
    }[status] || "";

    return el("span", { class: "adm-badge adm-badge-" + kind, text: status });

}

function paymentBadge(paymentStatus) {

    if (paymentStatus === "successful") {
        return el("span", { class: "adm-badge adm-badge-ok", text: "Paid" });
    }

    if (paymentStatus === "awaiting_payment") {
        return el("span", { class: "adm-badge adm-badge-warn", text: "Awaiting payment" });
    }

    if (!paymentStatus) {
        return el("span", { class: "adm-badge adm-badge-warn", text: "Payment unknown" });
    }

    return el("span", { class: "adm-badge adm-badge-info", text: paymentStatus.replace("_", " ") });

}

const ZOOM_PATTERN = /^https:\/\/([a-z0-9-]+\.)*zoom\.us\/\S+$/i;

function kv(label, value) {

    if (value === null || value === undefined || String(value).trim() === "") return null;

    return el("div", { class: "adm-kv" }, [
        el("dt", { text: label }),
        el("dd", { text: String(value) })
    ]);

}

// The expandable details of one booking
async function fillDetails(panel, booking, isPaid, reload) {

    panel.replaceChildren(el("p", { class: "adm-muted", text: "Loading details..." }));

    let details;

    try {
        details = await rpc("admin_get_booking_details", { p_booking_id: booking.id });
    } catch (error) {
        panel.replaceChildren();
        handleError(error);
        return;
    }

    const rows = [
        kv("Booked on", formatStamp(details.created_at)),
        kv("Duration", details.duration_minutes ? details.duration_minutes + " minutes" : ""),
        kv("Confirmed", details.confirmed_at ? formatStamp(details.confirmed_at) : ""),
        kv("Completed", details.completed_at ? formatStamp(details.completed_at) : ""),
        kv("Cancelled", details.cancelled_at ? formatStamp(details.cancelled_at) : ""),
        kv("Cancellation reason", details.cancellation_reason),
        kv("Declined", details.declined_at ? formatStamp(details.declined_at) : ""),
        kv("Decline reason", details.decline_reason),
        kv("Language", details.preferred_language),
        kv("Customer's details and message", details.special_instructions),
        kv("Music preferences", details.music_preferences),
        kv("Music instructions", details.music_instructions)
    ];

    const children = [el("dl", {}, rows)];

    // Zoom link (Emotional Support only, paid, still active)
    const canHaveLink =
        details.service_category === "emotional_support" &&
        isPaid &&
        (details.status === "pending" || details.status === "confirmed");

    if (details.service_category === "emotional_support") {

        const zoomBox = el("div", { class: "adm-zoom" }, [
            el("h4", { text: "Zoom meeting link" })
        ]);

        if (details.meeting_link && ZOOM_PATTERN.test(details.meeting_link)) {
            zoomBox.appendChild(el("p", { class: "adm-line" }, [
                el("a", {
                    href: details.meeting_link,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    text: "Open current link"
                })
            ]));
        } else {
            zoomBox.appendChild(el("p", { class: "adm-line", text: "No link added yet." }));
        }

        if (canHaveLink) {

            const input = el("input", {
                type: "url",
                id: "zoom-" + booking.id,
                placeholder: "https://zoom.us/j/...",
                value: details.meeting_link || ""
            });

            const saveButton = el("button", {
                type: "button",
                class: "adm-btn adm-btn-navy",
                text: "Save link",
                onClick: async function() {

                    const link = input.value.trim();

                    if (!ZOOM_PATTERN.test(link)) {
                        toast("Please enter a valid Zoom link (https://...zoom.us/...).", true);
                        return;
                    }

                    saveButton.disabled = true;

                    try {

                        await rpc("admin_set_meeting_link", {
                            p_booking_id: booking.id,
                            p_meeting_link: link
                        });

                        toast("Zoom link saved.");
                        reload();

                    } catch (error) {
                        saveButton.disabled = false;
                        handleError(error);
                    }

                }
            });

            zoomBox.appendChild(el("label", { for: "zoom-" + booking.id, text: "Paste the Zoom link" }));
            zoomBox.appendChild(input);
            zoomBox.appendChild(saveButton);

        } else {
            zoomBox.appendChild(el("p", {
                class: "adm-muted",
                text: "A link can only be added to a paid, pending or confirmed booking."
            }));
        }

        children.push(zoomBox);

    }

    panel.replaceChildren.apply(panel, children);

}

// One booking card
function bookingCard(booking, paymentStatus, reload) {

    const isPaid = paymentStatus === "successful";

    const label = booking.service_name + " for " + booking.customer_name;
    const when = formatWhen(booking.start_at, booking.end_at);

    const badges = [statusBadge(booking.status), paymentBadge(paymentStatus)];

    if (booking.service_category === "emotional_support" && isPaid &&
        (booking.status === "pending" || booking.status === "confirmed")) {

        badges.push(el("span", {
            class: "adm-badge " + (booking.meeting_link ? "adm-badge-ok" : "adm-badge-warn"),
            text: booking.meeting_link ? "Zoom link added" : "Zoom link needed"
        }));

    }

    const details = el("div", { class: "adm-details", hidden: true });

    const actions = el("div", { class: "adm-card-actions" });

    function action(text, cssClass, handler) {
        actions.appendChild(el("button", {
            type: "button",
            class: "adm-btn " + cssClass,
            text: text,
            onClick: handler
        }));
    }

    action("View details", "adm-btn-light", function() {

        details.hidden = !details.hidden;

        if (!details.hidden) fillDetails(details, booking, isPaid, reload);

    });

    // Actions are only offered for PAID bookings
    if (isPaid && booking.status === "pending") {

        action("Confirm", "adm-btn-gold", function() {
            openModal({
                title: "Confirm this booking?",
                message: label + " on " + when + ".",
                confirmText: "Confirm booking",
                onConfirm: function() {
                    return rpc("admin_confirm_service_booking", { p_booking_id: booking.id });
                },
                onDone: function() { toast("Booking confirmed."); reload(); }
            });
        });

        action("Decline", "adm-btn-warn", function() {
            openModal({
                title: "Decline this booking?",
                message: label + ". If the customer has paid, they will need a refund.",
                reasonLabel: "Reason (the customer may be told this)",
                confirmText: "Decline booking",
                onConfirm: function(reason) {
                    return rpc("admin_decline_service_booking", {
                        p_booking_id: booking.id,
                        p_decline_reason: reason
                    });
                },
                onDone: function() { toast("Booking declined."); reload(); }
            });
        });

    }

    if (isPaid && booking.status === "confirmed") {

        action("Mark completed", "adm-btn-gold", function() {
            openModal({
                title: "Mark as completed?",
                message: label + " on " + when + ".",
                confirmText: "Mark completed",
                onConfirm: function() {
                    return rpc("admin_complete_service_booking", { p_booking_id: booking.id });
                },
                onDone: function() { toast("Booking completed."); reload(); }
            });
        });

    }

    if (isPaid && (booking.status === "pending" || booking.status === "confirmed")) {

        action("Cancel", "adm-btn-warn", function() {
            openModal({
                title: "Cancel this booking?",
                message: label + ". If the customer has paid, they will need a refund.",
                reasonLabel: "Reason for cancelling",
                confirmText: "Cancel booking",
                onConfirm: function(reason) {
                    return rpc("admin_cancel_service_booking", {
                        p_booking_id: booking.id,
                        p_cancellation_reason: reason
                    });
                },
                onDone: function() { toast("Booking cancelled."); reload(); }
            });
        });

    }

    return el("article", { class: "adm-card" }, [

        el("div", { class: "adm-card-head" }, [
            el("span", { class: "adm-ref", text: booking.reference_number }),
            el("span", { class: "adm-muted", text: booking.service_category === "emotional_support" ? "Emotional Support" : "Love Experience" })
        ]),

        el("div", { class: "adm-card-body" }, [
            el("h3", { text: booking.service_name }),
            el("p", { class: "adm-line", text: when }),
            el("p", { class: "adm-line", text: booking.customer_name }),
            el("p", { class: "adm-line", text: booking.customer_email + "  \u00B7  " + (booking.customer_phone || "no phone") }),
            el("div", { class: "adm-badges" }, badges)
        ]),

        actions,
        details

    ]);

}

async function renderBookings() {

    const view = $("view");

    const statusSelect = el("select", { id: "f-status" }, [
        ["pending", "Pending"],
        ["confirmed", "Confirmed"],
        ["completed", "Completed"],
        ["cancelled", "Cancelled"],
        ["declined", "Declined"],
        ["expired", "Expired"],
        ["all", "All statuses"]
    ].map(function(option) {
        return el("option", { value: option[0], text: option[1] });
    }));

    statusSelect.value = bookingState.status;

    const searchInput = el("input", {
        type: "search",
        id: "f-search",
        placeholder: "Reference, name, email or phone",
        value: bookingState.search
    });

    const unpaidBox = el("input", { type: "checkbox", id: "f-unpaid" });
    unpaidBox.checked = bookingState.showUnpaid;

    const list = el("div", { id: "booking-list" });
    const pager = el("div", { class: "adm-pager" });

    view.replaceChildren(

        el("h1", { class: "adm-page-title", text: "Bookings" }),
        el("p", { class: "adm-page-sub", text: "Confirm bookings, add Zoom links and keep track of sessions." }),

        el("div", { class: "adm-filters" }, [
            el("div", {}, [el("label", { for: "f-status", text: "Status" }), statusSelect]),
            el("div", {}, [el("label", { for: "f-search", text: "Search" }), searchInput]),
            el("label", { class: "adm-check", for: "f-unpaid" }, [unpaidBox, "Show unpaid holds"])
        ]),

        list,
        pager

    );

    async function load() {

        list.replaceChildren(el("p", { class: "adm-muted", text: "Loading bookings..." }));
        pager.replaceChildren();

        let result;
        let payments;

        try {

            result = await rpc("admin_get_bookings", {
                p_status: bookingState.status === "all" ? null : bookingState.status,
                p_search: bookingState.search || null,
                p_limit: PAGE_SIZE,
                p_offset: bookingState.offset
            });

            payments = await loadPaymentMap();

        } catch (error) {
            list.replaceChildren();
            handleError(error);
            return;
        }

        const all = result.bookings || [];

        const shown = all.filter(function(booking) {
            const orderId = booking.booking_group_id;
            return bookingState.showUnpaid || payments[orderId] === "successful";
        });

        const hidden = all.length - shown.length;

        list.replaceChildren();

        if (shown.length === 0) {
            list.appendChild(el("div", { class: "adm-empty", text:
                hidden > 0
                    ? hidden + " unpaid booking hold(s) are hidden. Tick \"Show unpaid holds\" to see them."
                    : "No bookings found." }));
        }

        shown.forEach(function(booking) {
            list.appendChild(bookingCard(booking, payments[booking.booking_group_id], load));
        });

        if (hidden > 0 && shown.length > 0) {
            list.appendChild(el("p", { class: "adm-muted", text: hidden + " unpaid hold(s) hidden on this page." }));
        }

        const total = result.total || 0;
        const from = total === 0 ? 0 : bookingState.offset + 1;
        const to = Math.min(bookingState.offset + PAGE_SIZE, total);

        pager.replaceChildren(
            el("button", {
                type: "button",
                class: "adm-btn adm-btn-light",
                text: "Previous",
                disabled: bookingState.offset === 0,
                onClick: function() {
                    bookingState.offset = Math.max(0, bookingState.offset - PAGE_SIZE);
                    load();
                }
            }),
            el("span", { class: "adm-muted", text: from + " to " + to + " of " + total }),
            el("button", {
                type: "button",
                class: "adm-btn adm-btn-light",
                text: "Next",
                disabled: bookingState.offset + PAGE_SIZE >= total,
                onClick: function() {
                    bookingState.offset += PAGE_SIZE;
                    load();
                }
            })
        );

    }

    statusSelect.addEventListener("change", function() {
        bookingState.status = statusSelect.value;
        bookingState.offset = 0;
        load();
    });

    unpaidBox.addEventListener("change", function() {
        bookingState.showUnpaid = unpaidBox.checked;
        load();
    });

    let searchTimer = null;

    searchInput.addEventListener("input", function() {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(function() {
            bookingState.search = searchInput.value.trim();
            bookingState.offset = 0;
            load();
        }, 400);

    });

    // Fresh payment information every time bookings change
    paymentMap.loadedAt = 0;

    load();

}

// ---------------------------------------------------------
// ENQUIRIES
// ---------------------------------------------------------

const enquiryState = {
    status: "new",
    offset: 0
};

async function renderEnquiries() {

    const view = $("view");

    const statusSelect = el("select", { id: "enquiry-status" }, [
        ["new", "New"],
        ["in_progress", "In Progress"],
        ["resolved", "Resolved"],
        ["all", "All statuses"]
    ].map(function(option) {
        return el("option", {
            value: option[0],
            text: option[1]
        });
    }));

    statusSelect.value = enquiryState.status;

    const list = el("div", { id: "enquiry-list" });
    const pager = el("div", { class: "adm-pager" });

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Customer Enquiries"
        }),
        el("p", {
            class: "adm-page-sub",
            text: "Review and manage messages sent through your website."
        }),
        el("div", { class: "adm-filters adm-filters-one" }, [
            el("div", {}, [
                el("label", {
                    for: "enquiry-status",
                    text: "Filter by status"
                }),
                statusSelect
            ])
        ]),
        list,
        pager
    );

    async function load() {

        list.replaceChildren(
            el("p", {
                class: "adm-muted",
                text: "Loading enquiries..."
            })
        );

        pager.replaceChildren();

        try {

            const result = await rpc("admin_get_contact_enquiries", {
                p_status: enquiryState.status === "all"
                    ? null
                    : enquiryState.status,
                p_limit: PAGE_SIZE,
                p_offset: enquiryState.offset
            });

            const enquiries = result.enquiries || [];

            list.replaceChildren();

            if (!enquiries.length) {
                list.appendChild(el("div", {
                    class: "adm-empty",
                    text: "No enquiries found."
                }));
            }

            enquiries.forEach(function(item) {

                const status = el("select", {}, [
                    ["new", "New"],
                    ["in_progress", "In Progress"],
                    ["resolved", "Resolved"]
                ].map(function(option) {
                    return el("option", {
                        value: option[0],
                        text: option[1]
                    });
                }));

                status.value = item.status;

                const saveButton = el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-gold",
                    text: "Update status",
                    onClick: async function() {

                        saveButton.disabled = true;

                        try {

                            await rpc("admin_update_contact_enquiry_status", {
                                p_enquiry_id: item.id,
                                p_status: status.value
                            });

                            toast("Enquiry status updated.");
                            load();

                        } catch (error) {
                            saveButton.disabled = false;
                            handleError(error);
                        }

                    }
                });

                list.appendChild(el("article", {
                    class: "adm-card"
                }, [

                    el("div", {
                        class: "adm-card-head"
                    }, [
                        el("span", {
                            class: "adm-ref",
                            text: item.category
                        }),
                        statusBadge(item.status)
                    ]),

                    el("div", {
                        class: "adm-card-body"
                    }, [

                        el("h3", {
                            text: item.name
                        }),

                        el("p", {
                            class: "adm-line",
                            text: item.email
                        }),

                        el("p", {
                            class: "adm-line",
                            text: item.phone || "No phone number provided"
                        }),

                        el("div", {
                            class: "adm-message",
                            text: item.message
                        }),

                        el("p", {
                            class: "adm-note",
                            text: "Received: " + formatStamp(item.created_at)
                        }),

                        el("label", {
                            text: "Enquiry status"
                        }),

                        status,
                        saveButton

                    ])

                ]));

            });

            const total = Number(result.total || 0);

            pager.replaceChildren(
                el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "Previous",
                    disabled: enquiryState.offset === 0,
                    onClick: function() {
                        enquiryState.offset = Math.max(
                            0,
                            enquiryState.offset - PAGE_SIZE
                        );
                        load();
                    }
                }),

                el("span", {
                    class: "adm-muted",
                    text: total + " enquiries"
                }),

                el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "Next",
                    disabled: enquiryState.offset + PAGE_SIZE >= total,
                    onClick: function() {
                        enquiryState.offset += PAGE_SIZE;
                        load();
                    }
                })
            );

        } catch (error) {
            list.replaceChildren();
            handleError(error);
        }

    }

    statusSelect.addEventListener("change", function() {
        enquiryState.status = statusSelect.value;
        enquiryState.offset = 0;
        load();
    });

    load();

}

// ---------------------------------------------------------
// CUSTOM EXPERIENCE REQUESTS
// ---------------------------------------------------------

const customRequestState = {
    status: "new",
    offset: 0
};

async function renderCustomRequests() {

    const view = $("view");

    const statusOptions = [
        ["new", "New"],
        ["under_review", "Under Review"],
        ["awaiting_customer_response", "Awaiting Customer Response"],
        ["quotation_sent", "Quotation Sent"],
        ["accepted", "Accepted"],
        ["declined", "Declined"],
        ["completed", "Completed"],
        ["cancelled", "Cancelled"],
        ["all", "All statuses"]
    ];

    const statusSelect = el("select", {
        id: "custom-status"
    }, statusOptions.map(function(option) {
        return el("option", {
            value: option[0],
            text: option[1]
        });
    }));

    statusSelect.value = customRequestState.status;

    const list = el("div", {});
    const pager = el("div", {
        class: "adm-pager"
    });

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Custom Experience Requests"
        }),

        el("p", {
            class: "adm-page-sub",
            text: "Review personalised experience requests submitted by customers."
        }),

        el("div", {
            class: "adm-filters adm-filters-one"
        }, [
            el("div", {}, [
                el("label", {
                    for: "custom-status",
                    text: "Filter by status"
                }),
                statusSelect
            ])
        ]),

        list,
        pager
    );

    async function load() {

        list.replaceChildren(
            el("p", {
                class: "adm-muted",
                text: "Loading custom requests..."
            })
        );

        pager.replaceChildren();

        try {

            const result = await rpc("admin_get_custom_requests", {
                p_status: customRequestState.status === "all"
                    ? null
                    : customRequestState.status,
                p_limit: PAGE_SIZE,
                p_offset: customRequestState.offset
            });

            const requests = result.requests || [];

            list.replaceChildren();

            if (!requests.length) {
                list.appendChild(el("div", {
                    class: "adm-empty",
                    text: "No custom experience requests found."
                }));
            }

            requests.forEach(function(item) {

                const details = el("div", {
                    class: "adm-details"
                });

                const viewButton = el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "View full details",
                    onClick: function() {

                        details.hidden = !details.hidden;

                        if (details.hidden) return;

                        details.replaceChildren(
                            el("dl", {}, [

                                kv("Customer", item.customer_name),
                                kv("Email", item.customer_email),
                                kv("Phone", item.customer_phone),
                                kv("Experience type", item.experience_type),
                                kv("Recipient", item.recipient_name),
                                kv("Preferred date", item.preferred_date),
                                kv("Preferred language", item.preferred_language),
                                kv("Estimated budget", item.estimated_budget),
                                kv("Marketing consent", item.marketing_consent ? "Yes" : "No"),
                                kv("Submitted", formatStamp(item.created_at))

                            ]),

                            el("h4", {
                                text: "Experience description"
                            }),

                            el("div", {
                                class: "adm-message",
                                text: item.experience_description
                            })
                        );

                    }
                });

                const status = el("select", {}, statusOptions
                    .filter(function(option) {
                        return option[0] !== "all";
                    })
                    .map(function(option) {
                        return el("option", {
                            value: option[0],
                            text: option[1]
                        });
                    })
                );

                status.value = item.status;

                const notes = el("textarea", {
                    maxlength: "4000",
                    placeholder: "Add internal admin notes..."
                });

                notes.value = item.admin_notes || "";

                const saveButton = el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-gold",
                    text: "Save changes",
                    onClick: async function() {

                        saveButton.disabled = true;

                        try {

                            await rpc("admin_update_custom_request", {
                                p_request_id: item.id,
                                p_status: status.value,
                                p_admin_notes: notes.value.trim() || null
                            });

                            toast("Custom request updated.");
                            load();

                        } catch (error) {
                            saveButton.disabled = false;
                            handleError(error);
                        }

                    }
                });

                list.appendChild(el("article", {
                    class: "adm-card"
                }, [

                    el("div", {
                        class: "adm-card-head"
                    }, [
                        el("span", {
                            class: "adm-ref",
                            text: item.reference_number || "Custom request"
                        }),
                        statusBadge(item.status)
                    ]),

                    el("div", {
                        class: "adm-card-body"
                    }, [

                        el("h3", {
                            text: item.experience_type
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Customer: " + item.customer_name
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Recipient: " + item.recipient_name
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Budget: " + item.estimated_budget
                        }),

                        viewButton,
                        details,

                        el("label", {
                            text: "Request status"
                        }),

                        status,

                        el("label", {
                            text: "Internal admin notes"
                        }),

                        notes,
                        saveButton

                    ])

                ]));

            });

            const total = Number(result.total || 0);

            pager.replaceChildren(
                el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "Previous",
                    disabled: customRequestState.offset === 0,
                    onClick: function() {
                        customRequestState.offset = Math.max(
                            0,
                            customRequestState.offset - PAGE_SIZE
                        );
                        load();
                    }
                }),

                el("span", {
                    class: "adm-muted",
                    text: total + " requests"
                }),

                el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "Next",
                    disabled: customRequestState.offset + PAGE_SIZE >= total,
                    onClick: function() {
                        customRequestState.offset += PAGE_SIZE;
                        load();
                    }
                })
            );

        } catch (error) {
            list.replaceChildren();
            handleError(error);
        }

    }

    statusSelect.addEventListener("change", function() {
        customRequestState.status = statusSelect.value;
        customRequestState.offset = 0;
        load();
    });

    load();

}

// ---------------------------------------------------------
// REFUNDS
// ---------------------------------------------------------

const refundState = {
    status: "all",
    offset: 0
};

async function renderRefunds() {

    const view = $("view");

    const refundStatuses = [
        ["all", "All statuses"],
        ["received", "Received"],
        ["under_review", "Under Review"],
        ["additional_information_requested", "Additional Information Requested"],
        ["approved", "Approved"],
        ["processing", "Processing"],
        ["refunded", "Refunded"],
        ["declined", "Declined"],
        ["failed", "Failed"],
        ["cancelled", "Cancelled"]
    ];

    const statusSelect = el("select", {
        id: "refund-status"
    }, refundStatuses.map(function(option) {
        return el("option", {
            value: option[0],
            text: option[1]
        });
    }));

    statusSelect.value = refundState.status;

    const list = el("div", {});
    const pager = el("div", {
        class: "adm-pager"
    });

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Refund Management"
        }),

        el("p", {
            class: "adm-page-sub",
            text: "Review refund requests and manage their processing."
        }),

        el("div", {
            class: "adm-filters adm-filters-one"
        }, [
            el("div", {}, [
                el("label", {
                    for: "refund-status",
                    text: "Filter by status"
                }),
                statusSelect
            ])
        ]),

        list,
        pager
    );

    async function load() {

        list.replaceChildren(
            el("p", {
                class: "adm-muted",
                text: "Loading refund requests..."
            })
        );

        pager.replaceChildren();

        try {

            const result = await rpc("admin_get_refund_requests", {
                p_status: refundState.status === "all"
                    ? null
                    : refundState.status,
                p_limit: PAGE_SIZE,
                p_offset: refundState.offset
            });

            list.replaceChildren();

            if (!result.length) {
                list.appendChild(el("div", {
                    class: "adm-empty",
                    text: "No refund requests found."
                }));
            }

            result.forEach(function(item) {

                const id = item.refund_request_id;

                const details = el("div", {
                    class: "adm-details",
                    hidden: true
                });

                const detailsButton = el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "View refund details",
                    onClick: async function() {

                        details.hidden = !details.hidden;

                        if (details.hidden) return;

                        details.replaceChildren(
                            el("p", {
                                class: "adm-muted",
                                text: "Loading details..."
                            })
                        );

                        try {

                            const data = await rpc(
                                "admin_get_refund_request_details",
                                { p_refund_request_id: id }
                            );

                            details.replaceChildren(
                                el("dl", {}, [

                                    kv("Customer", data.customer_name),
                                    kv("Email", data.customer_email),
                                    kv("Phone", data.customer_phone),
                                    kv("Order reference", data.order_reference),
                                    kv("Payment reference", data.payment_reference),
                                    kv("Service purchased", data.service_purchased),
                                    kv("Other service", data.other_service),
                                    kv("Payment date", data.payment_date),
                                    kv("Amount paid", money(data.amount_paid)),
                                    kv("Approved amount", data.approved_refund_amount
                                        ? money(data.approved_refund_amount)
                                        : "Not approved"),
                                    kv("Refund reason", data.refund_reason),
                                    kv("Admin notes", data.admin_notes),
                                    kv("Decline reason", data.admin_decline_reason),
                                    kv("Failure reason", data.refund_failure_reason),
                                    kv("Gateway reference", data.gateway_refund_reference)

                                ]),

                                el("h4", {
                                    text: "Customer explanation"
                                }),

                                el("div", {
                                    class: "adm-message",
                                    text: data.explanation || ""
                                })
                            );

                        } catch (error) {
                            details.replaceChildren();
                            handleError(error);
                        }

                    }
                });

                const actions = el("div", {
                    class: "adm-inline"
                });

                function addAction(label, handler) {

                    actions.appendChild(el("button", {
                        type: "button",
                        class: "adm-btn adm-btn-light",
                        text: label,
                        onClick: handler
                    }));

                }

                if (
                    item.refund_status === "received" ||
                    item.refund_status === "under_review" ||
                    item.refund_status === "additional_information_requested"
                ) {

                    addAction("Mark under review", function() {

                        openModal({
                            title: "Review refund request",
                            message: "Move this request into review?",
                            confirmText: "Continue",
                            onConfirm: function() {
                                return rpc("admin_review_refund_request", {
                                    p_refund_request_id: id,
                                    p_new_status: "under_review"
                                });
                            },
                            onDone: function() {
                                toast("Refund moved to review.");
                                load();
                            }
                        });

                    });

                }

                if (item.refund_status === "under_review") {

                    addAction("Approve refund", async function() {

                        const amount = prompt(
                            "Enter the approved refund amount. Maximum: " +
                            money(item.amount_paid)
                        );

                        if (amount === null) return;

                        const approvedAmount = Number(amount);

                        if (
                            !Number.isFinite(approvedAmount) ||
                            approvedAmount < 1 ||
                            approvedAmount > Number(item.amount_paid)
                        ) {
                            toast("Enter a valid refund amount.", true);
                            return;
                        }

                        try {

                            await rpc("admin_approve_refund_request", {
                                p_refund_request_id: id,
                                p_approved_amount: approvedAmount
                            });

                            toast("Refund approved.");
                            load();

                        } catch (error) {
                            handleError(error);
                        }

                    });

                    addAction("Request information", function() {

                        openModal({
                            title: "Request more information",
                            message: "Explain what information the customer needs to provide.",
                            reasonLabel: "Information required",
                            confirmText: "Send request",
                            onConfirm: function(reason) {
                                return rpc(
                                    "admin_request_additional_refund_information",
                                    {
                                        p_refund_request_id: id,
                                        p_information_request: reason
                                    }
                                );
                            },
                            onDone: function() {
                                toast("Information request recorded.");
                                load();
                            }
                        });

                    });

                }

                if (
                    item.refund_status === "received" ||
                    item.refund_status === "under_review" ||
                    item.refund_status === "additional_information_requested"
                ) {

                    addAction("Decline refund", function() {

                        openModal({
                            title: "Decline refund request",
                            message: "Provide a clear reason for declining this request.",
                            reasonLabel: "Reason for declining",
                            confirmText: "Decline refund",
                            onConfirm: function(reason) {
                                return rpc("admin_decline_refund_request", {
                                    p_refund_request_id: id,
                                    p_decline_reason: reason
                                });
                            },
                            onDone: function() {
                                toast("Refund request declined.");
                                load();
                            }
                        });

                    });

                }

                if (item.refund_status === "approved") {

                    addAction("Start processing", function() {

                        openModal({
                            title: "Start refund processing",
                            message: "Confirm that you are ready to process this refund through the payment gateway.",
                            confirmText: "Start processing",
                            onConfirm: function() {
                                return rpc("admin_start_refund_processing", {
                                    p_refund_request_id: id
                                });
                            },
                            onDone: function() {
                                toast("Refund processing started.");
                                load();
                            }
                        });

                    });

                }

                if (item.refund_status === "processing") {

                    addAction("Complete refund", function() {

                        const reference = prompt(
                            "Enter the gateway refund reference after the actual refund has been processed:"
                        );

                        if (!reference || !reference.trim()) return;

                        openModal({
                            title: "Complete refund",
                            message: "Only continue if the gateway refund has actually succeeded.",
                            confirmText: "Record completed refund",
                            onConfirm: function() {
                                return rpc("admin_complete_refund", {
                                    p_refund_request_id: id,
                                    p_gateway_refund_reference: reference.trim()
                                });
                            },
                            onDone: function() {
                                toast("Refund recorded as completed.");
                                load();
                            }
                        });

                    });

                }

                list.appendChild(el("article", {
                    class: "adm-card"
                }, [

                    el("div", {
                        class: "adm-card-head"
                    }, [
                        el("span", {
                            class: "adm-ref",
                            text: item.order_reference || "Refund request"
                        }),
                        statusBadge(item.refund_status)
                    ]),

                    el("div", {
                        class: "adm-card-body"
                    }, [

                        el("h3", {
                            text: item.customer_name
                        }),

                        el("p", {
                            class: "adm-line",
                            text: item.customer_email
                        }),

                        el("p", {
                            class: "adm-line",
                            text: item.service_purchased
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Amount paid: " + money(item.amount_paid)
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Refund amount: " +
                                (item.approved_refund_amount
                                    ? money(item.approved_refund_amount)
                                    : "Not approved")
                        }),

                        el("p", {
                            class: "adm-note",
                            text: "Submitted: " + formatStamp(item.created_at)
                        }),

                        detailsButton,
                        details,
                        actions

                    ])

                ]));

            });

            const total = result.length < PAGE_SIZE
                ? refundState.offset + result.length
                : refundState.offset + PAGE_SIZE + 1;

            pager.replaceChildren(
                el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "Previous",
                    disabled: refundState.offset === 0,
                    onClick: function() {
                        refundState.offset = Math.max(
                            0,
                            refundState.offset - PAGE_SIZE
                        );
                        load();
                    }
                }),

                el("span", {
                    class: "adm-muted",
                    text: "Showing " + result.length + " refund requests"
                }),

                el("button", {
                    type: "button",
                    class: "adm-btn adm-btn-light",
                    text: "Next",
                    disabled: result.length < PAGE_SIZE,
                    onClick: function() {
                        refundState.offset += PAGE_SIZE;
                        load();
                    }
                })
            );

        } catch (error) {
            list.replaceChildren();
            handleError(error);
        }

    }

    statusSelect.addEventListener("change", function() {
        refundState.status = statusSelect.value;
        refundState.offset = 0;
        load();
    });

    load();

}

// ---------------------------------------------------------
// REFERRAL PARTNERS
// ---------------------------------------------------------

async function renderReferralPartners() {

    const view = $("view");

    const list = el("div", { id: "referral-partner-list" });

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Referral Partners"
        }),
        el("p", {
            class: "adm-page-sub",
            text: "Review applications and manage your referral partners."
        }),
        list
    );

    list.replaceChildren(
        el("p", {
            class: "adm-muted",
            text: "Loading referral partners..."
        })
    );

    try {

        const partners = await rpc("admin_get_referral_partners");

        list.replaceChildren();

        if (!Array.isArray(partners) || partners.length === 0) {
            list.appendChild(el("div", {
                class: "adm-empty",
                text: "No referral partner applications have been received yet."
            }));
            return;
        }

        const counts = {
            pending: 0,
            active: 0,
            rejected: 0,
            suspended: 0
        };

        partners.forEach(function(partner) {
            if (Object.prototype.hasOwnProperty.call(counts, partner.status)) {
                counts[partner.status]++;
            }
        });

        list.appendChild(el("div", {
            class: "adm-grid"
        }, [
            statCard("Total applications", partners.length),
            statCard("Pending review", counts.pending),
            statCard("Active partners", counts.active),
            statCard("Suspended", counts.suspended)
        ]));

        partners.forEach(function(partner) {

            const details = el("div", {
                class: "adm-details",
                hidden: true
            });

            const note = el("textarea", {
                maxlength: "1000",
                placeholder: "Optional internal admin note..."
            });

            note.value = partner.admin_note || "";

            const actions = el("div", {
                class: "adm-card-actions"
            });

            function addAction(label, cssClass, action, requiresReason) {

                actions.appendChild(el("button", {
                    type: "button",
                    class: "adm-btn " + cssClass,
                    text: label,

                    onClick: function() {

                        const existingNote = note.value.trim();

                        const modalOptions = {

                            title: label + " — " + partner.full_name,

                            message: requiresReason
                                ? "Please provide a reason for this action."
                                : "Confirm this referral partner update?",

                            confirmText: label,

                            onConfirm: function(reason) {

                                return rpc("admin_review_referral_partner", {
                                    p_partner_id: partner.id,
                                    p_action: action,
                                    p_admin_note: reason || existingNote || null
                                });

                            },

                            onDone: function() {

                                toast("Referral partner updated successfully.");
                                renderReferralPartners();

                            }

                        };

                        if (requiresReason) {
                            modalOptions.reasonLabel = "Reason / admin note";
                        }

                        openModal(modalOptions);

                    }

                }));

            }

            if (partner.status === "pending") {

                addAction("Approve", "adm-btn-gold", "approve", false);
                addAction("Reject", "adm-btn-warn", "reject", true);

            }

            if (partner.status === "active") {

                addAction("Suspend", "adm-btn-warn", "suspend", true);

            }

            if (partner.status === "suspended") {

                addAction("Reactivate", "adm-btn-gold", "reactivate", false);

            }

            const viewButton = el("button", {
                type: "button",
                class: "adm-btn adm-btn-light",
                text: "View application details",

                onClick: function() {

                    details.hidden = !details.hidden;

                    if (!details.hidden) {

                        details.replaceChildren(
                            el("dl", {}, [

                                kv("Full name", partner.full_name),
                                kv("Email address", partner.email),
                                kv("Phone number", partner.phone),
                                kv("Referral code", partner.referral_code),
                                kv("Commission rate",
                                    Number(partner.commission_rate) + "%"),
                                kv("Application date",
                                    formatStamp(partner.created_at)),
                                kv("Last reviewed",
                                    partner.reviewed_at
                                        ? formatStamp(partner.reviewed_at)
                                        : "Not yet reviewed"),
                                kv("Admin note", partner.admin_note)

                            ])
                        );

                    }

                }

            });

            list.appendChild(el("article", {
                class: "adm-card"

            }, [

                el("div", {
                    class: "adm-card-head"
                }, [

                    el("span", {
                        class: "adm-ref",
                        text: partner.referral_code || "Referral application"
                    }),

                    statusBadge(partner.status)

                ]),

                el("div", {
                    class: "adm-card-body"
                }, [

                    el("h3", {
                        text: partner.full_name
                    }),

                    el("p", {
                        class: "adm-line",
                        text: partner.email
                    }),

                    el("p", {
                        class: "adm-line",
                        text: partner.phone
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Commission: " +
                            Number(partner.commission_rate) + "%"
                    }),

                    el("p", {
                        class: "adm-note",
                        text: "Applied: " +
                            formatStamp(partner.created_at)
                    }),

                    viewButton,
                    details,

                    el("label", {
                        text: "Internal admin note"
                    }),

                    note,
                    actions

                ])

            ]));

        });

    } catch (error) {

        list.replaceChildren();
        handleError(error);

    }

}

// ---------------------------------------------------------
// REFERRAL PARTNER BONUS MANAGEMENT
// ---------------------------------------------------------

async function renderBonuses() {

    const view = $("view");

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Partner Bonuses"
        }),
        el("p", {
            class: "adm-page-sub",
            text: "Recognise outstanding referral partners and manage their rewards."
        }),
        el("p", {
            class: "adm-muted",
            text: "Loading bonus management..."
        })
    );

    try {

        const partners = await rpc(
            "admin_get_active_referral_partners_for_bonus"
        );

        const partnerSelect = el("select", {
            id: "bonus-partner",
            required: true
        }, [
            el("option", {
                value: "",
                text: "Select an active partner"
            }),
            ...(partners || []).map(partner =>
                el("option", {
                    value: partner.partner_id,
                    text: partner.full_name + " · " + partner.referral_code
                })
            )
        ]);

        const titleInput = el("input", {
            id: "bonus-title",
            type: "text",
            maxlength: "120",
            placeholder: "e.g. Outstanding Performance Award",
            required: true
        });

        const amountInput = el("input", {
            id: "bonus-amount",
            type: "number",
            min: "1",
            step: "0.01",
            placeholder: "Enter bonus amount",
            required: true
        });

        const messageInput = el("textarea", {
            id: "bonus-message",
            maxlength: "2000",
            placeholder: "Write a congratulatory message for this partner..."
        });

        const awardButton = el("button", {
            type: "submit",
            class: "adm-btn adm-btn-gold",
            text: "Award Bonus"
        });

        const awardForm = el("form", {
            class: "adm-card"
        }, [

            el("div", {
                class: "adm-card-body"
            }, [

                el("h2", {
                    class: "adm-section-title",
                    text: "Award a Partner Bonus"
                }),

                el("label", {
                    text: "Select Partner"
                }),

                partnerSelect,

                el("label", {
                    text: "Bonus Title"
                }),

                titleInput,

                el("label", {
                    text: "Bonus Amount (₦)"
                }),

                amountInput,

                el("label", {
                    text: "Congratulatory Message"
                }),

                messageInput,

                awardButton

            ])

        ]);

        awardForm.addEventListener("submit", async function(event) {

            event.preventDefault();

            if (!partnerSelect.value) {
                toast("Please select a partner.");
                return;
            }

            const amount = Number(amountInput.value);

            if (!Number.isFinite(amount) || amount <= 0) {
                toast("Enter a valid bonus amount.");
                return;
            }

            awardButton.disabled = true;
            awardButton.textContent = "Awarding Bonus...";

            try {

                await rpc(
                    "admin_award_referral_partner_bonus",
                    {
                        p_partner_id: partnerSelect.value,
                        p_bonus_title: titleInput.value.trim(),
                        p_bonus_amount: amount,
                        p_congratulatory_message:
                            messageInput.value.trim() || null
                    }
                );

                toast("Partner bonus awarded successfully.");

                awardForm.reset();

                await loadBonusHistory();

            } catch (error) {

                handleError(error);

            } finally {

                awardButton.disabled = false;
                awardButton.textContent = "Award Bonus";

            }

        });

        const historySection = el("section", {
            id: "bonus-history"
        }, [
            el("p", {
                class: "adm-muted",
                text: "Loading bonus history..."
            })
        ]);

        view.replaceChildren(
            el("h1", {
                class: "adm-page-title",
                text: "Partner Bonuses"
            }),

            el("p", {
                class: "adm-page-sub",
                text: "Manage recognition awards and partner rewards."
            }),

            awardForm,

            el("h2", {
                class: "adm-section-title",
                text: "Bonus History"
            }),

            historySection
        );

        await loadBonusHistory();

    } catch (error) {

        handleError(error);

    }

}


// ---------------------------------------------------------
// BONUS HISTORY
// ---------------------------------------------------------

async function loadBonusHistory() {

    const section = $("bonus-history");

    if (!section) return;

    section.replaceChildren(
        el("p", {
            class: "adm-muted",
            text: "Loading bonus records..."
        })
    );

    const filter = el("select", {}, [

        el("option", {
            value: "all",
            text: "All Bonuses"
        }),

        el("option", {
            value: "pending",
            text: "Pending"
        }),

        el("option", {
            value: "claimed",
            text: "Claimed"
        }),

        el("option", {
            value: "revoked",
            text: "Revoked"
        })

    ]);

    filter.addEventListener("change", loadRecords);

    async function loadRecords() {

        section.replaceChildren(
            el("p", {
                class: "adm-muted",
                text: "Loading bonus records..."
            })
        );

        try {

            const rows = await rpc(
                "admin_get_referral_partner_bonuses",
                {
                    p_claim_status:
                        filter.value === "all" ? null : filter.value,
                    p_limit: 100,
                    p_offset: 0
                }
            );

            const cards = (rows || []).map(bonus => {

                const card = el("article", {
                    class: "adm-card"
                }, [

                    el("div", {
                        class: "adm-card-head"
                    }, [

                        el("strong", {
                            text: bonus.partner_name
                        }),

                        statusBadge(bonus.claim_status)

                    ]),

                    el("div", {
                        class: "adm-card-body"
                    }, [

                        el("h3", {
                            text: bonus.bonus_title
                        }),

                        el("h2", {
                            text: money(bonus.bonus_amount)
                        }),

                        el("p", {
                            class: "adm-line",
                            text: bonus.partner_email
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Awarded: " + formatStamp(bonus.awarded_at)
                        }),

                        el("p", {
                            class: "adm-line",
                            text: "Claimed: " +
                                (bonus.claimed_at
                                    ? formatStamp(bonus.claimed_at)
                                    : "Not yet claimed")
                        }),

                        el("div", {
                            class: "adm-message",
                            text: bonus.congratulatory_message ||
                                "No congratulatory message."
                        })

                    ]),

                    ...(bonus.claim_status === "pending" ? [

                        el("div", {
                            class: "adm-card-actions"
                        }, [

                            actionButton(
                                "Revoke Bonus",
                                async function() {

                                    if (!confirm(
                                        "Are you sure you want to revoke this bonus?"
                                    )) return;

                                    try {

                                        await rpc(
                                            "admin_revoke_referral_partner_bonus",
                                            {
                                              p_bonus_id: bonus.bonus_id
                                            }
                                        );

                                        toast("Bonus revoked successfully.");

                                        loadRecords();

                                    } catch (error) {

                                        handleError(error);

                                    }

                                },
                                "adm-btn-warn"
                            )

                        ])

                    ] : [])

                ]);

                return card;

            });

            section.replaceChildren(

                el("div", {
                    class: "adm-filters adm-filters-one"
                }, [
                    el("label", {
                        text: "Filter bonus records"
                    }),
                    filter
                ]),

                ...(cards.length
                    ? cards
                    : [
                        el("div", {
                            class: "adm-empty",
                            text: "No bonus records found."
                        })
                    ])

            );

        } catch (error) {

            handleError(error);

        }

    }

    await loadRecords();

}

// ---------------------------------------------------------
// PARTNER BONUS MANAGEMENT
// ---------------------------------------------------------

const partnerBonusState = {
    status: "all",
    limit: 50,
    offset: 0
};


async function renderPartnerBonuses() {

    const view = $("view");

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Partner Bonuses"
        }),

        el("p", {
            class: "adm-page-sub",
            text: "Recognise outstanding referral partners and manage their rewards."
        }),

        el("p", {
            class: "adm-muted",
            text: "Loading bonus management..."
        })
    );

    try {

        const [partners, bonuses] = await Promise.all([

            rpc("admin_get_active_referral_partners_for_bonus"),

            rpc("admin_get_referral_partner_bonuses", {
                p_claim_status: partnerBonusState.status === "all"
                    ? null
                    : partnerBonusState.status,

                p_limit: partnerBonusState.limit,
                p_offset: partnerBonusState.offset
            })

        ]);

        const partnerSelect = el("select", {
            id: "bonus-partner"
        });

        partnerSelect.appendChild(
            el("option", {
                value: "",
                text: "Select an active partner"
            })
        );

        (partners || []).forEach(function(partner) {

            partnerSelect.appendChild(
                el("option", {
                    value: partner.partner_id,
                    text: partner.full_name + " — " + partner.email
                })
            );

        });


        const titleInput = el("input", {
            type: "text",
            id: "bonus-title",
            maxlength: "120",
            placeholder: "e.g. Outstanding Performance"
        });

        const amountInput = el("input", {
            type: "number",
            id: "bonus-amount",
            min: "1",
            step: "0.01",
            placeholder: "Enter bonus amount"
        });

        const messageInput = el("textarea", {
            id: "bonus-message",
            maxlength: "1000",
            placeholder: "Write a congratulatory message for this partner..."
        });

        const awardButton = actionButton(
            "Award Bonus",
            awardPartnerBonus,
            "adm-btn-gold"
        );

        const awardForm = el("section", {
            class: "adm-card"
        }, [

            el("div", {
                class: "adm-card-body"
            }, [

                el("h2", {
                    class: "adm-section-title",
                    text: "Award a Partner Bonus"
                }),

                el("p", {
                    class: "adm-muted",
                    text: "Choose an active partner and create a personalised reward."
                }),

                el("label", {
                    text: "Select partner"
                }),

                partnerSelect,

                el("label", {
                    text: "Bonus title"
                }),

                titleInput,

                el("label", {
                    text: "Bonus amount (₦)"
                }),

                amountInput,

                el("label", {
                    text: "Congratulatory message"
                }),

                messageInput,

                awardButton

            ])

        ]);


        const filter = el("select", {
            id: "partner-bonus-filter"
        }, [

            el("option", {
                value: "all",
                text: "All bonuses"
            }),

            el("option", {
                value: "pending",
                text: "Pending"
            }),

            el("option", {
                value: "claimed",
                text: "Claimed"
            }),

            el("option", {
                value: "revoked",
                text: "Revoked"
            })

        ]);

        filter.value = partnerBonusState.status;

        filter.addEventListener("change", function() {

            partnerBonusState.status = filter.value;
            partnerBonusState.offset = 0;

            renderPartnerBonuses();

        });


        const cards = (bonuses || []).map(function(bonus) {

            const children = [

                el("div", {
                    class: "adm-card-head"
                }, [

                    el("strong", {
                        text: bonus.partner_name
                    }),

                    el("span", {
                        class: "adm-badge " +
                            (
                                bonus.claim_status === "claimed"
                                    ? "adm-badge-ok"
                                    : bonus.claim_status === "pending"
                                        ? "adm-badge-warn"
                                        : "adm-badge-bad"
                            ),

                        text: prettyStatus(bonus.claim_status)
                    })

                ]),

                el("div", {
                    class: "adm-card-body"
                }, [

                    el("h3", {
                        text: money(bonus.bonus_amount)
                    }),

                    el("p", {
                        class: "adm-line",
                        text: bonus.bonus_title
                    }),

                    el("p", {
                        class: "adm-line",
                        text: bonus.partner_email
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Awarded: " + formatStamp(bonus.awarded_at)
                    }),

                    bonus.claimed_at
                        ? el("p", {
                            class: "adm-line",
                            text: "Claimed: " + formatStamp(bonus.claimed_at)
                        })
                        : null,

                    el("div", {
                        class: "adm-message",
                        text: bonus.congratulatory_message || "No message provided."
                    })

                ])

            ];

            if (bonus.claim_status === "pending") {

                children.push(

                    el("div", {
                        class: "adm-card-actions"
                    }, [

                        actionButton(
                            "Revoke Bonus",
                            function() {
                                revokePartnerBonus(bonus.bonus_id);
                            },
                            "adm-btn-warn"
                        )

                    ])

                );

            }

            return el("article", {
                class: "adm-card"
            }, children);

        });


        view.replaceChildren(

            el("h1", {
                class: "adm-page-title",
                text: "Partner Bonuses"
            }),

            el("p", {
                class: "adm-page-sub",
                text: "Recognise outstanding referral partners and manage their rewards."
            }),

            awardForm,

            el("h2", {
                class: "adm-section-title",
                text: "Bonus History"
            }),

            el("div", {
                class: "adm-filters adm-filters-one"
            }, [

                el("label", {
                    text: "Filter bonuses"
                }),

                filter

            ]),

            ...(cards.length
                ? cards
                : [
                    el("div", {
                        class: "adm-empty",
                        text: "No bonuses found for this filter."
                    })
                ]),

            el("div", {
                class: "adm-pager"
            }, [

                actionButton(
                    "Previous",
                    function() {
                        partnerBonusState.offset = Math.max(
                            0,
                            partnerBonusState.offset - partnerBonusState.limit
                        );

                        renderPartnerBonuses();
                    }
                ),

                el("span", {
                    class: "adm-muted",
                    text: "Page " +
                        (partnerBonusState.offset / partnerBonusState.limit + 1)
                }),

                actionButton(
                    "Next",
                    function() {

                        if ((bonuses || []).length === partnerBonusState.limit) {

                            partnerBonusState.offset += partnerBonusState.limit;

                            renderPartnerBonuses();

                        }

                    }
                )

            ])

        );

    } catch (error) {

        handleError(error);

    }

}
let referralWithdrawalStatus = "all";
async function renderReferralWithdrawals() {

    const view = $("view");

    view.replaceChildren(
        el("h1", {
            class: "adm-page-title",
            text: "Referral Withdrawals"
        }),

        el("p", {
            class: "adm-page-sub",
            text: "Review partner withdrawal requests and manage payouts."
        }),

        el("p", {
            class: "adm-muted",
            text: "Loading withdrawal requests..."
        })
    );

    try {

        const withdrawals = await rpc("admin_get_referral_withdrawals");

        const filter = el("select", {
            id: "referral-withdrawal-filter"
        }, [

            el("option", { value: "all", text: "All Withdrawals" }),
            el("option", { value: "pending", text: "Pending" }),
            el("option", { value: "approved", text: "Approved" }),
            el("option", { value: "processing", text: "Processing" }),
            el("option", { value: "paid", text: "Paid" }),
            el("option", { value: "rejected", text: "Rejected" })

        ]);

        filter.value = referralWithdrawalStatus;

        filter.addEventListener("change", function() {
            referralWithdrawalStatus = filter.value;
            renderReferralWithdrawals();
        });

        const filtered = referralWithdrawalStatus === "all"
            ? (withdrawals || [])
            : (withdrawals || []).filter(function(item) {
                return item.status === referralWithdrawalStatus;
            });

        const cards = filtered.map(function(item) {

            const status = item.status;

            const children = [

                el("div", {
                    class: "adm-card-head"
                }, [

                    el("strong", {
                        text: item.partner_name
                    }),

                    el("span", {
                        class: "adm-badge " +
                            (
                                status === "paid"
                                    ? "adm-badge-ok"
                                    : status === "rejected"
                                        ? "adm-badge-bad"
                                        : "adm-badge-warn"
                            ),
                        text: prettyStatus(status)
                    })

                ]),

                el("div", {
                    class: "adm-card-body"
                }, [

                    el("h3", {
                        text: money(item.amount)
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Email: " + (item.partner_email || "N/A")
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Phone: " + (item.partner_phone || "N/A")
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Bank: " + (item.bank_name || "N/A")
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Account name: " + (item.account_name || "N/A")
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Account number: " + (item.account_number || "N/A")
                    }),

                    el("p", {
                        class: "adm-line",
                        text: "Requested: " + formatStamp(item.requested_at)
                    }),

                    item.payment_reference
                        ? el("p", {
                            class: "adm-line",
                            text: "Payment reference: " + item.payment_reference
                        })
                        : null,

                    item.admin_note
                        ? el("p", {
                            class: "adm-line",
                            text: "Admin note: " + item.admin_note
                        })
                        : null

                ])

            ];

            const actions = [];

            async function rejectWithdrawal() {

                const reason = prompt("Enter rejection reason:");

                if (!reason || reason.trim().length < 3) return;

                try {

                    await rpc("admin_reject_referral_withdrawal", {
                        p_withdrawal_id: item.withdrawal_id,
                        p_reason: reason.trim()
                    });

                    await renderReferralWithdrawals();

                } catch (error) {
                    handleError(error);
                }

            }

            if (status === "pending") {

                actions.push(

                    actionButton("Approve", async function() {

                        if (!confirm("Approve this withdrawal?")) return;

                        try {

                            await rpc("admin_approve_referral_withdrawal", {
                                p_withdrawal_id: item.withdrawal_id
                            });

                            await renderReferralWithdrawals();

                        } catch (error) {
                            handleError(error);
                        }

                    }, "adm-btn-gold"),

                    actionButton("Reject", rejectWithdrawal, "adm-btn-warn")

                );

            }

            if (status === "approved") {

                actions.push(

                    actionButton("Start Processing", async function() {

                        if (!confirm("Start processing this payout?")) return;

                        try {

                            await rpc("admin_process_referral_withdrawal", {
                                p_withdrawal_id: item.withdrawal_id
                            });

                            await renderReferralWithdrawals();

                        } catch (error) {
                            handleError(error);
                        }

                    }, "adm-btn-gold"),

                    actionButton("Reject", rejectWithdrawal, "adm-btn-warn")

                );

            }

            if (status === "processing") {

                actions.push(

                    actionButton("Mark as Paid", async function() {

                        const reference = prompt(
                            "Enter the bank transfer payment reference:"
                        );

                        if (!reference || reference.trim().length < 3) return;

                        try {

                            await rpc("admin_complete_referral_withdrawal", {
                                p_withdrawal_id: item.withdrawal_id,
                                p_payment_reference: reference.trim()
                            });

                            await renderReferralWithdrawals();

                        } catch (error) {
                            handleError(error);
                        }

                    }, "adm-btn-gold"),

                    actionButton("Reject", rejectWithdrawal, "adm-btn-warn")

                );

            }

            if (actions.length) {

                children.push(
                    el("div", {
                        class: "adm-card-actions"
                    }, actions)
                );

            }

            return el("article", {
                class: "adm-card"
            }, children);

        });

        view.replaceChildren(

            el("h1", {
                class: "adm-page-title",
                text: "Referral Withdrawals"
            }),

            el("p", {
                class: "adm-page-sub",
                text: "Review partner withdrawal requests and manage payouts."
            }),

            el("div", {
                class: "adm-filters adm-filters-one"
            }, [

                el("label", {
                    text: "Filter withdrawals"
                }),

                filter

            ]),

            ...(cards.length
                ? cards
                : [
                    el("div", {
                        class: "adm-empty",
                        text: "No withdrawals found for this status."
                    })
                ])

        );

    } catch (error) {

        handleError(error);

    }

}
// AWARD BONUS

async function awardPartnerBonus() {

    const partnerId = $("bonus-partner").value;
    const title = $("bonus-title").value.trim();
    const amount = Number($("bonus-amount").value);
    const message = $("bonus-message").value.trim();

    if (!partnerId) {
        toast("Please select an active partner.", true);
        return;
    }

    if (!title || title.length < 3) {
        toast("Please enter a valid bonus title.", true);
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        toast("Please enter a valid bonus amount.", true);
        return;
    }

    if (message.length < 3) {
        toast("Please enter a congratulatory message.", true);
        return;
    }

    const button = $("view").querySelector(
        "button.adm-btn-gold"
    );

    button.disabled = true;
    button.textContent = "Awarding...";

    try {

        await rpc("admin_award_referral_partner_bonus", {

            p_partner_id: partnerId,

            p_bonus_title: title,

            p_bonus_amount: amount,

            p_congratulatory_message: message

        });

        toast("Partner bonus awarded successfully.");

        partnerBonusState.status = "all";
        partnerBonusState.offset = 0;

        renderPartnerBonuses();

    } catch (error) {

        handleError(error);

        button.disabled = false;
        button.textContent = "Award Bonus";

    }

}


// REVOKE PENDING BONUS

function revokePartnerBonus(bonusId) {

    openModal({

        title: "Revoke Partner Bonus",

        message: "Are you sure you want to revoke this pending bonus? This action cannot be used on an already claimed bonus.",

        confirmText: "Revoke Bonus",

        onConfirm: async function() {

            await rpc("admin_revoke_referral_partner_bonus", {
                p_bonus_id: bonusId
            });

            toast("Partner bonus revoked.");

        },

        onDone: renderPartnerBonuses

    });

}

// ---------------------------------------------------------
// UNFOLD TICKETING
// ---------------------------------------------------------

const unfoldState = { editionId: null, status: "all", search: "", offset: 0 };

function ufBadge(status) {

    const kind = {
        paid: "ok", valid: "ok", sent: "ok", open: "ok", approved: "ok",
        checked_in: "info", refunded: "info", test: "info",
        pending: "warn", sending: "warn", not_sent: "warn", needs_review: "warn", "not approved": "warn",
        failed: "bad", expired: "bad", cancelled: "bad", closed: "bad"
    }[status] || "";

    return el("span", {
        class: "adm-badge adm-badge-" + kind,
        text: String(status || "unknown").replace(/_/g, " ")
    });

}

function ufField(label, input) {
    return el("div", {}, [el("label", { text: label }), input]);
}

function ufInput(type, value, extra) {

    return el("input", Object.assign({
        type: type,
        value: value === null || value === undefined ? "" : String(value)
    }, extra || {}));

}

const UF_DATE_STYLE = "width:100%;padding:11px 13px;font:inherit;font-size:15px;border:1px solid #d5deea;border-radius:8px;background:#fff;color:#172f50";

// Launch controls: approve, open and close sales
function ufSalesCard(edition, reload) {

    function act(label, message, call, cssClass) {

        return actionButton(label, function() {

            openModal({
                title: label + "?",
                message: message,
                confirmText: label,
                onConfirm: call,
                onDone: function() { toast("Done."); reload(); }
            });

        }, cssClass || "adm-btn-gold");

    }

    const badges = [ufBadge(edition.sales_open ? "open" : "closed")];

    if (edition.is_test) {
        badges.push(ufBadge("test"));
    } else {
        badges.push(ufBadge(edition.launch_approved ? "approved" : "not approved"));
    }

    const buttons = [];

    if (!edition.is_test && !edition.launch_approved) {

        buttons.push(act(
            "Approve launch",
            "Confirm that the venue, capacity, date and arrangements are final. This does not open sales yet.",
            function() {
                return rpc("admin_unfold_set_launch_approved", { p_edition_id: edition.id, p_approved: true });
            }
        ));

    }

    if (!edition.is_test && edition.launch_approved && !edition.sales_open) {

        buttons.push(act(
            "Withdraw approval",
            "Sales cannot be opened again until you approve the launch again.",
            function() {
                return rpc("admin_unfold_set_launch_approved", { p_edition_id: edition.id, p_approved: false });
            },
            "adm-btn-warn"
        ));

    }

    if (!edition.sales_open) {

        buttons.push(act(
            "Open ticket sales",
            edition.is_test
                ? "This is the TEST edition. Payments made on it are real card charges, so keep the window short."
                : "Customers will be able to buy and pay for real tickets for this edition immediately.",
            function() {
                return rpc("admin_unfold_set_sales", { p_edition_id: edition.id, p_open: true });
            }
        ));

    } else {

        buttons.push(act(
            "Close ticket sales",
            "Nobody will be able to start a new purchase. Tickets already sold are not affected.",
            function() {
                return rpc("admin_unfold_set_sales", { p_edition_id: edition.id, p_open: false });
            },
            "adm-btn-warn"
        ));

    }

    return el("article", { class: "adm-card" }, [
        el("div", { class: "adm-card-body" }, [
            el("h3", { text: "Ticket sales" }),
            el("div", { class: "adm-badges" }, badges),
            el("p", {
                class: "adm-muted",
                text: "A real edition can only open once it is approved and its date, time and venue are filled in."
            })
        ]),
        el("div", { class: "adm-card-actions" }, buttons)
    ]);

}

// Price, allocation and limits for one ticket category
function ufCategoryCard(category, reload) {

    const price = ufInput("number", category.price, { min: "1", step: "1" });
    const allocation = ufInput("number", category.allocation, { min: "0", step: "1" });
    const maxPer = ufInput("number", category.max_per_order, { min: "1", max: "50", step: "1" });
    const active = el("input", { type: "checkbox" });
    active.checked = !!category.is_active;

    const save = actionButton("Save ticket settings", async function() {

        if (price.value === "" || allocation.value === "" || maxPer.value === "") {
            toast("Please fill in the price, allocation and maximum per order.", true);
            return;
        }

        save.disabled = true;

        try {

            await rpc("admin_unfold_update_category", {
                p_category_id: category.id,
                p_price: Number(price.value),
                p_allocation: Math.trunc(Number(allocation.value)),
                p_max_per_order: Math.trunc(Number(maxPer.value)),
                p_is_active: active.checked
            });

            toast("Ticket settings saved.");
            reload();

        } catch (error) {
            save.disabled = false;
            handleError(error);
        }

    }, "adm-btn-gold");

    return el("article", { class: "adm-card" }, [
        el("div", { class: "adm-card-body" }, [
            el("h3", { text: category.name }),
            el("p", {
                class: "adm-line",
                text: "Sold: " + category.sold + "  \u00B7  On hold: " + category.held
            }),
            ufField("Price per ticket (\u20A6)", price),
            ufField("Total tickets available (allocation)", allocation),
            ufField("Maximum tickets per order", maxPer),
            el("label", { class: "adm-check" }, [active, "On sale"]),
            el("p", { class: "adm-muted", text: "A new price applies to new orders only. Allocation cannot go below tickets sold or on hold." }),
            save
        ])
    ]);

}

// Date, time and venue (shown in ticket emails)
function ufDetailsCard(edition, reload) {

    const date = ufInput("date", edition.event_date, { style: UF_DATE_STYLE });
    const time = ufInput("text", edition.event_time, { placeholder: "e.g. 3:00 PM", maxlength: "60" });
    const venue = ufInput("text", edition.venue_name, { placeholder: "Venue name", maxlength: "160" });
    const address = ufInput("text", edition.venue_address, { placeholder: "Street address, city", maxlength: "240" });

    const save = actionButton("Save event details", async function() {

        save.disabled = true;

        try {

            await rpc("admin_unfold_update_event_details", {
                p_edition_id: edition.id,
                p_event_date: date.value || null,
                p_event_time: time.value,
                p_venue_name: venue.value,
                p_venue_address: address.value
            });

            toast("Event details saved.");
            reload();

        } catch (error) {
            save.disabled = false;
            handleError(error);
        }

    }, "adm-btn-gold");

    return el("article", { class: "adm-card" }, [
        el("div", { class: "adm-card-body" }, [
            el("h3", { text: "Event details" }),
            el("p", { class: "adm-muted", text: "These appear in ticket emails. Leave them empty until they are confirmed." }),
            ufField("Date", date),
            ufField("Time", time),
            ufField("Venue", venue),
            ufField("Address", address),
            save
        ])
    ]);

}

// ---------------------------------------------------------
// UNFOLD ORDER ACTIONS (replaces the old ufOrderCard function)
// ---------------------------------------------------------

function ufResendTickets(order) {

    openModal({
        title: "Resend tickets?",
        message: "The purchaser (" + order.purchaser_email + ") and every attendee will be emailed their tickets again.",
        confirmText: "Resend tickets",
        onConfirm: async function() {

            let session = loadSession();

            if (!session) throw new AuthError("Please sign in again.");

            if (session.expires_at - 60 < Date.now() / 1000) {
                await refreshSession();
                session = loadSession();
            }

            const response = await fetch(SUPABASE_URL + "/functions/v1/unfold-resend-tickets", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_KEY,
                    "Authorization": "Bearer " + session.access_token
                },
                body: JSON.stringify({ order_id: order.id })
            });

            const data = await response.json().catch(function() { return null; });

            if (!response.ok) {
                throw new Error((data && data.error) || "Could not resend the tickets.");
            }

        },
        onDone: function() { toast("Tickets sent again."); renderUnfold(); }
    });

}

function ufCancelOrder(order, refunded) {

    openModal({
        title: refunded ? "Cancel and mark as refunded?" : "Cancel this order?",
        message: refunded
            ? "Only continue after you have refunded " + money(order.total_amount) + " in Paystack. Every ticket on this order will stop working at the door and the seats return to sale."
            : "Every ticket on this order will stop working at the door and the seats return to sale. No refund is recorded.",
        reasonLabel: "Reason",
        confirmText: refunded ? "Cancel and mark refunded" : "Cancel order",
        onConfirm: function(reason) {
            return rpc("admin_unfold_cancel_order", {
                p_order_id: order.id,
                p_refunded: refunded,
                p_reason: reason
            });
        },
        onDone: function() { toast("Order cancelled."); renderUnfold(); }
    });

}

function ufUndoCheckin(ticket) {

    openModal({
        title: "Undo check-in?",
        message: ticket.attendee_name + " (" + ticket.ticket_number + ") will be marked as not arrived.",
        confirmText: "Undo check-in",
        onConfirm: async function() {

            const result = await rpc("unfold_undo_checkin", { p_ticket_number: ticket.ticket_number });

            if (!result || result.result !== "undone") {
                throw new Error("Could not undo this check-in.");
            }

        },
        onDone: function() { toast("Check-in undone."); renderUnfold(); }
    });

}

function ufOrderCard(order) {

    const tickets = el("div", { class: "adm-details", hidden: true });

    const toggle = actionButton("View tickets", function() {

        tickets.hidden = !tickets.hidden;

        if (tickets.hidden) return;

        if (!order.tickets.length) {
            tickets.replaceChildren(el("p", { class: "adm-muted", text: "No tickets issued for this order." }));
            return;
        }

        tickets.replaceChildren.apply(tickets, order.tickets.map(function(ticket) {

            const line = [
                ticket.attendee_name + "  \u00B7  " + ticket.attendee_email + "  ",
                ufBadge(ticket.status)
            ];

            if (ticket.status === "checked_in") {
                line.push(" ");
                line.push(actionButton("Undo check-in", function() { ufUndoCheckin(ticket); }));
            }

            return el("div", { class: "adm-kv" }, [
                el("dt", { text: ticket.ticket_number }),
                el("dd", {}, line)
            ]);

        }));

    });

    const actions = [toggle];

    if (order.status === "paid") {
        actions.push(actionButton("Resend tickets", function() { ufResendTickets(order); }));
    }

    if (order.status === "paid" || order.status === "needs_review") {
        actions.push(actionButton("Cancel + refunded", function() { ufCancelOrder(order, true); }, "adm-btn-warn"));
        actions.push(actionButton("Cancel (no refund)", function() { ufCancelOrder(order, false); }, "adm-btn-warn"));
    }

    return el("article", { class: "adm-card" }, [

        el("div", { class: "adm-card-head" }, [
            el("span", { class: "adm-ref", text: order.order_reference }),
            ufBadge(order.status)
        ]),

        el("div", { class: "adm-card-body" }, [
            el("h3", { text: order.purchaser_name }),
            el("p", { class: "adm-line", text: order.purchaser_email + "  \u00B7  " + (order.purchaser_phone || "no phone") }),
            el("p", { class: "adm-line", text: order.quantity + " \u00D7 " + order.category_name + "  \u00B7  " + money(order.total_amount) }),
            el("p", { class: "adm-line", text: "Ordered: " + formatStamp(order.created_at) + (order.paid_at ? "  \u00B7  Paid: " + formatStamp(order.paid_at) : "") }),
            el("div", { class: "adm-badges" }, [
                el("span", { class: "adm-badge", text: "Payment: " + String(order.payment_status || "unknown").replace(/_/g, " ") }),
                el("span", { class: "adm-badge", text: "Email:" }),
                ufBadge(order.email_status)
            ]),
            order.admin_note ? el("div", { class: "adm-message", text: order.admin_note }) : null
        ]),

        el("div", { class: "adm-card-actions" }, actions),
        tickets

    ]);

}


async function renderUnfold() {

    const view = $("view");

    view.replaceChildren(
        el("h1", { class: "adm-page-title", text: "UNFOLD" }),
        el("p", { class: "adm-page-sub", text: "Ticket sales, settings and orders for UNFOLD editions." }),
        el("p", { class: "adm-muted", text: "Loading..." })
    );

    let editions;

    try {
        editions = await rpc("admin_unfold_list_editions");
    } catch (error) {
        handleError(error);
        return;
    }

    if (!Array.isArray(editions) || editions.length === 0) {
        view.replaceChildren(
            el("h1", { class: "adm-page-title", text: "UNFOLD" }),
            el("div", { class: "adm-empty", text: "No UNFOLD editions found." })
        );
        return;
    }

    if (!editions.some(function(e) { return e.id === unfoldState.editionId; })) {
        unfoldState.editionId = (editions.find(function(e) { return !e.is_test; }) || editions[0]).id;
    }

    const edition = editions.find(function(e) { return e.id === unfoldState.editionId; });

    const editionSelect = el("select", { id: "uf-edition" }, editions.map(function(e) {
        return el("option", { value: e.id, text: e.name + (e.is_test ? " (TEST)" : "") });
    }));

    editionSelect.value = edition.id;

    editionSelect.addEventListener("change", function() {
        unfoldState.editionId = editionSelect.value;
        unfoldState.status = "all";
        unfoldState.search = "";
        unfoldState.offset = 0;
        renderUnfold();
    });

    let allocated = 0;
    let sold = 0;
    let held = 0;

    edition.categories.forEach(function(c) {
        allocated += Number(c.allocation);
        sold += Number(c.sold);
        held += Number(c.held);
    });

    const statusSelect = el("select", { id: "uf-status" }, [
        ["all", "All statuses"], ["paid", "Paid"], ["pending", "Pending"],
        ["needs_review", "Needs review"], ["expired", "Expired"],
        ["cancelled", "Cancelled"], ["refunded", "Refunded"]
    ].map(function(option) {
        return el("option", { value: option[0], text: option[1] });
    }));

    statusSelect.value = unfoldState.status;

    const searchInput = el("input", {
        type: "search",
        id: "uf-search",
        placeholder: "Reference, name, email or ticket number",
        value: unfoldState.search
    });

    const list = el("div", {});
    const pager = el("div", { class: "adm-pager" });

    view.replaceChildren.apply(view, [

        el("h1", { class: "adm-page-title", text: "UNFOLD" }),
        el("p", { class: "adm-page-sub", text: "Ticket sales, settings and orders for UNFOLD editions." }),

        el("div", { class: "adm-filters adm-filters-one" }, [
            ufField("Edition", editionSelect)
        ]),

        el("div", { class: "adm-grid" }, [
            statCard("Tickets sold", sold),
            statCard("On hold", held),
            statCard("Remaining", Math.max(allocated - sold - held, 0)),
            statCard("Checked in", edition.checked_in)
        ]),

        edition.needs_review > 0
            ? el("div", { class: "adm-form-error", text: edition.needs_review + " order(s) are marked Needs review: payment was received but the order could not be completed. Please check and refund if needed." })
            : null,

        el("h2", { class: "adm-section-title", text: "Sales and settings" }),
        ufSalesCard(edition, renderUnfold)

    ].concat(
        edition.categories.map(function(c) { return ufCategoryCard(c, renderUnfold); }),
        [
            ufDetailsCard(edition, renderUnfold),

            el("h2", { class: "adm-section-title", text: "Orders" }),

            el("div", { class: "adm-filters" }, [
                ufField("Status", statusSelect),
                ufField("Search", searchInput),
                el("span", {})
            ]),

            list,
            pager
        ]
    ).filter(Boolean));

    async function loadOrders() {

        list.replaceChildren(el("p", { class: "adm-muted", text: "Loading orders..." }));
        pager.replaceChildren();

        let result;

        try {

            result = await rpc("admin_unfold_get_orders", {
                p_edition_id: edition.id,
                p_status: unfoldState.status === "all" ? null : unfoldState.status,
                p_search: unfoldState.search || null,
                p_limit: PAGE_SIZE,
                p_offset: unfoldState.offset
            });

        } catch (error) {
            list.replaceChildren();
            handleError(error);
            return;
        }

        const orders = result.orders || [];
        const total = Number(result.total || 0);

        list.replaceChildren();

        if (!orders.length) {
            list.appendChild(el("div", { class: "adm-empty", text: "No orders found." }));
        }

        orders.forEach(function(order) {
            list.appendChild(ufOrderCard(order));
        });

        const from = total === 0 ? 0 : unfoldState.offset + 1;
        const to = Math.min(unfoldState.offset + PAGE_SIZE, total);

        pager.replaceChildren(
            el("button", {
                type: "button", class: "adm-btn adm-btn-light", text: "Previous",
                disabled: unfoldState.offset === 0,
                onClick: function() {
                    unfoldState.offset = Math.max(0, unfoldState.offset - PAGE_SIZE);
                    loadOrders();
                }
            }),
            el("span", { class: "adm-muted", text: from + " to " + to + " of " + total }),
            el("button", {
                type: "button", class: "adm-btn adm-btn-light", text: "Next",
                disabled: unfoldState.offset + PAGE_SIZE >= total,
                onClick: function() {
                    unfoldState.offset += PAGE_SIZE;
                    loadOrders();
                }
            })
        );

    }

    statusSelect.addEventListener("change", function() {
        unfoldState.status = statusSelect.value;
        unfoldState.offset = 0;
        loadOrders();
    });

    let searchTimer = null;

    searchInput.addEventListener("input", function() {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function() {
            unfoldState.search = searchInput.value.trim();
            unfoldState.offset = 0;
            loadOrders();
        }, 400);
    });

    loadOrders();

}




// ---------------------------------------------------------
// NAVIGATION
// ---------------------------------------------------------

const views = {
    overview: renderOverview,
    bookings: renderBookings,
    refunds: renderRefunds,
    enquiries: renderEnquiries,
    "custom-requests": renderCustomRequests,
    "referral-partners": renderReferralPartners,
    "partner-bonuses": renderPartnerBonuses,
    "referral-withdrawals": renderReferralWithdrawals,
    unfold: renderUnfold
    
};
function closeSidebar() {
    $("sidebar").classList.remove("open");
    $("menu-button").setAttribute("aria-expanded", "false");
}

function route() {

    const name = (location.hash || "#overview").slice(1);
    const current = views[name] ? name : "overview";

    document.querySelectorAll("#sidebar a").forEach(function(link) {
        link.classList.toggle("active", link.dataset.route === current);
    });

    closeSidebar();

    views[current]();

}

window.addEventListener("hashchange", function() {

    if (handleAuthHash()) return;

    if (!$("app").hidden) route();

});

$("menu-button").addEventListener("click", function() {

    const isOpen = $("sidebar").classList.toggle("open");

    $("menu-button").setAttribute("aria-expanded", isOpen ? "true" : "false");

});

$("logout-button").addEventListener("click", function() {
    clearSession();
    showLogin("");
});


// ---------------------------------------------------------
// SIGN IN FORM
// ---------------------------------------------------------

$("login-form").addEventListener("submit", async function(event) {

    event.preventDefault();

    const button = $("login-button");
    const email = $("login-email").value.trim();
    const password = $("login-password").value;

    button.disabled = true;
    button.textContent = "Signing in...";

    try {

        await authRequest("password", { email: email, password: password }, email);

        await verifyAdmin();

        $("login-password").value = "";

        showApp();
        route();

    } catch (error) {

        clearSession();

        showLogin(
            error instanceof AuthError
                ? error.message
                : "We couldn't sign you in. Please check your connection and try again."
        );

    } finally {

        button.disabled = false;
        button.textContent = "Sign In";

    }

});


// ---------------------------------------------------------
// PASSWORD RESET
// 1. "Forgot your password?" asks Supabase to email a reset link.
//    The link returns to THIS page (whatever address it is served from),
//    so nothing here changes when the site moves to its real domain.
//    That address must be listed under Authentication > URL Configuration.
// 2. The link brings the person back with a temporary token in the address.
//    We keep it in memory only, remove it from the address bar, and use it
//    once to save the new password.
// ---------------------------------------------------------

let recoveryToken = null;

function readHashParameters() {

    const raw = location.hash.replace(/^#/, "");

    // Normal page links such as "#bookings" contain no "=" and are ignored
    if (raw.indexOf("=") === -1) return null;

    return new URLSearchParams(raw);

}

function showRecovery() {

    $("login-screen").hidden = true;
    $("app").hidden = true;
    $("recovery-screen").hidden = false;

}

// Looks at the address for a password reset link. Returns true if it handled one.
function handleAuthHash() {

    const hashParameters = readHashParameters();

    if (!hashParameters) return false;

    // Opened from a password reset email
    if (hashParameters.get("type") === "recovery" && hashParameters.get("access_token")) {

        recoveryToken = hashParameters.get("access_token");

        // Remove the token from the address bar and browser history
        history.replaceState(null, "", location.pathname + location.search);

        showRecovery();

        return true;

    }

    // The reset link was expired, already used, or not allowed
    if (hashParameters.get("error")) {

        history.replaceState(null, "", location.pathname + location.search);

        showLogin(
            hashParameters.get("error_code") === "otp_expired"
                ? "That reset link has expired or was already used. Enter your email and tap \"Forgot your password?\" for a new one."
                : (hashParameters.get("error_description") || "That reset link is not valid. Please request a new one.")
        );

        return true;

    }

    return false;

}

$("forgot-button").addEventListener("click", async function() {

    const email = $("login-email").value.trim();

    if (!email) {
        showLogin("Enter your email address above first, then tap \"Forgot your password?\".");
        return;
    }

    const button = $("forgot-button");

    button.disabled = true;
    button.textContent = "Sending...";

    try {

        const response = await fetch(
            SUPABASE_URL + "/auth/v1/recover?redirect_to=" +
                encodeURIComponent(location.origin + location.pathname),
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_KEY
                },
                body: JSON.stringify({ email: email })
            }
        );

        const data = await response.json().catch(function() {
            return null;
        });

        if (response.status === 429) {

            showLogin("Too many reset emails were requested. Please wait a while and try again.");

        } else if (!response.ok) {

            // Show the real reason (for example "Email address not authorized"
            // or a wrong key) so a failure is never mistaken for success
            showLogin(
                (data && (data.msg || data.message || data.error_description)) ||
                "We couldn't send the reset email. Please try again later."
            );

        } else {

            // The same message whether or not the account exists (no account guessing)
            showLogin("If that email has an admin account, a reset link is on its way. Check your inbox and spam folder.", "ok");

        }

    } catch (error) {

        showLogin("We couldn't reach our servers. Please check your connection and try again.");

    } finally {

        button.disabled = false;
        button.textContent = "Forgot your password?";

    }

});

$("recovery-form").addEventListener("submit", async function(event) {

    event.preventDefault();

    const errorBox = $("recovery-error");
    const button = $("recovery-button");
    const password = $("recovery-password").value;
    const confirmation = $("recovery-password-2").value;

    errorBox.hidden = true;

    if (password.length < 10) {
        errorBox.textContent = "Please use at least 10 characters.";
        errorBox.hidden = false;
        return;
    }

    if (password !== confirmation) {
        errorBox.textContent = "The two passwords do not match.";
        errorBox.hidden = false;
        return;
    }

    if (!recoveryToken) {
        showLogin("This reset link is no longer valid. Please request a new one.");
        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {

        const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_KEY,
                "Authorization": "Bearer " + recoveryToken
            },
            body: JSON.stringify({ password: password })
        });

        const data = await response.json().catch(function() {
            return null;
        });

        if (!response.ok) {

            errorBox.textContent =
                (data && (data.msg || data.message || data.error_description)) ||
                "We couldn't change your password. Please request a new link.";
            errorBox.hidden = false;

            return;

        }

        recoveryToken = null;
        $("recovery-password").value = "";
        $("recovery-password-2").value = "";

        showLogin("Your password has been changed. Please sign in.", "ok");

    } catch (error) {

        errorBox.textContent = "We couldn't reach our servers. Please check your connection and try again.";
        errorBox.hidden = false;

    } finally {

        button.disabled = false;
        button.textContent = "Save New Password";

    }

});


// ---------------------------------------------------------
// START
// ---------------------------------------------------------

(async function start() {

    // Opened from a password reset email (or an expired reset link)
    if (handleAuthHash()) return;

    if (!loadSession()) {
        showLogin("");
        return;
    }

    try {
        await verifyAdmin();
        showApp();
        route();
    } catch (error) {
        clearSession();
        showLogin("");
    }

})();

})();
