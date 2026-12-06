// LOVEBIRDSLOVEMORE CUSTOM EXPERIENCE FORM
// Sends the request to the backend and shows a clear result message.

(function() {

// ---------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------

// Your Supabase project URL
const CUSTOM_SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_). Safe in website code.
// NEVER paste your secret or service_role key here.
const CUSTOM_SUPABASE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

// The name Supabase shows for your submit-custom-request function
const CUSTOM_REQUEST_FUNCTION = "custom-request";


const form = document.getElementById("custom-experience-form");

if (!form) return;

const submitButton = form.querySelector("button[type='submit']");
const submitButtonHTML = submitButton ? submitButton.innerHTML : "";

let statusBox = null;


// The preferred date cannot be in the past
const dateInput = document.getElementById("occasion-date");

if (dateInput) {

    const now = new Date();

    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    dateInput.min = now.getFullYear() + "-" + month + "-" + day;

}


// Shows a message above the button
function showStatus(type, message) {

    if (!statusBox) {
        statusBox = document.createElement("div");
        statusBox.setAttribute("role", "status");
        submitButton.parentNode.insertBefore(statusBox, submitButton);
    }

    statusBox.className = "form-status form-status-" + type;
    statusBox.textContent = message;

    statusBox.scrollIntoView({ behavior: "smooth", block: "center" });

}

function resetButton() {
    submitButton.disabled = false;
    submitButton.innerHTML = submitButtonHTML;
}


form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("customer-name").value.trim();

    if (name.length < 2) {
        showStatus("error", "Please enter your full name.");
        return;
    }

    const marketingBox = form.elements["marketingConsent"];

    // Stop double clicks
    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    try {

        const response = await fetch(
            CUSTOM_SUPABASE_URL + "/functions/v1/" + CUSTOM_REQUEST_FUNCTION,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": CUSTOM_SUPABASE_KEY
                },
                body: JSON.stringify({
                    customer_name: name,
                    customer_email: document.getElementById("customer-email").value.trim(),
                    customer_phone: document.getElementById("customer-phone").value.trim(),
                    experience_type: document.getElementById("experience-type").value,
                    preferred_language: document.getElementById("preferred-language").value,
                    recipient_name: document.getElementById("recipient-name").value.trim(),
                    preferred_date: document.getElementById("occasion-date").value,
                    estimated_budget: document.getElementById("experience-budget").value,
                    experience_description: document.getElementById("experience-description").value.trim(),
                    marketing_consent: marketingBox ? marketingBox.checked : false
                })
            }
        );

        const result = await response.json().catch(function() {
            return null;
        });

        if (!response.ok || !result) {

            showStatus(
                "error",
                (result && result.error) ||
                "We couldn't submit your request. Please try again."
            );

            resetButton();

            return;

        }

        form.reset();

        showStatus(
            "success",
            "Thank you. Your request has been received and our team will review it. " +
            "We'll contact you using the email address you provided." +
            (result.reference_number
                ? " Your request reference is " + result.reference_number + "."
                : "")
        );

        resetButton();

    } catch (error) {

        console.error(error);

        showStatus(
            "error",
            "We couldn't reach our servers. Please check your internet connection and try again."
        );

        resetButton();

    }

});

})();
