// Shows phone notifications and opens the right page when tapped.
self.addEventListener("push", function (event) {
    const data = event.data ? event.data.json() : {};
    event.waitUntil(self.registration.showNotification(data.title || "Lovebirdslovemore", {
        body: data.body || "",
        icon: "icon-192.png",
        data: { url: data.url || "index.html" }
    }));
});

self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    event.waitUntil(clients.openWindow(new URL(event.notification.data.url, self.registration.scope).href));
});
