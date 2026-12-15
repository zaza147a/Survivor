import assert from 'node:assert/strict';
import {test} from 'node:test';
import {summarize} from './summarize-survivor-browser.mjs';

const skills=['a','b','c'];
const reports=()=>[
  {shard:0,shards:2,expectedCount:3,assigned:['a','c'],passed:['a','c'],failed:[],
    combatScreenshots:['a','c'],pageErrors:[],assetFailures:[],screenshotFailures:[]},
  {shard:1,shards:2,expectedCount:3,assigned:['b'],sessions:[{id:'b',combatScreenshot:'b.png'}],
    failures:[],errors:[],failedAssets:[],captureFailures:[]},
];

test('complete reports and log summaries cover the same catalog',()=>{
  const result=summarize(skills,reports(),2);
  assert.equal(result.complete,true);
  assert.equal(result.passed,3);
  assert.equal(result.visualQuality,'not-reviewed');
});

test('missing shards and interrupted tests stay pending separately from failures',()=>{
  const [first]=reports();
  first.passed=[];
  first.failed=[{id:'a',phase:'combat'}];
  const result=summarize(skills,[first],2);
  assert.equal(result.complete,false);
  assert.deepEqual(result.failed,first.failed);
  assert.deepEqual(result.pending.sort(),['b','c']);
  assert.deepEqual(result.missingShards,[1]);
});

test('page errors, missing screenshots and duplicate results cannot pass',()=>{
  const rows=reports();
  rows[0].pageErrors.push({message:'test error'});
  rows[1].sessions[0].combatScreenshot=null;
  const result=summarize(skills,rows,2);
  assert.equal(result.complete,false);
  assert.deepEqual(result.missingScreenshots,['b']);
  assert.equal(result.issues.length,1);
  assert.throws(()=>summarize(skills,[...rows,rows[0]],2),/Duplicate shard/);
  rows[0].passed.push('a');
  assert.throws(()=>summarize(skills,rows,2),/duplicate skill/);
});
