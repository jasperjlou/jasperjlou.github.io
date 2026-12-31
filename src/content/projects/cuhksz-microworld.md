---
title: CUHKSZ MicroWorld
englishTitle: Walking around the Lower Campus in Godot
category: agent-world
repositoryVisibility: public
visual: pipeline
order: 1
status: Paused at v2.1.12
description: I built a small version of our campus in Godot. I can walk a route myself, then give an agent the same destination and watch where it gets stuck.
summary: I wanted to see where an agent would get stuck on a walk I could make myself. In this model of our Lower Campus, we both have to deal with the same stairs, kerbs and doorways.
githubUrl: https://github.com/jasperjlou/CUHKSZ-MicroWorld
launched: "2026"
lastVerified: 2026-12-31
technicalTitle: Where the carpet meets the stone
statusDetail: |-
  In the library, the stone, carpet and wood floors looked level. The surfaces that actually supported the character didn’t always line up. I adjusted them and checked that the character could cross the thresholds.

  Near the pool, I had to find a way past a column and a staircase. I changed the route and added a gentle slope to the path. I kept the character the same size.
features: []
metrics: []
principles: []
stack:
  - Godot 4.5.1
  - GDScript
  - Windows
evidence:
  - label: Windows build and release notes (v2.1.12)
    url: https://github.com/jasperjlou/CUHKSZ-MicroWorld/releases/tag/v2.1.12
  - label: How I checked the library floor and nearby paths
    url: https://github.com/jasperjlou/CUHKSZ-MicroWorld/blob/v2.1.12/docs/releases/v2.1.12.md
  - label: The early prototype by the lake
    url: https://github.com/jasperjlou/CUHKSZ-MicroWorld/blob/main/docs/PHASE_E_JUNCTION_WORLD.md
---

I started with a fork in the road by the lake and a question I’ve had on the way to class. Should I keep walking or wait for the shuttle?

To try this out, I built part of our campus in Godot. I could give an agent a destination, watch it walk there, then take the same route myself. The agent follows rules I wrote. If it runs into an obstacle, it can look for another way around or tell me it’s stuck.

I paused work in October 2026. You can try the Windows build below. Some paths are still unfinished, and I estimated parts of the layout from photos and campus panoramas.
