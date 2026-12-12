export const CARD_TYPES = {
  ATTACK: "attack",
  SKILL: "skill",
  POWER: "power",
};

export const CARD_POOL = [
  { id: "strike", name: "Strike", cost: 1, type: "attack", glyph: "⚔", hue: 24, text: "Deal 6 damage.", dmg: 6, target: "enemy" },
  { id: "cleave", name: "Cleave", cost: 2, type: "attack", glyph: "🪓", hue: 24, text: "Deal 11 damage.", dmg: 11, target: "enemy" },
  { id: "embershot", name: "Ember Shot", cost: 1, type: "attack", glyph: "🔥", hue: 8, text: "Deal 4 damage. Apply 3 Burn.", dmg: 4, burn: 3, target: "enemy" },
  { id: "flamelash", name: "Flame Lash", cost: 1, type: "attack", glyph: "🌋", hue: 8, text: "Deal 3 damage twice.", dmg: 3, hits: 2, target: "enemy" },
  { id: "pierce", name: "Piercing Spark", cost: 1, type: "attack", glyph: "✦", hue: 45, text: "Deal 5 damage. Draw 1 card.", dmg: 5, draw: 1, target: "enemy" },
  { id: "fanflames", name: "Fan of Flames", cost: 1, type: "attack", glyph: "♨", hue: 8, text: "Deal 3 damage to ALL enemies.", dmg: 3, target: "all" },
  { id: "immolate", name: "Immolate", cost: 2, type: "attack", glyph: "☀", hue: 0, text: "Deal 10 damage. Apply 5 Burn. Exhaust.", dmg: 10, burn: 5, exhaust: true, target: "enemy" },
  { id: "guard", name: "Guard", cost: 1, type: "skill", glyph: "🛡", hue: 210, text: "Gain 5 Block.", block: 5, target: "self" },
  { id: "stonewall", name: "Stone Wall", cost: 2, type: "skill", glyph: "🧱", hue: 210, text: "Gain 12 Block.", block: 12, target: "self" },
  { id: "kindle", name: "Kindle", cost: 0, type: "skill", glyph: "🕯", hue: 45, text: "Gain 1 Energy. Draw 1 card. Exhaust.", energy: 1, draw: 1, exhaust: true, target: "self" },
  { id: "focus", name: "Ember Focus", cost: 1, type: "skill", glyph: "👁", hue: 280, text: "Gain 2 Strength.", strength: 2, target: "self" },
  { id: "cindercloud", name: "Cinder Cloud", cost: 1, type: "skill", glyph: "☁", hue: 260, text: "Apply 2 Weak to an enemy.", weak: 2, target: "enemy" },
  { id: "shatter", name: "Shatter", cost: 1, type: "skill", glyph: "💥", hue: 300, text: "Apply 2 Vulnerable to an enemy.", vulnerable: 2, target: "enemy" },
  { id: "scavenge", name: "Scavenge", cost: 1, type: "skill", glyph: "🎒", hue: 140, text: "Draw 2 cards.", draw: 2, target: "self" },
  { id: "secondwind", name: "Second Wind", cost: 1, type: "skill", glyph: "🍃", hue: 140, text: "Gain 6 Block. Heal 3 HP.", block: 6, heal: 3, target: "self" },
  { id: "thornmail", name: "Thornmail", cost: 1, type: "power", glyph: "🌵", hue: 120, text: "Gain 3 Thorns.", thorns: 3, target: "self" },
  { id: "emberheart", name: "Ember Heart", cost: 1, type: "power", glyph: "❤", hue: 0, text: "At the start of your turn, gain 1 Strength.", turnStrength: 1, target: "self" },
  { id: "ashveil", name: "Ash Veil", cost: 1, type: "power", glyph: "🌫", hue: 220, text: "At the start of your turn, gain 4 Block.", turnBlock: 4, target: "self" },
  { id: "bloodprice", name: "Blood Price", cost: 0, type: "attack", glyph: "🩸", hue: 350, text: "Lose 3 HP. Deal 13 damage.", dmg: 13, selfHarm: 3, target: "enemy" },
  { id: "wardance", name: "War Dance", cost: 1, type: "skill", glyph: "🥁", hue: 30, text: "Gain 3 Block. Draw 1 card.", block: 3, draw: 1, target: "self" },
];

export const CARD_BY_ID = {};
for (const c of CARD_POOL) CARD_BY_ID[c.id] = c;

export function makeCardInstance(id, upgraded) {
  return { id, upgraded: !!upgraded, uid: Math.random().toString(36).slice(2, 9) };
}

export function cardDef(inst) {
  return CARD_BY_ID[inst.id];
}

export function cardStats(inst) {
  const d = CARD_BY_ID[inst.id];
  const s = { cost: d.cost, dmg: d.dmg || 0, block: d.block || 0 };
  if (!inst.upgraded) return s;
  if (d.dmg) s.dmg = d.dmg + (d.hits ? 1 : d.id === "immolate" ? 4 : 3);
  if (d.block) s.block = d.block + 3;
  if (d.id === "kindle" || d.id === "scavenge") s.cost = d.cost;
  if (d.id === "stonewall") s.cost = 1;
  if (d.id === "cleave") s.cost = 1;
  if (d.id === "bloodprice") s.cost = 0;
  return s;
}

export function cardDisplayName(inst) {
  const d = CARD_BY_ID[inst.id];
  return inst.upgraded ? d.name + "+" : d.name;
}

export function cardText(inst) {
  const d = CARD_BY_ID[inst.id];
  const s = cardStats(inst);
  let t = d.text;
  if (inst.upgraded) {
    if (d.dmg) t = t.replace(String(d.dmg), String(s.dmg));
    if (d.block) t = t.replace(String(d.block), String(s.block));
    if (s.cost !== d.cost) t = t + " Costs " + s.cost + ".";
  }
  return t;
}

export function startingDeck() {
  const ids = ["strike", "strike", "strike", "strike", "guard", "guard", "guard", "guard", "embershot", "kindle"];
  return ids.map((id) => makeCardInstance(id, false));
}

export function randomRewardCards(rng, deck, count) {
  const owned = new Set(deck.map((c) => c.id));
  const pool = CARD_POOL.filter((c) => !owned.has(c.id) || c.id === "strike" || c.id === "guard");
  const shuffled = rng.shuffle(pool);
  const out = [];
  const seen = new Set();
  for (const c of shuffled) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(c.id);
    if (out.length >= count) break;
  }
  return out;
}
