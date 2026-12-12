import { cardStats, cardDef } from "./cards.js";
import { rollIntent, spawnEnemy } from "./enemies.js";

export function startCombat(run, enemyIds, rng) {
  const enemies = enemyIds.map((id) => spawnEnemy(id, rng));
  const combat = {
    enemies,
    drawPile: rng.shuffle(run.deck.slice()),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: 0,
    maxEnergy: 3,
    turn: 0,
    block: 0,
    strength: 0,
    thorns: 0,
    weak: 0,
    vulnerable: 0,
    burn: 0,
    log: [],
    floaters: [],
    over: false,
    won: false,
    firstAttackDone: false,
    turnStrength: 0,
    turnBlock: 0,
  };
  for (const e of enemies) {
    if (run.relics.includes("burningidol")) e.burn += 3;
    rollIntent(e, rng);
  }
  if (run.relics.includes("featherboots")) combat.block += 4;
  if (run.relics.includes("thorncrown")) combat.thorns += 2;
  beginPlayerTurn(run, combat, rng);
  return combat;
}

export function beginPlayerTurn(run, combat, rng) {
  combat.turn += 1;
  combat.block = 0;
  combat.energy = combat.maxEnergy + (combat.turn === 1 && run.relics.includes("embercharm") ? 1 : 0);
  combat.strength = combat.turnStrength;
  const drawCount = 5 + (combat.turn === 1 && run.relics.includes("hourglass") ? 1 : 0);
  if (combat.turnBlock) combat.block += combat.turnBlock;
  drawCards(combat, drawCount, rng);
  combat.log.push("Turn " + combat.turn + " — draw " + drawCount + " cards.");
}

export function drawCards(combat, n, rng) {
  for (let i = 0; i < n; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.log.push("Reshuffled the discard pile.");
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function canPlay(combat, card) {
  return cardStats(card).cost <= combat.energy;
}

export function playCard(run, combat, cardUid, targetId, rng) {
  const idx = combat.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return { ok: false, reason: "not in hand" };
  const card = combat.hand[idx];
  const def = cardDef(card);
  const stats = cardStats(card);
  if (stats.cost > combat.energy) return { ok: false, reason: "not enough energy" };
  const target = targetId ? combat.enemies.find((e) => e.uid === targetId) : null;
  const needsTarget = def.target === "enemy";
  if (needsTarget && !target) return { ok: false, reason: "pick a target" };
  combat.energy -= stats.cost;
  combat.hand.splice(idx, 1);
  const events = [];
  if (stats.dmg > 0) {
    const targets = def.target === "all" ? combat.enemies.filter((e) => e.hp > 0) : [target];
    const hits = def.hits || 1;
    for (const t of targets) {
      for (let h = 0; h < hits; h++) {
        let dmg = stats.dmg + combat.strength;
        if (run.relics.includes("whetstone") && !combat.firstAttackDone) dmg += 4;
        if (run.relics.includes("bloodvial") && run.hp <= run.maxHp / 2) dmg += 2;
        if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (t.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
        dealDamageToEnemy(combat, t, dmg, events);
        combat.firstAttackDone = true;
      }
    }
  }
  if (def.burn) {
    const list = def.target === "all" ? combat.enemies.filter((e) => e.hp > 0) : [target];
    for (const t of list) { t.burn += def.burn; events.push({ kind: "burn", enemy: t, amount: def.burn }); }
  }
  if (def.weak) { target.weak += def.weak; events.push({ kind: "weak", enemy: target, amount: def.weak }); }
  if (def.vulnerable) { target.vulnerable += def.vulnerable; events.push({ kind: "vuln", enemy: target, amount: def.vulnerable }); }
  if (stats.block > 0) { combat.block += stats.block; events.push({ kind: "block", amount: stats.block }); }
  if (def.strength) { combat.strength += def.strength; combat.turnStrength = combat.strength; events.push({ kind: "strength", amount: def.strength }); }
  if (def.thorns) { combat.thorns += def.thorns; events.push({ kind: "thorns", amount: def.thorns }); }
  if (def.turnStrength) { combat.turnStrength += def.turnStrength; combat.strength += def.turnStrength; events.push({ kind: "power", text: "Ember Heart stirs." }); }
  if (def.turnBlock) { combat.turnBlock += def.turnBlock; events.push({ kind: "power", text: "Ash Veil gathers." }); }
  if (def.energy) { combat.energy += def.energy; events.push({ kind: "energy", amount: def.energy }); }
  if (def.draw) drawCards(combat, def.draw, rng);
  if (def.heal) {
    run.hp = Math.min(run.maxHp, run.hp + def.heal);
    events.push({ kind: "heal", amount: def.heal });
  }
  if (def.selfHarm) {
    run.hp -= def.selfHarm;
    events.push({ kind: "selfharm", amount: def.selfHarm });
    if (run.hp <= 0) { combat.over = true; combat.won = false; }
  }
  if (def.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  combat.log.push("Played " + def.name + ".");
  checkCombatEnd(run, combat);
  return { ok: true, events };
}

function dealDamageToEnemy(combat, enemy, dmg, events) {
  let remaining = dmg;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, remaining);
    enemy.block -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) {
    enemy.hp -= remaining;
    events.push({ kind: "damage", enemy, amount: remaining });
  } else {
    events.push({ kind: "blocked", enemy, amount: dmg });
  }
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    combat.log.push(enemy.name + " is defeated!");
  }
}

export function enemyTakeHit(combat, enemy, dmg) {
  dealDamageToEnemy(combat, enemy, dmg, []);
  checkCombatEnd(null, combat);
}

export function checkCombatEnd(run, combat) {
  if (combat.over) return;
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    combat.won = true;
    combat.log.push("Victory!");
  }
}

