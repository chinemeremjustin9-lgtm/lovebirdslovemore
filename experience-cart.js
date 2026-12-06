// LOVEBIRDSLOVEMORE CART SYSTEM

// Retrieve saved bookings
function getCart() {
    try {
        return JSON.parse(localStorage.getItem("lovebirdCart")) || [];
    } catch (error) {
        return [];
    }
}


// Format prices
function formatPrice(amount) {
    return "₦" + Number(amount).toLocaleString("en-NG");
}


// Prevent customer information from being interpreted as HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}

// DISPLAY CART BOOKINGS
function displayCart() {

    const cart = getCart();

    const cartItems = document.getElementById("cart-items");
    const emptyCart = document.getElementById("empty-cart");
    const cartSummary = document.getElementById("cart-summary");
    const checkoutSection = document.getElementById("checkout-section");

    const cartCount = document.getElementById("cart-count");
    const cartItemCount = document.getElementById("cart-item-count");
    const summaryBookingCount = document.getElementById("summary-booking-count");
    const cartTotal = document.getElementById("cart-total");

    const total = cart.reduce(function(sum, booking) {
        return sum + Number(booking.price || 0);
    }, 0);

    if (cartCount) cartCount.textContent = cart.length;

    if (cartItemCount) {
        cartItemCount.textContent =
            cart.length + (cart.length === 1 ? " individual booking" : " individual bookings");
    }

    if (summaryBookingCount) summaryBookingCount.textContent = cart.length;

    if (cartTotal) cartTotal.textContent = formatPrice(total);

    if (cart.length === 0) {
        cartItems.innerHTML = "";
        emptyCart.hidden = false;
        cartSummary.hidden = true;
        checkoutSection.hidden = true;
        return;
    }

    emptyCart.hidden = true;
    cartSummary.hidden = false;
    checkoutSection.hidden = false;
cartItems.innerHTML = cart.map(function(booking) {
    
    function detail(label, value) {
        if (!value) return "";
        return `
            <p>
                <strong>${label}:</strong>
                ${escapeHTML(value)}
            </p>
        `;
    }
    
    function detailSection(title, content) {
        if (!content.trim()) return "";
        return `
            <div class="cart-detail-section">
                <h4>${title}</h4>
                <div class="cart-item-details">
                    ${content}
                </div>
            </div>
        `;
    }
    
    const recipientDetails =
        detail("Recipient", booking.recipientName) +
        detail("Relationship", booking.relationship) +
        detail("Known As", booking.familiarName) +
        detail("Primary Phone", booking.phone) +
        detail("Alternative Phone", booking.alternativePhone);
    
    const callDetails =
        detail("Language", booking.language) +
        detail("Preferred Date", booking.preferredDate) +
        detail("Preferred Time", booking.preferredTime) +
        detail("Additional Instructions", booking.instructions);
    
    const occasionDetails =
        detail("Occasion", booking.occasion) +
        detail("Other Occasion Details", booking.otherOccasion);
    
    const songDetails =
        detail("Song Preference", booking.songPreference === "yes" ?
            "Yes" : booking.songPreference === "no" ? "No" : "") +
        detail("Song Title", booking.songTitle) +
        detail("Artist", booking.songArtist) +
        detail("Dedication", booking.songMessage);
    
    return `
        <div class="cart-item">

            <div class="cart-item-header">
                <div>
                    <p class="cart-item-label">SELECTED EXPERIENCE</p>
                    <h3>${escapeHTML(booking.experience)}</h3>
                </div>
                <strong>${formatPrice(booking.price)}</strong>
            </div>

            ${detailSection("Recipient Information", recipientDetails)}

            ${detailSection("Call Intention", detail("Message", booking.intention))}

            ${detailSection("Call Preferences", callDetails)}

            ${detailSection("Special Occasion", occasionDetails)}

            ${detailSection("Song Preferences", songDetails)}

           <div class="cart-item-actions">

    <button
        type="button"
        class="edit-booking"
        data-edit-id="${escapeHTML(booking.id)}">

        <i class="fas fa-pen"></i>
        Edit Booking

    </button>

    <button
        type="button"
        class="remove-booking"
        data-remove-id="${escapeHTML(booking.id)}">

        <i class="fas fa-trash-alt"></i>
        Remove Booking

   </button>

</div>

        </div>
    `;
    
}).join("");
    
    // ACTIVATE REVEAL ANIMATIONS FOR CART BOOKINGS
    if (window.observeRevealElements) {
        window.observeRevealElements(cartItems);
    }
    
    }
    
    // EDIT AND REMOVE BOOKINGS
    const cartItemsElement = document.getElementById("cart-items");
    
    if (cartItemsElement) {
        cartItemsElement.addEventListener("click", function(event) {
        // EDIT BOOKING
        const editButton = event.target.closest(".edit-booking");

        if (editButton) {

            const bookingId = editButton.dataset.editId;

            const booking = getCart().find(function(item) {
                return String(item.id) === String(bookingId);
            });

            if (!booking) return;

            if (!booking.experienceSlug) {
                alert("This booking cannot be edited. Please select the experience again.");
                return;
            }

            window.location.href =
                "experience-booking.html?experience=" +
                encodeURIComponent(booking.experienceSlug) +
                "&edit=" + encodeURIComponent(booking.id);

            return;
        }

        // REMOVE BOOKING
        const removeButton = event.target.closest(".remove-booking");

        if (!removeButton) return;

        const bookingId = removeButton.dataset.removeId;

        let cart = getCart();

        cart = cart.filter(function(booking) {
            return String(booking.id) !== String(bookingId);
        });

        localStorage.setItem("lovebirdCart", JSON.stringify(cart));

        displayCart();

    });

};
// CHECKOUT FORM VALIDATION AND PAYMENT
// (replaces your old "CHECKOUT FORM VALIDATION" block)

