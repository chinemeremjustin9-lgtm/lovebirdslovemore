// =========================================================
// LOVEBIRDSLOVEMORE
// REFERRAL PARTNER DASHBOARD
// =========================================================


// SUPABASE CONFIGURATION

const SUPABASE_URL =
    "https://mqikyjkuomgmedryzpay.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

const AVATAR_BUCKET =
    "partner-profile-images";

const DASHBOARD_LOGIN_URL =
    "partner-login.html";

const { createClient } = supabase;

const partnerDashboardClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// STATE

let partnerDashboardData = null;

let partnerPerformanceData = null;

let transactionOffset = 0;

const transactionLimit = 20;

let totalTransactions = 0;

let balanceVisible = true;


// ELEMENTS

const loadingOverlay = document.getElementById(
    "pd-loading"
);

const toast = document.getElementById(
    "pd-toast"
);


// =========================================================
// UTILITIES
// =========================================================

function formatMoney(amount) {

    return new Intl.NumberFormat("en-NG", {

        style: "currency",

        currency: "NGN",

        minimumFractionDigits: 2

    }).format(Number(amount || 0));

}


function formatNumber(value) {

    return new Intl.NumberFormat("en-NG").format(
        Number(value || 0)
    );

}


function formatDate(value) {

    if (!value) return "—";

    return new Date(value).toLocaleDateString(
        "en-NG",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );

}


function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


function showLoading() {

    loadingOverlay.classList.remove("hidden");

}


function hideLoading() {

    loadingOverlay.classList.add("hidden");

}


// =========================================================
// AUTHENTICATION GUARD
// =========================================================

async function verifyPartnerAccess() {

    const {

        data: { session },

        error

    } = await partnerDashboardClient.auth.getSession();


    if (error || !session) {

        window.location.replace(DASHBOARD_LOGIN_URL);

        return null;

    }


    const { data, error: statusError } =
        await partnerDashboardClient.rpc(
            "referral_get_my_application_status"
        );


    if (statusError || !data || data.registered !== true) {

        await partnerDashboardClient.auth.signOut();

        window.location.replace(DASHBOARD_LOGIN_URL);

        return null;

    }


    if (data.status !== "active") {

        await partnerDashboardClient.auth.signOut();

        window.location.replace(DASHBOARD_LOGIN_URL);

        return null;

    }


    return {

        session: session,

        partner: data

    };

}


// =========================================================
// LOAD DASHBOARD DATA
// =========================================================

async function loadDashboardData() {

    const { data, error } =
        await partnerDashboardClient.rpc(
            "referral_get_my_dashboard"
        );

    if (error) {
        throw error;
    }

    partnerDashboardData = data;

    renderDashboard(data);

    // LOAD PARTNER BONUSES
    try {

        const { data: bonuses, error: bonusError } =
            await partnerDashboardClient.rpc(
                "referral_get_my_bonuses"
            );

        if (bonusError) {
            throw bonusError;
        }

        data.partner_bonuses = bonuses || [];

    } catch (bonusError) {

        console.error("Bonus loading error:", bonusError);

        data.partner_bonuses = [];

    }

    partnerDashboardData = data;

    renderDashboard(data);

}
// =========================================================
// LOAD PERFORMANCE DATA
// =========================================================

async function loadPerformanceData() {

    const { data, error } =
        await partnerDashboardClient.rpc(
            "referral_get_my_performance"
        );

    if (error) {
        throw error;
    }

    partnerPerformanceData = data;

    renderPerformance(data);

}

// =========================================================
// LOAD CLICK STATISTICS
// =========================================================

let dashboardClicks = 0;
let dashboardConversions = 0;

function updateConversionRate() {
    const rate = dashboardClicks > 0 ?
        (dashboardConversions / dashboardClicks) * 100 :
        0;
    
    document.getElementById("pd-conversion-rate").textContent =
        rate.toFixed(1).replace(/\.0$/, "") + "%";
}

