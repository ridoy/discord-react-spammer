// Messages from the popup. Every one is answered with a RunState. Neither file is
// a module, so these types are visible in popup.ts too.
type PopupMessage =
    | { msg: "startSpam"; data: { url: string; emoji: string } }
    | { msg: "stopSpam" }
    | { msg: "getState" };
type RunState = { isPosting: boolean };
type BackgroundMessage = { msg: "spamComplete" };

// The run in progress, if any. A new object per run, so a stopped loop can't
// mistake a later run for its own.
let currentRun: object | null = null;

/*
 * Remember the auth token from Discord's own requests. Chrome shuts this service
 * worker down when idle, so the token lives in session storage (memory only,
 * cleared when the browser closes).
 */
chrome.webRequest.onSendHeaders.addListener(
    (request) => {
        const auth = request.requestHeaders?.find((h) => h.name.toLowerCase() === "authorization");
        if (auth?.value) chrome.storage.session.set({ authToken: auth.value });
    },
    { urls: ["https://discord.com/*"] },
    ["requestHeaders"]
);

chrome.runtime.onMessage.addListener((request: PopupMessage, sender, sendResponse: (state: RunState) => void) => {
    handleMessage(request).then(() => sendResponse({ isPosting: currentRun !== null }));
    return true; // Keep the channel open for the async response
});

async function handleMessage(request: PopupMessage): Promise<void> {
    if (request.msg === "stopSpam") {
        currentRun = null;
    } else if (request.msg === "startSpam") {
        const { authToken } = await chrome.storage.session.get<{ authToken?: string }>("authToken");
        if (!authToken || currentRun) return;
        const channelId = request.data.url.split("/")[5];
        startPosting(channelId, request.data.emoji, authToken);
    }
}

async function startPosting(channelId: string, emoji: string, authToken: string): Promise<void> {
    const run = {};
    currentRun = run;
    try {
        // Discord returns messages newest first, which is the order we react in.
        for (const id of await getMessageIds(channelId, authToken)) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            // Timers and fetches don't count as activity, but any extension API call
            // resets the 30s idle timer that would otherwise kill the worker mid-run.
            await chrome.runtime.getPlatformInfo();
            if (currentRun !== run) return;
            addReaction(channelId, id, emoji, authToken);
        }
    } catch (e) {
        console.error("Spam run failed", e);
    } finally {
        if (currentRun === run) {
            currentRun = null;
            // Rejects when the popup is closed, which is fine.
            chrome.runtime.sendMessage<BackgroundMessage>({ msg: "spamComplete" }).catch(() => {});
        }
    }
}

async function getMessageIds(channelId: string, authToken: string): Promise<string[]> {
    const res = await fetch(`https://discord.com/api/v9/channels/${channelId}/messages?limit=100`, {
        headers: { authorization: authToken },
        credentials: "include",
    });
    if (!res.ok) throw new Error(`Fetching messages returned ${res.status}`);
    const messages: { id: string }[] = await res.json();
    return messages.map((message) => message.id);
}

async function addReaction(channelId: string, id: string, emoji: string, authToken: string): Promise<void> {
    try {
        const res = await fetch(`https://discord.com/api/v9/channels/${channelId}/messages/${id}/reactions/${emoji}/%40me?location=Message&type=0`, {
            method: "PUT",
            headers: { authorization: authToken },
            credentials: "include",
        });
        console.log(res);
    } catch (e) {
        console.log(e, id);
    }
}
