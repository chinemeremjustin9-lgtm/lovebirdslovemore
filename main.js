// ======================================
// ======================================
// MOBILE NAVIGATION
// ======================================

const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

if (menuToggle && navLinks) {
    
    // OPEN AND CLOSE MOBILE NAVIGATION
    menuToggle.addEventListener('click', function() {
        
        const isOpen = navLinks.classList.toggle('active');
        
        menuToggle.setAttribute('aria-expanded', isOpen);
        
        const icon = menuToggle.querySelector('i');
        
        if (icon) {
            icon.classList.toggle('fa-bars', !isOpen);
            icon.classList.toggle('fa-xmark', isOpen);
        }
        
    });
    
    
    // SERVICES DROPDOWN
    const dropdown = navLinks.querySelector('.dropdown');
    const dropdownToggle = navLinks.querySelector('.dropdown-toggle');
    
    if (dropdown && dropdownToggle) {
        
        dropdownToggle.addEventListener('click', function() {
            
            const isOpen = dropdown.classList.toggle('dropdown-open');
            
            dropdownToggle.setAttribute('aria-expanded', isOpen);
            
        });
        
    }
    
    
    // CLOSE NAVIGATION WHEN A LINK IS CLICKED
    navLinks.querySelectorAll('a').forEach(function(link) {
        
        link.addEventListener('click', function() {
            
            navLinks.classList.remove('active');
            
            menuToggle.setAttribute('aria-expanded', 'false');
            
            const icon = menuToggle.querySelector('i');
            
            if (icon) {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars');
            }
            
            // CLOSE SERVICES DROPDOWN
            if (dropdown && dropdownToggle) {
                dropdown.classList.remove('dropdown-open');
                dropdownToggle.setAttribute('aria-expanded', 'false');
            }
            
        });
        
    });
    
    
    // CLOSE NAVIGATION WHEN CLICKING OUTSIDE
    document.addEventListener('click', function(event) {
        
        if (
            !menuToggle.contains(event.target) &&
            !navLinks.contains(event.target)
        ) {
            
            navLinks.classList.remove('active');
            
            menuToggle.setAttribute('aria-expanded', 'false');
            
            const icon = menuToggle.querySelector('i');
            
            if (icon) {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars');
            }
            
            if (dropdown && dropdownToggle) {
                dropdown.classList.remove('dropdown-open');
                dropdownToggle.setAttribute('aria-expanded', 'false');
            }
            
        }
        
    });
    
}
// ======================================
// SCROLL REVEAL ANIMATIONS

window.observeRevealElements = function(root) {
    
    const container = root || document;
    
    const revealElements = container.querySelectorAll(
        ".reveal:not(.active)"
    );
    
    if ("IntersectionObserver" in window) {
        
        const revealObserver = new IntersectionObserver(
            function(entries, observer) {
                
                entries.forEach(function(entry) {
                    
                    if (entry.isIntersecting) {
                        
                        entry.target.classList.add("active");
                        
                        observer.unobserve(entry.target);
                        
                    }
                    
                });
                
            },
            {
                threshold: 0,
                rootMargin: "0px 0px -40px 0px"
            }
        );
        
        revealElements.forEach(function(element) {
            revealObserver.observe(element);
        });
        
    } else {
        
        revealElements.forEach(function(element) {
            element.classList.add("active");
        });
        
    }
    
};

window.observeRevealElements();
// ======================================
// GLOBAL CART COUNT
// ======================================

function updateCartCount() {

    let cart = [];

    try {
        cart = JSON.parse(localStorage.getItem("lovebirdCart")) || [];
    } catch (error) {
        cart = [];
    }

    const cartCountElements = document.querySelectorAll("#cart-count");

    cartCountElements.forEach(function(element) {
        element.textContent = cart.length;
    });

}

// Update cart count whenever a page loads
updateCartCount();
// ======================================
// XENA'S EVENT WORLD REDIRECTION
// ======================================

