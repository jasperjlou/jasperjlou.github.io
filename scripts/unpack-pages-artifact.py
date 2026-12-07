"""Validate and stage a Pages artifact from a prior accepted production run."""
import sys
import tarfile
from pathlib import Path, PurePosixPath

archive_path, destination = map(Path, sys.argv[1:])
if destination.exists():
    raise SystemExit("Restore destination already exists")
required = {"index.html", "admin/index.html", "robots.txt", "rss.xml", "sitemap-index.xml"}
with tarfile.open(archive_path) as archive:
    files = set()
    entries = set()
    for member in archive.getmembers():
        name = PurePosixPath(member.name)
        if name.is_absolute() or ".." in name.parts or "\\" in member.name:
            raise SystemExit(f"Invalid artifact path: {member.name!r}")
        if name in entries or not (member.isdir() or member.isfile()):
            raise SystemExit(f"Unexpected artifact member: {member.name!r}")
        entries.add(name)
        if member.isfile():
            files.add(name.as_posix())
    if missing := required - files:
        raise SystemExit(f"Missing Pages files: {sorted(missing)}")
    destination.mkdir()
    archive.extractall(destination, filter="data")
print(f"Staged {len(files)} files from the previous Pages artifact")
