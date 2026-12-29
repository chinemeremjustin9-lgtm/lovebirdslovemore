(function() {

// ==========================================
// SETTINGS (the only lines you need to edit)
// ==========================================

// Your Supabase project URL
const SUPPORT_SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_). Safe in website code.
// NEVER paste your secret or service_role key here.
const SUPPORT_SUPABASE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

// The name of your deployed checkout function in Supabase
const SUPPORT_CHECKOUT_FUNCTION = "smart-worker";

// Which options can be paid for online right now
// (Continued and Extended Support packages will be added later)
const SUPPORT_SERVICE_CODES = {
    discovery: "DISCOVERY",
    individual: "INDIVIDUAL"
};


// ==========================================
// 1. GET SELECTED PACKAGE FROM URL
// ==========================================

const bookingParams = new URLSearchParams(window.location.search);

const selectedService = bookingParams.get("service");
const selectedPackage = bookingParams.get("package");


// ==========================================
// 2. PACKAGE INFORMATION
// ==========================================

const packageDetails = {

    discovery: {
        name: "Discovery Session",
        description: "A 30-minute introductory conversation to understand your needs and explore how we can support you.",
        price: "₦5,000",
        duration: 30
    },

    individual: {
        name: "Individual Support",
        description: "A 60-minute one-on-one emotional relationship support session.",
        price: "₦10,000",
        duration: 60
    },

    continued: {
        name: "Continued Support",
        description: "Three 60-minute support sessions within a validity period of 30 days.",
        price: "₦27,000",
        duration: 60
    },

    extended: {
        name: "Extended Support",
        description: "Five 60-minute support sessions within a validity period of 60 days.",
        price: "₦42,500",
        duration: 60
    }

};


// ==========================================
// 3. DISPLAY SELECTED PACKAGE
// ==========================================

const packageName = document.getElementById("selected-package-name");

const packageDescription = document.getElementById("selected-package-description");

const packagePrice = document.getElementById("selected-package-price");


if (selectedService === "emotional" && packageDetails[selectedPackage]) {

    const selectedDetails = packageDetails[selectedPackage];

    packageName.textContent = selectedDetails.name;

    packageDescription.textContent = selectedDetails.description;

    packagePrice.textContent = selectedDetails.price;

} else {

    packageName.textContent = "You have not selected any package";

    packageDescription.textContent =
        "Please return to the Emotional Support page and select a package.";

    packagePrice.textContent = "--";

}


// Current price from the dashboard. If it cannot load, the price above stays.
fetch(SUPPORT_SUPABASE_URL + "/rest/v1/rpc/get_service_prices", {
    method: "POST",
    headers: { "Content-Type": "application/json", "apikey": SUPPORT_SUPABASE_KEY },
    body: "{}"
})
    .then(function(response) { return response.ok ? response.json() : []; })
    .then(function(services) {

        const service = services.find(function(s) {
            return s.category === "emotional_support" &&
                String(s.name).toLowerCase().indexOf(selectedPackage) === 0;
        });

        if (!service || !packageDetails[selectedPackage] || selectedService !== "emotional") return;

        const text = service.active
            ? "\u20A6" + Number(service.price).toLocaleString("en-NG")
            : "Currently unavailable";

        packageDetails[selectedPackage].price = text;
        packagePrice.textContent = text;
        document.getElementById("review-price").textContent = text;
        document.getElementById("review-booking").disabled = !service.active;

    })
    .catch(function() {});


// ==========================================
// 4. APPOINTMENT CALENDAR
// ==========================================

const calendarMonth = document.getElementById("calendar-month");

const calendarDays = document.getElementById("calendar-days");

const previousMonth = document.getElementById("previous-month");

const nextMonth = document.getElementById("next-month");

const selectedDateMessage = document.getElementById("selected-date-message");

const availableTimeSlots = document.getElementById("available-time-slots");


// CURRENT DATE

const today = new Date();

today.setHours(0, 0, 0, 0);


// CALENDAR STATE

let displayedMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
);

let selectedAppointmentDate = null;

let selectedAppointmentTime = null;


// SESSION DURATION (30 minutes for Discovery, 60 for the rest)

const sessionDuration = packageDetails[selectedPackage]?.duration || 60;


// Turns a calendar date into YYYY-MM-DD without any timezone shifting

function dateToIso(date) {

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return date.getFullYear() + "-" + month + "-" + day;

}


// Time formats (always in Nigerian time)

const slotValueFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
});

const slotLabelFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Lagos",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
});


// ==========================================
// 5. SHOW THE REAL AVAILABLE APPOINTMENT TIMES
// (the times come from the backend schedule)
// ==========================================

let slotRequestNumber = 0;

