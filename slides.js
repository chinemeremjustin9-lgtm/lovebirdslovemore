// Adds dashboard slides to the front of the homepage slider.
(function () {
    const rotator = document.querySelector(".lbm-update-rotator");
    if (!rotator) return;
    const make = function (tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    };
    fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/site_slides?select=*&order=created_at.desc&limit=5",
        { headers: { apikey: "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW" } })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (slides) {
            const first = rotator.querySelector(".lbm-rotator-slide");
            const dots = rotator.querySelector(".lbm-rotator-dots");
            if (!slides.length || !first || !dots) return;
            slides.forEach(function (s) {
                const slide = make("article", "lbm-rotator-slide");
                const picture = make(s.link ? "a" : "div", "lbm-rotator-image");
                const img = make("img");
                img.src = s.image_url;
                img.alt = s.title;
                picture.append(img);
                const copy = make("div", "lbm-rotator-copy");
                copy.append(make("span", "lbm-rotator-label", s.label || "NEW"), make("h3", "", s.title), make("p", "", s.body));
                if (s.link) {
                    picture.href = s.link;
                    const cta = make("a", "lbm-rotator-cta", s.button_text || "Learn More");
                    cta.href = s.link;
                    copy.append(cta);
                }
                slide.append(picture, copy);
                first.parentNode.insertBefore(slide, first);
                const dot = make("button");
                dot.type = "button";
                dot.setAttribute("aria-label", "Update");
                dots.append(dot);
            });
            rotator.dispatchEvent(new Event("lb:slides"));
        })
        .catch(function () {});
})();
