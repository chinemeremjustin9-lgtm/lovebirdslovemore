// =====================================================
// LOVEBIRDSLOVEMORE
// PARTNER EMAIL VERIFICATION
// TAP-TO-CONFIRM VERSION (SCANNER-PROOF)
// =====================================================


// SUPABASE CONFIGURATION

const SUPABASE_URL =
    "https://mqikyjkuomgmedryzpay.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

const REGISTRATION_REDIRECT_URL =
    "http://localhost:7700/partner-verification.html";


// INITIALISE SUPABASE

const { createClient } = supabase;

const verificationClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// PAGE ELEMENTS

const verificationIcon =
    document.getElementById("verification-icon");

const verificationTitle =
    document.getElementById("verification-title");

const verificationMessage =
    document.getElementById("verification-message");

const verificationDetails =
    document.getElementById("verification-details");

const loginButton =
    document.getElementById("login-button");

const retryButton =
    document.getElementById("retry-button");


// STORAGE KEYS

const APPLICATION_STORAGE_KEY =
    "lovebird_pending_partner_application";

const VERIFIED_STORAGE_KEY =
    "lovebird_partner_email_verified";


// URL PARAMETERS

const queryParams =
    new URLSearchParams(window.location.search);

const hashParams =
    new URLSearchParams(
        window.location.hash.replace(/^#/, "")
    );

const tokenHash = queryParams.get("token_hash");

const tokenType = queryParams.get("type") || "email";


// =====================================================
// DYNAMIC ACTION AREA (NO HTML CHANGES NEEDED)
// =====================================================

const actionArea = document.createElement("div");

actionArea.style.margin = "18px 0";

verificationMessage.insertAdjacentElement(
    "afterend",
    actionArea
);


function clearActionArea() {

    actionArea.innerHTML = "";

}


function styleButton(button) {

    button.style.width = "100%";
    button.style.padding = "14px";
    button.style.border = "none";
    button.style.borderRadius = "10px";
    button.style.background = "#d8ad50";
    button.style.color = "#0b1730";
    button.style.fontWeight = "700";
    button.style.fontSize = "15px";
    button.style.cursor = "pointer";

}


// =====================================================
// DISPLAY SUCCESS
// =====================================================

function showSuccess() {

    clearActionArea();

    verificationIcon.innerHTML =
        '<i class="fas fa-check-circle"></i>';

    verificationIcon.style.color = "#d8ad50";

    verificationTitle.textContent =
        "Email Verified Successfully!";

    verificationMessage.textContent =
        "Thank you for verifying your email address. Your referral partner application is now awaiting administrative review.";

    verificationDetails.classList.remove("hidden");

    loginButton.classList.remove("hidden");

    loginButton.href = "./index.html";

    loginButton.innerHTML =
        'Back to Home <i class="fas fa-house"></i>';

    retryButton.classList.add("hidden");

}


// =====================================================
// DISPLAY ERROR
// =====================================================

function showError(message) {

    clearActionArea();

    verificationIcon.innerHTML =
        '<i class="fas fa-exclamation-circle"></i>';

    verificationIcon.style.color = "#ff7777";

    verificationTitle.textContent =
        "Verification Needs Attention";

    verificationMessage.textContent = message;

    verificationDetails.classList.add("hidden");

    loginButton.classList.add("hidden");

    retryButton.classList.remove("hidden");

}


// =====================================================
// DISPLAY LOADING
// =====================================================

function showLoading(message) {

    clearActionArea();

    verificationIcon.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i>';

    verificationIcon.style.color = "#d8ad50";

    verificationTitle.textContent =
        "Processing Your Application";

    verificationMessage.textContent = message;

}


// =====================================================
// TAP-TO-CONFIRM PROMPT
// Email scanners cannot tap buttons, so the one-time
// token is only used when the person confirms.
// =====================================================

function showConfirmPrompt() {

    clearActionArea();

    verificationIcon.innerHTML =
        '<i class="fas fa-envelope-open-text"></i>';

    verificationIcon.style.color = "#d8ad50";

    verificationTitle.textContent =
        "Confirm Your Email";

    verificationMessage.textContent =
        "Tap the button below to confirm your email address and submit your partner application.";

    verificationDetails.classList.add("hidden");

    loginButton.classList.add("hidden");

    retryButton.classList.add("hidden");


    const confirmButton = document.createElement("button");

    confirmButton.type = "button";

    confirmButton.textContent = "Confirm My Email";

    styleButton(confirmButton);

    confirmButton.addEventListener("click", confirmEmail);

    actionArea.appendChild(confirmButton);

}


// =====================================================
// EXPIRED OR ALREADY-USED LINK
// =====================================================

function showExpired() {

    clearActionArea();

    verificationIcon.innerHTML =
        '<i class="fas fa-link-slash"></i>';

    verificationIcon.style.color = "#ff7777";

    verificationTitle.textContent =
        "Link Expired or Already Used";

    verificationMessage.textContent =
        "This verification link has expired or was already used. If you already confirmed your email, sign in. Otherwise enter your email below to get a new link.";

    verificationDetails.classList.add("hidden");

    loginButton.classList.remove("hidden");

    loginButton.href = "partner-login.html";

    loginButton.innerHTML =
        'Go to Sign In <i class="fas fa-arrow-right"></i>';

    retryButton.classList.add("hidden");


    const emailInput = document.createElement("input");

    emailInput.type = "email";

    emailInput.placeholder = "Your registered email";

    emailInput.autocomplete = "email";

    emailInput.style.width = "100%";
    emailInput.style.boxSizing = "border-box";
    emailInput.style.padding = "13px";
    emailInput.style.marginBottom = "10px";
    emailInput.style.borderRadius = "10px";
    emailInput.style.border = "1px solid #d8ad50";
    emailInput.style.background = "rgba(255,255,255,0.06)";
    emailInput.style.color = "#ffffff";
    emailInput.style.fontSize = "15px";


    const resendButton = document.createElement("button");

    resendButton.type = "button";

    resendButton.textContent = "Send New Link";

    styleButton(resendButton);


    const resendStatus = document.createElement("p");

    resendStatus.style.fontSize = "13px";
    resendStatus.style.marginTop = "10px";
    resendStatus.style.color = "#cfd6e6";


    resendButton.addEventListener("click", async function () {

        const email =
            emailInput.value.trim().toLowerCase();

        if (!email) {

            resendStatus.textContent =
                "Please enter your email address.";

            return;

        }

        resendButton.disabled = true;

        resendStatus.textContent = "Sending...";

        try {

            const { error } =
                await verificationClient.auth.resend({

                    type: "signup",

                    email: email,

                    options: {

                        emailRedirectTo:
                            REGISTRATION_REDIRECT_URL

                    }

                });

            if (error) {

                throw error;

            }

            resendStatus.textContent =
                "A new verification link has been sent. Please check your inbox.";

        } catch (error) {

            console.error("Resend error:", error);

            resendStatus.textContent =
                error.message ||
                "We couldn't send a new link. Please try again shortly.";

        } finally {

            resendButton.disabled = false;

        }

    });


    actionArea.appendChild(emailInput);
    actionArea.appendChild(resendButton);
    actionArea.appendChild(resendStatus);

}


// =====================================================
// CONFIRM EMAIL (RUNS ONLY WHEN THE BUTTON IS TAPPED)
// =====================================================

async function confirmEmail() {

    try {

        showLoading(
            "Confirming your email address..."
        );


        const { data, error } =
            await verificationClient.auth.verifyOtp({

                token_hash: tokenHash,

                type: tokenType

            });


        if (error) {

            const expired =
                /expired|invalid|already/i.test(
                    error.message || ""
                );

            if (expired) {

                showExpired();

                return;

            }

            throw error;

        }


        // REMOVE THE ONE-TIME TOKEN FROM THE ADDRESS BAR

        window.history.replaceState(
            {},
            document.title,
            window.location.pathname
        );


        const session = data && data.session;

        if (!session || !session.user) {

            throw new Error(
                "Your email was confirmed, but we couldn't start your session. Please sign in to continue."
            );

        }


        await submitApplication(session);


    } catch (error) {

        console.error(
            "Email confirmation error:",
            error
        );

        showError(

            error.message ||
            "Something went wrong while confirming your email."

        );

    }

}


// =====================================================
// SUBMIT PARTNER APPLICATION
// =====================================================

async function submitApplication(session) {

    try {

        // CONFIRM EMAIL VERIFICATION

        if (!session.user.email_confirmed_at) {

            throw new Error(
                "Your email address has not been verified yet. Please use the verification link sent to your inbox."
            );

        }


        // CHECK WHETHER APPLICATION WAS ALREADY SUBMITTED

        const alreadyVerified =
            localStorage.getItem(VERIFIED_STORAGE_KEY);

        if (alreadyVerified === session.user.id) {

            showSuccess();

            return;

        }


        // RETRIEVE APPLICATION DETAILS
        // FIRST FROM THE ACCOUNT (WORKS IN ANY BROWSER),
        // THEN FROM LOCAL STORAGE AS A BACKUP

        const meta = session.user.user_metadata || {};

        let details = null;

        if (meta.full_name) {

            details = meta;

        } else {

            const saved =
                localStorage.getItem(APPLICATION_STORAGE_KEY);

            if (saved) {

                details = JSON.parse(saved);

            }

        }


        if (!details) {

            throw new Error(
                "Your email is verified, but your application details could not be retrieved. Please contact Lovebirdslovemore support so we can assist you."
            );

        }


        // SUBMIT APPLICATION TO SUPABASE

        showLoading(
            "Your email has been verified. We're now submitting your partner application..."
        );


        const { data, error } =
            await verificationClient.rpc(

                "referral_register_partner",

                {

                    p_full_name: details.full_name,

                    p_phone: details.phone,

                    p_bank_name: details.bank_name,

                    p_account_name: details.account_name,

                    p_account_number: details.account_number,

                    p_policy_accepted: true,

                    p_policy_version: "1.0"

                }

            );


        if (error) {

            throw error;

        }


        // SEND APPLICATION RECEIVED EMAIL

        try {

            const { error: notificationError } =
                await verificationClient.functions.invoke(

                    "referral-partner-notifications",

                    {

                        body: {

                            event: "application_received"

                        }

                    }

                );

            if (notificationError) {

                console.error(
                    "Application notification error:",
                    notificationError
                );

            }

        } catch (notificationError) {

            console.error(
                "Application email error:",
                notificationError
            );

        }


        // SAVE COMPLETION STATE

        localStorage.setItem(
            VERIFIED_STORAGE_KEY,
            session.user.id
        );

        localStorage.removeItem(
            APPLICATION_STORAGE_KEY
        );


        // CLEAR SENSITIVE DETAILS FROM ACCOUNT METADATA.
        // FAILURE HERE DOES NOT AFFECT THE APPLICATION.

        try {

            await verificationClient.auth.updateUser({

                data: {

                    full_name: null,

                    phone: null,

                    bank_name: null,

                    account_name: null,

                    account_number: null

                }

            });

        } catch (cleanupError) {

            console.error(
                "Metadata cleanup error:",
                cleanupError
            );

        }


        showSuccess();

        console.log(
            "Partner application successfully submitted:",
            data
        );


    } catch (error) {

        console.error(
            "Partner application error:",
            error
        );

        showError(

            error.message ||
            "Something went wrong while processing your application."

        );

    }

}


// =====================================================
// INITIALISE PAGE
// =====================================================

async function initialisePage() {

    try {

        // NEW-STYLE LINK: SHOW THE CONFIRM BUTTON FIRST

        if (tokenHash) {

            showConfirmPrompt();

            return;

        }


        // ALREADY SIGNED IN AND VERIFIED IN THIS BROWSER

        const {

            data: { session },

            error: sessionError

        } = await verificationClient.auth.getSession();

        if (sessionError) {

            throw sessionError;

        }

        if (
            session &&
            session.user &&
            session.user.email_confirmed_at
        ) {

            showLoading(
                "Checking your application..."
            );

            await submitApplication(session);

            return;

        }


        // EXPIRED OR ALREADY-USED LINK

        if (hashParams.get("error")) {

            showExpired();

            return;

        }


        showError(
            "We couldn't find a verification link. Please use the link in your email, or return to registration."
        );


    } catch (error) {

        console.error(
            "Page initialisation error:",
            error
        );

        showError(

            error.message ||
            "Something went wrong while loading this page."

        );

    }

}


initialisePage();


// =====================================================
// END OF PARTNER VERIFICATION
// =====================================================
