// MOONFALL DUEL — the twelve original cards.
// Every card carries two strengths: a Day value and a Night value. The moon
// dial decides which one is live, so the same card is a champion at midnight
// and a liability at noon. Affinity is told by shape AND colour, never text
// alone: Sun ▲ gold, Moon ● indigo, Eclipse ◆ teal.
export const PHASES = [
  { id: "day",   name: "DAY",   icon: "☀", sky: "#2b3a7a", glow: "#ffd76a" },
  { id: "dusk",  name: "DUSK",  icon: "◐", sky: "#4a2a6a", glow: "#ff9d5c" },
  { id: "night", name: "NIGHT", icon: "☾", sky: "#101736", glow: "#9db8ff" },
  { id: "dawn",  name: "DAWN",  icon: "◑", sky: "#274a6a", glow: "#ffb3c8" },
];

// Dusk and Dawn are the hinge hours: a card fights at the average of its two
// values, rounded up — the moment neither army owns.
export function phaseValue(card, phaseId) {
  if (phaseId === "day") return card.day;
  if (phaseId === "night") return card.night;
  return Math.ceil((card.day + card.night) / 2);
}

export function affinityOf(card) {
  if (card.day - card.night >= 3) return { id: "sun", shape: "▲", label: "SUN" };
  if (card.night - card.day >= 3) return { id: "moon", shape: "●", label: "MOON" };
  return { id: "eclipse", shape: "◆", label: "ECLIPSE" };
}

// cost = energy to play. copies = how many ride in each 24-card deck.
// ability: bloom heal 2 on play · spark deal 1 to the rival hero on play ·
// echo draw a card on play · guard takes 2 less clash damage to its hero.
export const CARD_TYPES = [
  { id: "wolf",      name: "Moon Wolf",       icon: "🐺", day: 3, night: 7, cost: 3, copies: 2, ability: null },
  { id: "knight",    name: "Dawn Knight",     icon: "🛡️", day: 7, night: 3, cost: 3, copies: 2, ability: "guard" },
  { id: "bat",       name: "Velvet Bat",      icon: "🦇", day: 2, night: 6, cost: 2, copies: 2, ability: null },
  { id: "keeper",    name: "Lamp Keeper",     icon: "🏮", day: 6, night: 4, cost: 3, copies: 2, ability: "bloom" },
  { id: "spirit",    name: "Lake Spirit",     icon: "💧", day: 4, night: 6, cost: 3, copies: 2, ability: "echo" },
  { id: "golem",     name: "Stone Golem",     icon: "🗿", day: 5, night: 5, cost: 4, copies: 3, ability: "guard" },
  { id: "firefly",   name: "Firefly Swarm",   icon: "✨", day: 1, night: 4, cost: 1, copies: 2, ability: "echo" },
  { id: "hunter",    name: "Sun Hunter",      icon: "🏹", day: 5, night: 2, cost: 2, copies: 2, ability: "spark" },
  { id: "owl",       name: "Oracle Owl",      icon: "🦉", day: 3, night: 6, cost: 3, copies: 2, ability: "echo" },
  { id: "priest",    name: "Solar Priest",    icon: "🌞", day: 6, night: 2, cost: 3, copies: 2, ability: "bloom" },
  { id: "cat",       name: "Black Cat",       icon: "🐈‍⬛", day: 2, night: 5, cost: 2, copies: 2, ability: "spark" },
  { id: "dragon",    name: "Little Eclipse Dragon", icon: "🐉", day: 8, night: 8, cost: 6, copies: 1, ability: null },
];

export const ABILITY_TEXT = {
  bloom: "Bloom: heal your hero 2",
  spark: "Spark: deal 1 to rival hero",
  echo: "Echo: draw a card",
  guard: "Guard: hero takes 2 less here",
};

let nextUid = 1;
export function makeDeck(rng) {
  const deck = [];
  for (const type of CARD_TYPES) {
    for (let i = 0; i < type.copies; i++) {
      deck.push({ ...type, uid: nextUid++, wounds: 0 });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) {
  const type = CARD_TYPES.find((c) => c.id === id);
  return { ...type, uid: nextUid++, wounds: 0 };
}

// A wounded survivor fights weaker: effective strength is the live phase
// value minus the wounds it carries, never below 1.
export function effectiveValue(card, phaseId) {
  return Math.max(1, phaseValue(card, phaseId) - card.wounds);
}
