// Adds dashboard announcements to the front of the "Latest Updates" strip.
(function () {

    const track = document.querySelector(".lb-updates-track");
    if (!track) return;

    function item(data, copy) {
        const node = document.createElement(data.link ? "a" : "span");
        node.className = "lb-update-item";
        if (data.link) node.href = data.link;
        if (copy) {
            node.setAttribute("aria-hidden", "true");
            node.setAttribute("tabindex", "-1");
        }
        const label = document.createElement("span");
        label.className = "lb-update-brand";
        label.textContent = data.label;
        node.append(label, " " + data.message.toUpperCase());
        return node;
    }

    fetch("https://mqikyjkuomgmedryzpay.supabase.co/rest/v1/rpc/get_announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": "sb_publishable_x3kV_QEE3pE6XNy94FMdVA_NdvvvbsW" },
        body: "{}"
    })
        .then(function (response) { return response.ok ? response.json() : []; })
        .then(function (list) {
            // The strip holds two identical sets, so add to both
            const first = track.querySelector(".lb-update-item");
            const second = track.querySelector('.lb-update-item[aria-hidden="true"]');
            list.forEach(function (data) {
                if (first) track.insertBefore(item(data, false), first);
                if (second) track.insertBefore(item(data, true), second);
            });
        })
        .catch(function () {});

})();
