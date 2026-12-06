// =========================================================
// LOVEBIRDSLOVEMORE
// REFERRAL PARTNER REGISTRATION
// AUTHENTICATION VERSION 4
// EMAIL VERIFICATION FLOW (CROSS-BROWSER)
// =========================================================


// SUPABASE CONFIGURATION

const SUPABASE_URL =
    "https://mqikyjkuomgmedryzpay.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

const REGISTRATION_REDIRECT_URL =
    "http://localhost:7700/partner-verification.html";

const PASSWORD_RESET_REDIRECT_URL =
    "http://localhost:7700/partner-reset-password.html";


// STORAGE

const APPLICATION_STORAGE_KEY =
    "lovebird_pending_partner_application";


// INITIALISE SUPABASE

const { createClient } = supabase;

const referralClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// PAGE ELEMENTS

const registrationForm = document.getElementById(
    "partner-registration-form"
);

const messageBox = document.getElementById(
    "partner-registration-message"
);

const submitButton = document.getElementById(
    "partner-register-submit"
);


// STATE

let submissionInProgress = false;
let applicationSubmitted = false;


// =========================================================
// MESSAGE HANDLER
// =========================================================

function showMessage(message, type = "info") {

    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.dataset.type = type;

}


// =========================================================
// REGISTRATION FORM DATA
// =========================================================

function getRegistrationDetails() {

    return {

        full_name: document.getElementById(
            "partner-full-name"
        ).value.trim(),

        phone: document.getElementById(
            "partner-phone"
        ).value.trim(),

        bank_name: document.getElementById(
            "partner-bank"
        ).value.trim(),

        account_name: document.getElementById(
            "partner-account-name"
        ).value.trim(),

        account_number: document.getElementById(
            "partner-account-number"
        ).value.trim()

    };

}


// =========================================================
// VALIDATE APPLICATION
// =========================================================

function validateApplication(details) {

    if (
        !details.full_name ||
        !details.phone ||
        !details.bank_name ||
        !details.account_name ||
        !details.account_number
    ) {

        return "Please complete all application fields.";

    }


    if (!/^[0-9]{10}$/.test(details.account_number)) {

        return "Please enter a valid 10-digit account number.";

    }


    const policyCheckbox = document.getElementById(
        "partner-policy-accepted"
    );

    if (!policyCheckbox || !policyCheckbox.checked) {

        return "Please accept the Referral Partners Policy.";

    }


    return null;

}


// =========================================================
// SAVE PENDING APPLICATION DETAILS
// (BACKUP COPY FOR SAME-BROWSER VERIFICATION)
// =========================================================

function savePendingApplication(details) {

    localStorage.setItem(
        APPLICATION_STORAGE_KEY,
        JSON.stringify(details)
    );

}


// =========================================================
// CREATE SUPABASE AUTH ACCOUNT
// APPLICATION DETAILS TRAVEL WITH THE ACCOUNT SO THE
// VERIFICATION LINK WORKS IN ANY BROWSER OR DEVICE
// =========================================================

async function createPartnerAccount(email, password, details) {

    const { data, error } =
        await referralClient.auth.signUp({

            email: email,

            password: password,

            options: {

                emailRedirectTo: REGISTRATION_REDIRECT_URL,

                data: {

                    full_name: details.full_name,

                    phone: details.phone,

                    bank_name: details.bank_name,

                    account_name: details.account_name,

                    account_number: details.account_number

                }

            }

        });


    if (error) {

        throw error;

    }


    return data;

}


// =========================================================
// SIGN IN EXISTING APPLICANT
// =========================================================

async function authenticateApplicant(email, password) {

    const { data, error } =
        await referralClient.auth.signInWithPassword({

            email: email,

            password: password

        });


    if (error) {

        throw new Error(
            "We couldn't sign you in. Check your password or use the Forgot Password option."
        );

    }


    if (!data.session) {

        throw new Error(
            "Authentication did not produce an active session. Please try again."
        );

    }


    return data.session;

}


