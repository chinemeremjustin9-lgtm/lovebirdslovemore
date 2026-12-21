(function(){const menu=document.querySelector('.uf-menu');const links=document.querySelector('.uf-navlinks');if(menu&&links){menu.addEventListener('click',()=>{const open=links.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.innerHTML=open?'<i class="fa-solid fa-xmark"></i>':'<i class="fa-solid fa-bars"></i>';});links.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.innerHTML='<i class="fa-solid fa-bars"></i>';}));}})();



/* =========================================
   UNFOLD AUTOMATIC SCROLL REVEAL SYSTEM
========================================= */

(function () {

    function initialiseUnfoldReveal() {

        const elements = document.querySelectorAll(`
            .uf-hero-inner,
            .uf-intro-grid,
            #experience .uf-container,
            .uf-pillar,
            .uf-edition-card,
            #updates .uf-container,
            .uf-involved .uf-container,
            .uf-involved-card,
            .uf-final
        `);

        if (!elements.length) return;

        /* Respect accessibility preferences */

        if (
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
            return;
        }

        /* Automatically assign reveal classes */

        elements.forEach(function (element) {
            element.classList.add("uf-auto-reveal");
        });

        document.body.classList.add("uf-reveal-ready");

        /* Observe elements while scrolling */

        if ("IntersectionObserver" in window) {

            const observer = new IntersectionObserver(function (entries, observer) {

                entries.forEach(function (entry) {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("uf-visible");

                        observer.unobserve(entry.target);

                    }

                });

            }, {
                threshold: 0.12,
                rootMargin: "0px 0px -35px 0px"
            });

            elements.forEach(function (element) {
                observer.observe(element);
            });

        } else {

            elements.forEach(function (element) {
                element.classList.add("uf-visible");
            });

        }

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialiseUnfoldReveal
        );

    } else {

        initialiseUnfoldReveal();

    }

})();



/* UNFOLD HERO INDEPENDENT ENTRANCE */

(function () {

    function revealHero() {

        const hero = document.querySelector(".uf-hero-inner");

        if (!hero) return;

        if (
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
            return;
        }

        hero.classList.add("uf-hero-entrance");

    }

    if (document.readyState === "loading") {

        document.addEventListener("DOMContentLoaded", revealHero);

    } else {

        revealHero();

    }

})();


