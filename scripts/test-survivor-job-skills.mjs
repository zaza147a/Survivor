import './native-host.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {
  J as Wt, c as za, d as It, g as we, bF as ao, f2 as VE,
} from '../client/build/soul_linker-JI7_ZzFw.js';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const survivorSkillCatalog = read('./survivor-job-skills.json');
const manifest = read('../client/assets/manifest.json');
const registry = Object.fromEntries(Object.entries(we).map(([id, skill]) => [id, {...skill}]));
const scope = {
  Wt, za, It, we: registry, ao, VE, survivorSkillCatalog,
  re: {icons: new Map(Object.entries(manifest.icons))},
  coffeePlayImpact() {},
};
const abilities = runInNewContext(
  readFileSync(new URL('./survivor-skill-preview.js', import.meta.url), 'utf8')
    + '\n({survivorRegisterSourceSkills, survivorJobPool});',
  scope,
);
abilities.survivorRegisterSourceSkills();

test('all 24 job forms keep their existing skills and expose every source skill without a talent', () => {
  const jobs = Object.entries(survivorSkillCatalog.byJob);
  assert.equal(jobs.length, 24);
  const distinct = new Set();
  for (const [form, ids] of jobs) {
    const job = form === 'dancer' ? 'bard' : form;
    const available = abilities.survivorJobPool(job, form === 'dancer' ? 'f' : 'm');
    for (const id of [...ids, ...VE(job, []).map(skill => skill.id)]) {
      assert.ok(available.includes(id), form + ' missing ' + id);
      assert.ok(registry[id]?.desc(1), form + ' has no skill description for ' + id);
    }
    for (const id of available) distinct.add(id);
  }
  assert.equal(distinct.size, 410);
  const knight = abilities.survivorJobPool('knight', 'm');
  assert.ok(knight.includes('bash') && knight.includes('ro_kn_spearstab'));
  assert.ok(abilities.survivorJobPool('bard', 'f').includes('ro_dc_scream'));
  assert.ok(!abilities.survivorJobPool('bard', 'm').includes('ro_dc_scream'));
});

test('each ported profile executes a cast or changes meaningful player stats', () => {
  const ported = Object.entries(survivorSkillCatalog.ported);
  assert.equal(ported.length, 231);
  for (const [id, data] of ported) {
    const skill = registry[id];
    assert.equal(skill.maxLevel, data.rank);
    assert.ok(scope.re.icons.has(skill.icon), id);
    const stats = {
      hp: 1, maxHp: 500, atk: 50, matk: 50, damageMult: 1, damageReduction: 0,
      speedMult: 1, flee: .05, haste: 0, castHaste: 0, zenyMult: 1, pickupRadius: 120,
    };
    if (skill.passive && !skill.create) {
      const before = {...stats};
      skill.passive(stats, 1, 1);
      assert.notDeepEqual(stats, before, 'passive did not update stats: ' + id);
      continue;
    }

    const hit = [];
    const actions = [];
    const target = {x: 75, y: 0, dead: false};
    const game = {
      stats, hp: 50, zeny: 0, player: {x: 0, y: 0}, buffs: new Map([['slow', 1]]),
      walk: {resolve: (_fromX, _fromY, x, y) => [x, y]},
      weapons: [{timer: 4}],
      priorityEnemies: () => [target],
      enemiesInRadius: () => [target],
      damageEnemy: (_target, damage, effect) => hit.push([damage, effect]),
      addBuff: (...args) => actions.push(args),
      buffValue: () => 0,
      healPlayer: value => { game.hp += value; },
      schedule: (_delay, action) => action(),
    };
    const weapon = skill.create();
    assert.equal(weapon.id, id);
    weapon.mod = () => ({dmg: 0});
    assert.equal(weapon.fire(game, weapon.aim(game)), true, id);
    assert.ok(hit.length || actions.length || game.hp > 50 || game.weapons[0].timer < 4, 'no combat effect: ' + id);
    for (const [damage, effect] of hit) {
      assert.ok(Number.isFinite(damage) && damage >= 0, id);
      assert.equal(effect.src, id);
    }
  }
});
