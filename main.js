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

        const slides = rotator.querySelectorAll(".lbm-rotator-slide");
        const dots = rotator.querySelectorAll(".lbm-rotator-dots button");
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