---
title: AI Sync and Scheduled Tasks
englishTitle: Picking up a project on another computer
category: ai-tools
repositoryVisibility: private
visual: pipeline
order: 4
status: Private repository · Checks run on GitHub Actions
technicalTitle: What I take with me
statusDetail: I keep a folder for each client and a separate one for files they can both use. When I switch computers, I can see which files differ before I decide what to restore.
description: I wrote Python scripts to carry project instructions, AI tool settings and translation glossaries between computers. GitHub Actions checks the files I commit.
summary: Git gives me my code back on a new computer. What about the instructions, skills and translation glossary I used last time? I wrote a few scripts to bring them along.
launched: "Since 2026"
lastVerified: 2026-09-29
metrics:
  - value: "22"
    label: Plugin IDs
    note: In the September 2026 inventory.
  - value: "47"
    label: Shared skills
    note: In the same inventory.
  - value: "615"
    label: Translation terms
    note: Taken from six game glossaries.
  - value: "0"
    label: Differences between copies of shared skills
    note: For the versions I compared that month.
pipeline:
  - title: Choose the files
    detail: I pick the instructions, skills, project notes and glossaries I need.
  - title: Export
    detail: The script normalizes paths, calculates checksums and excludes credentials.
  - title: Commit
    detail: I keep shared files separate from the settings for Codex and Antigravity.
  - title: Run checks
    detail: GitHub Actions checks the files and updates the inventory in separate jobs.
  - title: Restore
    detail: I review the differences on the second computer and choose which changes to apply.
features:
  - index: "01"
    title: Settings and backups
    description: A backup for one editor stays with that editor. Reusable files go in the shared folder.
  - index: "02"
    title: The inventory
    description: I can look up file counts, checksums, skills, plugins, terms, project notes and scheduled jobs in one place.
  - index: "03"
    title: Conflicts
    description: The script skips identical copies and lists files that have changed on both computers.
  - index: "04"
    title: Scheduled jobs
    description: Checking files, updating the inventory and keeping a Hugging Face service available each require different permissions. I run them separately.
  - index: "05"
    title: Offline changes
    description: The checks can run while my laptop is off. Anything I saved locally after the last export has to wait until I turn it back on.
engineering:
  - title: Choosing files
    detail: I leave browser profiles, sign-in sessions, tokens, local databases, model caches and logs on the original computer.
  - title: Sharing settings
    detail: A client can reuse my glossary as is. It needs its own instructions for where to put that file.
  - title: Comparing copies
    detail: I account for differences in line endings and paths before comparing checksums.
  - title: Tracking the last export
    detail: GitHub Actions sees the last commit. I have to export again to include more recent edits.
principles:
  - The repository contains my own work and recovery files, so I keep it private.
  - I sign in to each service separately on each device.
  - I review conflicts before restoring files.
  - I store shared files, client settings and archives separately.
stack:
  - Python
  - Git
  - SHA-256
  - GitHub Actions
  - Windows Task Scheduler
  - JSON / Markdown contracts
evidence: []
---

The first thing I do on another computer is clone the project. That gets me the code, but I still have to find the instructions I gave my tools, the skills I installed and the glossary I just updated.

I wrote AI Sync to put the files I need in a private Git repository. On the other computer I can check what’s different and decide which copies to keep.
