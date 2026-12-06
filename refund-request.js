// ==========================================
// LOVEBIRDSLOVEMORE — REFUND REQUEST SYSTEM
// ==========================================

(() => {
    "use strict";

    // SUPABASE CONFIGURATION
    const SUPABASE_URL =
        "https://mqikyjkuomgmedryzpay.supabase.co";

    const SUPABASE_KEY =
        "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

    const REFUND_FUNCTION = "refund-request-v2";

    // FORM ELEMENTS
    const refundForm = document.getElementById(
        "refund-request-form"
    );

    if (!refundForm) return;

    const submitButton = document.getElementById(
        "submit-refund-request"
    );

    const refundServiceSelect = document.getElementById(
        "refund-service"
    );

    const otherServiceGroup = document.getElementById(
        "refund-other-service-group"
    );

    const otherServiceInput = document.getElementById(
        "refund-other-service"
    );

    const evidenceInput = document.getElementById(
        "refund-evidence"
    );

    // STATUS MESSAGE
    let statusMessage = document.getElementById(
        "refund-form-status"
    );

    if (!statusMessage) {
        statusMessage = document.createElement("div");

        statusMessage.id = "refund-form-status";
        statusMessage.setAttribute("role", "status");
        statusMessage.setAttribute("aria-live", "polite");

        statusMessage.style.marginTop = "20px";
        statusMessage.style.padding = "14px";
        statusMessage.style.borderRadius = "8px";
        statusMessage.style.display = "none";

        refundForm.appendChild(statusMessage);
    }

    function showStatus(type, message) {
        statusMessage.style.display = "block";
        statusMessage.textContent = message;

        if (type === "success") {
            statusMessage.style.backgroundColor = "#e8f5e9";
            statusMessage.style.color = "#1b5e20";
        } else {
            statusMessage.style.backgroundColor = "#ffebee";
            statusMessage.style.color = "#b71c1c";
        }
    }

    // OTHER SERVICE FIELD
    function toggleOtherServiceField() {
        if (
            !refundServiceSelect ||
            !otherServiceGroup ||
            !otherServiceInput
        ) return;

        const isOther =
            refundServiceSelect.value === "Other";

        otherServiceGroup.hidden = !isOther;
        otherServiceInput.required = isOther;

        if (!isOther) {
            otherServiceInput.value = "";
        }
    }

    if (refundServiceSelect) {
        refundServiceSelect.addEventListener(
            "change",
            toggleOtherServiceField
        );

        toggleOtherServiceField();
    }

    // FORM SUBMISSION
    refundForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (!refundForm.checkValidity()) {
            refundForm.reportValidity();
            return;
        }

        // Evidence upload will be implemented separately.
        if (evidenceInput && evidenceInput.files.length > 0) {
            showStatus(
                "error",
                "Supporting evidence uploads are not available yet. Please remove the attachment and submit your request without it."
            );

            return;
        }

        if (submitButton.disabled) return;

        statusMessage.style.display = "none";

        submitButton.disabled = true;
        submitButton.textContent = "Submitting Request...";

        try {

            // COLLECT FORM DATA
            const formData = new FormData(refundForm);

            const payload = {
                name: formData.get("customerName")?.trim(),
                email: formData.get("customerEmail")?.trim(),
                phone: formData.get("customerPhone")?.trim(),

                orderReference:
                    formData.get("orderReference")?.trim() || "",

                paymentReference:
                    formData.get("paymentReference")?.trim() || "",

                service: formData.get("service"),

                otherService:
                    formData.get("otherService")?.trim() || "",

                paymentDate: formData.get("paymentDate"),

                amountPaid: Number(
                    formData.get("amountPaid")
                ),

                reason: formData.get("refundReason"),

                explanation:
                    formData.get("explanation")?.trim(),

                policyAccepted:
                    document.getElementById(
                        "refund-policy-acceptance"
                    )?.checked === true
            };

            // SEND REQUEST TO SUPABASE
            const response = await fetch(
                `${SUPABASE_URL}/functions/v1/${REFUND_FUNCTION}`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "apikey": SUPABASE_KEY
                    },

                    body: JSON.stringify(payload)
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message ||
                    "Unable to submit your refund request."
                );
            }

            // SUCCESS
            const refundReference =
                result.refundReference;

            refundForm.reset();

            toggleOtherServiceField();

            showStatus(
                "success",
                `Your refund request has been received successfully! Your reference number is ${refundReference}. Please keep this reference for future correspondence.${result.emailSent ? " An acknowledgement email has also been sent to your email address." : " Your request was saved, but the acknowledgement email could not be sent. Please keep your reference number."}`
            );

            // RESTORE BUTTON
            submitButton.disabled = false;

            submitButton.innerHTML =
                'Submit Refund Request <i class="fas fa-arrow-right"></i>';

        } catch (error) {

            console.error(
                "Refund submission error:",
                error
            );

            showStatus(
                "error",
                error.message ||
                "Something went wrong. Please try again."
            );

            submitButton.disabled = false;

            submitButton.innerHTML =
                'Submit Refund Request <i class="fas fa-arrow-right"></i>';
        }

    });

})();