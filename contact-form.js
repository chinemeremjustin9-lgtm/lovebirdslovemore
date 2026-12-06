// LOVEBIRDSLOVEMORE CONTACT FORM
// Sends the enquiry to the backend and shows a clear result message.

(function() {

// ---------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------

// Your Supabase project URL
const CONTACT_SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_). Safe in website code.
// NEVER paste your secret or service_role key here.
const CONTACT_SUPABASE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

// The name Supabase shows for your contact-enquiry function
const CONTACT_FUNCTION = "contact-enquiry";


const form = document.getElementById("contact-enquiry-form");

if (!form) return;

const submitButton = form.querySelector(".contact-submit-btn");
const submitButtonHTML = submitButton ? submitButton.innerHTML : "";

let statusBox = null;


// Shows a message above the button
function showStatus(type, message) {

    if (!statusBox) {
        statusBox = document.createElement("div");
        statusBox.setAttribute("role", "status");
        submitButton.parentNode.insertBefore(statusBox, submitButton);
    }

    statusBox.className = "form-status form-status-" + type;
    statusBox.textContent = message;

}

function resetButton() {
    submitButton.disabled = false;
    submitButton.innerHTML = submitButtonHTML;
}


form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("contact-name").value.trim();
    const email = document.getElementById("contact-email").value.trim();
    const phone = document.getElementById("contact-phone").value.trim();
    const category = document.getElementById("contact-category").value;
    const message = document.getElementById("contact-message").value.trim();

    if (name.length < 2) {
        showStatus("error", "Please enter your full name.");
        return;
    }

    if (message.length < 5) {
        showStatus("error", "Please write a message of at least 5 characters.");
        return;
    }

    // Stop double clicks
    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    try {

        const response = await fetch(
            CONTACT_SUPABASE_URL + "/functions/v1/" + CONTACT_FUNCTION,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": CONTACT_SUPABASE_KEY
                },
                body: JSON.stringify({
                    name: name,
                    email: email,
                    phone: phone,
                    category: category,
                    message: message
                })
            }
        );

        if (!response.ok) {

            const problem = await response.json().catch(function() {
                return null;
            });

            showStatus(
                "error",
                (problem && problem.error) ||
                "We couldn't send your message. Please try again."
            );

            resetButton();

            return;

        }

        form.reset();

        showStatus(
            "success",
            "Thank you. Your message has been sent. We'll get back to you using the email address you provided."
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
