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
let selectedGame = localStorage.getItem("sc.game") || "";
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
    $(`${p}Category`).textContent = selectedGame || "Not selected";
    $(`${p}Prefix`).value = templates[p].prefix;
    $(`${p}Suffix`).value = templates[p].suffix;
  }
  $("selectedGame").innerHTML = selectedGame
    ? `<span class="game-icon">◆</span><span><b>${escapeHtml(selectedGame)}</b><small>Selected category · platform mapping will be connected later</small></span>`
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
$("gameSearch").addEventListener("input", () => {
  const q = $("gameSearch").value.trim().toLowerCase();
  const results = $("gameResults");
  if (!q) {results.hidden=true;results.innerHTML="";return;}
  const matches = games.filter(g=>g.toLowerCase().includes(q)).slice(0,8);
  results.innerHTML = matches.map(g=>`<button class="suggestion" type="button">${escapeHtml(g)}</button>`).join("") || `<div class="suggestion">No sample match. Live platform search is not connected yet.</div>`;
  results.hidden=false;
  results.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{selectedGame=b.textContent;$("gameSearch").value="";results.hidden=true;render();}));
});
$("clearGame").addEventListener("click",()=>{selectedGame="";$("gameSearch").value="";$("gameResults").hidden=true;render();});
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
