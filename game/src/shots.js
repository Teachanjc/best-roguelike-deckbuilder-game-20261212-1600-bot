import { newRun, enterNode, buildShop } from "./run.js";
import { startCombat } from "./combat.js";
import { makeCardInstance } from "./cards.js";

export function applyShot(ui) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot) return false;
  if (shot === "combat") return shotCombat(ui);
  if (shot === "map") return shotMap(ui);
  if (shot === "reward") return shotReward(ui);
  if (shot === "shop") return shotShop(ui);
  return false;
}

function shotCombat(ui) {
  const run = newRun("shot-combat");
  ui.run = run;
  const nodeId = run.map.floors[0][0].id;
  enterNode(run, nodeId);
  const combat = startCombat(run, ["imp", "wisp"], run.rng);
  combat.hand = [
    makeCardInstance("strike", false),
    makeCardInstance("embershot", false),
    makeCardInstance("guard", false),
    makeCardInstance("flamelash", false),
    makeCardInstance("kindle", false),
  ];
  combat.energy = 2;
  combat.block = 5;
  combat.enemies[0].hp -= 6;
  combat.enemies[0].burn = 3;
  combat.log.push("Ember Shot scorches the Cinder Imp for 4 and sets it Burning.");
  combat.log.push("Guard raises 5 Block.");
  ui.combat = combat;
  ui.screen = "combat";
  return true;
}

function shotMap(ui) {
  const run = newRun("shot-map");
  ui.run = run;
  run.currentNode = run.map.floors[0][0].id;
  run.visited.push(run.currentNode);
  run.floor = 1;
  run.hp = 64;
  run.gold = 63;
  run.relics.push("embercharm");
  ui.screen = "map";
  return true;
}

function shotReward(ui) {
  const run = newRun("shot-reward");
  ui.run = run;
  run.hp = 52;
  run.floor = 1;
  run.gold = 78;
  run.relics.push("featherboots");
  run.reward = { gold: 18, cards: ["cleave", "flamelash", "ashveil"], relic: { id: "whetstone" }, nodeType: "combat" };
  ui.screen = "reward";
  return true;
}

function shotShop(ui) {
  const run = newRun("shot-shop");
  ui.run = run;
  run.gold = 128;
  run.floor = 1;
  run.hp = 58;
  run.shop = buildShop(run);
  run.shop.cards = [
    { id: "immolate", price: 58 },
    { id: "stonewall", price: 46 },
    { id: "emberheart", price: 62 },
  ];
  run.shop.relic = { id: "burningidol", price: 130 };
  ui.screen = "shop";
  return true;
}