async function generateTimeSlots() {

    availableTimeSlots.innerHTML = "";

    selectedAppointmentTime = null;


    if (!selectedAppointmentDate) {

        selectedDateMessage.textContent =
            "Select a date to view appointment times.";

        return;

    }


    const requestNumber = ++slotRequestNumber;

    const readableDate = selectedAppointmentDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    selectedDateMessage.textContent = "Loading available times...";


    try {

        const response = await fetch(
            SUPPORT_SUPABASE_URL + "/rest/v1/rpc/get_available_booking_slots",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPPORT_SUPABASE_KEY
                },
                body: JSON.stringify({
                    p_date: dateToIso(selectedAppointmentDate),
                    p_duration_minutes: sessionDuration
                })
            }
        );

        if (!response.ok) {
            throw new Error("Slot request failed: " + response.status);
        }

        const slots = await response.json();

        // The customer picked another date meanwhile: ignore this answer
        if (requestNumber !== slotRequestNumber) return;


        if (!Array.isArray(slots) || slots.length === 0) {

            selectedDateMessage.textContent =
                "No appointment times are available for this date. Please choose another date.";

            return;

        }


        selectedDateMessage.textContent =
            "Available appointment times for " + readableDate;


        slots.forEach(function(slot) {

            const start = new Date(slot.slot_start);

            const end = new Date(slot.slot_end);

            const timeButton = document.createElement("button");

            timeButton.type = "button";

            timeButton.classList.add("time-slot-button");

            timeButton.textContent =
                slotLabelFormat.format(start) + " – " + slotLabelFormat.format(end);


            // SELECT APPOINTMENT TIME

            timeButton.addEventListener("click", function() {

                selectedAppointmentTime = {
                    value: slotValueFormat.format(start),
                    label: timeButton.textContent
                };


                // REMOVE PREVIOUS SELECTION

                document.querySelectorAll(".time-slot-button").forEach(button => {

                    button.classList.remove("selected-time");

                });


                // HIGHLIGHT SELECTED TIME

                timeButton.classList.add("selected-time");

            });


            availableTimeSlots.appendChild(timeButton);

        });

    } catch (error) {

        if (requestNumber !== slotRequestNumber) return;

        console.error(error);

        selectedDateMessage.textContent =
            "We couldn't load the available times. Please check your internet connection and select the date again.";

    }

}


// ==========================================
// 6. GENERATE CALENDAR
// ==========================================

function generateCalendar() {

    const year = displayedMonth.getFullYear();

    const month = displayedMonth.getMonth();


    calendarMonth.textContent = displayedMonth.toLocaleDateString(
        "en-US",
        {
            month: "long",
            year: "numeric"
        }
    );


    calendarDays.innerHTML = "";


    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(year, month + 1, 0).getDate();


    // EMPTY SPACES BEFORE FIRST DATE

    for (let i = 0; i < firstDay; i++) {

        const emptyDay = document.createElement("div");

        calendarDays.appendChild(emptyDay);

    }


    // GENERATE DATE BUTTONS

    for (let day = 1; day <= totalDays; day++) {

        const dateButton = document.createElement("button");

        dateButton.type = "button";

        dateButton.textContent = day;


        const currentDate = new Date(year, month, day);

        currentDate.setHours(0, 0, 0, 0);


        // DISABLE PAST DATES

        if (currentDate < today) {

            dateButton.disabled = true;

        }


        // SELECT APPOINTMENT DATE

        dateButton.addEventListener("click", function() {

            selectedAppointmentDate = currentDate;

            selectedDateMessage.textContent =
                "Selected date: " +
                currentDate.toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                });


            generateCalendar();

            generateTimeSlots();

        });


        // HIGHLIGHT SELECTED DATE

        if (
            selectedAppointmentDate &&
            currentDate.getTime() === selectedAppointmentDate.getTime()
        ) {

            dateButton.classList.add("selected-date");

        }


        calendarDays.appendChild(dateButton);

    }


    // PREVENT NAVIGATION BEFORE CURRENT MONTH

    const currentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    previousMonth.disabled = displayedMonth <= currentMonth;

}


// MONTH NAVIGATION

previousMonth.addEventListener("click", function() {

    displayedMonth.setMonth(displayedMonth.getMonth() - 1);

    generateCalendar();

});


nextMonth.addEventListener("click", function() {

    displayedMonth.setMonth(displayedMonth.getMonth() + 1);

    generateCalendar();

});


// INITIALISE CALENDAR

generateCalendar();


// ==========================================
// 7. BOOKING FORM ELEMENTS
// ==========================================

const reviewButton = document.getElementById("review-booking");

const reviewPanel = document.getElementById("booking-review-panel");

const editButton = document.getElementById("edit-booking");

const paymentButton = document.getElementById("proceed-to-payment");

const customerName = document.getElementById("customer-name");

const customerEmail = document.getElementById("customer-email");

const customerPhone = document.getElementById("customer-phone");

const bookingIntention = document.getElementById("booking-intention");

const marketingConsent = document.getElementById("marketing-consent");

