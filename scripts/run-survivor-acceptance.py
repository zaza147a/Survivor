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
    "scripts/test-survivor-vault.mjs",
    "scripts/test-survivor-tablets.mjs",
    "scripts/test-survivor-pet-skins.mjs",
    "scripts/test-survivor-pets.mjs",
    "scripts/test-survivor-four-more.mjs",
    "scripts/test-survivor-cloud.mjs",
    "scripts/test-survivor-card-effects.mjs",
    "scripts/test-survivor-capsule.mjs",
    "scripts/test-survivor-tw-gacha.mjs",
    "scripts/test-survivor-browser-summary.mjs",
    "scripts/test-survivor-solo-controls.mjs",
    "scripts/test-survivor-renewal.mjs",
    "scripts/test-survivor-taiwan-renewal.mjs",
    "scripts/test-survivor-renewal-mvp-scheduler.mjs",
    "scripts/test-survivor-job-skills.mjs",
    "scripts/test-survivor-upper.mjs",
    "scripts/test-survivor-upper-damage.mjs",
    "scripts/test-survivor-four.mjs",
]


def run(command):
    return subprocess.run(command, cwd=ROOT, check=False).returncode



# Explicit coverage inventory, not a claim of source or browser equivalence.
# Each entry maps to an existing all-learned-rank regression fixture.
FORMULA_MATRIX = {
    "spell": "firebolt coldbolt lightning thunderstorm jupitel_thunder lord_of_vermilion storm_gust earth_spike heavens_drive ro_mg_fireball",
    "physicalAndNinja": "flaming_petals ro_nj_hyousensou lightning_strike ro_nj_raigekisai ro_nj_hyousyouraku ro_nj_kamaitachi ro_mo_investigate mammonite ro_kn_spearstab arrow_shower spear_boomerang sonic_blow ro_gs_piercingshot",
    "additionalAttack": "ro_gs_dust ro_gs_fullbuster rapid_shower spread_attack tracking bowling_bash shield_boomerang intimidate ro_nj_bakuenryu huuma kunai shuriken frost_nova holy_cross",
    "specialCycle": "meteor_storm grand_cross brandish_spear desperado ro_as_splasher",
    "earlierRankFixtures": "bash double_strafe pierce acid_terror ro_wz_waterball envenom",
    "specialSummonAndCondition": "ro_pr_turnundead ground_drift fire_pillar shield_charge ro_am_spheremine blitz_beat ro_nj_tatamigaeshi warmth_sun ro_sg_moon_warm ro_sg_star_warm",
    "rogueAndNinjaConditions": "back_stab ro_nj_issen ro_nj_zenynage ro_nj_kaensin raid",
    "approvedMonkAndMagnus": "chain_combo combo_finish finger_offensive asura_strike magnus_exorcismus",
    "persistentFirePoison": "demonstration venom_dust",
    "trapAndDelegation": "ro_ht_blastmine claymore_trap ro_ht_landmine ro_ht_freezingtrap fire_wall abracadabra",
    "singleRankFixtures": "venom_knife ro_gs_bullseye ro_gs_fling beast_strafing ro_mo_balkyoung",
    "taekwonAndEs": "tornado_kick heel_drop roundhouse counter_kick ro_tk_jumpkick estin estun esma",
    "remainingOrdinary": "ro_ba_musicalstrike ro_dc_throwarrow napalm holy_light ro_nj_kirikage ro_nj_kasumikiri triple_action arrow_repel phantasmic_arrow charge_attack cart_revolution sand_attack throw_stone soul_strike frost_diver magnum ro_wz_sightrasher grimtooth",
}

