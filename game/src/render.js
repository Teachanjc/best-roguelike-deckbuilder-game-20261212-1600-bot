import { cardDef, cardStats, cardDisplayName, cardText } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { RELICS } from "./relics.js";
import { NODE_META, nodeById, availableNodes } from "./mapgen.js";

export function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function cardHtml(inst, opts) {
  const o = opts || {};
  const def = cardDef(inst);
  const s = cardStats(inst);
  const cls = ["card", "type-" + def.type];
  if (o.selected) cls.push("selected");
  if (o.unplayable) cls.push("unplayable");
  if (o.small) cls.push("small");
  if (o.pickable) cls.push("pickable");
  const price = o.price != null ? '<div class="card-price">🪙 ' + o.price + "</div>" : "";
  return '<div class="' + cls.join(" ") + '" style="--hue:' + def.hue + '" data-card-uid="' + inst.uid + '" data-card-id="' + inst.id + '">' +
    '<div class="card-cost">' + s.cost + "</div>" +
    '<div class="card-glyph">' + def.glyph + "</div>" +
    '<div class="card-name">' + esc(cardDisplayName(inst)) + "</div>" +
    '<div class="card-type">' + def.type.toUpperCase() + "</div>" +
    '<div class="card-text">' + esc(cardText(inst)) + "</div>" +
    price +
    "</div>";
}

export function relicChip(id) {
  const r = RELICS[id];
  if (!r) return "";
  return '<span class="relic-chip" style="--hue:' + r.hue + '" title="' + esc(r.name + ": " + r.text) + '">' + r.glyph + "</span>";
}

export function topBar(run, screen) {
  const relics = run.relics.map(relicChip).join("");
  const deckCount = run.deck.length;
  return '<header class="topbar">' +
    '<div class="brand">🔥 EMBER DECK</div>' +
    '<div class="hud">' +
    '<span class="hud-chip hp">❤ ' + run.hp + " / " + run.maxHp + "</span>" +
    '<span class="hud-chip gold">🪙 ' + run.gold + "</span>" +
    '<span class="hud-chip floor">🏔 Floor ' + run.floor + " / 9</span>" +
    '<span class="hud-chip deck" data-action="view-deck" title="View deck">🂠 Deck ' + deckCount + "</span>" +
    '<span class="hud-relics">' + relics + "</span>" +
    "</div>" +
    '<div class="top-actions">' +
    '<button class="icon-btn" data-action="toggle-mute" title="Sound">🔊</button>' +
    '<button class="icon-btn" data-action="show-help" title="How to play">?</button>' +
    '<button class="icon-btn" data-action="quit-run" title="Abandon run">✕</button>' +
    "</div>" +
    "</header>";
}

function statusIcons(obj) {
  const bits = [];
  if (obj.strength) bits.push('<span class="stat str" title="Strength">▲' + obj.strength + "</span>");
  if (obj.thorns) bits.push('<span class="stat thorn" title="Thorns">🌵' + obj.thorns + "</span>");
  if (obj.weak) bits.push('<span class="stat weak" title="Weak">▼' + obj.weak + "</span>");
  if (obj.vulnerable) bits.push('<span class="stat vuln" title="Vulnerable">◎' + obj.vulnerable + "</span>");
  if (obj.burn) bits.push('<span class="stat burn" title="Burn">🔥' + obj.burn + "</span>");
  return bits.join("");
}

