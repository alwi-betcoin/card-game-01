// MOONFALL DUEL — deterministic screenshot scenes (?shot=table|title|win|loss).
// Real renders of the game's own code: a genuine mid-game NIGHT table where
// the moon cards glow and the sun cards sleep, plus title, win and loss.
import { cardById } from "./cards.js";
import { log } from "./state.js";

function put(side, lane, id, wounds = 0) {
  const card = cardById(id);
  card.wounds = wounds;
  side.board[lane] = card;
  return card;
}

export function setupShot(state, shot) {
  if (shot === "title") { state.stage = "title"; return; }
  // A round-5 night table: wolves and owls at full strength, the dawn
  // knight wounded and waiting for a sunrise that may not save it.
  state.round = 5;
  state.phaseIndex = 2; // NIGHT
  state.player.hp = 14;
  state.enemy.hp = 11;
  state.player.energy = 2; state.player.maxEnergy = 5;
  state.enemy.energy = 1; state.enemy.maxEnergy = 5;
  put(state.enemy, 0, "bat");
  put(state.enemy, 1, "wolf");
  put(state.player, 0, "cat");
  put(state.player, 1, "owl", 2);
  put(state.player, 2, "knight", 3);
  state.player.hand = ["dragon", "firefly", "keeper", "spirit", "hunter"].map(cardById);
  state.enemy.hand = ["golem", "priest", "cat", "bat"].map(cardById);
  state.player.deck = state.player.deck.slice(0, 9);
  state.enemy.deck = state.enemy.deck.slice(0, 10);
  state.selected = 3;
  state.log = [];
  log(state, "Round 5: NIGHT ☾ — moon cards at full strength!");
  log(state, "Keeper plays Moon Wolf → Moon Lane (7 now).");
  log(state, "You play Oracle Owl → Moon Lane (6 now).");
  log(state, "Dawn Knight holds East Lane, wounded, awaiting ☀.");
  state.stats = { biggestHit: 7, cardsPlayed: 9, clashesWon: 4 };
  if (shot === "table") { state.stage = "play"; return; }
  if (shot === "win") {
    state.stage = "over"; state.winner = "player";
    state.enemy.hp = 0; state.player.hp = 9;
    log(state, "Little Eclipse Dragon strikes for 8 — the Keeper bows!");
    return;
  }
  if (shot === "loss") {
    state.stage = "over"; state.winner = "enemy";
    state.player.hp = 0; state.enemy.hp = 6;
    log(state, "Moon Wolf breaks through for 7 — the moon keeps its court.");
  }
}
