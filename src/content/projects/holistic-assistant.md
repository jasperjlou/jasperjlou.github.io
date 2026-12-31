---
title: Holistic Assistant
englishTitle: CUHK-Shenzhen Academic Planning System
category: holistic-assistant
repositoryVisibility: private
visual: campus
technicalTitle: Course planning and prerequisite checks
order: 2
status: Public service · Private source
statusDetail: The planner reads course and programme indexes built before deployment. It loads the underlying documents when a question calls for them. Source code and working data are private.
description: A course planner for CUHK-Shenzhen. Students can look up a course, check prerequisites and revise a semester plan against their programme requirements.
summary: I started with a PDF reader and added an editable plan so I could see what moving a course would change in later semesters.
liveUrl: https://holisticassistant.com/
githubUrl: https://github.com/jasperjlou/holistic-assistant
launched: "October 2025"
lastVerified: 2026-12-31
heroImage: /assets/campus/academic-courtyard.webp
heroAlt: CUHK-Shenzhen academic courtyard and elevated walkways
metrics:
  - value: "38"
    label: Official PDFs
    note: Files present on both deployments on 31 December 2026.
  - value: "700"
    label: SIS course records
    note: Courses with local SIS data, counted separately from the course code list.
  - value: "1,583"
    label: Recognized course codes
    note: A recognized code does not guarantee a current course offering.
  - value: "19,959 / 19,959"
    label: Historical evaluation checks
    note: Stored results across 75 roadmap variants on 27 May 2026.
pipeline:
  - title: Look up the programme
    detail: Match the chosen major, entry year and student status with the university rules.
  - title: Assemble a plan
    detail: Match course codes with SIS records, prerequisites and possible terms.
  - title: Review changes
    detail: Check the revised plan and explain conflicts before the student confirms it.
features:
  - index: "01"
    title: Course lookup
    description: A course question brings together the SIS entry, available course descriptions and a summary of past offerings.
  - index: "02"
    title: Editable plans
    description: Required courses, electives and programme tracks stay separate. A student can leave an elective undecided and revisit it later.
  - index: "03"
    title: Academic profiles
    description: The graduation guide uses the student’s major, year of entry and enrolment status. Changes take effect when the student confirms the profile.
engineering:
  - title: Rule documents
    detail: The server checks the version of each rule PDF before reusing its evidence. Replacing a file triggers a fresh read on the next request.
  - title: Track summaries
    detail: The browser can request details for up to 20 courses together. Each summary includes the fields a student needs to compare courses, without sending entire syllabi to the browser.
  - title: Model selection
    detail: The source defaults to Gemini 3.6 Flash for general questions and planning, with Gemini 3.5 Flash-Lite as a fallback. Academic rules come from the indexed documents.
principles:
  - Check current availability and section times in SIS. The records above are a snapshot.
  - Confirm exemptions and credit transfers with the school.
  - The historical evaluation covers the version tested in May 2026.
stack:
  - Flask
  - Gemini API
  - Hybrid retrieval
  - Layered JSON indexes
  - Vanilla JavaScript
  - Docker
  - Gunicorn
  - pytest
evidence: []
---

I built Holistic Assistant to answer questions about my degree. Looking up a prerequisite in a PDF was a useful start. The question I wanted to answer next was what would happen to the rest of my plan if I moved a course to another semester.

The planner keeps a structured list of courses and requirements. Students can edit that list, check the sequence and ask for an explanation of a conflict.