// ---------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------

// Your Supabase project URL
const SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_). Safe in website code.
// NEVER paste your secret or service_role key here.
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

// The name of your deployed payment function in Supabase
const CHECKOUT_FUNCTION = "smart-worker";


// ---------------------------------------------------------
// MATCH EACH EXPERIENCE TO ITS CODE IN THE DATABASE
// ---------------------------------------------------------

const SERVICE_CODES = {
    "birthday": "BIRTHDAY",
    "birthday-love": "BIRTHDAY_LOVE",
    "anniversary": "ANNIVERSARY",
    "love": "LOVE_CALL",
    "check-up": "CHECKUP",
    "apology": "APOLOGY",
    "loyalty-test": "LOYALTY_TEST",
    "reconciliation": "RECONCILIATION",
    "appreciation": "APPRECIATION",
    "exam-success": "EXAM_SUCCESS",
    "special-seasons": "SPECIAL_SEASONS"
};


// ---------------------------------------------------------
// HELPERS
// ---------------------------------------------------------

function cleanText(value) {
    return String(value ?? "").trim();
}

// Turns one saved cart booking into the format the backend expects.
// Note: the price is NOT sent. The backend always uses its own price.
function buildCheckoutItem(booking) {

    const songChosen = booking.songPreference === "yes";

    const song = songChosen
        ? [cleanText(booking.songTitle), cleanText(booking.songArtist)]
            .filter(Boolean)
            .join(" - ")
        : "";

    return {
        service_code: SERVICE_CODES[booking.experienceSlug] || "",
        preferred_date: cleanText(booking.preferredDate),
        preferred_time: cleanText(booking.preferredTime),
        preferred_language: cleanText(booking.language),
        recipient_name: cleanText(booking.recipientName),
        recipient_phone: cleanText(booking.phone),
        alternative_phone: cleanText(booking.alternativePhone),
        relationship: cleanText(booking.relationship),
        known_as: cleanText(booking.familiarName),
        intention: cleanText(booking.intention),
        additional_instructions: cleanText(booking.instructions),
        occasion: cleanText(booking.occasion),
        other_occasion: cleanText(booking.otherOccasion),
        music_preferences: song,
        music_instructions: songChosen ? cleanText(booking.songMessage) : ""
    };
}

// Makes "Booking 2: ..." messages say which booking they mean
function friendlyError(message, cart) {
    return String(message).replace(/Booking (\d+):/, function(match, number) {
        const booking = cart[Number(number) - 1];

        if (!booking) return match;

        return "Booking " + number + " (" + booking.experience +
            " for " + booking.recipientName + "):";
    });
}