const xenaAcceptance = document.querySelector('#xena-policy-acceptance');
const xenaWhatsAppButton = document.querySelector('#xena-whatsapp-button');

if (xenaAcceptance && xenaWhatsAppButton) {
    
    xenaAcceptance.addEventListener('change', function() {
        xenaWhatsAppButton.disabled = !this.checked;
    });
    
    xenaWhatsAppButton.addEventListener('click', function() {
        
        if (!xenaAcceptance.checked) {
            return;
        }
        
        const message = encodeURIComponent(
            "Hello Xena's Event World! I was referred to you by Lovebirdslovemore, and I'd like to enquire about your event services. Please kindly share your available options and details. Thank you!"
        );
        
        window.open(
            `https://wa.me/2348141303507?text=${message}`,
            '_blank',
            'noopener,noreferrer'
        );
        
    });
    
}


// ======================================
// LOVE BIRDS REFERRAL CODE CAPTURE
// ======================================

(function () {
    const params = new URLSearchParams(window.location.search);
    const referralCode = params.get("ref");

    if (referralCode && /^LB[A-Z0-9]{8}$/i.test(referralCode)) {
        localStorage.setItem(
            "lovebirdReferralCode",
            referralCode.toUpperCase()
        );
    }
})();


// ======================================
// LOVE BIRDS REFERRAL CLICK TRACKING
// ======================================

(function () {
    const code = localStorage.getItem("lovebirdReferralCode");

    if (!code) return;

    const trackingKey = "lovebirdTracked_" + code;

    if (sessionStorage.getItem(trackingKey)) return;

    fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/rpc/record_referral_click", {
        method: "POST",
        headers: {
    "Content-Type": "application/json",
    "apikey": "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW",
    "Authorization": "Bearer sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW"
},
        body: JSON.stringify({
            p_referral_code: code,
            p_landing_path: window.location.pathname
        })
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            sessionStorage.setItem(trackingKey, "true");
        }
    })
    .catch(error => console.error("Referral tracking error:", error));
})();



/* UNFOLD SCROLL-TRIGGERED ROTATION */

const unfoldIntro = document.querySelector('.uf-home-intro');

if (unfoldIntro) {

    if ('IntersectionObserver' in window) {

        const unfoldObserver = new IntersectionObserver((entries) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {

                    unfoldIntro.classList.add('uf-rotation-active');

                    unfoldObserver.unobserve(unfoldIntro);

                }

            });

        }, {
            threshold: 0.25
        });

        unfoldObserver.observe(unfoldIntro);

    } else {

        unfoldIntro.classList.add('uf-rotation-active');

    }

}


/* LOVEBIRDSLOVEMORE LATEST UPDATES ROTATOR */

(function () {

    function initLatestUpdatesRotator() {

        const rotator = document.querySelector(".lbm-update-rotator");

        if (!rotator || rotator.dataset.initialized === "true") return;

        let slides = rotator.querySelectorAll(".lbm-rotator-slide");
        let dots = rotator.querySelectorAll(".lbm-rotator-dots button");
        const prevBtn = rotator.querySelector(".lbm-rotator-prev");
        const nextBtn = rotator.querySelector(".lbm-rotator-next");

        if (!slides.length) return;

        rotator.dataset.initialized = "true";

        let currentSlide = 0;
        let autoRotate;

        function showSlide(index) {

            currentSlide = (index + slides.length) % slides.length;

            slides.forEach((slide, i) => {
                slide.classList.toggle("is-active", i === currentSlide);
                slide.setAttribute("aria-hidden", i !== currentSlide);
            });

            dots.forEach((dot, i) => {
                dot.classList.toggle("is-active", i === currentSlide);

                if (i === currentSlide) {
                    dot.setAttribute("aria-current", "true");
                } else {
                    dot.removeAttribute("aria-current");
                }
            });

        }

        function startAutoRotate() {
            clearInterval(autoRotate);
            autoRotate = setInterval(() => {
                showSlide(currentSlide + 1);
            }, 6000);
        }

        if (nextBtn) {
            nextBtn.addEventListener("click", () => {
                showSlide(currentSlide + 1);
                startAutoRotate();
            });
        }

        if (prevBtn) {
            prevBtn.addEventListener("click", () => {
                showSlide(currentSlide - 1);
                startAutoRotate();
            });
        }

        dots.forEach((dot, index) => {
            dot.addEventListener("click", () => {
                showSlide(index);
                startAutoRotate();
            });
        });

        // Slides added from the dashboard arrive a moment later
        rotator.addEventListener("lb:slides", () => {
            slides = rotator.querySelectorAll(".lbm-rotator-slide");
            dots = rotator.querySelectorAll(".lbm-rotator-dots button");
            dots.forEach((dot, index) => {
                dot.onclick = () => { showSlide(index); startAutoRotate(); };
            });
            showSlide(0);
        });

        rotator.addEventListener("mouseenter", () => clearInterval(autoRotate));
        rotator.addEventListener("mouseleave", startAutoRotate);

        rotator.addEventListener("focusin", () => clearInterval(autoRotate));
        rotator.addEventListener("focusout", startAutoRotate);

        showSlide(0);
        startAutoRotate();

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLatestUpdatesRotator);
    } else {
        initLatestUpdatesRotator();
    }

})();

