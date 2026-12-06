// LOVE EXPERIENCES BOOKING SYSTEM

const experiences = {
  
  "birthday": {
    name: "Birthday Calls",
    price: 3500,
    description: "A thoughtful birthday call to make someone's day brighter."
  },
  
  "birthday-love": {
    name: "Birthday + Love Calls",
    price: 5000,
    description: "Combine birthday wishes with heartfelt expressions of love."
  },
  
  "anniversary": {
    name: "Anniversary Calls",
    price: 3000,
    description: "Celebrate beautiful memories and the journey of love."
  },
  
  "love": {
    name: "Love Call",
    price: 4000,
    description: "Help someone express affection in a thoughtful way."
  },
  
  "check-up": {
    name: "Check-up Call",
    price: 3500,
    description: "Let someone know they're remembered, valued and cared for."
  },
  
  "apology": {
    name: "Apology Call",
    price: 5500,
    description: "Take a thoughtful step towards expressing regret and making things right."
  },
  
  "loyalty-test": {
    name: "Loyalty Test Call",
    price: 5000,
    description: "A specially arranged call experience for relationship reassurance."
  },
  
  "reconciliation": {
    name: "Reconciliation Call",
    price: 10500,
    description: "Create an opportunity for understanding and reconnecting."
  },
  
  "appreciation": {
    name: "Appreciation Call",
    price: 3000,
    description: "Make someone feel seen and appreciated with heartfelt words."
  },
  
  "exam-success": {
    name: "Exam Success Call",
    price: 2500,
    description: "Celebrate someone's academic achievement and encourage their journey."
  },
  
  "special-seasons": {
    name: "Special Seasons",
    price: 4500,
    description: "Make every season an opportunity to share love, gratitude and beautiful memories."
  }
  
};


// IDENTIFY SELECTED EXPERIENCE

const urlParameters = new URLSearchParams(window.location.search);

const selectedExperience = urlParameters.get("experience");

const experience = experiences[selectedExperience];

// IDENTIFY BOOKING BEING EDITED
const editingBookingId = urlParameters.get("edit");

let bookingBeingEdited = null;

if (editingBookingId) {

    const savedBookings =
        JSON.parse(localStorage.getItem("lovebirdCart")) || [];

    bookingBeingEdited = savedBookings.find(function(item) {
        return String(item.id) === String(editingBookingId);
    }) || null;

}
// RESTORE PHONE CONFIRMATION WHEN EDITING
if (bookingBeingEdited) {
    document.getElementById("confirm-recipient-phone").value =
        bookingBeingEdited.phone || "";
}
// DISPLAY SELECTED EXPERIENCE

if (experience) {
  
  document.getElementById("experience-name").textContent = experience.name;
  
  document.getElementById("experience-description").textContent = experience.description;
  
  document.getElementById("experience-price").textContent =
    "₦" + experience.price.toLocaleString("en-NG");
  
} else {
  
  document.getElementById("experience-name").textContent =
    "Experience Not Found";
  
  document.getElementById("experience-description").textContent =
    "Please return to Love Experiences and select a valid experience.";
  
  document.getElementById("experience-price").textContent = "—";
  
}
// SPECIAL OCCASION VISIBILITY

const specialOccasionSection = document.getElementById("special-occasion-section");
const specialOccasionSelect = document.getElementById("special-occasion");
const otherOccasionDetails = document.getElementById("other-occasion-details");
const otherOccasionInput = document.getElementById("other-occasion");

const isSpecialSeasons = selectedExperience === "special-seasons";

function updateOtherOccasion() {
  
  const showOther =
    isSpecialSeasons && specialOccasionSelect.value === "Other";
  
  otherOccasionDetails.hidden = !showOther;
  otherOccasionInput.required = showOther;
  
}

if (specialOccasionSection && specialOccasionSelect) {
  
  specialOccasionSection.hidden = !isSpecialSeasons;
  specialOccasionSelect.required = isSpecialSeasons;
  
  specialOccasionSelect.addEventListener("change", updateOtherOccasion);
  
  updateOtherOccasion();
  
}

// SONG DETAILS VISIBILITY
const songChoice = document.getElementById("song-choice");
const songDetails = document.getElementById("song-details");
const songTitle = document.getElementById("song-title");
const songArtist = document.getElementById("song-artist");

function updateSongDetails() {
    const showSongDetails = songChoice.value === "yes";

    songDetails.hidden = !showSongDetails;
    songTitle.required = showSongDetails;
    songArtist.required = showSongDetails;
}