// =========================================================
// SEND APPLICATION RECEIVED EMAIL
// =========================================================

async function sendApplicationReceivedNotification() {

    try {

        const { data, error } =
            await referralClient.functions.invoke(
                "referral-partner-notifications",
                {
                    body: {
                        event: "application_received"
                    }
                }
            );


        if (error) {

            console.error(
                "Application notification error:",
                error
            );

            return false;

        }


        console.log(
            "Application notification response:",
            data
        );

        return true;


    } catch (error) {

        console.error(
            "Application notification failed:",
            error
        );

        return false;

    }

}


// =========================================================
// SUBMIT PARTNER APPLICATION
// =========================================================

async function submitPartnerApplication(details) {

    const { data, error } = await referralClient.rpc(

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


    // APPLICATION SUCCESSFULLY SUBMITTED.

    applicationSubmitted = true;


    // SEND APPLICATION RECEIVED EMAIL.

    await sendApplicationReceivedNotification();


    // REMOVE SAVED APPLICATION DETAILS.

    localStorage.removeItem(
        APPLICATION_STORAGE_KEY
    );


    // RESET FORM.

    registrationForm.reset();


    submitButton.disabled = true;

    submitButton.textContent = "Application Submitted";


    showMessage(

        "Your partner application has been submitted successfully and is awaiting review. We'll notify you when it has been reviewed.",

        "success"

    );


    return data;

}


// =========================================================
// REGISTRATION SUBMISSION
// =========================================================

if (registrationForm) {

    registrationForm.addEventListener(

        "submit",

        async function (event) {

            event.preventDefault();


            if (
                submissionInProgress ||
                applicationSubmitted
            ) {

                return;

            }


            const details = getRegistrationDetails();


            const validationError =
                validateApplication(details);


            if (validationError) {

                showMessage(validationError, "error");

                return;

            }


            const email = document.getElementById(
                "partner-email"
            ).value.trim().toLowerCase();


            const password = document.getElementById(
                "partner-password"
            ).value;


            if (!email || !password) {

                showMessage(
                    "Please enter your email address and password.",
                    "error"
                );

                return;

            }


            if (password.length < 8) {

                showMessage(
                    "Your password must contain at least 8 characters.",
                    "error"
                );

                return;

            }


            submissionInProgress = true;

            submitButton.disabled = true;

            submitButton.textContent = "Processing...";


            try {

                // STEP 1: CHECK EXISTING SESSION

                const {

                    data: { session },

                    error: sessionError

                } = await referralClient.auth.getSession();


                if (sessionError) {

                    throw sessionError;

                }


                // STEP 2: HANDLE EXISTING SESSION

                if (session) {

                    const authenticatedEmail =
                        session.user.email?.toLowerCase();


                    if (authenticatedEmail !== email) {

                        throw new Error(
                            "You are signed in with a different email address. Please sign out and use the email entered in this application."
                        );

                    }

                }


                // STEP 3: SAVE APPLICATION DETAILS

                savePendingApplication(details);


                // STEP 4: CREATE OR AUTHENTICATE ACCOUNT

                if (!session) {

                    showMessage(
                        "Creating your partner account...",
                        "info"
                    );


                    let signupData;

                    try {

                        signupData = await createPartnerAccount(
                            email,
                            password,
                            details
                        );

                    } catch (signupError) {

                        const existingAccount =
                            /already registered|already exists|user already/i.test(
                                signupError.message || ""
                            );


                        if (!existingAccount) {

                            throw signupError;

                        }


                        await authenticateApplicant(
                            email,
                            password
                        );

                    }


                    // STEP 5: HANDLE EMAIL VERIFICATION

                    if (
                        signupData &&
                        !signupData.session
                    ) {

                        showMessage(

                            "Your account has been created successfully. Please check your email and verify your address. After verification, we'll process your partner application.",

                            "success"

                        );


                        submitButton.disabled = false;

                        submitButton.textContent =
                            "Verification Email Sent";


                        return;

                    }

                }


                // STEP 6: CONFIRM ACTIVE SESSION

                const {

                    data: { session: activeSession },

                    error: activeSessionError

                } = await referralClient.auth.getSession();


                if (activeSessionError) {

                    throw activeSessionError;

                }


                if (!activeSession) {

                    throw new Error(
                        "Your account is not currently authenticated. Please sign in and try again."
                    );

                }


                // STEP 7: CONFIRM EMAIL VERIFICATION

                if (!activeSession.user.email_confirmed_at) {

                    showMessage(

                        "Please verify your email address before submitting your partner application.",

                        "info"

                    );

                    return;

                }


                // STEP 8: SUBMIT APPLICATION

                showMessage(

                    "Account authenticated. Submitting your partner application...",

                    "info"

                );


                submitButton.textContent =
                    "Submitting Application...";


                await submitPartnerApplication(details);


            } catch (error) {

                console.error(
                    "Partner registration error:",
                    error
                );


                showMessage(

                    error.message ||
                    "We couldn't complete your registration. Please try again.",

                    "error"

                );


                submitButton.disabled = false;

                submitButton.textContent =
                    "Submit Application";


            } finally {

                submissionInProgress = false;

            }

        }

    );

}


// =========================================================
// PASSWORD RECOVERY
// =========================================================

async function recoverPartnerPassword() {

    const emailInput = document.getElementById(
        "partner-email"
    );


    if (!emailInput) {

        showMessage(
            "Please enter your registered email address.",
            "error"
        );

        return;

    }


    const email = emailInput.value.trim().toLowerCase();


    if (!email) {

        showMessage(
            "Please enter your registered email address first.",
            "error"
        );

        emailInput.focus();

        return;

    }


    try {

        showMessage(
            "Sending password recovery email...",
            "info"
        );


        const { error } =
            await referralClient.auth.resetPasswordForEmail(

                email,

                {

                    redirectTo: PASSWORD_RESET_REDIRECT_URL

                }

            );


        if (error) {

            throw error;

        }


        showMessage(

            "If an account exists for this email, password recovery instructions will be sent. Please check your inbox.",

            "success"

        );


    } catch (error) {

        console.error(
            "Password recovery error:",
            error
        );


        showMessage(

            error.message ||
            "Unable to send password recovery email.",

            "error"

        );

    }

}


// Make available to HTML onclick handlers.

window.recoverPartnerPassword =
    recoverPartnerPassword;


// =========================================================
// PASSWORD VISIBILITY
// =========================================================

function togglePassword(inputId, button) {

    const input = document.getElementById(inputId);

    const icon = button.querySelector("i");


    if (!input || !icon) return;


    if (input.type === "password") {

        input.type = "text";

        icon.classList.replace(
            "fa-eye",
            "fa-eye-slash"
        );

        button.setAttribute(
            "aria-label",
            "Hide password"
        );

    } else {

        input.type = "password";

        icon.classList.replace(
            "fa-eye-slash",
            "fa-eye"
        );

        button.setAttribute(
            "aria-label",
            "Show password"
        );

    }

}


window.togglePassword = togglePassword;


// =========================================================
// INITIALISE REGISTRATION PAGE
// =========================================================

async function initialiseRegistration() {

    try {

        const {

            data: { session },

            error

        } = await referralClient.auth.getSession();


        if (error) {

            throw error;

        }


        if (session) {

            showMessage(

                "Your account is authenticated. Complete your application details and submit when ready.",

                "success"

            );

        }

    } catch (error) {

        console.error(
            "Registration initialisation error:",
            error
        );

    }

}


initialiseRegistration();


// =========================================================
// END OF PARTNER REGISTRATION
// =========================================================
