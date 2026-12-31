---
title: Shutterbound (港中深 GTA)
englishTitle: 港中深校园纪事 · A campus photography game
category: games
repositoryVisibility: private
visual: campus
order: 0
launched: "2026"
lastVerified: 2026-12-31
status: In development · Private repository
description: A fellow student and I are making a game about photographing our campus. I built the six colleges up the hill, all five floors of our library and a side quest where you train a robot dog.
summary: We started with a model of our university and called it CUHKSZ GTA. I built the Upper Campus, wrote the code for a robot dog that learns from you and designed assignments for the student paper.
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
technicalTitle: A photo for the evening paper
statusDetail: |-
  In Shutterbound, you play a student reporter. I designed the first assignments and worked on how you choose a cover photo for the evening paper.

  In our development build, you can walk out to the pavilion by the lake and pick up a cup of tea. I made the reflection of the roof shift as you move the camera. Put the cup down a little too hard and the tiles wobble in the tea.

  You can wait for the tea to settle or take the shot right then. Either photo can go on the cover.

  I also adapted the game for Apple Silicon. On my Mac, I can line up that shot with one finger on the trackpad.
features:
  - index: "01"
    title: Teaching a robot dog
    description: |-
      One of my side quests takes you to a training course with a robot dog. When it does something you like, you can press a key to reward it. What if you’re a step late?

      I implemented Watkins’ Q(λ) in C++. The dog keeps a short, fading record of its recent moves. Your keypress gives the most credit to the last move, but some can still go to the turn you meant to reward.

      I tried three obstacle courses, eight runs apiece. Before training, the dog never reached the finish. After 60 practice runs per course, I switched off learning and it finished all 24 runs on the same courses.

      The game also rewards the dog for reaching the goal. To find out how much a player’s feedback helps, I’d need to compare training runs with and without it.
metrics: []
principles: []
stack:
  - Unreal Engine 5
  - C++
  - Windows
  - macOS
---

We called the first version of *Shutterbound* **CUHKSZ GTA**. My teammate built the Lower Campus. I modelled the six residential colleges on the Upper Campus and connected the two by shuttle.

Our library has a quirk. You can walk in at ground level, climb a flight of stairs and walk out at ground level again. I used 3D scans to rebuild all five floors, from the arch under the plaza to the reading rooms upstairs.
