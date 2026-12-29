// Shows the current service prices from the dashboard.
// If they cannot be loaded, the prices typed in the pages stay as they are.
(function () {

    const URL_BASE = "https://mqikyjkuomgmedryzpay.supabase.co";
    const KEY = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";

    const CODES = {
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

    function naira(amount) {
        return "\u20A6" + Number(amount).toLocaleString("en-NG");
    }

    function apply(services) {

        const byCode = {};
        services.forEach(function (s) { byCode[s.code] = s; });

        // Love Experiences list
        document.querySelectorAll('a[href*="experience-booking.html?experience="]').forEach(function (link) {
            const slug = new URL(link.href).searchParams.get("experience");
            const service = byCode[CODES[slug]];
            const price = link.parentElement.querySelector(".experience-price");
            if (!service || !price) return;
            price.textContent = service.active ? naira(service.price) : "Currently unavailable";
            link.hidden = !service.active;
            link.style.display = service.active ? "" : "none";
        });

        // Emotional Support cards
        document.querySelectorAll(".package-policy-trigger[data-package]").forEach(function (link) {
            const service = services.find(function (s) {
                return s.category === "emotional_support" &&
                    String(s.name).toLowerCase().indexOf(link.dataset.package) === 0;
            });
            const price = link.parentElement.querySelector("h4");
            if (!service || !price) return;
            price.textContent = service.active ? naira(service.price) : "Currently unavailable";
            link.style.display = service.active ? "" : "none";
        });

        // Booking page
        const label = document.getElementById("experience-price");
        const slug = new URLSearchParams(location.search).get("experience");
        const chosen = byCode[CODES[slug]];
        if (label && chosen) {
            label.textContent = chosen.active ? naira(chosen.price) : "Currently unavailable";
            if (typeof experiences !== "undefined" && experiences[slug]) {
                experiences[slug].price = Number(chosen.price);
            }
            const button = document.getElementById("add-to-cart");
            if (button) button.disabled = !chosen.active;
        }

        // Cart: bring saved prices up to date
        if (document.getElementById("checkout-form")) {
            let cart = [];
            try { cart = JSON.parse(localStorage.getItem("lovebirdCart")) || []; } catch (e) { return; }
            let changed = false;
            cart.forEach(function (item) {
                const service = byCode[CODES[item.experienceSlug]];
                if (service && Number(item.price) !== Number(service.price)) {
                    item.price = Number(service.price);
                    changed = true;
                }
            });
            if (changed) {
                localStorage.setItem("lovebirdCart", JSON.stringify(cart));
                location.reload();
            }
        }
    }

    // Descriptions and pictures set on the dashboard
    function applyContent(services) {
        fetch(URL_BASE + "/rest/v1/site_service_content?select=*", { headers: { "apikey": KEY } })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (rows) {
                const content = {};
                rows.forEach(function (row) { content[row.code] = row; });

                function fill(card, row) {
                    if (!card || !row) return;
                    const text = card.querySelector("p");
                    if (text && row.description) text.textContent = row.description;
                    if (row.image_url && !card.querySelector(".service-photo")) {
                        const img = document.createElement("img");
                        img.className = "service-photo";
                        img.src = row.image_url;
                        img.alt = "";
                        img.style.cssText = "display:block;width:100%;height:180px;object-fit:cover;border-radius:12px;margin-bottom:14px";
                        const icon = card.querySelector(".experience-icon");
                        if (icon) icon.style.display = "none";
                        card.prepend(img);
                    }
                }

                document.querySelectorAll('a[href*="experience-booking.html?experience="]').forEach(function (link) {
                    fill(link.parentElement, content[CODES[new URL(link.href).searchParams.get("experience")]]);
                });
                document.querySelectorAll(".package-policy-trigger[data-package]").forEach(function (link) {
                    const service = services.find(function (s) {
                        return s.category === "emotional_support" &&
                            String(s.name).toLowerCase().indexOf(link.dataset.package) === 0;
                    });
                    if (service) fill(link.parentElement, content[service.code]);
                });
            })
            .catch(function () {});
    }

    fetch(URL_BASE + "/rest/v1/rpc/get_service_prices", {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": KEY },
        body: "{}"
    })
        .then(function (response) { return response.ok ? response.json() : []; })
        .then(function (services) { apply(services); applyContent(services); })
        .catch(function () {});

})();
