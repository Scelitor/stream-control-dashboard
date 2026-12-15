const defaults = {
  twitch: { prefix: "->[DROPS]<- ", suffix: " | Come & Hang Out | Controller -> M&K | PC" },
  youtube: { prefix: "", suffix: "!! | Come & Hang Out | Controller to M&K | PC" },
  kick: { prefix: "-:[Chilling]:- ", suffix: "!!! | Come & Hang Out | Controller -> M&K | PC" }
};
const games = [
  "ARC Raiders","Escape from Tarkov","Fortnite","Grand Theft Auto V","Minecraft","Rust",
  "The Division 2","Call of Duty","Apex Legends","Dead by Daylight","Sea of Thieves",
  "Helldivers 2","PUBG: Battlegrounds","Counter-Strike 2","Overwatch 2","Just Chatting"
];
const $ = id => document.getElementById(id);

// Platform visibility preferences
const platformControls = {
  twitch: $("enableTwitch"),
  youtube: $("enableYoutube"),
  kick: $("enableKick"),
  tiktok: $("enableTiktok"),
  facebook: $("enableFacebook"),
  rumble: $("enableRumble"),
  x: $("enableX")
};

function isPlatformEnabled(platform) {
  return platformControls[platform]?.checked ?? true;
}

function applyPlatformVisibility(platform) {
  const card = $(`${platform}Card`);

  if (card) {
    card.hidden = !isPlatformEnabled(platform);
  }
}

for (const [platform, control] of Object.entries(platformControls)) {
  const saved = localStorage.getItem(`sc.platform.${platform}`);

  if (saved !== null) {
    control.checked = saved === "true";
  }

  applyPlatformVisibility(platform);

  control.addEventListener("change", () => {
    localStorage.setItem(
      `sc.platform.${platform}`,
      String(control.checked)
    );

    applyPlatformVisibility(platform);
  });
}

// Font size preference
function setFontSize(size) {
  const value = Math.min(120, Math.max(85, Number(size) || 100));
  document.documentElement.style.setProperty("--font-scale", value / 100);
  $("fontSize").value = value;
  $("fontSizeValue").textContent = `${value}%`;
  localStorage.setItem("sc.fontSize", value);
}

$("fontSize").addEventListener("input", event => {
  setFontSize(event.target.value);
});

setFontSize(localStorage.getItem("sc.fontSize") || 100);
let selectedGame = localStorage.getItem("sc.game") || "";
let selectedYoutubeCategoryId = localStorage.getItem("sc.youtubeCategoryId") || "";
let selectedYoutubeCategoryName = localStorage.getItem("sc.youtubeCategoryName") || "";
let selectedTwitchGameId = localStorage.getItem("sc.twitchGameId") || "";
let categorySearchRequest = 0;
let templates = JSON.parse(localStorage.getItem("sc.templates") || "null") || structuredClone(defaults);
let overrides = JSON.parse(localStorage.getItem("sc.overrides") || "{}");