const policyBox = document.getElementById("policy-acceptance");


// ==========================================
// 8. REVIEW BOOKING
// ==========================================

reviewButton.addEventListener("click", function() {

    if (!policyBox.checked) {

        alert("Please tick the box to agree to the Booking Policies.");

        policyBox.focus();

        return;

    }

    if (
        !customerName.value.trim() ||
        !customerEmail.value.trim() ||
        !customerPhone.value.trim()
    ) {

        alert("Please complete your name, email address and phone number before reviewing your booking.");

        return;

    }


    if (!customerEmail.checkValidity()) {

        alert("Please enter a valid email address.");

        customerEmail.focus();

        return;

    }


    if (
        !selectedPackage ||
        !packageDetails[selectedPackage] ||
        selectedService !== "emotional"
    ) {

        alert("Please return to the Emotional Relationship Support page and select a package.");

        return;

    }


    // REQUIRE APPOINTMENT DATE

    if (!selectedAppointmentDate) {

        alert("Please select your preferred appointment date.");

        return;

    }


    // REQUIRE APPOINTMENT TIME

    if (!selectedAppointmentTime) {

        alert("Please select your preferred appointment time.");

        return;

    }


    // CUSTOMER INFORMATION

    document.getElementById("review-package").textContent =
        packageDetails[selectedPackage].name;

    document.getElementById("review-price").textContent =
        packageDetails[selectedPackage].price;

    document.getElementById("review-name").textContent =
        customerName.value.trim();

    document.getElementById("review-email").textContent =
        customerEmail.value.trim();

    document.getElementById("review-phone").textContent =
        customerPhone.value.trim();


    // APPOINTMENT INFORMATION

    document.getElementById("review-date").textContent =
        selectedAppointmentDate.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("review-time").textContent =
        selectedAppointmentTime.label;


    // OTHER INTENTION

    document.getElementById("review-intention").textContent =
        bookingIntention.value.trim() || "Not provided";


    // REVEAL REVIEW PANEL

    reviewPanel.removeAttribute("hidden");

    reviewPanel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});


// ==========================================
// 9. EDIT BOOKING
// ==========================================

editButton.addEventListener("click", function() {

    reviewPanel.hidden = true;

    document.querySelector(".booking-form-section").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});


// ==========================================
// 10. PROCEED TO PAYMENT (Paystack)
// ==========================================

const paymentButtonHTML = paymentButton.innerHTML;

function resetPaymentButton() {

    paymentButton.disabled = false;

    paymentButton.innerHTML = paymentButtonHTML;

}

// If the customer presses Back from Paystack, make the button work again
window.addEventListener("pageshow", function(event) {

    if (event.persisted) resetPaymentButton();

});


paymentButton.addEventListener("click", async function() {

    const serviceCode = SUPPORT_SERVICE_CODES[selectedPackage];


    // PACKAGES ARE NOT ONLINE YET

    if (!serviceCode) {

        alert("Online payment for this support package is coming soon. Please contact us to arrange it for now.");

        return;

    }


    const policyAccepted = policyBox.checked;

    if (!policyAccepted) {

        alert("Please tick the box to agree to the Booking Policies.");

        return;

    }


    if (!selectedAppointmentDate || !selectedAppointmentTime) {

        alert("Please select your appointment date and time.");

        return;

    }


    // STOP DOUBLE CLICKS (each click would create a new order)

    paymentButton.disabled = true;

    paymentButton.textContent = "Please wait...";


    try {

        const response = await fetch(
            SUPPORT_SUPABASE_URL + "/functions/v1/" + SUPPORT_CHECKOUT_FUNCTION,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPPORT_SUPABASE_KEY
                },
                body: JSON.stringify({
                    checkout_type: "emotional_support",
                    customer_name: customerName.value.trim(),
                    customer_email: customerEmail.value.trim(),
                    customer_phone: customerPhone.value.trim(),
                    referral_code: localStorage.getItem("lovebirdReferralCode") || "",
                    policy_accepted: policyAccepted,
                    marketing_consent: marketingConsent ? marketingConsent.checked : false,
                    items: [{
                        service_code: serviceCode,
                        preferred_date: dateToIso(selectedAppointmentDate),
                        preferred_time: selectedAppointmentTime.value,
                        intention: bookingIntention.value.trim()
                    }]
                })
            }
        );

        const result = await response.json().catch(function() {
            return null;
        });

        if (!response.ok || !result || !result.authorization_url) {

            alert(
                (result && result.error) ||
                "We couldn't start your payment. Please try again."
            );

            resetPaymentButton();

            return;

        }

        // Send the customer to Paystack to pay
        window.location.href = result.authorization_url;

    } catch (error) {

        console.error(error);

        alert("We couldn't reach our payment service. Please check your internet connection and try again.");

        resetPaymentButton();

    }

});

})();