async function loadClickStatistics() {
    
    const { data, error } =
    await partnerDashboardClient.rpc(
        "referral_get_my_click_statistics"
    );
    
    if (error) {
        throw error;
    }

    const monthElement = document.getElementById("pd-clicks-month");
    
    if (monthElement) {
        monthElement.textContent = formatNumber(data.last_30_days);
    }
    
    dashboardClicks = Number(
        data.total_clicks ?? data.total ?? data.all_time ?? 0
    );
    
    document.getElementById("pd-total-clicks").textContent =
        formatNumber(dashboardClicks);
    
    updateConversionRate();
}
// =========================================================
// RENDER DASHBOARD
// =========================================================

function renderDashboard(data) {

    document.getElementById(
        "pd-partner-name"
    ).textContent = data.full_name;


    document.getElementById(
        "pd-profile-name"
    ).textContent = data.full_name;


    document.getElementById(
        "pd-profile-id"
    ).textContent = data.partner_id;


    document.getElementById(
        "pd-referral-code"
    ).textContent = data.referral_code;


    document.getElementById(
        "pd-total-referrals"
    ).textContent = formatNumber(
        data.total_referrals
    );


    document.getElementById(
    "pd-successful-conversions"
).textContent = formatNumber(
    data.successful_referrals
);

dashboardConversions = Number(data.successful_referrals) || 0;

updateConversionRate();


    document.getElementById(
        "pd-pending-commissions"
    ).textContent = formatMoney(
        data.pending_commissions
    );


    document.getElementById(
        "pd-total-withdrawn"
    ).textContent = formatMoney(
        data.total_withdrawn
    );


    document.getElementById(
        "pd-total-earned"
    ).textContent = formatMoney(
        data.total_earned
    );


    document.getElementById(
        "pd-commission-rate"
    ).textContent = `${data.commission_rate}%`;


    document.getElementById(
        "pd-profile-commission"
    ).textContent = `${data.commission_rate}%`;


    // REFERRAL LINK

    const referralLink =
        `${window.location.origin}/?ref=${encodeURIComponent(data.referral_code)}`;


    document.getElementById(
        "pd-referral-link"
    ).value = referralLink;


    // BALANCE

    updateBalanceVisibility();


    // WITHDRAWAL LIMIT

    document.getElementById(
        "pd-withdrawal-amount"
    ).min = data.minimum_withdrawal || 5000;
// PARTNER BONUS ANNOUNCEMENTS

renderPartnerBonusAnnouncements(
    data.partner_bonuses || []
);
}

// =========================================================
// PARTNER BONUS ANNOUNCEMENTS
// =========================================================

function renderPartnerBonusAnnouncements(bonuses) {

    const container = document.getElementById(
        "pd-bonus-announcements"
    );

    if (!container) return;

    container.innerHTML = "";

    if (!bonuses || bonuses.length === 0) {
        container.style.display = "none";
        return;
    }

    container.style.display = "block";

    bonuses.forEach(bonus => {
        if (bonus.claim_status !== "pending") return;
        if (bonus.claim_status === "revoked") return;

        const bonusId = bonus.bonus_id || bonus.id;

        const claimed = bonus.claim_status === "claimed";

        const card = document.createElement("div");

        card.className = "pd-bonus-card";

        const heading = document.createElement("h3");
        heading.textContent = claimed
            ? "Bonus Successfully Claimed"
            : "You've Received a Bonus!";

        const title = document.createElement("h4");
        title.textContent = bonus.bonus_title || "Partner Bonus";

        const amount = document.createElement("div");
        amount.className = "pd-bonus-amount";
        amount.textContent = formatMoney(bonus.bonus_amount);

        const message = document.createElement("p");
        message.textContent =
            bonus.congratulatory_message || "";

        const status = document.createElement("span");
        status.className = claimed
            ? "pd-bonus-status claimed"
            : "pd-bonus-status pending";

        status.textContent = claimed
            ? "CLAIMED"
            : "AWAITING CLAIM";

        card.appendChild(heading);
        card.appendChild(title);
        card.appendChild(amount);
        card.appendChild(message);
        card.appendChild(status);

        if (!claimed && bonus.claim_status === "pending") {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "pd-bonus-claim-btn";
            button.textContent = "Claim My Bonus";

            button.addEventListener("click", () => {
                claimPartnerBonus(bonusId, button);
            });

            card.appendChild(button);
        }

        container.appendChild(card);

    });

}