function enemyHtml(e, ui) {
  const alive = e.hp > 0;
  const cls = ["enemy-card"];
  if (!alive) cls.push("dead");
  if (ui.targeting && alive) cls.push("targetable");
  const hpPct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
  const floaters = (ui.floaters || []).filter((f) => f.enemyUid === e.uid).map((f) =>
    '<div class="floater ' + f.kind + '">' + esc(f.text) + "</div>").join("");
  return '<div class="' + cls.join(" ") + '" data-enemy-uid="' + e.uid + '" style="--hue:' + e.hue + '">' +
    floaters +
    '<div class="enemy-intent">' + esc(intentLabel(e.intent)) + "</div>" +
    '<div class="enemy-glyph">' + e.glyph + "</div>" +
    '<div class="enemy-name">' + esc(e.name) + (e.elite ? " ★ELITE" : "") + (e.boss ? " 👑BOSS" : "") + "</div>" +
    '<div class="hpbar"><div class="hpfill" style="width:' + hpPct + '%"></div><span class="hptext">' + e.hp + " / " + e.maxHp + "</span></div>" +
    '<div class="enemy-status">' +
    (e.block ? '<span class="stat block" title="Block">🛡' + e.block + "</span>" : "") +
    statusIcons(e) +
    "</div>" +
    "</div>";
}

function combatHtml(ui) {
  const run = ui.run;
  const c = ui.combat;
  const energyOrbs = [];
  for (let i = 0; i < c.maxEnergy + 1; i++) {
    energyOrbs.push('<span class="energy-orb' + (i < c.energy ? " lit" : "") + '">●</span>');
  }
  const hand = c.hand.map((card) => {
    const playable = cardStats(card).cost <= c.energy;
    return cardHtml(card, { selected: ui.selectedUid === card.uid, unplayable: !playable });
  }).join("");
  const logLines = c.log.slice(-6).map((l) => "<div>" + esc(l) + "</div>").join("");
  const playerFloaters = (ui.floaters || []).filter((f) => f.enemyUid === "player").map((f) =>
    '<div class="floater ' + f.kind + '">' + esc(f.text) + "</div>").join("");
  return '<div class="screen combat-screen">' +
    '<div class="enemy-row">' + c.enemies.map((e) => enemyHtml(e, ui)).join("") + "</div>" +
    '<div class="player-row">' +
    '<div class="player-card">' + playerFloaters +
    '<div class="player-glyph">🧑‍🚀</div>' +
    '<div class="player-name">Ember Warden</div>' +
    '<div class="hpbar big"><div class="hpfill" style="width:' + Math.round((run.hp / run.maxHp) * 100) + '%"></div><span class="hptext">❤ ' + run.hp + " / " + run.maxHp + "</span></div>" +
    '<div class="player-status">' +
    (c.block ? '<span class="stat block">🛡 ' + c.block + " Block</span>" : "") +
    statusIcons(c) +
    "</div>" +
    "</div>" +
    '<div class="energy-box"><div class="energy-label">ENERGY</div><div class="energy-orbs">' + energyOrbs.join("") + '</div><div class="energy-num">' + c.energy + " / " + (c.maxEnergy + 1 > c.energy ? c.maxEnergy : c.energy) + "</div></div>" +
    '<div class="turn-box"><div class="turn-label">TURN ' + c.turn + '</div><button class="btn btn-end" data-action="end-turn">End Turn ⏎</button></div>' +
    "</div>" +
    '<div class="hand-zone"><div class="hand-label">YOUR HAND — click a card, then click an enemy to attack it</div><div class="hand">' + hand + "</div></div>" +
    '<div class="piles-row">' +
    '<button class="pile-btn" data-action="view-draw">Draw ' + c.drawPile.length + "</button>" +
    '<button class="pile-btn" data-action="view-discard">Discard ' + c.discardPile.length + "</button>" +
    '<button class="pile-btn" data-action="view-exhaust">Exhaust ' + c.exhaustPile.length + "</button>" +
    '<div class="combat-log">' + logLines + "</div>" +
    "</div>" +
    "</div>";
}