songChoice.addEventListener("change", updateSongDetails);
updateSongDetails();

// LOAD SAVED BOOKING DETAILS FOR EDITING
if (bookingBeingEdited) {

    function fillField(id, value) {
        const field = document.getElementById(id);
        if (field) field.value = value || "";
    }

    fillField("recipient-name", bookingBeingEdited.recipientName);
    fillField("recipient-relationship", bookingBeingEdited.relationship);
    fillField("recipient-familiar-name", bookingBeingEdited.familiarName);
    fillField("recipient-phone", bookingBeingEdited.phone);
    fillField("recipient-alt-phone", bookingBeingEdited.alternativePhone);
    fillField("call-intention", bookingBeingEdited.intention);
    fillField("call-language", bookingBeingEdited.language);
    fillField("preferred-date", bookingBeingEdited.preferredDate);
    fillField("preferred-time", bookingBeingEdited.preferredTime);
    fillField("additional-instructions", bookingBeingEdited.instructions);

    fillField("special-occasion", bookingBeingEdited.occasion);
    fillField("other-occasion", bookingBeingEdited.otherOccasion);

    fillField("song-choice", bookingBeingEdited.songPreference);
    fillField("song-title", bookingBeingEdited.songTitle);
    fillField("song-artist", bookingBeingEdited.songArtist);
    fillField("song-message", bookingBeingEdited.songMessage);

    updateOtherOccasion();
    updateSongDetails();

    document.getElementById("booking-mode-notice").hidden = false;

    document.getElementById("add-to-cart").innerHTML =
        '<i class="fas fa-save"></i> Update Booking';

}
// ADD EXPERIENCE TO CART

const bookingForm = document.getElementById("experience-booking-form");
const bookingNotice = document.getElementById("booking-notice");
const closeBookingNotice = document.getElementById("close-booking-notice");

if (bookingForm) {

    bookingForm.addEventListener("submit", function(event) {

        event.preventDefault();

        if (!experience) {
            alert("Please select a valid experience.");
            return;
        }
// CONFIRM RECIPIENT PHONE NUMBER
const primaryPhone = document.getElementById("recipient-phone").value.trim();

const confirmPhone = document.getElementById("confirm-recipient-phone").value.trim();

if (primaryPhone !== confirmPhone) {
    alert("Your phone numbers do not match. Please check and try again.");
    return;
}
      const booking = {
    id: bookingBeingEdited ?
      bookingBeingEdited.id :
      Date.now().toString(),
            experience: experience.name,
            experienceSlug: selectedExperience,
            price: experience.price,

            recipientName: document.getElementById("recipient-name").value,
            relationship: document.getElementById("recipient-relationship").value,
            familiarName: document.getElementById("recipient-familiar-name").value,
            phone: document.getElementById("recipient-phone").value,
            alternativePhone: document.getElementById("recipient-alt-phone").value,

            intention: document.getElementById("call-intention").value,

            language: document.getElementById("call-language").value,
            preferredDate: document.getElementById("preferred-date").value,
            preferredTime: document.getElementById("preferred-time").value,
            instructions: document.getElementById("additional-instructions").value,

            occasion: selectedExperience === "special-seasons"
                ? document.getElementById("special-occasion").value
                : "",

            otherOccasion: selectedExperience === "special-seasons" &&
                document.getElementById("special-occasion").value === "Other"
                ? document.getElementById("other-occasion").value
                : "",

            songPreference: document.getElementById("song-choice").value,

            songTitle: document.getElementById("song-choice").value === "yes"
                ? document.getElementById("song-title").value
                : "",

            songArtist: document.getElementById("song-choice").value === "yes"
                ? document.getElementById("song-artist").value
                : "",

            songMessage: document.getElementById("song-choice").value === "yes"
                ? document.getElementById("song-message").value
                : ""
        };

        let cart = JSON.parse(localStorage.getItem("lovebirdCart")) || [];

if (bookingBeingEdited) {
  
  const bookingIndex = cart.findIndex(function(item) {
    return String(item.id) === String(bookingBeingEdited.id);
  });
  
  if (bookingIndex === -1) {
    alert("This booking could not be found in your cart.");
    return;
  }
  
  cart[bookingIndex] = booking;
  
  localStorage.setItem("lovebirdCart", JSON.stringify(cart));
  
  window.location.href = "experience-cart.html";
  
  return;
  
}

cart.push(booking);

localStorage.setItem("lovebirdCart", JSON.stringify(cart));

        const cartCount = document.getElementById("cart-count");

        if (cartCount) {
            cartCount.textContent = cart.length;
        }

        bookingNotice.hidden = false;

        bookingNotice.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    });

}


