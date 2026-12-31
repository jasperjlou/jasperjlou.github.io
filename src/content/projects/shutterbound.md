---
title: Shutterbound (港中深 GTA)
englishTitle: CUHKSZ GTA · Campus simulation and photography game
category: games
repositoryVisibility: private
visual: campus
order: 0
launched: "2026"
lastVerified: 2027-01-01
status: In development · Private repository
description: I led the work on algorithms and interactions for a simulation of CUHK-Shenzhen. My part included navigation, reinforcement learning, agent playtests and the reconstruction of our library.
summary: I built interactive tasks and navigation for our campus simulation, then worked on photography and the student newspaper in Shutterbound.
screenshots:
  - image: /assets/project/shutterbound/gate.webp
    alt: A student standing in front of the university name carved in stone at the Lower Campus entrance.
    caption: Your first photo, at the Lower Campus gate
  - image: /assets/project/shutterbound/library.webp
    alt: Rows of study desks and lamps facing sunlit windows in the university library.
    caption: Window seats in the library
  - image: /assets/project/shutterbound/pavilion.webp
    alt: A student on the wooden walkway leading out to a pavilion on the lake.
    caption: The walk out to the pavilion at 神仙湖
  - image: /assets/project/shutterbound/tea.webp
    alt: Ripples bending the reflection of the pavilion roof in a celadon cup.
    caption: 盏中檐影 · The pavilion roof in a cup of tea
technicalTitle: From simulation to photography
statusDetail: |-
  In Shutterbound, you play a student reporter. I designed the opening assignments and worked on how you choose a cover photo for the evening paper.

  In one of my development builds, you can pick up a cup of tea at the pavilion by the lake. As you move the camera, the roof slides across the surface of the tea. Put the cup down a little too hard and the tiles wobble.

  You can wait for the tea to settle or take the shot right then. Either photo can go on the cover. I also adapted the game for Apple Silicon so I can frame that shot with one finger on my trackpad.
features:
  - index: "01"
    title: Giving an agent feedback
    description: |-
      I redesigned eight activities so that players could do them in the scene. Some have several ways to finish. If a player misses a step, the task can give a hint about what went wrong and let them try again.

      In one activity, a player can reward a robot dog for avoiding an obstacle. I implemented Watkins’ Q(λ) in C++ so that a late keypress can still give credit to an earlier move.

      I also built a way to test the game through screenshots and ordinary player controls. A vision agent helped me find problems like a cut-off button on the phone map. For the December 2026 R8 build, all 667 assertions in 31 automated test suites passed.
  - index: "02"
    title: Moving around campus
    description: |-
      For the shuttle, I wrote a simulator that compares waiting time, crossing safety and energy use. A shorter wait can mean a smaller safety margin. You can change the settings and see the trade-off before choosing a plan.

      I wrote daily routines for up to 52 students. To answer questions about campus life, I matched keywords and pairs of adjacent Chinese characters against a local knowledge base. Players can also use a language model that takes their progress in the game into account.
  - index: "03"
    title: Reconstructing the library
    description: |-
      It feels like our library has two ground floors. You can walk in from the plaza, go upstairs and walk straight out onto the hill. Getting those entrances to line up meant checking the paths outside as well as the rooms inside.

      I used LiDAR scans, photographs and floor plans to reconstruct all five floors. On the university cluster, I separated CPU work from GPU inference so that preparing the data wouldn’t tie up a graphics card. I checked the results against the scans before bringing the geometry into Unreal Engine.
metrics: []
principles: []
stack:
  - Unreal Engine 5
  - C++
  - Python
  - Slurm
  - Windows
  - macOS
---

We started **CUHKSZ GTA** as a simulation of our university. My teammate built the Lower Campus. I added the six colleges on the Upper Campus and connected the two by shuttle.

I led the work on algorithms and interactions, from planning routes to testing how an agent learns from a player. I’ve written up [the experiments and their limits](/research/#feedback) separately. Our team later turned the simulation into a photography game called *Shutterbound*.
