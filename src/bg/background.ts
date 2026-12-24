// Messages between the popup and this script. Neither file is a module, so these
// types are visible in popup.ts too.
type PopupMessage =
    | { msg: "startSpam"; data: { url: string; emoji: string } }
    | { msg: "stopSpam"; data?: undefined };
type BackgroundMessage = { msg: "spamComplete" };

let authToken: string | null | undefined = null;
let isPosting = false;

/*
 * Scan requests until we find one with an auth token.
 */
chrome.webRequest.onSendHeaders.addListener(
    function(request) {
        if (authToken) return;
        let auth = request.requestHeaders!.filter((h) => h.name === "Authorization");
        if (auth.length > 0) {
            authToken = auth[0].value;
        }
    },
    { urls: ["https://discord.com/*"] },
    ['requestHeaders']
);

/*
 * Listen for a "begin spam" request from the popup.
 */
chrome.runtime.onMessage.addListener(
    function(request: PopupMessage, sender, sendResponse) {
        if (request.msg === "startSpam" && authToken) {
            const channelId = request.data.url.split("/")[5];
            isPosting = true;
            startPosting(channelId, request.data.emoji);
        } else if (request.msg === "stopSpam") {
            isPosting = false;
        }
    }
)

function startPosting(channelId: string, emoji: string): void {
    getMessages(channelId) 
        .then((response) => {
            const reader = response.body!.getReader();
            return new ReadableStream({
                start(controller) {
                    function push() {
                        reader.read().then(({ done, value }) => {
                            if (done) {
                                controller.close();
                                return;
                            }
                            controller.enqueue(value);
                            push();
                        });
                    }
                    push();
                },
            });
        })
        .then((stream) =>
            new Response(stream, { headers: { "Content-Type": "application/json" } }).text()
        )
        .then((messages) => {
            const messageIds = (JSON.parse(messages) as { id: string }[]).map(entry=>entry.id).reverse(); // React to messages from newest to oldest
            addReactions(channelId, messageIds, emoji);
        });
}

function getMessages(channelId: string): Promise<Response> {
    return fetch(`https://discord.com/api/v9/channels/${channelId}/messages?limit=100`, {
        "headers": {
            "authorization": authToken!,
        },
        "body": null,
        "method": "GET",
        "mode": "cors",
        "credentials": "include"
    });
}

function addReactions(channelId: string, ids: string[], emoji: string): void {
    if (ids.length <= 0) return;
    const intervalId = setInterval(() => { 
        let nextId = ids.pop();
        if (!nextId || !isPosting) {
            chrome.runtime.sendMessage<BackgroundMessage>({ msg: "spamComplete" });
            clearInterval(intervalId)
            return;
        }
        addReaction(channelId, nextId, emoji);
    }, 1000);
}

async function addReaction(channelId: string, id: string, emoji: string): Promise<void> {
    try {
        const res = await fetch(`https://discord.com/api/v9/channels/${channelId}/messages/${id}/reactions/${emoji}/%40me?location=Message&type=0`, {
            "headers": {
                "authorization": authToken!,
            },
            "body": null,
            "method": "PUT",
            "mode": "cors",
            "credentials": "include"
        });
        return console.log(res);
    } catch (e) {
        return console.log(e, id);
    }
}