// CLOSE BOOKING NOTIFICATION

if (closeBookingNotice) {
    closeBookingNotice.addEventListener("click", function() {
        bookingNotice.hidden = true;
    });
}

// =========================================================
// AVAILABLE TIME SLOTS
// Paste this at the VERY BOTTOM of experience-booking.js
// It makes the "Preferred Time" list show only times that
// are really open on the date the customer chooses.
// =========================================================

// Your Supabase project URL
const SLOT_SUPABASE_URL = "https://mqikyjkuomgmedryzpay.supabase.co";

// Your PUBLISHABLE key (starts with sb_publishable_). Safe in website code.
// NEVER paste your secret or service_role key here.
const SLOT_SUPABASE_KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

// All Love Experiences are 60-minute calls
const SLOT_DURATION_MINUTES = 60;


const preferredDateInput = document.getElementById("preferred-date");
const preferredTimeSelect = document.getElementById("preferred-time");
const slotMessage = document.getElementById("slot-message");

// Used to ignore old answers if the customer changes the date quickly
let slotRequestNumber = 0;

// "14:30" style value (24-hour, saved in the cart)
const slotValueFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
});

// "2:30 PM" style label (what the customer sees)
const slotLabelFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Lagos",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
});

// Today's date in Nigeria, as YYYY-MM-DD
function lagosToday() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Lagos"
    }).format(new Date());
}

function setSlotMessage(text) {
    if (!slotMessage) return;
    slotMessage.textContent = text;
    slotMessage.hidden = !text;
}

function setTimeOptions(options) {
    preferredTimeSelect.innerHTML = "";

    options.forEach(function(option) {
        const element = document.createElement("option");
        element.value = option.value;
        element.textContent = option.label;
        preferredTimeSelect.appendChild(element);
    });
}

// Ask the backend for the open times on the chosen date
async function loadTimeSlots(wantedTime) {

    if (!preferredDateInput || !preferredTimeSelect) return;

    const requestNumber = ++slotRequestNumber;
    const date = preferredDateInput.value;

    setSlotMessage("");

    if (!date) {
        setTimeOptions([{ value: "", label: "Select a date first" }]);
        return;
    }

    setTimeOptions([{ value: "", label: "Loading available times..." }]);

    try {

        const response = await fetch(
            SLOT_SUPABASE_URL + "/rest/v1/rpc/get_available_booking_slots",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SLOT_SUPABASE_KEY
                },
                body: JSON.stringify({
                    p_date: date,
                    p_duration_minutes: SLOT_DURATION_MINUTES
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
            setTimeOptions([{ value: "", label: "No times available" }]);
            setSlotMessage("No times are available on this date. Please choose another date.");
            return;
        }

        const options = [{ value: "", label: "Select a time" }];

        slots.forEach(function(slot) {
            const start = new Date(slot.slot_start);

            options.push({
                value: slotValueFormat.format(start),
                label: slotLabelFormat.format(start)
            });
        });

        setTimeOptions(options);

        // When editing a booking, bring back the time that was saved
        if (wantedTime) {

            const stillAvailable = options.some(function(option) {
                return option.value === wantedTime;
            });

            if (stillAvailable) {
                preferredTimeSelect.value = wantedTime;
            } else {
                setSlotMessage("Your previously selected time is no longer available. Please choose another time.");
            }
        }

    } catch (error) {

        if (requestNumber !== slotRequestNumber) return;

        console.error(error);

        setTimeOptions([{ value: "", label: "Could not load times" }]);
        setSlotMessage("We couldn't load the available times. Please check your internet connection and choose the date again.");
    }
}


// Past dates cannot be chosen
if (preferredDateInput) {

    preferredDateInput.min = lagosToday();

    preferredDateInput.addEventListener("change", function() {

        if (preferredDateInput.value && preferredDateInput.value < preferredDateInput.min) {
            preferredDateInput.value = "";
        }

        loadTimeSlots("");
    });
}

// First load (when editing a booking, restore its saved time)
loadTimeSlots(bookingBeingEdited ? bookingBeingEdited.preferredTime : "");