// =========================================================
// CLAIM PARTNER BONUS
// =========================================================

async function claimPartnerBonus(bonusId, button) {
    
    if (!bonusId) {
        showToast("Bonus reference is missing.");
        return;
    }
    
    button.disabled = true;
    button.textContent = "Processing...";
    
    try {
        
        const { data, error } =
        await partnerDashboardClient.rpc(
            "referral_claim_my_bonus",
            {
                p_bonus_id: bonusId
            }
        );
        
        if (error) throw error;
        
        showToast(
            "Your bonus has been credited successfully!"
        );
        
        await loadDashboardData();
        
    } catch (error) {
        
        console.error("Bonus claim error:", error);
        
        showToast(
            error.message || "Unable to claim bonus."
        );
        
        button.disabled = false;
        button.textContent = "Claim My Bonus";
        
    }
    
}
// =========================================================
// PERFORMANCE
// =========================================================

function renderPerformance(data) {

    // Total clicks and conversion rate are filled by
    // loadClickStatistics() and updateConversionRate().

}


// =========================================================
// BALANCE VISIBILITY
// =========================================================

function updateBalanceVisibility() {

    if (!partnerDashboardData) return;


    const button = document.getElementById(
        "pd-balance-toggle"
    );


    const icon = button.querySelector("i");


    const balanceFields = {

        "pd-available-balance":
            partnerDashboardData.available_balance,

        "pd-pending-commissions":
            partnerDashboardData.pending_commissions,

        "pd-total-withdrawn":
            partnerDashboardData.total_withdrawn,

        "pd-total-earned":
            partnerDashboardData.total_earned

    };


    Object.entries(balanceFields).forEach(
        ([id, value]) => {

            document.getElementById(id).textContent =
                balanceVisible
                    ? formatMoney(value)
                    : "••••••••";

        }
    );


    icon.className = balanceVisible
        ? "fa-solid fa-eye"
        : "fa-solid fa-eye-slash";


    button.setAttribute(
        "aria-label",
        balanceVisible ? "Hide balance" : "Show balance"
    );

}


document.getElementById(
    "pd-balance-toggle"
).addEventListener("click", function () {

    balanceVisible = !balanceVisible;

    updateBalanceVisibility();

});


// =========================================================
// COPY REFERRAL INFORMATION
// =========================================================

async function copyText(value, message) {

    try {

        await navigator.clipboard.writeText(value);

        showToast(message);

    } catch (error) {

        const temporaryInput =
            document.createElement("textarea");

        temporaryInput.value = value;

        document.body.appendChild(temporaryInput);

        temporaryInput.select();

        document.execCommand("copy");

        temporaryInput.remove();

        showToast(message);

    }

}


document.getElementById(
    "pd-copy-code"
).addEventListener("click", function () {

    copyText(
        partnerDashboardData.referral_code,
        "Referral code copied successfully."
    );

});


document.getElementById(
    "pd-copy-link"
).addEventListener("click", function () {

    const link = document.getElementById(
        "pd-referral-link"
    ).value;


    copyText(
        link,
        "Referral link copied successfully."
    );

});


// =========================================================
// WHATSAPP SHARING
// =========================================================

