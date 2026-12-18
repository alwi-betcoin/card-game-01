// MOONFALL DUEL — game state and rules engine (no DOM in here).
// A round: the player plays cards into three lanes, the Moon Keeper answers,
// then every lane clashes at the current phase and the moon dial turns.
import { PHASES, makeDeck, effectiveValue, phaseValue } from "./cards.js";

export const LANES = ["West Lane", "Moon Lane", "East Lane"];
export const START_HP = 20;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSide(rng) {
  const deck = makeDeck(rng);
  return {
    hp: START_HP, deck, hand: deck.splice(0, 5),
    board: [null, null, null], energy: 3, maxEnergy: 3,
  };
}

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const state = {
    rng, seed, round: 1, phaseIndex: 0,
    player: makeSide(rng), enemy: makeSide(rng),
    stage: "title", // title | play | ai | clash | over
    selected: -1, log: [], winner: null,
    stats: { biggestHit: 0, cardsPlayed: 0, clashesWon: 0 },
  };
  log(state, "The moon dial turns. Day breaks over the three lanes.");
  return state;
}

export function phase(state) { return PHASES[state.phaseIndex]; }
export function nextPhase(state) { return PHASES[(state.phaseIndex + 1) % PHASES.length]; }

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function energyForRound(round) {
  return Math.min(6, 3 + Math.floor((round - 1) / 2));
}

export function draw(side, n = 1) {
  for (let i = 0; i < n && side.deck.length && side.hand.length < 7; i++) {
    side.hand.push(side.deck.pop());
  }
}

// Play hand[handIndex] into a lane. Returns an error string, or null.
export function playCard(state, who, handIndex, lane) {
  const side = state[who];
  const rival = who === "player" ? state.enemy : state.player;
  const card = side.hand[handIndex];
  if (!card) return "No such card.";
  if (side.board[lane]) return "That lane is held — pick an open lane.";
  if (card.cost > side.energy) return `Needs ${card.cost} energy.`;
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  side.board[lane] = card;
  if (who === "player") state.stats.cardsPlayed++;
  const live = effectiveValue(card, phase(state).id);
  log(state, `${who === "player" ? "You play" : "Keeper plays"} ${card.name} → ${LANES[lane]} (${live} now).`);
  if (card.ability === "bloom") {
    side.hp = Math.min(START_HP, side.hp + 2);
    log(state, `  Bloom: ${card.name} mends its hero +2 HP.`);
  } else if (card.ability === "spark") {
    rival.hp -= 1;
    log(state, `  Spark: ${card.name} singes the rival hero for 1.`);
  } else if (card.ability === "echo") {
    draw(side, 1);
    log(state, `  Echo: ${card.name} whispers — draw a card.`);
  }
  return null;
}

// Resolve all three lanes at the current phase. Returns clash events so the
// renderer can shake cards and float the damage numbers.
export function resolveClashes(state) {
  const events = [];
  const ph = phase(state).id;
  for (let lane = 0; lane < 3; lane++) {
    const mine = state.player.board[lane];
    const theirs = state.enemy.board[lane];
    if (!mine && !theirs) continue;
    if (mine && !theirs) {
      const dmg = effectiveValue(mine, ph);
      state.enemy.hp -= dmg;
      state.stats.biggestHit = Math.max(state.stats.biggestHit, dmg);
      events.push({ lane, text: `-${dmg}`, side: "enemy", note: `${mine.name} strikes unopposed for ${dmg}.` });
      log(state, `${LANES[lane]}: ${mine.name} hits the Keeper for ${dmg}.`);
    } else if (theirs && !mine) {
      let dmg = effectiveValue(theirs, ph);
      state.player.hp -= dmg;
      events.push({ lane, text: `-${dmg}`, side: "player", note: `${theirs.name} strikes unopposed for ${dmg}.` });
      log(state, `${LANES[lane]}: ${theirs.name} hits you for ${dmg}.`);
    } else {
      const a = effectiveValue(mine, ph);
      const b = effectiveValue(theirs, ph);
      if (a === b) {
        mine.wounds += b; theirs.wounds += a;
        state.player.board[lane] = null; state.enemy.board[lane] = null;
        events.push({ lane, text: "✕", side: "both", note: `${mine.name} and ${theirs.name} destroy each other ${a}–${b}.` });
        log(state, `${LANES[lane]}: ${mine.name} and ${theirs.name} fall together (${a}–${b}).`);
      } else if (a > b) {
        let dmg = a - b;
        if (theirs.ability === "guard") dmg = Math.max(0, dmg - 2);
        state.enemy.hp -= dmg;
        mine.wounds += b;
        state.enemy.board[lane] = null;
        state.stats.clashesWon++;
        state.stats.biggestHit = Math.max(state.stats.biggestHit, dmg);
        events.push({ lane, text: `-${dmg}`, side: "enemy", note: `${mine.name} ${a} beats ${theirs.name} ${b}.` });
        log(state, `${LANES[lane]}: ${mine.name} (${a}) breaks ${theirs.name} (${b}), Keeper -${dmg} HP.`);
      } else {
        let dmg = b - a;
        if (mine.ability === "guard") dmg = Math.max(0, dmg - 2);
        state.player.hp -= dmg;
        theirs.wounds += a;
        state.player.board[lane] = null;
        events.push({ lane, text: `-${dmg}`, side: "player", note: `${theirs.name} ${b} beats ${mine.name} ${a}.` });
        log(state, `${LANES[lane]}: ${theirs.name} (${b}) breaks ${mine.name} (${a}), you -${dmg} HP.`);
      }
    }
  }
  return events;
}

// After the clash: check for an ending, turn the dial, refill and draw.
export function advanceRound(state) {
  const decksOut = !state.player.deck.length && !state.enemy.deck.length &&
    !state.player.hand.length && !state.enemy.hand.length;
  if (state.enemy.hp <= 0 && state.player.hp > 0) return endGame(state, "player");
  if (state.player.hp <= 0 && state.enemy.hp > 0) return endGame(state, "enemy");
  if (state.player.hp <= 0 && state.enemy.hp <= 0) {
    return endGame(state, state.player.hp >= state.enemy.hp ? "player" : "enemy");
  }
  if (decksOut) {
    return endGame(state, state.player.hp >= state.enemy.hp ? "player" : "enemy");
  }
  state.round++;
  state.phaseIndex = (state.phaseIndex + 1) % PHASES.length;
  for (const side of [state.player, state.enemy]) {
    side.maxEnergy = energyForRound(state.round);
    side.energy = side.maxEnergy;
    draw(side, 1);
  }
  state.selected = -1;
  log(state, `Round ${state.round}: ${phase(state).name} ${phase(state).icon} — values flip!`);
  return null;
}

function endGame(state, winner) {
  state.stage = "over";
  state.winner = winner;
  log(state, winner === "player" ? "The Keeper bows. MOONFALL is yours!" : "The moon keeps its court. You fall.");
  return winner;
}

// What a card would be worth if it had to fight in a given phase — the
// number the AI's one-phase lookahead and the hand's hint glow both use.
export function forecast(card, phaseId) {
  return Math.max(1, phaseValue(card, phaseId) - card.wounds);
}
