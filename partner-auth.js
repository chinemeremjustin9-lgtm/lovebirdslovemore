// =========================================================
// LOVEBIRDSLOVEMORE
// REFERRAL PARTNER LOGIN AUTHENTICATION
// =========================================================


// SUPABASE CONFIGURATION

const SUPABASE_URL =
    "https://mqikyjkuomgmedryzpay.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

const PASSWORD_RESET_REDIRECT_URL =
    new URL("partner-reset-password.html", window.location.href).href;

const PARTNER_DASHBOARD_URL =
    "partner-dashboard.html";


// INITIALISE SUPABASE

const { createClient } = supabase;

const partnerClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// PAGE ELEMENTS

const loginForm = document.getElementById(
    "partner-login-form"
);

const loginEmail = document.getElementById(
    "partner-login-email"
);

const loginPassword = document.getElementById(
    "partner-login-password"
);

const loginMessage = document.getElementById(
    "partner-login-message"
);

const loginButton = document.getElementById(
    "partner-login-submit"
);


// MESSAGE HANDLER

function showLogin(message, type = "info") {

    if (!loginMessage) return;

    loginMessage.textContent = message;
    loginMessage.dataset.type = type;

}


// =========================================================
// PASSWORD RECOVERY
// =========================================================

async function recoverPartnerPassword() {

    const email = loginEmail.value
        .trim()
        .toLowerCase();

    if (!email) {

        showLogin(
            "Please enter your registered email address first.",
            "error"
        );

        loginEmail.focus();

        return;

    }


    const recoveryButton = document.getElementById(
        "partner-forgot-password-btn"
    );

    if (recoveryButton) {
        recoveryButton.disabled = true;
    }


    try {

        showLogin(
            "Sending password recovery instructions...",
            "info"
        );


        const { error } =
            await partnerClient.auth.resetPasswordForEmail(

                email,

                {
                    redirectTo: PASSWORD_RESET_REDIRECT_URL
                }

            );


        if (error) throw error;


        showLogin(

            "If an account exists for this email, password recovery instructions will be sent. Please check your inbox.",

            "success"

        );


    } catch (error) {

        console.error(
            "Partner password recovery error:",
            error
        );


        showLogin(
            error.message ||
            "Unable to send password recovery email.",
            "error"
        );


    } finally {

        if (recoveryButton) {
            recoveryButton.disabled = false;
        }

    }

}


// MAKE AVAILABLE TO HTML

window.recoverPartnerPassword =
    recoverPartnerPassword;


// =========================================================
// PASSWORD VISIBILITY
// =========================================================

const passwordToggle = document.querySelector(
    '.partner-login-card .toggle-password[aria-controls="partner-login-password"]'
);

if (passwordToggle) {

    passwordToggle.addEventListener(
        "click",
        function () {

            const icon = this.querySelector("i");

            if (loginPassword.type === "password") {

                loginPassword.type = "text";

                icon.classList.replace(
                    "fa-eye",
                    "fa-eye-slash"
                );

                this.setAttribute(
                    "aria-label",
                    "Hide password"
                );

            } else {

                loginPassword.type = "password";

                icon.classList.replace(
                    "fa-eye-slash",
                    "fa-eye"
                );

                this.setAttribute(
                    "aria-label",
                    "Show password"
                );

            }

        }
    );

}


// =========================================================
// CHECK PARTNER APPLICATION STATUS
// =========================================================

async function checkPartnerApplicationStatus() {

    const { data, error } = await partnerClient.rpc(
        "referral_get_my_application_status"
    );


    if (error) {

        throw error;

    }


    if (!data || data.registered !== true) {

        return {
            allowed: false,
            status: "not_registered",
            message:
                "We couldn't find a Referral Partner application linked to this account. Please submit your application first."
        };

    }


    if (data.status === "pending") {

        return {
            allowed: false,
            status: "pending",
            message:
                "Your application is still awaiting review. You'll receive access to your dashboard once your application has been approved."
        };

    }


    if (data.status === "rejected") {

        return {
            allowed: false,
            status: "rejected",
            message:
                "Your Referral Partner application was not approved. Please contact Lovebirdslovemore for further information."
        };

    }


    if (data.status === "suspended") {

        return {
            allowed: false,
            status: "suspended",
            message:
                "Your Referral Partner account is currently suspended. Please contact Lovebirdslovemore for assistance."
        };

    }


    if (data.status !== "active") {

        return {
            allowed: false,
            status: "unavailable",
            message:
                "Your partner account is not currently eligible for dashboard access."
        };

    }


    return {
        allowed: true,
        status: "active",
        partner: data
    };

}


// =========================================================
// PARTNER LOGIN
// =========================================================

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const email = loginEmail.value
                .trim()
                .toLowerCase();

            const password = loginPassword.value;


            if (!email || !password) {

                showLogin(
                    "Please enter your email address and password.",
                    "error"
                );

                return;

            }


            loginButton.disabled = true;

            loginButton.textContent = "Signing In...";


            try {

                showLogin(
                    "Authenticating your account...",
                    "info"
                );


                // STEP 1: AUTHENTICATE

                const { data, error } =
                    await partnerClient.auth.signInWithPassword({

                        email: email,

                        password: password

                    });


                if (error) {

                    throw new Error(
                        "Sign-in failed. Please check your email and password. If you've forgotten your password, use Forgot Password."
                    );

                }


                if (!data.session) {

                    throw new Error(
                        "We couldn't establish an active session. Please try again."
                    );

                }


                // STEP 2: VERIFY PARTNER APPLICATION

                showLogin(
                    "Checking your Referral Partner account...",
                    "info"
                );


                const result =
                    await checkPartnerApplicationStatus();


                // STEP 3: RESTRICT UNAPPROVED ACCOUNTS

                if (!result.allowed) {

                    showLogin(
                        result.message,
                        "error"
                    );

                    loginButton.disabled = false;

                    loginButton.innerHTML =
                        'Sign In <i class="fa-solid fa-arrow-right"></i>';

                    return;

                }


                // STEP 4: ACTIVE PARTNER

                showLogin(
                    "Login successful. Opening your dashboard...",
                    "success"
                );


                window.location.href =
                    PARTNER_DASHBOARD_URL;


            } catch (error) {

                console.error(
                    "Partner login error:",
                    error
                );


                showLogin(
                    error.message ||
                    "Unable to sign in. Please try again.",
                    "error"
                );


                loginButton.disabled = false;

                loginButton.innerHTML =
                    'Sign In <i class="fa-solid fa-arrow-right"></i>';

            }

        }
    );

}


// =========================================================
// END OF PARTNER AUTHENTICATION
// =========================================================