"""Build and verify the complete Renewal skill catalog in one command."""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from survivor_skill_source_audit import compare_skill_source


ROOT = Path(__file__).resolve().parents[1]
SUITES = [
    "scripts/test-survivor-solo-controls.mjs",
    "scripts/test-survivor-renewal.mjs",
    "scripts/test-survivor-job-skills.mjs",
]


def run(command):
    return subprocess.run(command, cwd=ROOT, check=False).returncode


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, required=True, help="JSON report path")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="survivor-acceptance-") as temporary:
        output = Path(temporary) / "site"
        evidence = Path(temporary) / "skills.json"
        regression = run(["node", "--test", *SUITES])
        build = run([sys.executable, "scripts/prepare-solo-site.py", "--output", str(output)])
        runtime = None
        if build == 0:
            runtime = run(["node", "scripts/test-survivor-built-client.mjs", str(output), str(evidence)])
        report = json.loads(evidence.read_text(encoding="utf-8")) if evidence.exists() else {
            "summary": [], "pending": ["建置後的全技能引擎驗收未產出資料"], "skills": [],
        }
    catalog = json.loads((ROOT / "scripts/survivor-job-skills.json").read_text(encoding="utf-8"))["renewal"]
    snapshot = json.loads((ROOT / "scripts/survivor-renewal-skill-db.json").read_text(encoding="utf-8"))
    source_audit = compare_skill_source(catalog, snapshot)
    report["sourceAudit"] = source_audit
    source_ok = source_audit["matchedRanks"] == len(catalog)
    source_line = (
        f"固定版技能 ID／最高等級 {source_audit['matchedRanks']}／{len(catalog)}，"
        f"{source_audit['differenceCount']} 筆靜態差異中，"
        f"{source_audit['adaptedDifferenceCount']} 筆符合既定改動，"
        f"{source_audit['skillsPendingReview']} 項技能的 {source_audit['pendingDifferenceCount']} 筆待核對"
    )
    report["summary"].append(source_line)
    print(source_line, flush=True)
    report["stages"] = {
        "regression": regression, "build": build, "builtClient": runtime,
        "sourceIdentity": 0 if source_ok else 1,
        "sourceReview": 1 if source_audit["pendingDifferenceCount"] else 0,
    }
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if summary_path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with Path(summary_path).open("a", encoding="utf-8") as summary:
            summary.write(f"\n### 固定版來源比對\n- {source_line}\n\n### 執行階段\n")
            for label, result in report["stages"].items():
                status = "未執行" if result is None else "通過" if result == 0 else "失敗"
                summary.write(f"- {label} · {status}\n")
    return int(any(result != 0 for result in report["stages"].values()))


if __name__ == "__main__":
    sys.exit(main())
