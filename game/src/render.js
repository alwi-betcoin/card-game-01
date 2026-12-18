// MOONFALL DUEL — DOM renderer. The screenshot is the game: active value
// glowing big, sleeping value dim beside it, dial, HP and hand all legible.
import { PHASES, ABILITY_TEXT, affinityOf, effectiveValue } from "./cards.js";
import { LANES, phase, nextPhase } from "./state.js";

const $ = (id) => document.getElementById(id);

export function cardHtml(card, state, extraClass = "") {
  const ph = phase(state).id;
  const aff = affinityOf(card);
  const dayLive = ph === "day" || ph === "dusk" || ph === "dawn";
  const liveVal = effectiveValue(card, ph);
  const hinge = ph === "dusk" || ph === "dawn";
  const dayShown = hinge ? liveVal : Math.max(1, card.day - card.wounds);
  const nightShown = hinge ? liveVal : Math.max(1, card.night - card.wounds);
  return `<div class="card aff-${aff.id} ${extraClass}" data-uid="${card.uid}">
    <div class="cost" title="Energy cost">${card.cost}</div>
    <div class="aff" title="${aff.label} affinity">${aff.shape}</div>
    <div class="art">${card.icon}</div>
    <div class="cname">${card.name}</div>
    ${card.wounds ? `<div class="wounds">🩸 -${card.wounds}</div>` : ""}
    <div class="values">
      <div class="val ${dayLive ? "live" : ""}">☀ DAY<b>${dayShown}</b></div>
      <div class="val ${!dayLive ? "live" : ""}">☾ NIGHT<b>${nightShown}</b></div>
    </div>
    <div class="ability">${card.ability ? ABILITY_TEXT[card.ability] : `${aff.shape} ${aff.label} affinity`}</div>
  </div>`;
}

function heroBar(el, side, face, name, sub, state) {
  const pips = Array.from({ length: side.maxEnergy }, (_, i) =>
    `<span class="${i < side.energy ? "" : "spent"}">◆</span>`).join("");
  el.innerHTML = `
    <div class="hero-face">${face}</div>
    <div><div class="hero-name">${name}</div><div class="hero-sub">${sub}</div></div>
    <div class="hp-wrap">
      <div class="hp-text">❤ ${Math.max(0, side.hp)} <small>/ 20 HP</small></div>
      <div class="hp-bar"><div class="hp-fill" style="width:${Math.max(0, Math.min(100, side.hp * 5))}%"></div></div>
    </div>
    <div class="energy" title="Energy">${pips}</div>
    ${el.id === "enemy-bar"
      ? `<div class="foe-hand">${side.hand.map(() => `<div class="card-back">☾</div>`).join("")}</div>`
      : ""}
    <div class="deck-chip">🂠 Deck ${side.deck.length} · Round ${state.round}</div>`;
}

function renderDial(state) {
  const ph = phase(state);
  const nx = nextPhase(state);
  $("dial-ring").style.transform = "rotate(0deg)"; // labels stay true to the sky
  $("dial-core").innerHTML = `
    <div><div class="ph-icon">${ph.icon}</div>
    <div class="ph-name">${ph.name}</div>
    <div class="ph-next">next ${nx.icon} ${nx.name}</div></div>`;
  const labels = ["☀", "◐", "☾", "◑"];
  const pos = ["left:50%;top:-9px;transform:translateX(-50%)",
    "right:-9px;top:50%;transform:translateY(-50%)",
    "left:50%;bottom:-9px;transform:translateX(-50%)",
    "left:-9px;top:50%;transform:translateY(-50%)"];
  $("dial-labels").innerHTML = labels.map((t, i) =>
    `<span class="dial-label" style="${pos[i]}">${t}</span>`).join("");
}

export function render(state, ui) {
  const stage = $("stage");
  stage.className = `phase-${phase(state).id}`;
  heroBar($("enemy-bar"), state.enemy, "🌙", "THE MOON KEEPER", "reads the dial one phase ahead", state);
  heroBar($("player-bar"), state.player, "🦉", "YOU — LANTERN DUELIST", "play the hour, not just the card", state);
  renderDial(state);

  const selected = state.player.hand[state.selected];
  $("lanes").innerHTML = LANES.map((name, lane) => {
    const foe = state.enemy.board[lane];
    const mine = state.player.board[lane];
    const target = selected && !mine && state.stage === "play" ? "open-target" : "";
    return `<div class="lane ${target}" data-lane="${lane}">
      <div class="lane-name">${name}</div>
      <div class="slot ${foe ? "filled" : ""}">${foe ? cardHtml(foe, state, ui.justPlayed.has(foe.uid) ? "dealt" : "") : "Keeper's lane"}</div>
      <div class="lane-vs">VS</div>
      <div class="slot ${mine ? "filled" : ""}">${mine ? cardHtml(mine, state, ui.justPlayed.has(mine.uid) ? "dealt" : "") : (target ? "▶ play here ◀" : "your lane")}</div>
    </div>`;
  }).join("");

  $("hand").innerHTML = state.player.hand.map((card, i) => {
    const cls = [
      "hand-card",
      i === state.selected ? "selected" : "",
      card.cost > state.player.energy ? "unaffordable" : "",
    ].join(" ");
    return cardHtml(card, state, cls).replace("</div>",
      `<div class="key">${i + 1}</div></div>`);
  }).join("") || `<div style="color:#b9c4f2;font-style:italic;padding-bottom:70px">Hand empty — the clash decides.</div>`;

  $("battle-log").innerHTML = state.log.slice(-9).map((l) => `<div>${l}</div>`).join("");
  $("hint").textContent = ui.hint;
  const btn = $("end-turn");
  btn.disabled = state.stage !== "play";
  btn.textContent = state.stage === "play" ? `⚔ End Turn — ${phase(state).name} clash`
    : state.stage === "ai" ? "🌙 Keeper thinking…"
    : state.stage === "clash" ? "💥 Clashing…" : "⚔ End Turn";

  document.querySelectorAll("#hand .card").forEach((el, i) =>
    el.addEventListener("click", () => ui.onHand(i)));
  document.querySelectorAll(".lane").forEach((el) =>
    el.addEventListener("click", () => ui.onLane(Number(el.dataset.lane))));
  ui.justPlayed.clear();
}

export function floatDamage(lane, text) {
  const laneEl = document.querySelectorAll(".lane")[lane];
  if (!laneEl) return;
  const el = document.createElement("div");
  el.className = "float-dmg";
  el.textContent = text;
  el.style.left = `${laneEl.offsetLeft + laneEl.offsetWidth / 2 - 30}px`;
  el.style.top = `${laneEl.offsetTop + laneEl.offsetHeight / 2 - 60}px`;
  $("stage").appendChild(el);
  setTimeout(() => el.remove(), 1300);
  laneEl.querySelectorAll(".card").forEach((c) => c.classList.add("shake"));
}

export function overlay(html) {
  const el = $("overlay");
  if (!html) { el.style.display = "none"; el.innerHTML = ""; return; }
  el.style.display = "grid";
  el.innerHTML = html;
}

export { PHASES };
