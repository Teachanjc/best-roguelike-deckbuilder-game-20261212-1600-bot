import { renderApp } from "./render.js";
import { newRun, enterNode, combatRewards, applyCombatWin, takeRewardCard, takeTreasure, restHeal, upgradeCard, buyShopCard, buyShopRelic, buyCardRemoval, removeCard, leaveShop } from "./run.js";
import { startCombat, playCard, endPlayerTurn, canPlay } from "./combat.js";
import { cardDef, cardStats } from "./cards.js";
import { applyShot } from "./shots.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { nodeById } from "./mapgen.js";

const app = document.getElementById("app");

const ui = {
  run: null,
  screen: "title",
  combat: null,
  selectedUid: null,
  overlay: null,
  floaters: [],
  nodeType: null,
};

function render() {
  app.innerHTML = renderApp(ui);
  const muteBtn = app.querySelector('[data-action="toggle-mute"]');
  if (muteBtn) muteBtn.textContent = isMuted() ? "🔇" : "🔊";
}

function clearFloatersSoon() {
  setTimeout(() => {
    ui.floaters = [];
    render();
  }, 950);
}

function pushFloaters(events) {
  for (const ev of events || []) {
    if (ev.kind === "damage") ui.floaters.push({ enemyUid: ev.enemy.uid, kind: "damage", text: "-" + ev.amount });
    if (ev.kind === "blocked") ui.floaters.push({ enemyUid: ev.enemy.uid, kind: "blocked", text: "Blocked" });
    if (ev.kind === "burn") ui.floaters.push({ enemyUid: ev.enemy.uid, kind: "burn", text: "🔥" + ev.amount });
    if (ev.kind === "heal") ui.floaters.push({ enemyUid: "player", kind: "heal", text: "+" + ev.amount });
    if (ev.kind === "selfharm") ui.floaters.push({ enemyUid: "player", kind: "playerDamage", text: "-" + ev.amount });
  }
  if (ui.floaters.length) clearFloatersSoon();
}

function afterCombatAction() {
  const c = ui.combat;
  if (!c) return;
  if (c.over) {
    if (c.won) {
      sfx.win();
      const nodeType = ui.nodeType || "combat";
      if (nodeType === "boss") ui.run.victory = true;
      const rewards = combatRewards(ui.run, nodeType);
      applyCombatWin(ui.run, rewards);
      ui.combat = null;
      ui.selectedUid = null;
      ui.screen = "reward";
      sfx.coin();
    } else {
      sfx.lose();
      ui.run.defeat = true;
      ui.combat = null;
      ui.screen = "defeat";
    }
    render();
  }
}

function tryPlayCard(cardUid) {
  const c = ui.combat;
  if (!c || c.over) return;
  const card = c.hand.find((x) => x.uid === cardUid);
  if (!card) return;
  if (!canPlay(c, card)) {
    ui.selectedUid = null;
    render();
    return;
  }
  const def = cardDef(card);
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (def.target === "enemy" && alive.length > 1 && ui.selectedUid !== cardUid) {
    ui.selectedUid = cardUid;
    sfx.click();
    render();
    return;
  }
  const target = def.target === "enemy" ? (alive.length === 1 ? alive[0] : c.enemies.find((e) => e.uid === ui.selectedUidTarget)) : null;
  const targetUid = target ? target.uid : null;
  const res = playCard(ui.run, c, cardUid, targetUid, ui.run.rng);
  ui.selectedUid = null;
  ui.selectedUidTarget = null;
  if (res.ok) {
    ui.run.cardsPlayed += 1;
    for (const ev of res.events || []) {
      if (ev.kind === "damage") ui.run.damageDealt += ev.amount;
    }
    pushFloaters(res.events);
    if (cardStats(card).dmg) sfx.hit();
    else sfx.play();
  }
  afterCombatAction();
  render();
}

function doEndTurn() {
  const c = ui.combat;
  if (!c || c.over) return;
  ui.selectedUid = null;
  ui.run.turnsPlayed += 1;
  endPlayerTurn(ui.run, c, ui.run.rng);
  for (const f of c.floaters || []) {
    ui.floaters.push({ enemyUid: "player", kind: "playerDamage", text: "-" + f.amount });
  }
  c.floaters = [];
  if (ui.floaters.length) clearFloatersSoon();
  sfx.draw();
  afterCombatAction();
  render();
}

function startNewRun() {
  ui.run = newRun("ember-" + Date.now().toString(36));
  ui.combat = null;
  ui.selectedUid = null;
  ui.overlay = null;
  ui.floaters = [];
  ui.screen = "map";
  sfx.play();
  render();
}

function onEnterNode(nodeId) {
  const run = ui.run;
  const node = nodeById(run.map, nodeId);
  if (!node) return;
  const res = enterNode(run, nodeId);
  ui.nodeType = node.type;
  if (res.combat) {
    ui.combat = startCombat(run, res.combat, run.rng);
    ui.screen = "combat";
  } else {
    ui.screen = run.screen;
  }
  sfx.click();
  render();
}