// FAQs and contact links managed from the dashboard
(function () {
    function read(path) {
        return fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/" + path,
            { headers: { apikey: "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW" } })
            .then(function (r) { return r.ok ? r.json() : []; })
            .catch(function () { return []; });
    }

    read("site_contacts?select=*").then(function (rows) {
        const c = rows[0];
        if (!c) return;
        document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
            if (c.whatsapp) a.href = a.href.replace(/wa\.me\/\d+/, "wa.me/" + c.whatsapp);
        });
        document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
            if (c.email) a.href = a.getAttribute("href").replace(/mailto:[^?]*/, "mailto:" + c.email);
        });
    });

    const box = document.querySelector(".contact-faqs-container");
    if (!box) return;

    read("site_faqs?select=*&order=created_at.asc").then(function (rows) {
        if (!rows.length) return;
        const group = document.createElement("div");
        group.className = "contact-faq-category";
        const heading = document.createElement("h3");
        heading.textContent = "More Questions";
        group.append(heading);
        rows.forEach(function (row) {
            const item = document.createElement("details");
            const q = document.createElement("summary");
            const a = document.createElement("p");
            q.textContent = row.question;
            a.textContent = row.answer;
            item.append(q, a);
            group.append(item);
        });
        box.append(group);
    });
})();


