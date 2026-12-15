// Read full-matrix Chromium reports or GitHub Actions logs from one build.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function summarize(ids, reports, shards=8) {
  const expected=[...ids].sort();
  const passed=[], failed=[], pending=[], issues=[], missingScreenshots=[], missingShards=[];
  for (const report of reports) {
    if (!Number.isInteger(report.shard) || report.shard<0 || report.shard>=shards || report.shards!==shards)
      throw Error('Unexpected shard '+report.shard);
  }
  for(let index=0;index<shards;index++) {
    const assigned=expected.filter((_,i)=>i%shards===index);
    const matches=reports.filter(r=>r.shard===index);
    if(matches.length>1) throw Error('Duplicate shard '+index);
    const r=matches[0];
    if(!r) {missingShards.push(index);pending.push(...assigned);continue;}
    if(JSON.stringify(assigned)!==JSON.stringify(r.assigned)||r.expectedCount!==expected.length)
      issues.push({shard:index,error:'Catalog or assignment mismatch'});
    const done=r.passed??r.sessions.map(s=>s.id);
    const errors=r.failed??r.failures;
    const screenshots=r.combatScreenshots??r.sessions.filter(s=>s.combatScreenshot).map(s=>s.id);
    const seen=new Set();
    for(const id of [...done,...errors.map(f=>f.id)]) {
      if(!assigned.includes(id)||seen.has(id)) throw Error('Unexpected or duplicate skill '+id);
      seen.add(id);
    }
    passed.push(...done);
    failed.push(...errors);
    pending.push(...assigned.filter(id=>!seen.has(id)));
    missingScreenshots.push(...done.filter(id=>!screenshots.includes(id)));
    for(const [type,items] of Object.entries({page:r.pageErrors??r.errors,asset:r.assetFailures??r.failedAssets,
        capture:r.screenshotFailures??r.captureFailures})) {
      for(const item of items) issues.push({shard:index,type,item});
    }
  }
  return {complete:![failed,pending,issues,missingScreenshots,missingShards].some(a=>a.length),
    expected:expected.length,passed:passed.length,failed,pending,missingShards,missingScreenshots,issues,
    visualQuality:'not-reviewed'};
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const reports=process.argv.slice(2).flatMap(path=>{
    const raw=readFileSync(path,'utf8');
    if(path.endsWith('.json')) return [JSON.parse(raw)];
    return [...raw.matchAll(/SKILL_BATCH_RESULT (\{.*\})/g)].map(m=>JSON.parse(m[1]));
  });
  const {renewal}=JSON.parse(readFileSync(new URL('survivor-job-skills.json',import.meta.url)));
  const ids=Object.keys(renewal).filter(id=>!['tradeBonus','refineBonus','copySelection'].includes(renewal[id].kind));
  const summary=summarize(ids,reports);
  console.log(JSON.stringify(summary,null,2));
  if(!summary.complete) process.exitCode=1;
}
