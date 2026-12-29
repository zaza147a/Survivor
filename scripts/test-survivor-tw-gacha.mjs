import test from 'node:test';
import assert from 'node:assert/strict';
import {baseGear, futureLtIds, selectedPairs} from './survivor-tw-gacha.mjs';

const items = new Map(baseGear.map(item => [item.id, item]));
test('base selection has unique IDs and no upgraded gear', () => {
  assert.equal(items.size, 70);
  assert.equal(items.size, baseGear.length);
  for (const item of baseGear) {
    assert.doesNotMatch(item.name, /LT|增強型/);
    assert.ok(item.jobs && item.slot && (item.id === 2202 ? item.level === null : item.level > 0));
    assert.ok([0, 1].includes(item.sockets));
    assert.ok(Number.isInteger(item.defense));
  }
});
test('LT references cannot draw as ordinary items', () => {
  assert.equal(new Set(Object.values(futureLtIds)).size, 45);
  for (const [id, target] of Object.entries(futureLtIds)) {
    assert.ok(items.has(Number(id)));
    assert.ok(!items.has(target));
  }
  assert.equal(futureLtIds[410235], 410339);
  assert.equal(futureLtIds[460030], 460066);
  assert.equal(futureLtIds[480269], 480650);
});
test('specific variants and equipment restrictions', () => {
  assert.equal(items.get(19181).sockets, 1);
  assert.equal(items.get(410254).slot, '頭中');
  assert.equal(items.get(22222).jobs, '3轉服事系列');
  assert.equal(items.get(470290).level, 230);
  assert.equal(items.get(470291).armorLevel, 2);
  assert.equal(items.get(490097).slot, '飾品(左)');
});

test('selected glasses, magic pairs and slot restrictions', () => {
  for (const pair of selectedPairs) assert.ok(pair.every(id => items.has(id)));
  assert.equal(items.get(2202).sockets, 1);
  assert.deepEqual(selectedPairs.filter(([a]) => a === 28502), [[28502, 2202]]);
  assert.equal(selectedPairs.filter(pair => pair.every(id => [32243, 19393, 420087].includes(id))).length, 3);
  assert.equal(items.get(491101).slot, '飾品(右)');
  for (const id of [400710, 400401]) assert.equal(items.get(id).slot, '頭上');
  for (const id of [490804, 490669]) assert.equal(items.get(id).level, 200);
});
