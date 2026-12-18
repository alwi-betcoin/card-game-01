// MOONFALL DUEL — input, turn flow and screens.
// Mouse: click a hand card, then a glowing lane. Keyboard: 1-7 select,
// A/S/D play into West/Moon/East lane, Space ends the turn, R restarts,
// M mutes. The whole duel is timing: every card has a Day and a Night
// strength, and the moon dial flips which one is live each round.
import { newGame, playCard, resolveClashes, advanceRound, phase, nextPhase, log } from "./state.js";
import { keeperTurn } from "./ai.js";
import { render, overlay, floatDamage, cardHtml } from "./render.js";
import { cardById } from "./cards.js";
import { setupShot } from "./shots.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let state = newGame(params.has("seed") ? Number(params.get("seed")) : undefined);
const ui = {
  hint: "Pick a card, then a glowing lane. Space ends the turn.",
  justPlayed: new Set(),
  onHand, onLane,
};

function draw() { render(state, ui); }

function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById("stage").style.transform = `scale(${s})`;
}
addEventListener("resize", fitStage);

function titleScreen() {
  state.stage = "title";
  const demo = { ...state, phaseIndex: 2 };
  const trio = ["wolf", "dragon", "knight"].map((id) => cardHtml(cardById(id), demo)).join("");
  overlay(`<div class="sheet">
    <div class="game-title">MOONFALL<br>DUEL</div>
    <div class="game-sub">Every card has two strengths. The moon decides which one fights.</div>
    <div class="title-cards">${trio}</div>
    <div class="how">
      <b>☀ Day / ☾ Night:</b> the dial turns each round — a Moon Wolf is 3 by day, <b>7 by night</b>.<br>
      Play into <b>3 lanes</b> against the Moon Keeper, then every lane clashes at the live phase.<br>
      Break their card, bleed their hero: first to <b>20 damage</b> takes the court.
    </div>
    <button class="big-btn" id="start-btn">🌙 Begin the Duel</button>
    <div class="keys-note" style="margin-top:14px">Mouse or keys 1-7 + A/S/D · Space = end turn · R = restart · M = mute</div>
  </div>`);
  document.getElementById("start-btn").addEventListener("click", startGame);
  draw();
}

function startGame() {
  const seed = params.has("seed") ? Number(params.get("seed")) : undefined;
  state = newGame(seed);
  state.stage = "play";
  overlay(null);
  ui.hint = "DAY ☀ — sun cards are strong now. Pick a card, then a lane.";
  sfx.phase("day");
  draw();
}

function endScreen() {
  const won = state.winner === "player";
  const confetti = won
    ? Array.from({ length: 36 }, (_, i) =>
        `<span class="confetti" style="left:${(i * 97) % 1260}px;animation-delay:${(i % 12) * 0.22}s">${["🌙", "⭐", "✨", "🏮"][i % 4]}</span>`).join("")
    : "";
  overlay(`${confetti}<div class="sheet">
    <div class="end-title ${won ? "" : "lost"}">${won ? "🌙 MOONFALL!" : "☾ THE MOON PREVAILS"}</div>
    <div class="game-sub">${won
      ? "The Keeper bows beneath your lantern. The court is yours."
      : "The Keeper keeps its court — but dawn always deals another hand."}</div>
    <div class="end-stats">
      <div class="stat"><b>${state.round}</b><span>Rounds</span></div>
      <div class="stat"><b>${Math.max(0, state.player.hp)} ❤</b><span>Your HP</span></div>
      <div class="stat"><b>${state.stats.biggestHit}</b><span>Biggest hit</span></div>
      <div class="stat"><b>${state.stats.clashesWon}</b><span>Lanes won</span></div>
      <div class="stat"><b>${state.stats.cardsPlayed}</b><span>Cards played</span></div>
    </div>
    <button class="big-btn" id="again-btn">${won ? "🏮 Duel Again" : "🌅 Try at Dawn"}</button>
    <div class="keys-note" style="margin-top:14px">Press R to restart</div>
  </div>`);
  document.getElementById("again-btn").addEventListener("click", startGame);
  if (won) sfx.win(); else sfx.lose();
  draw();
}

