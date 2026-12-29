// Turns phone notifications on for this device, and off at sign out.
(function () {

    const workerUrl = new URL("sw.js", document.currentScript.src).href;
    const keyUrl = "https://mqikyjkuomgmedryzpay.supabase.co/functions/v1/send-push";

    function toBytes(text) {
        const base = (text + "=".repeat((4 - text.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
        return Uint8Array.from(atob(base), function (c) { return c.charCodeAt(0); });
    }

    async function enable(audience, rpc) {
        if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
            throw new Error("This browser can't show notifications. On iPhone, add the page to your Home Screen first.");
        }
        if (await Notification.requestPermission() !== "granted") {
            throw new Error("Notifications are blocked. Allow them in your browser settings.");
        }
        await navigator.serviceWorker.register(workerUrl);
        const worker = await navigator.serviceWorker.ready;
        const answer = await (await fetch(keyUrl)).json();
        const existing = await worker.pushManager.getSubscription();
        const subscription = existing || await worker.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: toBytes(answer.publicKey)
        });
        const json = subscription.toJSON();
        await rpc("push_subscribe", {
            p_audience: audience,
            p_endpoint: json.endpoint,
            p_p256dh: json.keys.p256dh,
            p_auth: json.keys.auth
        });
        return "Notifications are on for this device.";
    }

    async function disable() {
        if (!("serviceWorker" in navigator)) return;
        const worker = await navigator.serviceWorker.getRegistration(workerUrl);
        const subscription = worker && await worker.pushManager.getSubscription();
        if (subscription) await subscription.unsubscribe();
    }

    window.lbPush = { enable: enable };

    document.addEventListener("click", function (event) {
        if (event.target.closest("#logout-button, #pd-logout")) disable().catch(function () {});
    }, true);

    const button = document.getElementById("pd-push-button");

    if (button) {
        button.addEventListener("click", async function () {
            const message = document.getElementById("pd-push-message");
            try {
                message.textContent = await enable("partner", async function (name, args) {
                    const { error } = await partnerDashboardClient.rpc(name, args);
                    if (error) throw error;
                });
            } catch (error) {
                message.textContent = error.message;
            }
        });
    }

})();
