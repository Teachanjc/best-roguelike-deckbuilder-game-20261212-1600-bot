import { makeRng, hashSeed } from "./rng.js";
import { startingDeck, randomRewardCards, makeCardInstance } from "./cards.js";
import { generateMap } from "./mapgen.js";
import { randomRelic } from "./relics.js";
import { pickEncounter } from "./enemies.js";

export function newRun(seedText) {
  const seed = hashSeed(seedText || ("ember-" + Date.now()));
  const rng = makeRng(seed);
  const run = {
    seed,
    seedText: seedText || "",
    rng,
    hp: 70,
    maxHp: 70,
    gold: 45,
    deck: startingDeck(),
    relics: [],
    floor: 0,
    map: generateMap(rng),
    currentNode: null,
    visited: [],
    screen: "map",
    combat: null,
    reward: null,
    shop: null,
    restChoice: null,
    treasureRelic: null,
    kills: 0,
    turnsPlayed: 0,
    cardsPlayed: 0,
    damageDealt: 0,
    victory: false,
    defeat: false,
    log: ["The climb begins. Nine floors stand between you and the Hollow King."],
  };
  return run;
}

export function enterNode(run, nodeId) {
  const node = run.map.floors.flat().find((n) => n.id === nodeId);
  if (!node) return false;
  run.currentNode = nodeId;
  run.visited.push(nodeId);
  run.floor = node.floor + 1;
  if (node.type === "combat" || node.type === "elite" || node.type === "boss") {
    const ids = pickEncounter(run.rng, node.floor, node.type);
    run.screen = "combat";
    return { combat: ids };
  }
  if (node.type === "rest") {
    run.screen = "rest";
    return {};
  }
  if (node.type === "shop") {
    run.shop = buildShop(run);
    run.screen = "shop";
    return {};
  }
  if (node.type === "treasure") {
    run.treasureRelic = randomRelic(run.rng, run.relics);
    run.screen = "treasure";
    return {};
  }
  return {};
}

export function buildShop(run) {
  const rng = run.rng;
  const cards = randomRewardCards(rng, run.deck, 3).map((id) => ({
    id, price: rng.int(38, 62),
  }));
  const relic = randomRelic(rng, run.relics);
  return {
    cards,
    relic: relic ? { id: relic.id, price: relic.price } : null,
    removalPrice: 55,
    removalBought: false,
  };
}

export function combatRewards(run, nodeType) {
  const rng = run.rng;
  const gold = nodeType === "boss" ? rng.int(40, 60) : nodeType === "elite" ? rng.int(25, 40) : rng.int(12, 24);
  const cardCount = run.relics.includes("compass") ? 4 : 3;
  const cards = randomRewardCards(rng, run.deck, cardCount);
  let relic = null;
  if (nodeType === "elite" || nodeType === "boss") relic = randomRelic(rng, run.relics);
  return { gold, cards, relic, nodeType };
}

export function applyCombatWin(run, rewards) {
  run.gold += rewards.gold;
  if (run.relics.includes("luckycoin")) run.gold += 12;
  if (run.relics.includes("ironflask")) run.hp = Math.min(run.maxHp, run.hp + 6);
  run.kills += 1;
  run.reward = rewards;
  run.screen = "reward";
}

export function takeRewardCard(run, cardId) {
  if (!run.reward) return;
  if (cardId) run.deck.push(makeCardInstance(cardId, false));
  if (run.reward.relic) {
    run.relics.push(run.reward.relic.id);
    applyRelicPickup(run, run.reward.relic.id);
  }
  run.reward = null;
  if (run.victory) { run.screen = "victory"; return; }
  run.screen = "map";
}

export function applyRelicPickup(run, relicId) {
  if (relicId === "stoneheart") {
    run.maxHp += 8;
    run.hp = Math.min(run.maxHp, run.hp + 8);
  }
  if (relicId === "goldenlantern") run.gold += 60;
}

export function takeTreasure(run) {
  if (run.treasureRelic) {
    run.relics.push(run.treasureRelic.id);
    applyRelicPickup(run, run.treasureRelic.id);
  } else {
    run.gold += 40;
  }
  run.treasureRelic = null;
  run.screen = "map";
}

export function restHeal(run) {
  run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
  run.screen = "map";
}

export function upgradeCard(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.screen = "map";
  return true;
}

export function buyShopCard(run, index) {
  const item = run.shop.cards[index];
  if (!item || run.gold < item.price) return false;
  run.gold -= item.price;
  run.deck.push(makeCardInstance(item.id, false));
  run.shop.cards.splice(index, 1);
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop.relic;
  if (!item || run.gold < item.price) return false;
  run.gold -= item.price;
  run.relics.push(item.id);
  applyRelicPickup(run, item.id);
  run.shop.relic = null;
  return true;
}

export function buyCardRemoval(run) {
  if (run.shop.removalBought || run.gold < run.shop.removalPrice || run.deck.length <= 1) return null;
  run.gold -= run.shop.removalPrice;
  run.shop.removalBought = true;
  return true;
}

export function removeCard(run, uid) {
  const idx = run.deck.findIndex((c) => c.uid === uid);
  if (idx < 0) return false;
  run.deck.splice(idx, 1);
  return true;
}

export function leaveShop(run) {
  run.shop = null;
  run.screen = "map";
}
