export const ENEMIES = {
  imp: {
    id: "imp", name: "Cinder Imp", glyph: "😈", hue: 12, hpMin: 24, hpMax: 28,
    moves: [
      { kind: "attack", dmg: 5, weight: 3 },
      { kind: "attack", dmg: 8, weight: 2 },
      { kind: "debuff", weak: 1, weight: 1 },
    ],
  },
  hound: {
    id: "hound", name: "Ash Hound", glyph: "🐺", hue: 30, hpMin: 28, hpMax: 34,
    moves: [
      { kind: "attack", dmg: 6, weight: 3 },
      { kind: "attack", dmg: 4, debuffWeak: 1, weight: 2 },
      { kind: "block", block: 9, weight: 1 },
    ],
  },
  moth: {
    id: "moth", name: "Gloom Moth", glyph: "🦋", hue: 270, hpMin: 20, hpMax: 24,
    moves: [
      { kind: "attack", dmg: 4, weight: 2 },
      { kind: "debuff", vulnerable: 2, weight: 2 },
      { kind: "attack", dmg: 7, weight: 1 },
    ],
  },
  golem: {
    id: "golem", name: "Rust Golem", glyph: "🗿", hue: 200, hpMin: 38, hpMax: 44,
    moves: [
      { kind: "attack", dmg: 8, weight: 2 },
      { kind: "block", block: 10, weight: 2 },
      { kind: "attack", dmg: 11, weight: 1 },
    ],
  },
  sprout: {
    id: "sprout", name: "Thorn Sprout", glyph: "🌱", hue: 110, hpMin: 24, hpMax: 28,
    moves: [
      { kind: "attack", dmg: 5, weight: 3 },
      { kind: "buff", thorns: 3, weight: 1 },
      { kind: "attack", dmg: 6, weight: 1 },
    ],
  },
  wisp: {
    id: "wisp", name: "Ember Wisp", glyph: "🔮", hue: 190, hpMin: 18, hpMax: 22,
    moves: [
      { kind: "attack", dmg: 3, weight: 2 },
      { kind: "debuff", weak: 1, vulnerable: 1, weight: 1 },
      { kind: "attack", dmg: 6, weight: 2 },
    ],
  },
  molhound: {
    id: "molhound", name: "Molten Hound", glyph: "🐕", hue: 0, hpMin: 52, hpMax: 58, elite: true,
    moves: [
      { kind: "attack", dmg: 9, weight: 2 },
      { kind: "attack", dmg: 12, weight: 1 },
      { kind: "debuff", burn: 4, weight: 1 },
      { kind: "buff", strength: 2, weight: 1 },
    ],
  },
  warden: {
    id: "warden", name: "Ash Warden", glyph: "🛡", hue: 45, hpMin: 56, hpMax: 62, elite: true,
    moves: [
      { kind: "attack", dmg: 10, weight: 2 },
      { kind: "block", block: 14, weight: 1 },
      { kind: "attack", dmg: 7, debuffWeak: 1, weight: 1 },
      { kind: "buff", strength: 3, weight: 1 },
    ],
  },
  hollowking: {
    id: "hollowking", name: "The Hollow King", glyph: "👑", hue: 280, hpMin: 88, hpMax: 95, boss: true,
    moves: [
      { kind: "attack", dmg: 12, weight: 2 },
      { kind: "attack", dmg: 16, weight: 1 },
      { kind: "buff", strength: 3, weight: 1 },
      { kind: "debuff", burn: 5, weight: 1 },
      { kind: "block", block: 12, weight: 1 },
    ],
  },
};

export function spawnEnemy(id, rng) {
  const d = ENEMIES[id];
  const hp = rng.int(d.hpMin, d.hpMax);
  return {
    id: d.id, name: d.name, glyph: d.glyph, hue: d.hue,
    uid: "e" + Math.random().toString(36).slice(2, 8),
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vulnerable: 0,
    burn: 0, thorns: 0, intent: null, elite: !!d.elite, boss: !!d.boss,
  };
}

export function rollIntent(enemy, rng) {
  const d = ENEMIES[enemy.id];
  let total = 0;
  for (const m of d.moves) total += m.weight;
  let roll = rng.next() * total;
  let picked = d.moves[0];
  for (const m of d.moves) {
    roll -= m.weight;
    if (roll <= 0) { picked = m; break; }
  }
  if (enemy.intent && picked.kind === enemy.intent.kind && d.moves.length > 1) {
    const others = d.moves.filter((m) => m.kind !== enemy.intent.kind);
    if (others.length) picked = rng.pick(others);
  }
  enemy.intent = { ...picked };
  return enemy.intent;
}

export function intentLabel(intent) {
  if (!intent) return "?";
  if (intent.kind === "attack") {
    let s = "⚔ " + intent.dmg;
    if (intent.debuffWeak) s += " +Weak";
    return s;
  }
  if (intent.kind === "block") return "🛡 " + intent.block;
  if (intent.kind === "buff") {
    if (intent.strength) return "▲ +" + intent.strength + " Str";
    if (intent.thorns) return "🌵 +" + intent.thorns + " Thorns";
    return "▲ Buff";
  }
  if (intent.kind === "debuff") {
    const bits = [];
    if (intent.weak) bits.push("Weak " + intent.weak);
    if (intent.vulnerable) bits.push("Vuln " + intent.vulnerable);
    if (intent.burn) bits.push("Burn " + intent.burn);
    return "☠ " + bits.join(" ");
  }
  return "?";
}

export function pickEncounter(rng, floor, kind) {
  if (kind === "boss") return ["hollowking"];
  if (kind === "elite") return [rng.pick(["molhound", "warden"])];
  const singles = ["imp", "hound", "moth", "golem", "sprout", "wisp"];
  const pairs = [["imp", "wisp"], ["hound", "moth"], ["sprout", "imp"], ["wisp", "moth"]];
  if (floor >= 4 && rng.next() < 0.45) return rng.pick(pairs);
  return [rng.pick(singles)];
}