app.addEventListener("click", (ev) => {
  const enemyEl = ev.target.closest("[data-enemy-uid]");
  if (enemyEl && ui.screen === "combat" && ui.selectedUid) {
    const uid = enemyEl.getAttribute("data-enemy-uid");
    ui.selectedUidTarget = uid;
    const cardUid = ui.selectedUid;
    ui.selectedUid = cardUid;
    const card = ui.combat.hand.find((x) => x.uid === cardUid);
    if (card) {
      const res = playCard(ui.run, ui.combat, cardUid, uid, ui.run.rng);
      ui.selectedUid = null;
      ui.selectedUidTarget = null;
      if (res.ok) {
        ui.run.cardsPlayed += 1;
        for (const e of res.events || []) if (e.kind === "damage") ui.run.damageDealt += e.amount;
        pushFloaters(res.events);
        sfx.hit();
      }
      afterCombatAction();
      render();
    }
    return;
  }
  const cardEl = ev.target.closest("[data-card-uid]");
  const actionEl = ev.target.closest("[data-action]");
  if (cardEl && ui.screen === "combat" && !actionEl) {
    tryPlayCard(cardEl.getAttribute("data-card-uid"));
    return;
  }
  if (cardEl && ui.screen === "reward" && !actionEl) {
    takeRewardCard(ui.run, cardEl.getAttribute("data-card-id"));
    ui.screen = ui.run.screen;
    sfx.coin();
    render();
    return;
  }
  if (cardEl && ui.screen === "shop" && !actionEl) {
    const idx = ui.run.shop.cards.findIndex((it, i) => ("shop-" + it.id + "-" + i) === cardEl.getAttribute("data-card-uid"));
    if (idx >= 0 && buyShopCard(ui.run, idx)) sfx.coin();
    render();
    return;
  }
  if (cardEl && ui.overlay && (ui.overlay.mode === "upgrade" || ui.overlay.mode === "remove")) {
    const uid = cardEl.getAttribute("data-card-uid");
    if (ui.overlay.mode === "upgrade" && upgradeCard(ui.run, uid)) sfx.heal();
    if (ui.overlay.mode === "remove" && removeCard(ui.run, uid)) sfx.coin();
    ui.overlay = null;
    ui.screen = ui.run.screen;
    render();
    return;
  }
  if (!actionEl) return;
  const action = actionEl.getAttribute("data-action");
  if (action === "start-run") startNewRun();
  else if (action === "quit-run") { ui.run = null; ui.combat = null; ui.screen = "title"; render(); }
  else if (action === "toggle-mute") { setMuted(!isMuted()); render(); }
  else if (action === "show-help") { ui.overlay = { kind: "help" }; render(); }
  else if (action === "close-overlay") { ui.overlay = null; render(); }
  else if (action === "view-deck") { ui.overlay = { kind: "deck", mode: "view" }; render(); }
  else if (action === "view-draw") { ui.overlay = { kind: "pile", title: "Draw pile", list: ui.combat.drawPile }; render(); }
  else if (action === "view-discard") { ui.overlay = { kind: "pile", title: "Discard pile", list: ui.combat.discardPile }; render(); }
  else if (action === "view-exhaust") { ui.overlay = { kind: "pile", title: "Exhaust pile", list: ui.combat.exhaustPile }; render(); }
  else if (action === "end-turn") doEndTurn();
  else if (action === "enter-node") onEnterNode(actionEl.getAttribute("data-node"));
  else if (action === "skip-reward") { takeRewardCard(ui.run, null); ui.screen = ui.run.screen; render(); }
  else if (action === "rest-heal") { restHeal(ui.run); ui.screen = ui.run.screen; sfx.heal(); render(); }
  else if (action === "rest-upgrade") { ui.overlay = { kind: "deck", mode: "upgrade" }; render(); }
  else if (action === "buy-relic") { if (buyShopRelic(ui.run)) sfx.coin(); render(); }
  else if (action === "buy-removal") { if (buyCardRemoval(ui.run)) { ui.overlay = { kind: "deck", mode: "remove" }; } render(); }
  else if (action === "leave-shop") { leaveShop(ui.run); ui.screen = ui.run.screen; render(); }
  else if (action === "take-treasure") { takeTreasure(ui.run); ui.screen = ui.run.screen; sfx.coin(); render(); }
});

document.addEventListener("keydown", (ev) => {
  if (!ui.run) return;
  if (ev.key === "m" || ev.key === "M") { setMuted(!isMuted()); render(); return; }
  if (ui.screen !== "combat" || !ui.combat) return;
  if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); doEndTurn(); return; }
  const n = parseInt(ev.key, 10);
  if (n >= 1 && n <= 9) {
    const card = ui.combat.hand[n - 1];
    if (card) tryPlayCard(card.uid);
  }
});

if (!applyShot(ui)) {
  ui.screen = "title";
}
render();
