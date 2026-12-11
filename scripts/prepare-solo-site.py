"""Build the browser-only Survivor site from Coffee's player client."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected one match for {old!r}")
    return text.replace(old, new, 1)


def prepare_client(client):
    bundle = client / "build" / "main-B5fPZH1M.js"
    source = bundle.read_text(encoding="utf-8")
    source = (
        'import {bindSoloControls,pickSoloPriority,soloMovement,soloPriority} from "./survivor-solo-controls.mjs";\n'
        "const survivorSolo = true;\n" + source
    )
    # Keep the client on its local guest save path and skip server-only actions.
    replacements = (
        ('async function et(a,e,t,s=!1){', 'async function et(a,e,t,s=!1){if(survivorSolo)throw new Error("Solo mode: online services are unavailable");'),
        ('HB(),at.enabled=!0,', 'at.enabled=!1,'),
        ('Gt=ZK(),ec||$d().then(_V);', 'Gt=ZK();'),
        ('bV(),ec||G4(),', 'bV(),survivorMount(),'),
        ('function Ov(a){if(Mt())return a();', 'function Ov(a){if(survivorSolo||Mt())return a();'),
        ('async function localJoinCity(city,character){', 'async function localJoinCity(city,character){if(survivorSolo)return;'),
        ("function coffeeRefresh(){", "function coffeeRefresh(){if(survivorSolo)return Promise.resolve();"),
        ('e.dev||(Dv=window.setInterval(', 'e.dev||survivorSolo||(Dv=window.setInterval('),
        ('if(this.deterministic){const A=this.moveTicks++*2;', 'if(!n&&!h&&!f&&!this.movePath&&!this.deterministic&&survivorNormalRun(this)){const A=soloMovement(this,survivorUi.preferences.mode);c=A.x,u=A.y}if(this.deterministic){const A=this.moveTicks++*2;'),
        ('Math.min(this.stepAcc+e,Co.STEP*5)', 'Math.min(this.stepAcc+e,Co.STEP*30)'),
        # Simulation speed is independent of encounter difficulty and loot.
        ('function Dr(a){return DT(a)/(hh.includes(Number(a.pace))?Number(a.pace):1)}',
         'function Dr(a){return DT(a)}'),
        ('f=hh.includes(Number(o.pace))?Number(o.pace):1;o.pace=!t&&!m?f:1;const g=t||m?"":',
         'f=survivorUi.preferences.speed;o.pace=t?1:f;const g=t?"":'),
        ('o.pace=Number(B.dataset.speed)||1;for(const z of document.querySelectorAll("#npc-text .diff [data-speed]"))',
         'o.pace=Number(B.dataset.speed)||1;survivorUi.update({speed:o.pace});for(const z of document.querySelectorAll("#npc-text .diff [data-speed]"))'),
        ('{id:"controls",label:"Controles"}],LA=', '{id:"controls",label:"Controles"},{id:"solo",label:"自動選卡"}],LA='),
        ('const a=As("opt-body");if(ki==="sound")',
         'const a=As("opt-body"),solo=ki==="solo";'
         'a.hidden=solo;As("solo-options-pane").hidden=!solo;As("opt-defaults").hidden=solo;'
         'if(solo){survivorRenderSkillOptions();return}if(ki==="sound")'),
        ('function dE(a,e){for(const t of e)', 'function dE(a,e){if(survivorNormalRun(a)){'
         'const preferred=survivorPreferredSkill(a,e,card=>card.id);if(preferred)return preferred;'
         'const skills=e.filter(card=>card.id!=="potion");if(skills.length)e=skills;}for(const t of e)'),
        ('()=>{q.autoPick=!0,rf(),ve("skill-tip");',
         '()=>{if(survivorNormalRun(q))survivorUi.update({autoCards:true});q.autoPick=!0,rf(),ve("skill-tip");'),
        ('e&&W.restore(e),e&&W.serverDrops', 'e&&W.restore(e),survivorApplyBattleOptions(W),e&&W.serverDrops'),
        ('onSkillDeity:T=>{const q=W,j=WE(q.level);', 'onSkillDeity:T=>{const q=W,j=WE(q.level);if(survivorAutoDeity(q,T))return;'),
        ('if(j.autoChest){const B=N(T);', 'if(survivorAutoChest(j,N(T)))return;if(j.autoChest){const B=N(T);'),
        ('W.advance(u.deltaMS/1e3*(tr>0&&W.endless?lW(W):qc))', 'survivorAdvance(W,u.deltaMS/1e3*(tr>0&&W.endless?lW(W):qc))'),
        ('h(),f&&qe(d("Continuará...")', 'h(),survivorSettle(r,i,e||f),f&&qe(d("Continuará...")'),
        ('document.hidden&&Be.autoPause&&(W==null?', 'document.hidden&&Be.autoPause&&(!survivorNormalRun(W)||survivorUi.preferences.mode==="off")&&(W==null?'),
    )
    for old, new in replacements:
        source = replace_once(source, old, new)
    source += "\n" + (ROOT / "scripts" / "survivor-solo-runtime.js").read_text(encoding="utf-8")
    shutil.copyfile(ROOT / "scripts" / "survivor-solo-controls.mjs", bundle.parent / "survivor-solo-controls.mjs")
    # Project pages share an origin. Keep this site's browser saves separate.
    source = source.replace('"ro-survivors.', '"survivor-solo.').replace('"ro-survivors-', '"survivor-solo-')
    bundle.write_text(source, encoding="utf-8")

    shared = client / "build" / "soul_linker-JI7_ZzFw.js"
    source = shared.read_text(encoding="utf-8").replace('"ro-survivors.', '"survivor-solo.').replace('"ro-survivors-', '"survivor-solo-')
    shared.write_text(source, encoding="utf-8")

    entry = client / "index.html"
    html = entry.read_text(encoding="utf-8")
    html = html.replace("<title>Coffee 1.0</title>", "<title>Survivor</title>")
    html = html.replace('<span>Coffee</span> <b>1.0</b>', '<span>Survivor</span>')
    html = html.replace('<span class="sp-tag">BETA</span>', '<span class="sp-tag">單人版</span>')
    html = html.replace("Geffen te espera", "開始遊戲")
    html = re.sub(
        r'<div class="sp-feat">[^\n]+</div>\s*<div class="sp-feat">[^\n]+</div>\s*<div class="sp-feat">[^\n]+</div>',
        '<p class="sp-feat">角色、裝備和進度儲存在目前使用的瀏覽器。</p>',
        html,
        count=1,
    )
    html = html.replace(
        "</head>",
        """<style>
        .sp-tabs, .sp-soon, #pb-register, #lobby-switch, #sp-legal-link {
            display: none !important;
        }
        #minimap:has(#solo-battle-options:not([hidden])) { overflow:visible; }
        #minimap:has(#solo-battle-options:not([hidden])) canvas { border-radius:0 0 8px 8px; }
        #solo-battle-options {
            position:absolute; top:calc(100% + 7px); right:-1px; left:-1px;
            display:grid; gap:4px; padding:5px; pointer-events:auto;
            border:1px solid #8da6d2; border-radius:8px;
            background:#edf3ff; color:#24385e; box-shadow:0 2px 7px #14243f66;
            font:600 12px/1.25 system-ui,sans-serif;
        }
        #solo-battle-options[hidden], #solo-options-pane[hidden], #opt-body[hidden],
        #opt-defaults[hidden], #solo-skill-list[hidden], #solo-skill-reset[hidden] { display:none; }
        #solo-battle-options label {
            display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; gap:4px;
            white-space:nowrap;
        }
        #solo-battle-options select {
            width:100%; min-width:0; height:27px; padding:0 2px;
            border:1px solid #a5b7d8; border-radius:5px; font:inherit;
            background:#fff; color:inherit; cursor:pointer;
        }
        #hud:has(#solo-battle-options:not([hidden])) #speed-btn { display:none; }
        @media (max-width:720px),(max-height:500px) {
            #hud:has(#solo-battle-options:not([hidden])) #timer-box {
                top:calc(var(--col-t) + var(--col-w) + 115px);
            }
        }
        #solo-options-pane { color:var(--ro-text); }
        #solo-skill-title { margin:12px 0 4px; font-size:1em; }
        #solo-skill-help { margin:0 0 8px; }
        #solo-skill-list { margin:0 0 8px; padding-left:26px; max-height:min(36dvh,16rem); overflow:auto; }
        #solo-skill-list li { padding:3px 4px 3px 0; border-bottom:1px solid #b5c7e485; }
        .solo-skill-row { display:grid; grid-template-columns:1fr auto auto; gap:4px; align-items:center; }
        .solo-skill-row button { min-width:30px; min-height:28px; }
        .solo-skill-row button:disabled { opacity:.4; cursor:default; }
        #solo-save-options { display:flex; flex-wrap:wrap; gap:.4rem; align-items:center; margin-top:.5rem; }
        #solo-save-status { font-size:.85rem; }
        </style></head>""",
    )
    html = replace_once(html, '      </div>\n      <div id="skillbar"></div>', """        <div id="solo-battle-options" hidden aria-label="單人戰鬥設定">
          <label>倍速 <select id="solo-speed"><option value="1">1×</option><option value="2">2×</option><option value="3">3×</option></select></label>
          <label>掛機 <select id="solo-movement"><option value="off">關閉</option><option value="still">站樁</option><option value="smart">智慧</option><option value="circle">繞圈</option></select></label>
        </div>
      </div>
      <div id="skillbar"></div>""")
    html = replace_once(html, '<div id="opt-body"></div>', """<div id="opt-body"></div>
          <div id="solo-options-pane" hidden>
            <label class="opt-row opt-check"><b>自動選卡</b><input type="checkbox" id="solo-auto-cards"><span class="opt-switch" aria-hidden="true"></span></label>
            <label class="opt-row opt-check"><b>自動再戰</b><input type="checkbox" id="solo-auto-retry"><span class="opt-switch" aria-hidden="true"></span></label>
            <h3 id="solo-skill-title">技能優先順序</h3>
            <p id="solo-skill-help" role="status"></p>
            <ol id="solo-skill-list" aria-labelledby="solo-skill-title" hidden></ol>
            <button class="ro-btn small" id="solo-skill-reset" type="button" hidden>恢復預設順序</button>
          </div>""")
    html = replace_once(html, '<div id="slot-info" class="info-panel"></div>', """<div id="slot-info" class="info-panel"></div>
          <div id="solo-save-options">
            <button id="solo-export" class="ro-btn" type="button">匯出角色存檔</button>
            <button id="solo-import" class="ro-btn" type="button">匯入角色存檔</button>
            <input id="solo-save-file" type="file" accept=".json,application/json" hidden>
            <span id="solo-save-status" role="status"></span>
          </div>""")
    html = replace_once(html, '<div id="go-stats"></div>', """<div id="go-stats"></div>
          <label id="solo-retry-option" hidden><input id="solo-stop-retry" type="checkbox">自動再戰</label>
          <small id="solo-retry-status" role="status"></small>""")
    entry.write_text(html, encoding="utf-8")

    manifest = client / "app-manifest.json"
    metadata = json.loads(manifest.read_text(encoding="utf-8"))
    metadata.update(name="Survivor", short_name="Survivor", lang="zh-Hant", description="在瀏覽器遊玩的單人倖存者遊戲。")
    manifest.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (client / ".nojekyll").touch()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    output = parser.parse_args().output.resolve()
    if output.exists():
        parser.error("The deployment output directory must not already exist.")
    subprocess.run([sys.executable, str(ROOT / "scripts" / "prepare-client.py")], check=True)
    shutil.copytree(ROOT / "client", output)
    prepare_client(output)


if __name__ == "__main__":
    main()
