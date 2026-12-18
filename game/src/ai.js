// MOONFALL DUEL — the Moon Keeper, an opponent you can read and counter.
// It scores every card in hand against every open lane twice: once for the
// phase that is live now, once for the phase the dial turns to next. A night
// wolf is held back at noon unless a lane is about to bleed; a dawn knight is
// spent before the dark can blunt it. Its plan is written to the battle log,
// so a loss always teaches the timing that caused it.
import { phase, nextPhase, playCard, log, LANES, forecast } from "./state.js";
import { effectiveValue } from "./cards.js";

function laneScore(state, card, lane) {
  const now = phase(state).id;
  const soon = nextPhase(state).id;
  const mine = effectiveValue(card, now);
  const rival = state.player.board[lane];
  let score = mine * 2 + forecast(card, soon); // this clash, then survival value
  if (rival) {
    const theirs = effectiveValue(rival, now);
    if (mine > theirs) score += 6 + (mine - theirs) * 2;       // break their card
    else if (mine === theirs) score += 1;                       // trade, rarely
    else score -= 8 + (theirs - mine);                          // feeding a lane
    if (rival.ability === "guard") score -= 2;
  } else {
    score += 5; // unopposed lane = full damage to the hero
    if (mine >= state.player.hp) score += 40; // lethal: always take it
  }
  if (card.ability === "spark" && state.player.hp <= 1) score += 40;
  if (card.ability === "bloom" && state.enemy.hp <= 8) score += 5;
  if (card.ability === "echo") score += 2;
  // Timing discipline: do not waste a card whose hour has not come, unless
  // an unopposed rival card is about to hit the Keeper this round.
  const swing = forecast(card, soon) - mine;
  const threatened = state.player.board.some(
    (c, l) => c && !state.enemy.board[l] && effectiveValue(c, now) >= 4,
  );
  if (swing >= 3 && !threatened) score -= swing * 3;
  if (swing <= -3) score += 4; // its hour is ending — spend it now
  return score - card.cost;
}

// Returns the list of moves made, for animation pacing in the renderer.
export function keeperTurn(state) {
  const moves = [];
  let guard = 0;
  while (guard++ < 6) {
    let best = null;
    state.enemy.hand.forEach((card, handIndex) => {
      if (card.cost > state.enemy.energy) return;
      for (let lane = 0; lane < 3; lane++) {
        if (state.enemy.board[lane]) continue;
        const score = laneScore(state, card, lane);
        if (!best || score > best.score) best = { score, handIndex, lane, card };
      }
    });
    // A Keeper who sees no profitable lane keeps the card for its hour.
    if (!best || best.score < 4) break;
    const err = playCard(state, "enemy", best.handIndex, best.lane);
    if (err) break;
    moves.push({ card: best.card, lane: best.lane });
  }
  if (!moves.length) {
    log(state, `The Keeper waits for ${nextPhase(state).name} ${nextPhase(state).icon} and holds its hand.`);
  } else {
    log(state, `Keeper commits ${moves.length} card${moves.length > 1 ? "s" : ""} before the ${phase(state).name} clash.`);
  }
  return moves;
}

export { LANES };
