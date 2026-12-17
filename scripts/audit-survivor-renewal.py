"""Compare SURVIVOR_AUDIT_ROWS from test-survivor-built-client with rAthena db/re."""
import json
import sys
from pathlib import Path

import yaml


def database(name, key):
    path = Path(sys.argv[2]) / (name + "_db.yml")
    with path.open(encoding="utf-8") as source:
        db = yaml.load(source, Loader=getattr(yaml, "CSafeLoader", yaml.SafeLoader))
    return {row[key]: row for row in db["Body"]}


runtime = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
reference = json.loads(Path(__file__).with_name("survivor-upper-reference.json").read_text(encoding="utf-8"))
skills = database("skill", "Name")
monsters = database("mob", "Id")
# Pressure splits one total. Prominence Kick adds a separate fire strike.
exceptions = {"PA_PRESSURE": (3, -3), "SJ_PROMINENCEKICK": (1, 2)}
differences = []
overrides = []
for row in runtime["skills"]:
    key = row["key"]
    actual = row["hits"]
    expected = skills[key].get("HitCount", 1)
    if isinstance(expected, list):
        expected = [item["Count"] for item in expected][:row["rank"]]
    if actual == expected or isinstance(actual, list) and all(n == expected for n in actual):
        continue
    if (row["tier"] == "upper" and key in reference and actual == reference[key][0]
            or exceptions.get(key) == (expected, actual)):
        overrides.append(key)
    else:
        differences.append((key, expected, actual))

for row in runtime["monsters"]:
    source = monsters[row["Id"]]
    for key in ("AttackRange", "AttackDelay", "Ai"):
        if row.get(key, 0) != source.get(key, 0):
            differences.append((row["id"], key, source.get(key), row.get(key)))

print(len(runtime["skills"]), "skill definitions,", len(runtime["monsters"]), "monsters")
print("Documented differences", len(overrides), *overrides)
if differences or not runtime["skills"] or not runtime["monsters"]:
    raise SystemExit(f"Incomplete or inconsistent data: {differences}")
