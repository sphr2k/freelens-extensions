"""Publish catalog metadata only after checking the public release against the source."""
import hashlib
import json
from pathlib import Path
import sys
import tarfile

source = Path("restart-window")
pkg = json.loads((source / "package.json").read_text())
version = pkg["version"]
archive = Path(sys.argv[1])
filename = f"{pkg['name']}-{version}.tgz"
if archive.name != filename:
    raise ValueError(filename)
with tarfile.open(archive, "r:gz") as tar:
    expected = {"package/" + p.name: p for p in source.iterdir() if p.is_file()}
    for member in tar:
        if not member.isfile() or tar.extractfile(member).read() != expected.pop(member.name).read_bytes():
            raise ValueError(f"Unexpected release content: {member.name}. Bump the package version.")
    if expected:
        raise ValueError(f"Missing files: {expected}")
index = Path("local.json")
data = json.loads(index.read_text())
spec = next(i["spec"] for i in data["items"] if i["spec"]["package"] == pkg["name"])
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
url = f"{pkg['homepage']}/releases/download/restart-window-v{version}/{filename}"
for old in spec["versions"]:
    if old["version"] == version and old["sha256"] != digest:
        raise ValueError("Released checksum changed")
spec.update(summary=pkg["description"], homepage=pkg["homepage"], repository=pkg["homepage"],
            authors=[pkg["author"]], icon="icon.png", license=pkg["license"],
            description="Hides orange restart outlines after a configurable interval (default 24 hours). Set Restart lookback in extension preferences for ready containers. Restart counts and tooltips stay visible. Uses the existing Pods table without additional Kubernetes requests.",
            versions=[dict(version=version, freelens=pkg["engines"]["freelens"], url=url, sha256=digest)])
index.write_text(json.dumps(data, indent=2) + "\n")
print(url, digest)