def formula_coverage(skills, catalog, regression):
    groups = {skill_id: group for group, ids in FORMULA_MATRIX.items()
              for skill_id in ids.split()}
    rows = []
    for skill in skills:
        if skill.get("route") != "attack":
            continue
        skill_id = skill["id"]
        group = groups.get(skill_id)
        rows.append({
            "id": skill_id, "name": skill.get("name", skill_id),
            "maxRank": catalog[skill_id]["rank"],
            "matrixGroup": group,
            "matrixStatus": ("suite-passed" if regression == 0 else "suite-not-passed") if group else "not-mapped",
            "sourceFormulaReview": "not-established-by-this-report",
            "browserVerification": "pending",
        })
    rows.sort(key=lambda row: row["id"])
    mapped = sum(row["matrixGroup"] is not None for row in rows)
    return {
        "attackCount": len(rows), "mappedCount": mapped,
        "unmappedCount": len(rows) - mapped,
        "unmappedIds": [row["id"] for row in rows if not row["matrixGroup"]],
        "inventoryIdsOutsideAttackReport": sorted(set(groups) - {row["id"] for row in rows}),
        "sharedHelperCoverage": {"hunterMineDamage": "all-five-ranks; not individual trap acceptance"},
        "skills": rows,
        "limitations": "Explicit fixture inventory; unmapped does not mean untested. Suite pass is not per-case evidence or a fresh pinned-source audit.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, required=True, help="JSON report path")
    parser.add_argument("--scope", choices=["core", "full"], default="full")
    parser.add_argument("--ragx-items", type=Path, help="Verify a fresh RAGX conversion instead of bundled equipment")
    args = parser.parse_args()
    os.environ["SURVIVOR_BUILT_SCOPE"] = args.scope
    with tempfile.TemporaryDirectory(prefix="survivor-acceptance-") as temporary:
        output = Path(temporary) / "site"
        evidence = Path(temporary) / "skills.json"
        regression = run(["node", "--test", *SUITES])
        build_args = [sys.executable, "scripts/prepare-solo-site.py", "--output", str(output)]
        if args.ragx_items:
            build_args.extend(["--ragx-items", str(args.ragx_items.resolve())])
        build = run(build_args)
        # Compare with the current published branch in an isolated CI checkout.
        if (build == 0 and os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch"
                and os.environ.get("GITHUB_REF_NAME") == "feature/tw-gacha-gear"):
            old = Path(temporary) / "published"
            src = Path(temporary) / "source"
            src.mkdir()
            ref = subprocess.check_output(["git", "rev-parse", "origin/Survivor"], cwd=ROOT, text=True).strip()
            print("Checking save upgrade from", ref, flush=True)
            with subprocess.Popen(["git", "archive", ref, "client", "scripts", "admin", "reference", "assets"],
                                  cwd=ROOT, stdout=subprocess.PIPE) as archive:
                subprocess.run(["tar", "-x", "-C", str(src)], stdin=archive.stdout, check=True)
                if archive.wait():
                    raise RuntimeError("Could not archive the published version")
            subprocess.run([sys.executable, "scripts/prepare-solo-site.py", "--output", str(old)], cwd=src, check=True)
            if run(["node", "scripts/test-survivor-upgrade.mjs", str(old), str(output)]):
                regression = 1
        runtime = None
        if build == 0:
            if subprocess.run(["node", "scripts/test-survivor-built-client.mjs", str(output), str(evidence)], cwd=ROOT, env={**os.environ,"SURVIVOR_MVP_AUDIT":str(evidence.with_name("mvp-audit.json"))}).returncode:
                regression = 1
            runtime = run(["node", "scripts/test-survivor-built-client.mjs", str(output), str(evidence)])
        report = json.loads(evidence.read_text(encoding="utf-8")) if evidence.exists() else {
            "summary": [], "pending": ["建置後的全技能引擎驗收未產出資料"], "skills": [],
        }
    catalog = json.loads((ROOT / "scripts/survivor-job-skills.json").read_text(encoding="utf-8"))["renewal"]
    snapshot = json.loads((ROOT / "scripts/survivor-renewal-skill-db.json").read_text(encoding="utf-8"))
    source_audit = compare_skill_source(catalog, snapshot)
    report["sourceAudit"] = source_audit
    if args.scope == "core":
        report["scope"] = "core"
        report["stages"] = {"regression": regression, "build": build, "builtClientCore": runtime,
                            "sourceIdentity": 0 if source_audit["matchedRanks"] == len(catalog) else 1,
                            "sourceReview": 1 if source_audit["pendingDifferenceCount"] else 0}
        report["skippedStages"] = ["fullSkillEngine", "fullExpeditionEngine"]
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return int(any(result != 0 for result in report["stages"].values()))
    coverage = formula_coverage(report["skills"], catalog, regression)
    report["formulaCoverage"] = coverage
    conditional_passives = {
        skill["id"]: skill["passiveEffect"]
        for skill in report["skills"] if skill.get("passiveEffect")
    }
    report["conditionalPassiveCoverage"] = {
        "status": "passed" if runtime == 0 else "built-client-not-passed",
        "fixtures": conditional_passives,
        "limitation": "Built-client combat and prerequisite checks. Browser playback is tracked separately.",
    }
    formula_line = (f"攻擊公式全等級矩陣已登錄 {coverage['mappedCount']}／{coverage['attackCount']} 招，"
                    f"未登錄 {coverage['unmappedCount']} 招（不代表完全未測）")
    report["summary"].append(formula_line)
    print(formula_line, flush=True)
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
            summary.write(f"- {formula_line}\n")
            if coverage["unmappedIds"]:
                summary.write("\n### 未登錄全等級公式矩陣\n" + ", ".join(coverage["unmappedIds"]) + "\n")
            for label, result in report["stages"].items():
                status = "未執行" if result is None else "通過" if result == 0 else "失敗"
                summary.write(f"- {label} · {status}\n")
    return int(any(result != 0 for result in report["stages"].values()))


if __name__ == "__main__":
    sys.exit(main())