function activeTitle(platform) {
  const enabled = $(`${platform}Override`).checked;
  const custom = $(`${platform}Title`).value;
  return enabled && custom.trim() ? custom : $("sharedTitle").value;
}
function render() {
  const shared = $("sharedTitle").value;
  for (const p of Object.keys(defaults)) {
    const title = activeTitle(p);
    const full = `${templates[p].prefix}${title}${templates[p].suffix}`;
    $(`${p}Preview`).textContent = full || "Your title preview will appear here.";
    $(`${p}Count`).textContent = `${full.length} characters`;
   $(`${p}Category`).textContent =
  p === "youtube"
    ? (selectedYoutubeCategoryName || "Not selected")
    : (selectedGame || "Not selected");
    $(`${p}Prefix`).value = templates[p].prefix;
    $(`${p}Suffix`).value = templates[p].suffix;
  }
  $("selectedGame").innerHTML = selectedGame
    ? `<span class="game-icon">◆</span><span><b>${escapeHtml(selectedGame)}</b><small>Shared Twitch and Kick game/activity category</small></span>`
    : `<span class="game-icon">◆</span><span><b>No category selected</b><small>Search and choose a category</small></span>`;
  localStorage.setItem("sc.title", shared);
  localStorage.setItem("sc.game", selectedGame);
  localStorage.setItem("sc.templates", JSON.stringify(templates));
  localStorage.setItem("sc.overrides", JSON.stringify(overrides));
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("sharedTitle").value = localStorage.getItem("sc.title") || "Looting Adventures!";
for (const p of Object.keys(defaults)) {
  const o = overrides[p] || {};
  $(`${p}Override`).checked = !!o.enabled;
  $(`${p}Title`).value = o.title || "";
  $(`${p}Title`).hidden = !o.enabled;
  $(`${p}Prefix`).value = templates[p].prefix;
  $(`${p}Suffix`).value = templates[p].suffix;
  $(`${p}Override`).addEventListener("change", e => {
    $(`${p}Title`).hidden = !e.target.checked;
    overrides[p] = {enabled:e.target.checked,title:$(`${p}Title`).value};
    render();
  });
  $(`${p}Title`).addEventListener("input", e => {
    overrides[p] = {enabled:$(`${p}Override`).checked,title:e.target.value}; render();
  });
  $(`${p}Prefix`).addEventListener("input", e => {templates[p].prefix=e.target.value;render();});
  $(`${p}Suffix`).addEventListener("input", e => {templates[p].suffix=e.target.value;render();});
}
$("sharedTitle").addEventListener("input",render);

$("gameSearch").addEventListener("input", async () => {
  const query = $("gameSearch").value.trim();
  const results = $("gameResults");
  const requestId = ++categorySearchRequest;

  results.innerHTML = "";

  if (!query) {
    results.hidden = true;
    return;
  }

  results.hidden = false;

  const message = document.createElement("div");
  message.className = "suggestion";
  message.textContent = "Searching Twitch categories...";
  results.appendChild(message);

  try {
    const token = await getTwitchAccessToken();

    const response = await fetch(
      `https://api.twitch.tv/helix/search/categories?query=${encodeURIComponent(query)}&first=10`,
      {
        headers: {
          "Client-ID": TWITCH_CLIENT_ID,
          "Authorization": `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Twitch category search failed.");
    }

    if (requestId !== categorySearchRequest) return;

    results.innerHTML = "";

    if (!data.data || data.data.length === 0) {
      results.textContent = "No matching Twitch categories found.";
      return;
    }

    data.data.forEach(category => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "suggestion";
      button.textContent = category.name;

      button.addEventListener("click", () => {
        selectedGame = category.name;
        selectedTwitchGameId = category.id;

        localStorage.setItem("sc.game", selectedGame);
        localStorage.setItem("sc.twitchGameId", selectedTwitchGameId);

        $("gameSearch").value = "";
        results.hidden = true;
        render();
      });

      results.appendChild(button);
    });

  } catch (error) {
    if (requestId !== categorySearchRequest) return;

    results.innerHTML = "";
    results.textContent = error.message;
  }
});

$("clearGame").addEventListener("click", () => {
  selectedGame = "";
  selectedTwitchGameId = "";
  localStorage.removeItem("sc.game");
  localStorage.removeItem("sc.twitchGameId");
  $("gameSearch").value = "";
  $("gameResults").hidden = true;
  render();
});
$("resetTemplates").addEventListener("click",()=>{templates=structuredClone(defaults);render();});

render();


// Slide-out settings drawer
const drawer = $("settingsDrawer");
const backdrop = $("drawerBackdrop");
function openSettings(){
  drawer.classList.add("open"); backdrop.hidden=false;
  drawer.setAttribute("aria-hidden","false"); $("settingsJump").setAttribute("aria-expanded","true");
  document.body.classList.add("drawer-open");
}
function closeSettings(){
  drawer.classList.remove("open"); backdrop.hidden=true;
  drawer.setAttribute("aria-hidden","true"); $("settingsJump").setAttribute("aria-expanded","false");
  document.body.classList.remove("drawer-open");
}
$("settingsJump").addEventListener("click",openSettings);
$("closeSettings").addEventListener("click",closeSettings);
backdrop.addEventListener("click",closeSettings);
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSettings();});

// Theme preference. Dark is the default and preserves the original palette.
function setTheme(theme){
  document.documentElement.dataset.theme=theme;
  localStorage.setItem("sc.theme",theme);
  $("darkMode").setAttribute("aria-pressed",String(theme==="dark"));
  $("lightMode").setAttribute("aria-pressed",String(theme==="light"));
}
$("darkMode").addEventListener("click",()=>setTheme("dark"));
$("lightMode").addEventListener("click",()=>setTheme("light"));
setTheme(localStorage.getItem("sc.theme")==="light"?"light":"dark");

// ------------------------------
// Twitch connection and updates
// ------------------------------

const TWITCH_CLIENT_ID = "j22ws8ff6mgwxul6fcwe3yhkrwf3kg";
const TWITCH_REDIRECT_URI = "https://scelitor.github.io/stream-control-dashboard/";
const TWITCH_SCOPES = "channel:manage:broadcast";

const twitchStore = {
  accessToken: "sc.twitch.accessToken",
  refreshToken: "sc.twitch.refreshToken",
  expiresAt: "sc.twitch.expiresAt",
  userId: "sc.twitch.userId",
  login: "sc.twitch.login",
  verifier: "sc.twitch.verifier",
  state: "sc.twitch.state"
};

function setTwitchStatus(message, connected = false) {
  $("twitchConnection").textContent = message;
  $("twitchConnection").classList.toggle("connected", connected);
  $("twitchUpdate").disabled = !connected;
  $("twitchConnect").textContent = connected ? "Disconnect" : "Connect";
}

function base64Url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function randomVerifier() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64Url(bytes);
}

async function createChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64Url(digest);
}

async function connectTwitch() {
  const verifier = randomVerifier();
  const challenge = await createChallenge(verifier);
  const state = randomVerifier();

  sessionStorage.setItem(twitchStore.verifier, verifier);
  sessionStorage.setItem(twitchStore.state, state);

  const params = new URLSearchParams({
    client_id: TWITCH_CLIENT_ID,
    redirect_uri: TWITCH_REDIRECT_URI,
    response_type: "code",
    scope: TWITCH_SCOPES,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256"
  });

  window.location.href =
    `https://id.twitch.tv/oauth2/authorize?${params}`;
}

async function exchangeTwitchCode(code) {
  const verifier = sessionStorage.getItem(twitchStore.verifier);
  const expectedState = sessionStorage.getItem(twitchStore.state);
  const returnedState = new URLSearchParams(location.search).get("state");

  if (!verifier || !expectedState || returnedState !== expectedState) {
    throw new Error("Twitch login could not be verified. Please connect again.");
  }

  const body = new URLSearchParams({
    client_id: TWITCH_CLIENT_ID,
    code,
    code_verifier: verifier,
    grant_type: "authorization_code",
    redirect_uri: TWITCH_REDIRECT_URI
  });

  const response = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Twitch token exchange failed.");
  }

  sessionStorage.setItem(twitchStore.accessToken, data.access_token);
  sessionStorage.setItem(twitchStore.refreshToken, data.refresh_token);
  sessionStorage.setItem(
    twitchStore.expiresAt,
    String(Date.now() + data.expires_in * 1000)
  );

  sessionStorage.removeItem(twitchStore.verifier);
  sessionStorage.removeItem(twitchStore.state);

  // Remove the authorization code from the address bar.
  history.replaceState({}, document.title, TWITCH_REDIRECT_URI);
}

async function refreshTwitchToken() {
  const refreshToken = sessionStorage.getItem(twitchStore.refreshToken);
  if (!refreshToken) throw new Error("Please reconnect to Twitch.");

  const body = new URLSearchParams({
    client_id: TWITCH_CLIENT_ID,
    grant_type: "refresh_token",
    refresh_token: refreshToken
  });

  const response = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Twitch token refresh failed. Please reconnect.");
  }

  sessionStorage.setItem(twitchStore.accessToken, data.access_token);
  sessionStorage.setItem(twitchStore.refreshToken, data.refresh_token);
  sessionStorage.setItem(
    twitchStore.expiresAt,
    String(Date.now() + data.expires_in * 1000)
  );

  return data.access_token;
}

async function getTwitchAccessToken() {
  const token = sessionStorage.getItem(twitchStore.accessToken);
  const expiry = Number(sessionStorage.getItem(twitchStore.expiresAt) || 0);

  if (token && Date.now() < expiry - 60000) return token;
  return await refreshTwitchToken();
}

async function validateTwitchToken(token) {
  const response = await fetch("https://id.twitch.tv/oauth2/validate", {
    headers: { Authorization: `OAuth ${token}` }
  });

  const data = await response.json();
  if (!response.ok) throw new Error("Twitch session is no longer valid.");

  sessionStorage.setItem(twitchStore.userId, data.user_id);
  sessionStorage.setItem(twitchStore.login, data.login);

  return data;
}

async function updateTwitch({ silent = false } = {}) {
  const token = await getTwitchAccessToken();
  const userId = sessionStorage.getItem(twitchStore.userId);

  const title = activeTitle("twitch");
  const fullTitle = `${templates.twitch.prefix}${title}${templates.twitch.suffix}`;

  const response = await fetch(
    `https://api.twitch.tv/helix/channels?broadcaster_id=${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      headers: {
        "Client-ID": TWITCH_CLIENT_ID,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
  title: fullTitle,
  ...(selectedTwitchGameId
    ? { game_id: selectedTwitchGameId }
    : {})
})
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Twitch could not update the title.");
  }

  if (!silent) alert("Twitch title updated successfully.");
}

async function handleTwitchReturn() {
  const params = new URLSearchParams(location.search);
    let code = params.get("code");
  let error = params.get("error");
  const returnedState = params.get("state");
  const expectedState = sessionStorage.getItem(twitchStore.state);

  // Ignore callbacks belonging to another platform,
  // but continue restoring the existing Twitch connection.
  if ((code || error) && (!expectedState || returnedState !== expectedState)) {
    code = null;
    error = null;
  }

  if (error) {
    history.replaceState({}, document.title, TWITCH_REDIRECT_URI);
    setTwitchStatus("Connection cancelled");
    return;
  }

  if (code) {
    try {
      setTwitchStatus("Connecting...");
      await exchangeTwitchCode(code);

      const token = sessionStorage.getItem(twitchStore.accessToken);
      const account = await validateTwitchToken(token);

      setTwitchStatus(`Connected: ${account.login}`, true);
    } catch (err) {
      console.error(err);
      setTwitchStatus("Connection failed");
      alert(err.message);
    }
    return;
  }

  const existingToken = sessionStorage.getItem(twitchStore.accessToken);
  if (existingToken) {
    try {
      const token = await getTwitchAccessToken();
      const account = await validateTwitchToken(token);
      setTwitchStatus(`Connected: ${account.login}`, true);
    } catch (err) {
      console.error(err);
      setTwitchStatus("Not connected");
    }
  }
}

$("twitchConnect").addEventListener("click", () => {
  if (sessionStorage.getItem(twitchStore.accessToken)) {
    Object.values(twitchStore).forEach(key => sessionStorage.removeItem(key));
    setTwitchStatus("Not connected");
  } else {
    connectTwitch();
  }
});

$("twitchUpdate").addEventListener("click", async () => {
  $("twitchUpdate").disabled = true;
  $("twitchUpdate").textContent = "Updating...";

  try {
    await updateTwitch();
  } catch (err) {
    console.error(err);
    alert(err.message);
  } finally {
    $("twitchUpdate").textContent = "Update Twitch";
    $("twitchUpdate").disabled =
      !sessionStorage.getItem(twitchStore.accessToken);
  }
});

handleTwitchReturn();


// ------------------------------
// YouTube connection and updates
// ------------------------------

const YOUTUBE_CLIENT_ID =
  "128264432481-u3nb6v26ed24g6jqmqs8sjuai9tusift.apps.googleusercontent.com";

const YOUTUBE_SCOPE =
  "https://www.googleapis.com/auth/youtube.force-ssl";

let youtubeAccessToken = null;
let youtubeTokenExpiresAt = 0;
let youtubeTokenClient = null;
let youtubePendingAction = null;

// Update the YouTube connection display
function setYoutubeStatus(message, connected = false) {
  $("youtubeConnection").textContent = message;
  $("youtubeConnection").classList.toggle("connected", connected);
  $("youtubeUpdate").disabled = !connected;
  $("youtubeConnect").textContent = connected ? "Disconnect" : "Connect";
  $("youtubeCategorySelect").disabled = !connected;
}

// Request Google authorisation
function requestYoutubeAccess(action) {
  if (!window.google?.accounts?.oauth2) {
    alert("Google login is not ready. Please refresh the dashboard and try again.");
    return;
  }

  youtubePendingAction = action;
  setYoutubeStatus("Connecting...");

  if (!youtubeTokenClient) {
    youtubeTokenClient = google.accounts.oauth2.initTokenClient({
      client_id: YOUTUBE_CLIENT_ID,
      scope: YOUTUBE_SCOPE,

      callback: async (response) => {
        if (response.error) {
          console.error("YouTube authorisation error:", response);
          youtubePendingAction = null;
          setYoutubeStatus("Not connected");
          alert(response.error_description || response.error);
          return;
        }

        youtubeAccessToken = response.access_token;
        youtubeTokenExpiresAt =
          Date.now() + Number(response.expires_in || 3600) * 1000;

        const action = youtubePendingAction;
        youtubePendingAction = null;

        try {
          if (action === "connect") {
            await loadYoutubeChannel();
          } else if (action === "update" || action === "updateAll") {
            await loadYoutubeChannel();
            await updateYoutubeBroadcast({
              silent: action === "updateAll"
            });

            if (action === "updateAll") {
              alert("YouTube livestream updated successfully.");
            }
          }
        } catch (error) {
          console.error(error);
          setYoutubeStatus("Connection error");
          alert(error.message);
        }
      }
    });
  }

  youtubeTokenClient.requestAccessToken();
}

// Make an authenticated YouTube API request
async function youtubeApiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${youtubeAccessToken}`,
      "Content-Type": "application/json"
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error?.message || "YouTube API request failed."
    );
  }

  return data;
}

// Check which YouTube channel is connected
async function loadYoutubeChannel() {
  const data = await youtubeApiRequest(
    "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true"
  );

  if (!data.items || !data.items.length) {
    throw new Error("No YouTube channel was found on this Google account.");
  }

  const channelName = data.items[0].snippet.title;

  setYoutubeStatus(`Connected: ${channelName}`, true);

  await loadYoutubeCategories();
}

// Load available YouTube categories
async function loadYoutubeCategories() {
  const selector = $("youtubeCategorySelect");

  selector.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose a YouTube category";
  selector.appendChild(placeholder);

  try {
    const data = await youtubeApiRequest(
      "https://www.googleapis.com/youtube/v3/videoCategories?part=snippet&regionCode=GB"
    );

    const categories = (data.items || []).filter(category =>
      category.snippet.assignable
    );

    categories.forEach(category => {
      const option = document.createElement("option");

      option.value = category.id;
      option.textContent = category.snippet.title;

      selector.appendChild(option);
    });

    // Restore the previously selected category
    const savedCategory = categories.find(
      category => category.id === selectedYoutubeCategoryId
    );

    if (savedCategory) {
      selector.value = savedCategory.id;
      selectedYoutubeCategoryName = savedCategory.snippet.title;
    } else {
      selectedYoutubeCategoryId = "";
      selectedYoutubeCategoryName = "";

      localStorage.removeItem("sc.youtubeCategoryId");
      localStorage.removeItem("sc.youtubeCategoryName");
    }

    $("youtubeCategory").textContent =
      selectedYoutubeCategoryName || "Not selected";

  } catch (error) {
    console.error("Could not load YouTube categories:", error);

    selector.innerHTML = "";

    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Could not load categories";

    selector.appendChild(option);

    throw error;
  }
}

// Save the selected YouTube category
$("youtubeCategorySelect").addEventListener("change", event => {
  const selectedOption = event.target.selectedOptions[0];

  selectedYoutubeCategoryId = event.target.value;
  selectedYoutubeCategoryName = selectedOption
    ? selectedOption.textContent
    : "";

  localStorage.setItem(
    "sc.youtubeCategoryId",
    selectedYoutubeCategoryId
  );

  localStorage.setItem(
    "sc.youtubeCategoryName",
    selectedYoutubeCategoryName
  );

  $("youtubeCategory").textContent =
    selectedYoutubeCategoryName || "Not selected";

  render();
});

// Update the currently active YouTube livestream

async function updateYoutubeBroadcast({ silent = false } = {}) {
  if (
    !youtubeAccessToken ||
    Date.now() >= youtubeTokenExpiresAt - 60000
  ) {
    setYoutubeStatus("Authorisation required");
    requestYoutubeAccess("update");
    return;
  }

  const title = activeTitle("youtube");
  const fullTitle =
    `${templates.youtube.prefix}${title}${templates.youtube.suffix}`;

  if (!title.trim()) {
    throw new Error("Please enter a YouTube title first.");
  }

  if (fullTitle.length > 100) {
    throw new Error(
      `Your YouTube title is ${fullTitle.length} characters. YouTube allows a maximum of 100.`
    );
  }

  // Find an active livestream first
  let broadcasts = await youtubeApiRequest(
    "https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status&broadcastStatus=active&maxResults=10"
  );

  // If there is no active livestream, look for an upcoming one
  if (!broadcasts.items || !broadcasts.items.length) {
    broadcasts = await youtubeApiRequest(
      "https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status&broadcastStatus=upcoming&maxResults=10"
    );
  }

  if (!broadcasts.items || !broadcasts.items.length) {
    throw new Error(
      "No active or upcoming YouTube livestream was found. Please create a livestream in YouTube Studio first."
    );
  }

  const broadcast = broadcasts.items[0];
  console.log("Selected YouTube broadcast:", broadcast);

  // Retrieve the existing video details
  const videoData = await youtubeApiRequest(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(broadcast.id)}`
  );

  if (!videoData.items || !videoData.items.length) {
    throw new Error(
      "Could not retrieve the YouTube livestream video details."
    );
  }

  const existingSnippet = videoData.items[0].snippet;

  // Preserve existing metadata while updating title and category
  const updatedVideo = {
    id: broadcast.id,
    snippet: {
      title: fullTitle,
      categoryId:
        selectedYoutubeCategoryId || existingSnippet.categoryId,
      description: existingSnippet.description || "",
      tags: existingSnippet.tags || [],
      ...(existingSnippet.defaultLanguage
        ? { defaultLanguage: existingSnippet.defaultLanguage }
        : {}),
      ...(existingSnippet.defaultAudioLanguage
        ? { defaultAudioLanguage: existingSnippet.defaultAudioLanguage }
        : {})
    }
  };

  // Update the livestream's video metadata
  await youtubeApiRequest(
    "https://www.googleapis.com/youtube/v3/videos?part=snippet",
    {
      method: "PUT",
      body: JSON.stringify(updatedVideo)
    }
  );

  if (!silent) alert("YouTube livestream title and category updated successfully.");
}

// YouTube Connect / Disconnect button
$("youtubeConnect").addEventListener("click", () => {
  if (youtubeAccessToken) {
    youtubeAccessToken = null;
    youtubeTokenExpiresAt = 0;
    youtubePendingAction = null;
    setYoutubeStatus("Not connected");
  } else {
    requestYoutubeAccess("connect");
  }
});

// YouTube Update button
$("youtubeUpdate").addEventListener("click", async () => {
  if (
    !youtubeAccessToken ||
    Date.now() >= youtubeTokenExpiresAt - 60000
  ) {
    requestYoutubeAccess("update");
    return;
  }

  $("youtubeUpdate").disabled = true;
  $("youtubeUpdate").textContent = "Updating...";

  try {
    await updateYoutubeBroadcast();
  } catch (error) {
    console.error(error);
    alert(error.message);
  } finally {
    $("youtubeUpdate").textContent = "Update YouTube";
    $("youtubeUpdate").disabled = !youtubeAccessToken;
  }
});


// ------------------------------
// Kick connection
// ------------------------------

const KICK_CLIENT_ID = "01M9SXDG41XQQFVDFDHYS986KP";
const KICK_REDIRECT_URI =
  "https://scelitor.github.io/stream-control-dashboard/";
const KICK_WORKER_URL =
  "https://stream-control-api.scelitor.workers.dev";

const KICK_SCOPES = "user:read channel:read channel:write";

const kickStore = {
  accessToken: "sc.kick.accessToken",
  refreshToken: "sc.kick.refreshToken",
  expiresAt: "sc.kick.expiresAt",
  verifier: "sc.kick.verifier",
  state: "sc.kick.state"
};

function setKickStatus(message, connected = false) {
  $("kickConnection").textContent = message;
  $("kickConnection").classList.toggle("connected", connected);
  $("kickUpdate").disabled = !connected;
  $("kickConnect").textContent = connected ? "Disconnect" : "Connect";
}

// Start Kick authorisation using PKCE
async function connectKick() {
  const verifier = randomVerifier();
  const challenge = await createChallenge(verifier);
  const state = randomVerifier();

  sessionStorage.setItem(kickStore.verifier, verifier);
  sessionStorage.setItem(kickStore.state, state);

  const params = new URLSearchParams({
    client_id: KICK_CLIENT_ID,
    redirect_uri: KICK_REDIRECT_URI,
    response_type: "code",
    scope: KICK_SCOPES,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256"
  });

  window.location.href =
    `https://id.kick.com/oauth/authorize?${params.toString()}`;
}

// Exchange the authorisation code through our Cloudflare Worker
async function exchangeKickCode(code) {
  const verifier = sessionStorage.getItem(kickStore.verifier);

  if (!verifier) {
    throw new Error("Kick login could not be verified. Please connect again.");
  }

  const response = await fetch(`${KICK_WORKER_URL}/kick/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code,
      code_verifier: verifier
    })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Kick token exchange failed.");
  }

  saveKickTokens(data);

  sessionStorage.removeItem(kickStore.verifier);
  sessionStorage.removeItem(kickStore.state);
}

function saveKickTokens(data) {
  if (!data.access_token || !data.refresh_token) {
    throw new Error("Kick did not return the expected tokens.");
  }

  sessionStorage.setItem(kickStore.accessToken, data.access_token);
  sessionStorage.setItem(kickStore.refreshToken, data.refresh_token);
  sessionStorage.setItem(
    kickStore.expiresAt,
    String(Date.now() + Number(data.expires_in || 0) * 1000)
  );
}

// Refresh an expired Kick access token through Cloudflare
async function refreshKickToken() {
  const refreshToken = sessionStorage.getItem(kickStore.refreshToken);

  if (!refreshToken) {
    throw new Error("Please reconnect to Kick.");
  }

  const response = await fetch(`${KICK_WORKER_URL}/kick/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Kick token refresh failed. Please reconnect.");
  }

  saveKickTokens(data);
  return data.access_token;
}

async function getKickAccessToken() {
  const token = sessionStorage.getItem(kickStore.accessToken);
  const expiry = Number(sessionStorage.getItem(kickStore.expiresAt) || 0);

  if (token && Date.now() < expiry - 60000) {
    return token;
  }

  return await refreshKickToken();
}


// Make an authenticated Kick API request
async function kickApiRequest(url, options = {}) {
  const token = await getKickAccessToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || "Kick API request failed."
    );
  }

  return data;
}


// Identify the connected Kick account
async function loadKickAccount() {
  const result = await kickApiRequest(
    "https://api.kick.com/public/v1/users"
  );

  const user = Array.isArray(result.data)
    ? result.data[0]
    : result.data;

  if (!user) {
    throw new Error("Kick did not return an account.");
  }

  const username = user.name || user.username || user.user_id;

  if (!username) {
    throw new Error("Could not identify the Kick account.");
  }

  setKickStatus(`Connected: ${username}`, true);
}

// Find the matching category on Kick
async function findKickCategory(gameName) {
  if (!gameName || !gameName.trim()) {
    throw new Error("Please select a game first.");
  }

  const url =
    `https://api.kick.com/public/v2/categories?name=${encodeURIComponent(gameName.trim())}&limit=10`;

  const result = await kickApiRequest(url);

  const categories = result.data || [];

  const match = categories.find(category =>
    category.name.toLowerCase() === gameName.trim().toLowerCase()
  );

  if (!match) {
    throw new Error(
      `Could not find "${gameName}" as a category on Kick.`
    );
  }

  return match;
}

 // Update the Kick stream title and category
async function updateKick({ silent = false } = {}) {
  const title = activeTitle("kick");
  const fullTitle =
    `${templates.kick.prefix}${title}${templates.kick.suffix}`;

  if (!title.trim()) {
    throw new Error("Please enter a Kick title first.");
  }

  const body = {
    stream_title: fullTitle
  };

  // Look up the selected game on Kick
  if (selectedGame && selectedGame.trim()) {
    const category = await findKickCategory(selectedGame);
    body.category_id = category.id;
  }

  await kickApiRequest(
    "https://api.kick.com/public/v1/channels",
    {
      method: "PATCH",
      body: JSON.stringify(body)
    }
  );

  if (!silent) {
    alert(
      selectedGame
        ? "Kick stream title and category updated successfully."
        : "Kick stream title updated successfully."
    );
  }
}

// Handle Kick's return from authorisation
async function handleKickReturn() {
  const params = new URLSearchParams(location.search);
    let code = params.get("code");
  let error = params.get("error");
  const returnedState = params.get("state");
  const expectedState = sessionStorage.getItem(kickStore.state);

  // Ignore callbacks belonging to another platform,
  // but continue restoring the existing Kick connection.
  if ((code || error) && (!expectedState || returnedState !== expectedState)) {
    code = null;
    error = null;
  }

  if (code || error) {
    history.replaceState({}, document.title, KICK_REDIRECT_URI);

    if (error) {
      sessionStorage.removeItem(kickStore.verifier);
      sessionStorage.removeItem(kickStore.state);
      setKickStatus("Connection cancelled");
      return;
    }

    try {
      setKickStatus("Connecting...");
      await exchangeKickCode(code);
      await loadKickAccount();
    } catch (err) {
      console.error("Kick connection error:", err);
      setKickStatus("Connection failed");
      alert(err.message);
    }

    return;
  }

  // Restore the connection display after a page refresh.
  if (sessionStorage.getItem(kickStore.accessToken)) {
    try {
      await loadKickAccount();
    } catch (err) {
      console.error("Kick session error:", err);
      setKickStatus("Not connected");
    }
  }
}

// Kick Connect / Disconnect button
$("kickConnect").addEventListener("click", () => {
  if (sessionStorage.getItem(kickStore.accessToken)) {
    Object.values(kickStore).forEach(key => {
      sessionStorage.removeItem(key);
    });

    setKickStatus("Not connected");
  } else {
    connectKick().catch(err => {
      console.error(err);
      setKickStatus("Connection failed");
      alert(err.message);
    });
  }
});

// Kick Update button
$("kickUpdate").addEventListener("click", async () => {
  $("kickUpdate").disabled = true;
  $("kickUpdate").textContent = "Updating...";

  try {
    await updateKick();
  } catch (error) {
    console.error("Kick update error:", error);
    alert(error.message);
  } finally {
    $("kickUpdate").textContent = "Update Kick";
    $("kickUpdate").disabled =
      !sessionStorage.getItem(kickStore.accessToken);
  }
});

// Start Kick callback handling
handleKickReturn();


// ------------------------------
// Update all connected platforms
// ------------------------------

$("updateAll").addEventListener("click", async () => {
  const button = $("updateAll");
  const results = [];

  button.disabled = true;
  button.textContent = "Updating platforms...";

  try {
    // Twitch
    if (isPlatformEnabled("twitch")) {
      if (sessionStorage.getItem(twitchStore.accessToken)) {
        try {
          await updateTwitch({ silent: true });
          results.push("Twitch: updated");
        } catch (error) {
          console.error("Twitch update error:", error);
          results.push(`Twitch: failed - ${error.message}`);
        }
      } else {
        results.push("Twitch: not connected");
      }
    }

    // Kick
    if (isPlatformEnabled("kick")) {
      if (sessionStorage.getItem(kickStore.accessToken)) {
        try {
          await updateKick({ silent: true });
          results.push("Kick: updated");
        } catch (error) {
          console.error("Kick update error:", error);
          results.push(`Kick: failed - ${error.message}`);
        }
      } else {
        results.push("Kick: not connected");
      }
    }

    // YouTube
    if (isPlatformEnabled("youtube")) {
      if (
        youtubeAccessToken &&
        Date.now() < youtubeTokenExpiresAt - 60000
      ) {
        try {
          await updateYoutubeBroadcast({ silent: true });
          results.push("YouTube: updated");
        } catch (error) {
          console.error("YouTube update error:", error);
          results.push(`YouTube: failed - ${error.message}`);
        }
      } else {
        results.push("YouTube: Google authorisation required");
        requestYoutubeAccess("updateAll");
      }
    }

    alert("Update all results:\n\n" + results.join("\n"));

  } finally {
    button.disabled = false;
    button.textContent = "Update all platforms";
  }
});
