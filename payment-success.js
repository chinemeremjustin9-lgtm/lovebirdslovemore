// LOVEBIRDSLOVEMORE PAYMENT SUCCESS PAGE
// Shows the customer the REAL payment status, read from the backend.
// The address in the browser is never trusted on its own.


// ---------------------------------------------------------
// SETTINGS (the only two lines you need to edit)
// ---------------------------------------------------------

// Your Supabase project URL (Project Settings > API)
const SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_).
// This key is safe to keep in website code.
// NEVER paste your secret or service_role key here.
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";


// How long we keep checking while the payment is still pending
const CHECK_EVERY_MS = 3000;
const MAX_CHECKS = 20;          // 20 checks x 3 seconds = about 1 minute


// ---------------------------------------------------------
// STATE SWITCHING
// ---------------------------------------------------------

const STATES = ["loading", "success", "failed", "slow", "notfound", "error"];

function showState(name) {
    STATES.forEach(function(state) {
        const element = document.getElementById("ps-" + state);
        if (element) element.hidden = (state !== name);
    });
}


// ---------------------------------------------------------
// HELPERS
// ---------------------------------------------------------

function getReference() {
    const params = new URLSearchParams(window.location.search);

    // Paystack may add "trxref" and "reference" to the address
    const value = params.get("reference") || params.get("trxref") || "";

    return value.trim().slice(0, 60);
}

function formatPrice(amount) {
    return "\u20A6" + Number(amount).toLocaleString("en-NG");
}

function setText(id, text) {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
}

// Ask the backend for the safe payment status
async function fetchPaymentStatus(reference) {

    const response = await fetch(
        SUPABASE_URL + "/rest/v1/rpc/get_payment_status",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_PUBLISHABLE_KEY
            },
            body: JSON.stringify({ p_reference: reference })
        }
    );

    if (!response.ok) {
        throw new Error("Status request failed: " + response.status);
    }

    return response.json();
}

// Show the confirmed booking details
function renderSuccess(result) {

    setText("ps-order-ref", result.order_reference || "-");
    setText("ps-amount", formatPrice(result.amount));

    const list = document.getElementById("ps-bookings");
    list.innerHTML = "";

    (result.bookings || []).forEach(function(booking) {
        const item = document.createElement("li");

        const name = document.createElement("strong");
        name.textContent = booking.service;

        const reference = document.createElement("span");
        reference.textContent = booking.reference;

        item.appendChild(name);
        item.appendChild(reference);
        list.appendChild(item);
    });

    // The payment is done, so the cart can be emptied
    try {
        localStorage.removeItem("lovebirdCart");
    } catch (error) {
        // storage not available, nothing to do
    }

    const cartCount = document.getElementById("cart-count");
    if (cartCount) cartCount.textContent = "0";

// The second button depends on what was bought
    const exploreButton = document.querySelector("#ps-success .payment-success-btn-outline");

    if (exploreButton && result.order_type === "emotional_support") {
        exploreButton.textContent = "Explore More Emotional Support";
        exploreButton.href = "emotional-support.html";
    }
    showState("success");
}


// ---------------------------------------------------------
// MAIN CHECK (repeats while the payment is still pending)
// ---------------------------------------------------------

let checking = false;

async function checkPayment() {

    if (checking) return;
    checking = true;

    const reference = getReference();

    if (!reference) {
        showState("notfound");
        checking = false;
        return;
    }

    setText("ps-slow-ref", reference);
    showState("loading");

    try {

        for (let attempt = 1; attempt <= MAX_CHECKS; attempt++) {

            const result = await fetchPaymentStatus(reference);

            if (!result || result.found === false) {
                showState("notfound");
                checking = false;
                return;
            }

            if (result.payment_status === "successful") {
                renderSuccess(result);
                checking = false;
                return;
            }

            if (result.payment_status === "failed") {
                showState("failed");
                checking = false;
                return;
            }

            // still pending: wait, then check again
            await new Promise(function(resolve) {
                setTimeout(resolve, CHECK_EVERY_MS);
            });
        }

        // waited long enough, still pending
        showState("slow");

    } catch (error) {
        console.error(error);
        showState("error");
    }

    checking = false;
}


// ---------------------------------------------------------
// START
// ---------------------------------------------------------

const retryButton = document.getElementById("ps-retry");
if (retryButton) retryButton.addEventListener("click", checkPayment);

const checkAgainButton = document.getElementById("ps-check-again");
if (checkAgainButton) checkAgainButton.addEventListener("click", checkPayment);

checkPayment();