export function endPlayerTurn(run, combat, rng) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.burn > 0) {
      dealDamageToEnemy(combat, enemy, enemy.burn, []);
      combat.log.push(enemy.name + " burns for " + enemy.burn + ".");
      enemy.burn = Math.max(0, enemy.burn - 1);
    }
  }
  checkCombatEnd(run, combat);
  if (combat.over) return;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    enemyAct(run, combat, enemy, rng);
    if (run.hp <= 0) {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
      combat.log.push("You have fallen...");
      return;
    }
  }
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    rollIntent(enemy, rng);
  }
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.vulnerable > 0) combat.vulnerable -= 1;
  if (combat.burn > 0) {
    run.hp -= combat.burn;
    combat.log.push("You burn for " + combat.burn + ".");
    combat.burn = Math.max(0, combat.burn - 1);
    if (run.hp <= 0) {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
      return;
    }
  }
  beginPlayerTurn(run, combat, rng);
}

function enemyAct(run, combat, enemy, rng) {
  const intent = enemy.intent;
  if (!intent) return;
  if (intent.kind === "attack") {
    let dmg = intent.dmg + enemy.strength;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (combat.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    let remaining = dmg;
    if (combat.block > 0) {
      const absorbed = Math.min(combat.block, remaining);
      combat.block -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      run.hp -= remaining;
      combat.log.push(enemy.name + " hits you for " + remaining + ".");
      combat.floaters.push({ kind: "playerDamage", amount: remaining });
    } else {
      combat.log.push(enemy.name + " attacks, but your Block holds.");
    }
    if (combat.thorns > 0 && enemy.hp > 0) {
      dealDamageToEnemy(combat, enemy, combat.thorns, []);
      combat.log.push("Thorns bite " + enemy.name + " for " + combat.thorns + ".");
    }
    if (intent.debuffWeak) {
      combat.weak += intent.debuffWeak;
      combat.log.push(enemy.name + " Weakens you.");
    }
  } else if (intent.kind === "block") {
    enemy.block += intent.block;
    combat.log.push(enemy.name + " raises " + intent.block + " Block.");
  } else if (intent.kind === "buff") {
    if (intent.strength) { enemy.strength += intent.strength; combat.log.push(enemy.name + " gains " + intent.strength + " Strength."); }
    if (intent.thorns) { enemy.thorns += intent.thorns; combat.log.push(enemy.name + " grows Thorns."); }
  } else if (intent.kind === "debuff") {
    if (intent.weak) { combat.weak += intent.weak; combat.log.push(enemy.name + " Weakens you."); }
    if (intent.vulnerable) { combat.vulnerable += intent.vulnerable; combat.log.push(enemy.name + " makes you Vulnerable."); }
    if (intent.burn) { combat.burn += intent.burn; combat.log.push(enemy.name + " sets you Burning."); }
  }
}
