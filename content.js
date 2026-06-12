console.log("✅ Background script loaded...");

// Open site on extension install
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === "install") {
        console.log("📦 Extension installed, opening onboarding page...");
        chrome.tabs.create({ url: "https://www.greenswitch.earth/onboarding" }, (tab) => {
            if (chrome.runtime.lastError) {
                console.error("❌ Failed to open onboarding tab:", chrome.runtime.lastError.message);
            } else {
                console.log("✅ Onboarding page opened in new tab");
            }
        });
    }
});

// Listen for messages from content, popup, or onboarding website
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

    // 🔗 Case 1: URL Click Tracking
    if (message.type === "URL_CLICKED") {
        console.log("🔗 Logging URL click:", message.payload);

        fetch("https://greenswitch.fly.dev/track_click", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(message.payload)
        })
        .then(res => res.json())
        .then(data => console.log("✅ URL click logged:", data))
        .catch(err => console.error("❌ Error logging URL click:", err));

        return;

    // 🔍 Case 2: Fetch second-hand product options
    } else if (message.action === "fetchSecondHandOptions") {
        chrome.storage.local.get("userEmail", ({ userEmail }) => {
            if (!userEmail) {
                sendResponse({ success: false, error: "User email not found" });
                return;
            }

            const payload = {
                query: message.productTitle,
                email: userEmail
            };

            console.log("🔍 Sending query to backend:", payload);

            fetch("https://greenswitch.fly.dev/search", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    console.error("❌ Error fetching data:", data.error);
                    sendResponse({ success: false, error: data.error });
                } else {
                    console.log("✅ Received product options:", data);
                    sendResponse({ success: true, data: data });
                }
            })
            .catch(error => {
                console.error("❌ Fetch error:", error);
                sendResponse({ success: false, error: error.toString() });
            });
        });

        return true; // keep port open for async sendResponse

    // 📧 Case 3: Handle user registration
    } else if (message.type === "USER_REGISTERED") {
        console.log("📧 User registered with email:", message.email);

        chrome.storage.local.set({ userEmail: message.email }, () => {
            console.log("✅ Email saved to local storage");
            sendResponse({ success: true });
        });

        return true; // ✅ IMPORTANT: keep message channel open for async sendResponse
    }
});