// Testimonials on the homepage
(function () {
    const footer = document.querySelector("footer");
    if (!footer || !document.querySelector(".lbm-update-rotator")) return;

    const api = "https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/";
    const key = "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW";
    const section = document.createElement("section");
    section.id = "testimonials";
    section.innerHTML =
        '<style>#testimonials{padding:36px 24px;max-width:520px;margin:0 auto;text-align:center;color:#172f50;font-size:14px}' +
        '#testimonials h2{font-size:21px;font-weight:600;margin:0 0 18px}' +
        '#testimonials blockquote{margin:12px 0;padding:16px;border:1px solid #eadfc4;border-radius:12px;background:#fff}' +
        '#testimonials input,#testimonials textarea,#testimonials select{width:100%;box-sizing:border-box;margin:6px 0;padding:10px 12px;border:1px solid #e3e5ec;border-radius:8px;background:#fff;font:inherit;font-size:14px}' +
        '#testimonials summary{display:inline-block;list-style:none;margin-bottom:12px;padding:9px 20px;border:1px solid #b28a35;border-radius:30px;color:#8a6a25;font-size:13px;cursor:pointer}' +
        '#testimonials summary::-webkit-details-marker{display:none}' +
        '#testimonials button{margin-top:6px;padding:10px 28px;border:0;border-radius:30px;background:#172f50;color:#fff;font:inherit;font-size:13px;cursor:pointer}' +
        '#testimonials label{display:flex;gap:8px;text-align:left;margin:8px 0;font-size:12px;color:#5d687e}#testimonials label input{width:auto;margin:0}</style>' +
        '<h2>What Our Lovebirds Say</h2><div></div>' +
        '<details><summary>Share Your Experience</summary><form>' +
        '<input name="name" placeholder="Your first name" minlength="2" maxlength="40" required>' +
        '<textarea name="comment" rows="4" placeholder="Your experience with us" minlength="10" maxlength="500" required></textarea>' +
        '<select name="rating"><option value="">Star rating (optional)</option><option value="5">★★★★★</option><option value="4">★★★★</option><option value="3">★★★</option><option value="2">★★</option><option value="1">★</option></select>' +
        '<label><input type="checkbox" name="consent" required><span>I agree that Lovebirdslovemore may publish my name and comment.</span></label>' +
        '<button type="submit">Send</button><p role="status"></p></form></details>';
    footer.parentNode.insertBefore(section, footer);

    const form = section.querySelector("form");
    const status = section.querySelector("[role=status]");

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        const button = form.querySelector("button");
        button.disabled = true;
        const response = await fetch(api + "rpc/submit_testimonial", {
            method: "POST",
            headers: { apikey: key, "Content-Type": "application/json" },
            body: JSON.stringify({
                p_name: form.elements.name.value,
                p_comment: form.elements.comment.value,
                p_rating: Number(form.elements.rating.value) || null,
                p_consent: form.elements.consent.checked
            })
        }).catch(function () { return null; });
        if (response && response.ok) {
            form.reset();
            status.textContent = "Thank you. It will appear once we have reviewed it.";
        } else {
            status.textContent = "We couldn't send that. Please try again.";
        }
        button.disabled = false;
    });

    fetch(api + "site_testimonials?select=name,comment,rating&approved=eq.true&order=created_at.desc&limit=6", { headers: { apikey: key } })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
            rows.forEach(function (row) {
                const card = document.createElement("blockquote");
                const stars = document.createElement("div");
                const words = document.createElement("p");
                const who = document.createElement("strong");
                stars.textContent = "★".repeat(row.rating || 0);
                stars.style.color = "#b28a35";
                words.textContent = row.comment;
                who.textContent = row.name;
                card.append(stars, words, who);
                section.querySelector("div").append(card);
            });
        })
        .catch(function () {});
})();


// Homepage headline and introduction from the dashboard
(function () {
    const hero = document.querySelector("section#home.hero");
    if (!hero) return;
    fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/site_hero?select=*",
        { headers: { apikey: "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW" } })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
            const t = rows[0];
            if (!t) return;
            const label = hero.querySelector(".hero-label");
            const heading = hero.querySelector("h1");
            const intro = hero.querySelector(".hero-text");
            if (label && t.label) label.textContent = t.label;
            if (intro && t.intro) intro.textContent = t.intro;
            if (heading && t.headline) {
                heading.textContent = t.headline;
                heading.style.whiteSpace = "pre-line";
            }
        })
        .catch(function () {});
})();


// Footer year updates itself
(function () {
    const year = new Date().getFullYear();
    document.querySelectorAll("footer, footer *").forEach(function (el) {
        el.childNodes.forEach(function (node) {
            if (node.nodeType === 3) {
                node.textContent = node.textContent.replace(/(©\s*)20\d\d/g, "$1" + year);
            }
        });
    });
})();


// Footer wording from the dashboard. The year is added automatically.
(function () {
    const footer = document.querySelector("footer");
    if (!footer) return;
    fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/site_hero?select=footer",
        { headers: { apikey: "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW" } })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
            if (!rows[0] || !rows[0].footer) return;
            const line = Array.from(footer.querySelectorAll("*")).find(function (el) {
                return Array.from(el.childNodes).some(function (n) {
                    return n.nodeType === 3 && n.textContent.indexOf("©") !== -1;
                });
            });
            if (line) line.textContent = "© " + new Date().getFullYear() + " " + rows[0].footer;
        })
        .catch(function () {});
})();
