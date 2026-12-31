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
description: I rebuilt five floors of our university library and worked on the camera for a game about being a student photographer at CUHK-Shenzhen.
summary: For our campus photography game, I built the student reporter’s assignments, recreated the library interiors and adapted the camera controls for Mac trackpads.
screenshots:
  - image: /assets/project/shutterbound/gate.webp
    alt: A student standing in front of the university name carved in stone at the Lower Campus entrance.
    caption: The first photo at the Lower Campus gate
  - image: /assets/project/shutterbound/library.webp
    alt: Rows of study desks and lamps facing sunlit windows in the university library.
    caption: Window seats in the library
  - image: /assets/project/shutterbound/pavilion.webp
    alt: A student on the wooden walkway leading out to a pavilion on the lake.
    caption: The walkway to the pavilion at 神仙湖
  - image: /assets/project/shutterbound/tea.webp
    alt: Ripples bending the reflection of the pavilion roof in a celadon cup.
    caption: 盏中檐影 · A roof in a cup of tea
technicalTitle: What I worked on
statusDetail: You play a student reporter. At eight each morning, the paper arrives on your phone. I built the first assignments and worked on keeping your photos and progress intact when you leave a building or reload a save.
features:
  - index: "01"
    title: The teacup
    description: At the lakeside pavilion, I added a cup you can pick up and photograph. I lined up the character’s hands with the rim and made the roof’s reflection follow the camera angle. Set the cup down too hard and the ripples break up the reflection.
  - index: "02"
    title: The wrong cover
    description: I could pick a photo for the cover, use a shortcut on the in-game phone and end up with a different picture. I fixed that bug and another that gave back issues the wrong date.
  - index: "03"
    title: Playing on a Mac
    description: I adapted the game for Apple Silicon. On my trackpad I can click once, turn the camera with one finger and press Escape to get the pointer back.
metrics: []
principles: []
stack:
  - Unreal Engine 5
  - C++
  - Windows
  - macOS
---

At CUHK-Shenzhen, I can enter the library through an arch on the first floor, climb one flight of stairs and walk straight back outside onto the plaza.

I rebuilt all five floors for our team’s game, *Shutterbound*. To get that walk right, I connected the lobby under the plaza to the sliding doors above it. Here are four shots from our development build.