document.getElementById(
    "pd-share-whatsapp"
).addEventListener("click", function () {

    const link = document.getElementById(
        "pd-referral-link"
    ).value;


    const message =
        `❤️ Some moments deserve more than ordinary gestures.

Have you ever wanted to surprise someone with an unexpected call, make someone feel genuinely special, celebrate a beautiful relationship, or simply remind someone that they matter?

That's what Lovebirdslovemore is all about!

📞 From our memorable Surprise Calls to thoughtful surprises, beautiful love experiences and emotional support, we create meaningful moments that people remember.

Whether it's a birthday, anniversary, special occasion or just an ordinary day that deserves something extraordinary, there's something special waiting for you.

✨ Discover Lovebirdslovemore — Where Love Finds Its Voice.

Explore our services through my personal referral link:

${link}

Lovebirdslovemore
THOUGHTFUL GESTURES. MEANINGFUL MOMENTS.`

    window.open(

        `https://wa.me/?text=${encodeURIComponent(message)}`,

        "_blank"

    );

});


// =========================================================
// TRANSACTION HISTORY
// =========================================================

async function loadTransactions(reset = false) {

    const transactionList = document.getElementById(
        "pd-transaction-list"
    );


    const loadMoreButton = document.getElementById(
        "pd-load-more"
    );


    if (reset) {

        transactionOffset = 0;

        transactionList.innerHTML = "";

    }


    try {

        loadMoreButton.disabled = true;

        loadMoreButton.textContent = "Loading...";


        const { data, error } =
            await partnerDashboardClient.rpc(

                "referral_get_my_transaction_history",

                {

                    p_limit: transactionLimit,

                    p_offset: transactionOffset

                }

            );


        if (error) throw error;


        const transactions = data.transactions || [];

        totalTransactions = Number(
            data.total_transactions || 0
        );


        if (reset && transactions.length === 0) {

            transactionList.innerHTML = `
                <tr>
                    <td colspan="5">
                        No transactions available yet.
                    </td>
                </tr>
            `;

        }


        transactions.forEach(transaction => {

            const row = document.createElement("tr");


            const transactionType = {
    commission: "Commission",
    withdrawal: "Withdrawal",
    bonus_credit: "Bonus Credit"
} [transaction.transaction_type] || "Transaction";


            const status = String(
                transaction.status || "unknown"
            ).toLowerCase();


            const reference =
                transaction.transaction_type === "commission"
                    ? transaction.order_id || transaction.transaction_id
                    : transaction.payment_reference || transaction.transaction_id;


            const amount = formatMoney(
                transaction.amount
            );


            row.innerHTML = `

                <td>${escapeHTML(String(reference))}</td>

                <td>${formatDate(transaction.transaction_date)}</td>

                <td>${transactionType}</td>

                <td>
                    <span class="pd-transaction-status pd-status-${escapeHTML(status)}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>${amount}</td>

            `;


            transactionList.appendChild(row);

        });


        transactionOffset += transactions.length;


        if (transactionOffset >= totalTransactions) {

            loadMoreButton.disabled = true;

            loadMoreButton.textContent =
                "No More Transactions";

        } else {

            loadMoreButton.disabled = false;

            loadMoreButton.textContent =
                "Load More Transactions";

        }


    } catch (error) {

        console.error(
            "Transaction history error:",
            error
        );


        transactionList.innerHTML = `
            <tr>
                <td colspan="5">
                    Unable to load transactions.
                </td>
            </tr>
        `;


        loadMoreButton.disabled = false;

        loadMoreButton.textContent = "Try Again";

    }

}