function onHand(i) {
  if (state.stage !== "play") return;
  const card = state.player.hand[i];
  if (!card) return;
  if (card.cost > state.player.energy) {
    ui.hint = `${card.name} needs ${card.cost} energy — you have ${state.player.energy}.`;
    draw(); return;
  }
  state.selected = state.selected === i ? -1 : i;
  if (state.selected >= 0) {
    const now = phase(state), nx = nextPhase(state);
    ui.hint = `${card.name}: strong at ${card.night > card.day ? "☾ NIGHT" : card.day > card.night ? "☀ DAY" : "every hour"} — now ${now.icon} ${now.name}, next ${nx.icon} ${nx.name}. Choose a lane (A/S/D).`;
    sfx.select();
  }
  draw();
}

function onLane(lane) {
  if (state.stage !== "play" || state.selected < 0) return;
  const card = state.player.hand[state.selected];
  const err = playCard(state, "player", state.selected, lane);
  if (err) { ui.hint = err; draw(); return; }
  ui.justPlayed.add(card.uid);
  state.selected = -1;
  ui.hint = state.player.energy > 0
    ? "Played! Another card, or Space to end the turn and clash."
    : "Energy spent — Space to end the turn and clash.";
  sfx.play();
  if (state.enemy.hp <= 0) { state.winner = "player"; state.stage = "over"; endScreen(); return; }
  draw();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  if (state.stage !== "play") return;
  state.selected = -1;
  state.stage = "ai";
  ui.hint = "The Moon Keeper reads the dial…";
  draw();
  await wait(shot ? 10 : 750);
  const moves = keeperTurn(state);
  moves.forEach((m) => ui.justPlayed.add(m.card.uid));
  if (moves.length) sfx.play();
  draw();
  await wait(shot ? 10 : 850);
  state.stage = "clash";
  ui.hint = `${phase(state).icon} ${phase(state).name} clash — every lane fights at the live value!`;
  draw();
  const events = resolveClashes(state);
  if (events.length) sfx.clash();
  draw();
  events.forEach((e) => floatDamage(e.lane, e.text));
  await wait(shot ? 10 : 1250);
  const winner = advanceRound(state);
  if (winner || state.stage === "over") { endScreen(); return; }
  state.stage = "play";
  const ph = phase(state), nx = nextPhase(state);
  ui.hint = `${ph.icon} ${ph.name} now — ${ph.id === "night" ? "moon cards rule" : ph.id === "day" ? "sun cards rule" : "hinge hour: averaged values"}; next ${nx.icon} ${nx.name}. Your move.`;
  sfx.phase(ph.id);
  document.querySelectorAll("#lanes .card").forEach((c) => c.classList.add("flip"));
  draw();
}

document.getElementById("end-turn").addEventListener("click", endTurn);
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "m") { ui.hint = sfx.toggleMute() ? "Sound off (M)." : "Sound on (M)."; draw(); return; }
  if (k === "r") { overlay(null); startGame(); return; }
  if (state.stage === "title" && (k === " " || k === "enter")) { e.preventDefault(); startGame(); return; }
  if (state.stage !== "play") return;
  if (/^[1-7]$/.test(k)) onHand(Number(k) - 1);
  else if (k === "a") onLane(0);
  else if (k === "s") onLane(1);
  else if (k === "d") onLane(2);
  else if (k === " " || k === "enter") { e.preventDefault(); endTurn(); }
});

// Boot: screenshot scenes render their exact table; humans get the title.
fitStage();
if (shot) {
  setupShot(state, shot);
  if (shot === "title") titleScreen();
  else if (shot === "win" || shot === "loss") endScreen();
  else { overlay(null); ui.hint = "☾ NIGHT — moon cards glow at full strength. Spirit selected: choose a lane!"; draw(); }
} else {
  titleScreen();
}
log(state, ""); state.log = state.log.filter(Boolean);