function mapHtml(ui) {
  const run = ui.run;
  const map = run.map;
  const avail = new Set(availableNodes(map, run.currentNode));
  const visited = new Set(run.visited);
  const W = 900, H = 560;
  const floorH = H / 9;
  const pos = {};
  for (const floor of map.floors) {
    for (const n of floor) {
      const cols = floor.length;
      const x = cols === 1 ? W / 2 : 140 + (n.col * (W - 280)) / (cols - 1);
      const y = H - 30 - n.floor * floorH;
      pos[n.id] = { x, y };
    }
  }
  let lines = "";
  for (const from in map.edges) {
    for (const to of map.edges[from]) {
      const a = pos[from], b = pos[to];
      const cls = visited.has(from) && visited.has(to) ? "edge done" : (avail.has(to) && visited.has(from) ? "edge next" : "edge");
      lines += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" class="' + cls + '"/>';
    }
  }
  let nodes = "";
  for (const floor of map.floors) {
    for (const n of floor) {
      const p = pos[n.id];
      const meta = NODE_META[n.type];
      const cls = ["map-node"];
      if (visited.has(n.id)) cls.push("visited");
      if (avail.has(n.id)) cls.push("available");
      if (run.currentNode === n.id) cls.push("current");
      nodes += '<button class="' + cls.join(" ") + '" style="left:' + (p.x - 34) + "px;top:" + (p.y - 34) + 'px;--node:' + meta.color + '" data-action="enter-node" data-node="' + n.id + '" ' + (avail.has(n.id) ? "" : "disabled") + ' title="' + meta.label + '">' +
        '<span class="node-glyph">' + meta.glyph + "</span>" +
        '<span class="node-label">' + meta.label + "</span>" +
        "</button>";
    }
  }
  return '<div class="screen map-screen">' +
    '<h2 class="screen-title">Choose your path <span class="sub">— Floor ' + (run.floor + 1) + " of 9 · the Hollow King waits at the top</span></h2>" +
    '<div class="map-wrap"><svg class="map-svg" width="' + W + '" height="' + H + '">' + lines + "</svg>" + nodes + "</div>" +
    '<p class="map-hint">⚔ Battle &nbsp; 💀 Elite (relic reward) &nbsp; 🔥 Rest &nbsp; 🛒 Shop &nbsp; 💎 Treasure &nbsp; 👑 Boss</p>' +
    "</div>";
}

function rewardHtml(ui) {
  const run = ui.run;
  const r = run.reward;
  const cards = r.cards.map((id) => {
    const inst = { id, upgraded: false, uid: "reward-" + id };
    return cardHtml(inst, { pickable: true });
  }).join("");
  const relic = r.relic ? RELICS[r.relic.id] : null;
  return '<div class="screen reward-screen">' +
    '<h2 class="screen-title">🏆 Victory! <span class="sub">+🪙 ' + r.gold + " gold" + (run.relics.includes("luckycoin") ? " (+12 Lucky Coin)" : "") + "</span></h2>" +
    (relic ? '<div class="reward-relic"><div class="relic-big" style="--hue:' + relic.hue + '">' + relic.glyph + '</div><div><b>Relic claimed: ' + esc(relic.name) + "</b><br>" + esc(relic.text) + "</div></div>" : "") +
    '<h3 class="reward-sub">Choose a card for your deck</h3>' +
    '<div class="reward-cards">' + cards + "</div>" +
    '<button class="btn" data-action="skip-reward">Skip — keep my deck as it is</button>' +
    "</div>";
}

function restHtml(ui) {
  const run = ui.run;
  const healAmt = Math.floor(run.maxHp * 0.3);
  return '<div class="screen rest-screen">' +
    '<h2 class="screen-title">🔥 Campfire Rest</h2>' +
    '<p class="rest-flavor">The embers hum low. You catch your breath before the climb continues.</p>' +
    '<div class="rest-choices">' +
    '<button class="btn btn-big" data-action="rest-heal">😴 Rest — heal ' + healAmt + " HP</button>" +
    '<button class="btn btn-big" data-action="rest-upgrade">⚒ Smith — upgrade a card</button>' +
    "</div>" +
    "</div>";
}

