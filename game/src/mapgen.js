export const TOTAL_FLOORS = 9;

const NODE_TYPES = ["combat", "combat", "combat", "rest", "shop", "treasure", "combat", "elite"];

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < TOTAL_FLOORS; f++) {
    const nodes = [];
    if (f === 0) {
      nodes.push({ id: "f0n0", floor: 0, col: 1, type: "combat" });
    } else if (f === TOTAL_FLOORS - 1) {
      nodes.push({ id: "f8n0", floor: 8, col: 1, type: "boss" });
    } else {
      const count = f === 1 ? 2 : 3;
      for (let c = 0; c < count; c++) {
        let type = rng.pick(NODE_TYPES);
        if (f === 2 && c === 1) type = "elite";
        if (f === TOTAL_FLOORS - 2 && c === 1) type = "rest";
        nodes.push({ id: "f" + f + "n" + c, floor: f, col: c, type });
      }
    }
    floors.push(nodes);
  }
  const edges = {};
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    for (const node of floors[f]) {
      const next = floors[f + 1];
      const targets = next.filter((n) => Math.abs(n.col - node.col) <= 1 || next.length === 1);
      edges[node.id] = targets.map((n) => n.id);
    }
  }
  return { floors, edges };
}

export function nodeById(map, id) {
  for (const floor of map.floors) {
    for (const n of floor) if (n.id === id) return n;
  }
  return null;
}

export function availableNodes(map, currentId) {
  if (!currentId) return map.floors[0].map((n) => n.id);
  const next = map.edges[currentId] || [];
  return next;
}

export const NODE_META = {
  combat: { glyph: "⚔", label: "Battle", color: "#e0533d" },
  elite: { glyph: "💀", label: "Elite", color: "#b04fe0" },
  rest: { glyph: "🔥", label: "Rest", color: "#f2a541" },
  shop: { glyph: "🛒", label: "Shop", color: "#4fae5f" },
  treasure: { glyph: "💎", label: "Treasure", color: "#4fb3e0" },
  boss: { glyph: "👑", label: "Boss", color: "#d62e34" },
};
