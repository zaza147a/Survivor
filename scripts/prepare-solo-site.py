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
    source = "const survivorSolo = true;\n" + source
    # Keep the client on its local guest save path and skip server-only actions.
    replacements = (
        ('async function et(a,e,t,s=!1){', 'async function et(a,e,t,s=!1){if(survivorSolo)throw new Error("Solo mode: online services are unavailable");'),
        ('HB(),at.enabled=!0,', 'at.enabled=!1,'),
        ('Gt=ZK(),ec||$d().then(_V);', 'Gt=ZK();'),
        ('bV(),ec||G4(),', 'bV(),'),
        ('function Ov(a){if(Mt())return a();', 'function Ov(a){if(survivorSolo||Mt())return a();'),
        ('async function localJoinCity(city,character){', 'async function localJoinCity(city,character){if(survivorSolo)return;'),
        ("function coffeeRefresh(){", "function coffeeRefresh(){if(survivorSolo)return Promise.resolve();"),
        ('e.dev||(Dv=window.setInterval(', 'e.dev||survivorSolo||(Dv=window.setInterval('),
    )
    for old, new in replacements:
        source = replace_once(source, old, new)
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
        </style></head>""",
    )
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
