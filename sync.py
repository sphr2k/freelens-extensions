"""Combine the upstream v1 list with local releases. Only read JSON from upstream."""
import hashlib
import json
from pathlib import Path
import sys

out = Path("marketplace")
local = json.loads(Path("local.json").read_text())
upstream = json.loads(Path(sys.argv[1]).read_text())
for field in ("apiVersion", "kind"):
    if upstream[field] != local[field]:
        raise ValueError(field)

items = upstream["items"]
if not items:
    raise ValueError("Empty upstream list")
for entry in items:
    # Icons resolve relative to the index and are not mirrored here.
    entry["spec"].pop("icon", None)
for entry in local["items"]:
    spec = entry["spec"]
    for v in spec["versions"]:
        archive = out / v["url"].split("/")[-1]
        if hashlib.sha256(archive.read_bytes()).hexdigest() != v["sha256"]:
            raise ValueError(archive)
    if any(i["metadata"]["name"] == entry["metadata"]["name"] or
           i["spec"]["package"] == spec["package"] for i in items):
        raise ValueError("Duplicate extension")
    items.append(entry)
local["items"] = items
(out / "extensions.json").write_text(json.dumps(local, indent=2, ensure_ascii=False) + "\n")