function shopHtml(ui) {
  const run = ui.run;
  const s = run.shop;
  const cards = s.cards.map((item, i) => {
    const inst = { id: item.id, upgraded: false, uid: "shop-" + item.id + "-" + i };
    return cardHtml(inst, { pickable: run.gold >= item.price, price: item.price });
  }).join("");
  const relic = s.relic ? RELICS[s.relic.id] : null;
  return '<div class="screen shop-screen">' +
    '<h2 class="screen-title">🛒 Wandering Merchant <span class="sub">— your gold: 🪙 ' + run.gold + "</span></h2>" +
    '<h3 class="reward-sub">Cards for sale</h3>' +
    '<div class="shop-grid">' + cards + "</div>" +
    (relic ? '<h3 class="reward-sub">Relic</h3><div class="shop-relic"><div class="relic-big" style="--hue:' + relic.hue + '">' + relic.glyph + '</div><div><b>' + esc(relic.name) + "</b><br>" + esc(relic.text) + '</div><button class="btn" data-action="buy-relic">Buy — 🪙 ' + s.relic.price + "</button></div>" : '<p class="muted">No relic in stock.</p>') +
    '<h3 class="reward-sub">Services</h3>' +
    '<div class="shop-services">' +
    (s.removalBought
      ? '<span class="muted">Card removal already used.</span>'
      : '<button class="btn" data-action="buy-removal">Remove a card from your deck — 🪙 ' + s.removalPrice + "</button>") +
    "</div>" +
    '<button class="btn btn-primary" data-action="leave-shop">Leave shop</button>' +
    "</div>";
}

function treasureHtml(ui) {
  const run = ui.run;
  const r = run.treasureRelic ? RELICS[run.treasureRelic.id] : null;
  return '<div class="screen treasure-screen">' +
    '<h2 class="screen-title">💎 Treasure Chamber</h2>' +
    (r
      ? '<div class="treasure-box"><div class="relic-big xl" style="--hue:' + r.hue + '">' + r.glyph + '</div><h3>' + esc(r.name) + "</h3><p>" + esc(r.text) + '</p><button class="btn btn-primary" data-action="take-treasure">Take the relic</button></div>'
      : '<p>You already own every relic. The chest holds 40 gold instead.</p><button class="btn btn-primary" data-action="take-treasure">Take the gold</button>') +
    "</div>";
}

function titleHtml() {
  return '<div class="screen title-screen">' +
    '<div class="title-ember">🔥</div>' +
    '<h1 class="game-title">EMBER DECK</h1>' +
    '<p class="game-tag">A roguelike deckbuilder — forge a burning deck, read every enemy intent, and climb nine floors to dethrone the Hollow King.</p>' +
    '<div class="title-features">' +
    '<div class="feat">🂠 <b>20 cards</b><br>burn, block, draw &amp; power combos</div>' +
    '<div class="feat">⚔ <b>9 enemies</b><br>telegraphed intents, elites &amp; a boss</div>' +
    '<div class="feat">🗺 <b>Branching map</b><br>battles, rests, shops &amp; treasure</div>' +
    '<div class="feat">💎 <b>12 relics</b><br>every run plays differently</div>' +
    "</div>" +
    '<button class="btn btn-primary btn-huge" data-action="start-run">Begin the Climb</button>' +
    '<p class="title-help">Click a card, then click an enemy. End Turn with ⏎ or the button. 1–9 play cards from your hand.</p>' +
    "</div>";
}

function endHtml(ui, won) {
  const run = ui.run;
  return '<div class="screen end-screen">' +
    (won
      ? '<div class="title-ember">👑</div><h1 class="game-title">THE KING IS FALLEN</h1><p class="game-tag">Nine floors climbed. The Hollow King bows to the Ember Warden. The realm burns bright again.</p>'
      : '<div class="title-ember">💀</div><h1 class="game-title">THE EMBERS FADE</h1><p class="game-tag">Your run ends on floor ' + run.floor + '. The deck scatters — but every defeat teaches the next climb.</p>') +
    '<div class="end-stats">' +
    '<div class="stat-box"><b>' + run.floor + '</b><span>floors</span></div>' +
    '<div class="stat-box"><b>' + run.kills + '</b><span>victories</span></div>' +
    '<div class="stat-box"><b>' + run.deck.length + '</b><span>cards</span></div>' +
    '<div class="stat-box"><b>' + run.relics.length + '</b><span>relics</span></div>' +
    '<div class="stat-box"><b>' + run.gold + '</b><span>gold</span></div>' +
    '<div class="stat-box"><b>' + run.cardsPlayed + '</b><span>cards played</span></div>' +
    "</div>" +
    '<button class="btn btn-primary btn-huge" data-action="start-run">Climb Again</button>' +
    "</div>";
}