// ---------------------------------------------------------
// CHECKOUT FORM
// ---------------------------------------------------------

const checkoutForm = document.getElementById("checkout-form");

if (checkoutForm) {

    const payButton = document.getElementById("proceed-to-payment");
    const payButtonHTML = payButton ? payButton.innerHTML : "";

    function resetPayButton() {
        if (!payButton) return;
        payButton.disabled = false;
        payButton.innerHTML = payButtonHTML;
    }

    // If the customer presses Back from Paystack, make the button work again
    window.addEventListener("pageshow", function(event) {
        if (event.persisted) resetPayButton();
    });

    checkoutForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const cart = getCart();

        // CHECK EMPTY CART
        if (cart.length === 0) {
            alert("Your cart is empty. Please add an experience first.");
            return;
        }

        // CUSTOMER DETAILS
        const customerName = document.getElementById("customer-name").value.trim();
        const customerEmail = document.getElementById("customer-email").value.trim();
        const customerPhone = document.getElementById("customer-phone").value.trim();

        // CHECK FULL NAME (first and last name, each at least 2 characters)
        if (!/^\S{2,}(\s+\S{2,})+$/.test(customerName)) {
            alert("Please enter your full name, including your first and last name.");
            return;
        }

        // CHECK PHONE NUMBER
        const phoneDigits = customerPhone.replace(/\D/g, "");

        if (phoneDigits.length < 10 || phoneDigits.length > 15) {
            alert("Please enter a valid phone number.");
            return;
        }

        // CHECK BOOKING POLICIES
        const policyAcceptance = document.getElementById("policy-acceptance");

        if (!policyAcceptance.checked) {
            alert("Please read and accept our booking policies before proceeding.");
            return;
        }

        // MARKETING CONSENT (optional)
        const marketingConsent = document.getElementById("marketing-consent");

        // STOP DOUBLE CLICKS (each click would create a new order)
        if (payButton) {
            payButton.disabled = true;
            payButton.textContent = "Please wait...";
        }

        try {

            const response = await fetch(
                SUPABASE_URL + "/functions/v1/" + CHECKOUT_FUNCTION,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "apikey": SUPABASE_PUBLISHABLE_KEY
                    },
                    body: JSON.stringify({
                        customer_name: customerName,
                        customer_email: customerEmail,
                        customer_phone: customerPhone,
                        policy_accepted: policyAcceptance.checked,
                        marketing_consent: marketingConsent ? marketingConsent.checked : false,
                        items: cart.map(buildCheckoutItem)
                    })
                }
            );

            const result = await response.json().catch(function() {
                return null;
            });

            if (!response.ok || !result || !result.authorization_url) {
                alert(friendlyError(
                    (result && result.error) ||
                    "We couldn't start your payment. Please try again.",
                    cart
                ));
                resetPayButton();
                return;
            }

            // Send the customer to Paystack to pay
            window.location.href = result.authorization_url;

        } catch (error) {

            console.error(error);
            alert("We couldn't reach our payment service. Please check your internet connection and try again.");
            resetPayButton();

        }

    });

}


// INITIALISE CART
displayCart();

(function () {
  const params = new URLSearchParams(window.location.search);
  const referralCode = params.get("ref");

  if (referralCode && /^LB[A-Z0-9]{8}$/i.test(referralCode)) {
    localStorage.setItem(
      "lovebirdReferralCode",
      referralCode.toUpperCase()
    );
  }
})();

(function () {
  const code = localStorage.getItem("lovebirdReferralCode");

  if (!code) return;

  const trackingKey = "lovebirdTracked_" + code;

  if (sessionStorage.getItem(trackingKey)) return;

  fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/rpc/record_referral_click", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW",
      "Authorization": "Bearer sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW"
    },
    body: JSON.stringify({
      p_referral_code: code,
      p_landing_path: window.location.pathname
    })
  })
  .then(response => response.json())
  .then(result => {
    if (result.success) {
      sessionStorage.setItem(trackingKey, "true");
    }
  })
  .catch(error => console.error("Referral tracking error:", error));
})();