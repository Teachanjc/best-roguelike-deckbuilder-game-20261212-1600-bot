export const RELICS = {
  embercharm: { id: "embercharm", name: "Ember Charm", glyph: "🔥", hue: 10, text: "Start each combat with +1 Energy on turn 1.", price: 120 },
  whetstone: { id: "whetstone", name: "Whetstone", glyph: "🪨", hue: 30, text: "Your first attack each combat deals +4 damage.", price: 110 },
  ironflask: { id: "ironflask", name: "Iron Flask", glyph: "⚗", hue: 160, text: "Heal 6 HP after each combat.", price: 100 },
  luckycoin: { id: "luckycoin", name: "Lucky Coin", glyph: "🪙", hue: 45, text: "Gain 12 extra gold after each combat.", price: 90 },
  featherboots: { id: "featherboots", name: "Feather Boots", glyph: "🪶", hue: 200, text: "Start each combat with 4 Block.", price: 100 },
  burningidol: { id: "burningidol", name: "Burning Idol", glyph: "🗿", hue: 0, text: "Enemies start each combat with 3 Burn.", price: 130 },
  stoneheart: { id: "stoneheart", name: "Stone Heart", glyph: "🖤", hue: 320, text: "On pickup: +8 Max HP and heal 8 HP.", price: 140 },
  goldenlantern: { id: "goldenlantern", name: "Golden Lantern", glyph: "🏮", hue: 50, text: "On pickup: gain 60 gold.", price: 110 },
  thorncrown: { id: "thorncrown", name: "Thorn Crown", glyph: "👑", hue: 130, text: "Start each combat with 2 Thorns.", price: 120 },
  hourglass: { id: "hourglass", name: "Hourglass", glyph: "⏳", hue: 220, text: "Draw 1 extra card on turn 1.", price: 130 },
  bloodvial: { id: "bloodvial", name: "Blood Vial", glyph: "🧪", hue: 350, text: "Your attacks deal +2 damage while below half HP.", price: 110 },
  compass: { id: "compass", name: "Wayfinder Compass", glyph: "🧭", hue: 25, text: "Card rewards always offer 4 cards instead of 3.", price: 100 },
};

export function randomRelic(rng, owned) {
  const pool = Object.values(RELICS).filter((r) => !owned.includes(r.id));
  if (!pool.length) return null;
  return rng.pick(pool);
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}