function escapeHTML(value) {

    return String(value).replace(
        /[&<>"']/g,
        character => ({

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#039;"

        })[character]
    );

}


document.getElementById(
    "pd-load-more"
).addEventListener("click", function () {

    loadTransactions();

});


document.getElementById(
    "pd-refresh-transactions"
).addEventListener("click", function () {

    loadTransactions(true);

});


// =========================================================
// WITHDRAWAL REQUEST
// =========================================================

document.getElementById(
    "pd-withdrawal-form"
).addEventListener("submit", async function (event) {

    event.preventDefault();


    const amountInput = document.getElementById(
        "pd-withdrawal-amount"
    );


    const message = document.getElementById(
        "pd-withdrawal-message"
    );


    const button = document.getElementById(
        "pd-withdrawal-submit"
    );


    const amount = Number(amountInput.value);


    if (!Number.isFinite(amount) || amount < 5000) {

        message.textContent =
            "The minimum withdrawal amount is ₦5,000.";

        return;

    }


    if (
        amount > Number(
            partnerDashboardData.available_balance
        )
    ) {

        message.textContent =
            "The requested amount exceeds your available balance.";

        return;

    }


    button.disabled = true;

    button.textContent = "Submitting Request...";


    message.textContent = "";


    try {

        const { data, error } =
            await partnerDashboardClient.rpc(

                "partner_request_withdrawal",
                {
                    p_amount: amount,
                    p_code: document.getElementById("pd-withdrawal-code").value,
                    p_pin: document.getElementById("pd-withdrawal-pin").value
                }

            );


        if (error) throw error;


        if (!data || data.success !== true) {

            throw new Error(
                (data && data.message) ||
                "Your withdrawal request could not be completed."
            );

        }


        message.textContent =
            "Your withdrawal request has been submitted successfully and is awaiting review.";


        amountInput.value = "";
        document.getElementById("pd-withdrawal-code").value = "";
        document.getElementById("pd-withdrawal-pin").value = "";


        showToast(
            "Withdrawal request submitted successfully."
        );


        await Promise.all([
    
    loadDashboardData(),
    
    loadPerformanceData(),
    
    loadClickStatistics()
    
]);

await loadTransactions(true);
    } catch (error) {

        console.error(
            "Withdrawal request error:",
            error
        );


        message.textContent =
            error.message ||
            "Unable to submit withdrawal request.";

    } finally {

        button.disabled = false;

        button.innerHTML =
            'Request Withdrawal <i class="fa-solid fa-arrow-right"></i>';

    }

});


// =========================================================
// PROFILE IMAGE UPLOAD
// =========================================================

document.getElementById(
    "pd-avatar-input"
).addEventListener("change", async function () {

    const file = this.files[0];


    if (!file) return;


    const message = document.getElementById(
        "pd-avatar-message"
    );


    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {

        message.textContent =
            "Please select a JPG, PNG or WEBP image.";

        this.value = "";

        return;

    }


    if (file.size > 2 * 1024 * 1024) {

        message.textContent =
            "Your image must not exceed 2MB.";

        this.value = "";

        return;

    }


    try {

        message.textContent = "Uploading profile picture...";


        const {

            data: { user },

            error: userError

        } = await partnerDashboardClient.auth.getUser();


        if (userError || !user) {

            throw new Error(
                "Your session has expired. Please sign in again."
            );

        }


        const partnerId =
            partnerDashboardData.partner_id;


        const imagePath =
            `${user.id}/${partnerId}/avatar`;


        const { error: uploadError } =
            await partnerDashboardClient.storage

                .from(AVATAR_BUCKET)

                .upload(

                    imagePath,

                    file,

                    {

                        upsert: true,

                        contentType: file.type,

                        cacheControl: "3600"

                    }

                );


        if (uploadError) {

            throw uploadError;

        }


        const { data } =
            partnerDashboardClient.storage

                .from(AVATAR_BUCKET)

                .getPublicUrl(imagePath);


        const imageUrl =
            `${data.publicUrl}?updated=${Date.now()}`;


        document.getElementById(
            "pd-profile-avatar"
        ).src = imageUrl;


        document.getElementById(
            "pd-topbar-avatar"
        ).src = imageUrl;


        message.textContent =
            "Profile picture uploaded successfully.";


        showToast(
            "Profile picture updated."
        );


    } catch (error) {

        console.error(
            "Profile image upload error:",
            error
        );


        message.textContent =
            error.message ||
            "Unable to upload your profile picture.";

    } finally {

        this.value = "";

    }

});


// =========================================================
// MOBILE NAVIGATION
// =========================================================

document.getElementById(
    "pd-menu-button"
).addEventListener("click", function () {

    document.getElementById(
        "pd-sidebar"
    ).classList.toggle("open");

});


document.querySelectorAll(".pd-nav-link").forEach(link => {

    link.addEventListener("click", function () {

        document.querySelectorAll(
            ".pd-nav-link"
        ).forEach(item => {

            item.classList.remove("active");

        });


        this.classList.add("active");


        document.getElementById(
            "pd-sidebar"
        ).classList.remove("open");

    });

});


// =========================================================
// SIGN OUT
// =========================================================

document.getElementById(
    "pd-logout"
).addEventListener("click", async function () {

    const confirmed = confirm(
        "Are you sure you want to sign out?"
    );


    if (!confirmed) return;


    const { error } =
        await partnerDashboardClient.auth.signOut();


    if (error) {

        showToast(
            "Unable to sign out. Please try again."
        );

        return;

    }


    window.location.replace(
        DASHBOARD_LOGIN_URL
    );

});


// =========================================================
// INITIALISE DASHBOARD
// =========================================================

async function initialisePartnerDashboard() {

    showLoading();


    try {

        const access = await verifyPartnerAccess();


        if (!access) return;


      await loadDashboardData();
      showSavedAvatar();

        // Click statistics must never stop the dashboard from opening
        try {
            await loadClickStatistics();
        } catch (clickError) {
            console.error("Click statistics error:", clickError);
        }

await loadTransactions(true);

    } catch (error) {

        console.error(
            "Dashboard initialisation error:",
            error
        );


        alert(
            "We couldn't load your partner dashboard. Please sign in again."
        );


        await partnerDashboardClient.auth.signOut();


        window.location.replace(
            DASHBOARD_LOGIN_URL
        );


    } finally {

        hideLoading();

    }

}


initialisePartnerDashboard();


// =========================================================
// END OF PARTNER DASHBOARD
// =========================================================



// =========================================
// PARTNER HELP DROPDOWN
// =========================================

(function initPartnerHelp() {

    const helpButton = document.getElementById("pd-help-button");
    const helpMenu = document.getElementById("pd-help-menu");

    if (!helpButton || !helpMenu) return;

    function closeHelpMenu() {
        helpMenu.hidden = true;
        helpButton.setAttribute("aria-expanded", "false");
    }

    function toggleHelpMenu() {

        const isOpen = helpButton.getAttribute("aria-expanded") === "true";

        if (isOpen) {
            closeHelpMenu();
        } else {
            helpMenu.hidden = false;
            helpButton.setAttribute("aria-expanded", "true");
        }

    }

    helpButton.addEventListener("click", function(event) {
        event.stopPropagation();
        toggleHelpMenu();
    });

    helpMenu.addEventListener("click", function(event) {
        event.stopPropagation();

        if (event.target.closest("a")) {
            closeHelpMenu();
        }
    });

    document.addEventListener("click", function(event) {

        if (
            !helpMenu.contains(event.target) &&
            !helpButton.contains(event.target)
        ) {
            closeHelpMenu();
        }

    });

    document.addEventListener("keydown", function(event) {

        if (event.key === "Escape") {
            closeHelpMenu();
        }

    });

})();






// =========================================================
// END OF PROFILE PHOTO
// =========================================================

// Show the partner's saved photo again after a refresh
async function showSavedAvatar() {

    const { data: auth } = await partnerDashboardClient.auth.getUser();

    if (!auth || !auth.user) return;

    const { data } = partnerDashboardClient.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(`${auth.user.id}/${partnerDashboardData.partner_id}/avatar`);

    const url = `${data.publicUrl}?updated=${Date.now()}`;
    const photo = new Image();

    // Only swap the logo out if a photo really exists
    photo.onload = function () {
        document.getElementById("pd-profile-avatar").src = url;
        document.getElementById("pd-topbar-avatar").src = url;
    };

    photo.src = url;

}