function deckOverlayHtml(ui) {
  const run = ui.run;
  const mode = ui.overlay.mode;
  const title = mode === "upgrade" ? "Choose a card to upgrade" : mode === "remove" ? "Choose a card to remove" : "Your deck — " + run.deck.length + " cards";
  const cards = run.deck.map((c) => cardHtml(c, { pickable: mode === "upgrade" || mode === "remove", small: true })).join("");
  return '<div class="overlay"><div class="overlay-panel"><h3>' + title + '</h3><div class="deck-grid">' + cards + '</div>' +
    '<button class="btn" data-action="close-overlay">Close</button></div></div>';
}

function pileOverlayHtml(ui) {
  const list = ui.overlay.list || [];
  const title = ui.overlay.title || "Cards";
  const cards = list.length ? list.map((c) => cardHtml(c, { small: true })).join("") : '<p class="muted">Empty.</p>';
  return '<div class="overlay"><div class="overlay-panel"><h3>' + esc(title) + '</h3><div class="deck-grid">' + cards + '</div>' +
    '<button class="btn" data-action="close-overlay">Close</button></div></div>';
}

function helpOverlayHtml() {
  return '<div class="overlay"><div class="overlay-panel"><h3>How to play</h3>' +
    "<p><b>Goal:</b> climb 9 floors and defeat the Hollow King on the last one.</p>" +
    "<p><b>Combat:</b> you get 3 Energy each turn. Click a card, then click an enemy to play it on them. Cards that hit all enemies or help you need no target. End your turn to let enemies act — their intent above their head tells you exactly what they will do.</p>" +
    "<p><b>Keywords:</b> Block absorbs damage until your next turn. Burn hurts at the start of a turn. Weak makes attacks 25% weaker. Vulnerable makes the target take 50% more damage. Strength adds damage to every attack. Thorns hurt attackers.</p>" +
    "<p><b>Map:</b> pick the next node. Elites drop relics, campfires heal or upgrade, shops sell cards and relics, treasure holds a relic.</p>" +
    "<p><b>Keys:</b> 1–9 play hand cards, Enter ends the turn, M mutes sound.</p>" +
    '<button class="btn" data-action="close-overlay">Close</button></div></div>';
}

export function renderApp(ui) {
  const run = ui.run;
  let body = "";
  if (!run) {
    body = titleHtml();
    return '<div id="app-root">' + body + "</div>";
  }
  const screen = ui.screen;
  if (screen === "combat" && ui.combat) body = combatHtml(ui);
  else if (screen === "map") body = mapHtml(ui);
  else if (screen === "reward") body = rewardHtml(ui);
  else if (screen === "rest") body = restHtml(ui);
  else if (screen === "shop") body = shopHtml(ui);
  else if (screen === "treasure") body = treasureHtml(ui);
  else if (screen === "victory") body = endHtml(ui, true);
  else if (screen === "defeat") body = endHtml(ui, false);
  else body = mapHtml(ui);
  let overlay = "";
  if (ui.overlay) {
    if (ui.overlay.kind === "deck") overlay = deckOverlayHtml(ui);
    else if (ui.overlay.kind === "pile") overlay = pileOverlayHtml(ui);
    else if (ui.overlay.kind === "help") overlay = helpOverlayHtml();
  }
  return '<div id="app-root">' + topBar(run, screen) + body + overlay + "</div>";
}
