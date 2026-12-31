---
title: "Holistic Assistant ④ · Now that we have agents, is this still worth building?"
description: I’d spent months building a course planner. Then I watched someone put together a very similar demo with an agent and a skill. Here’s what made me reconsider the project and what I’m going to work on next.
stage: Rethinking the project
---

I’ve been a bit down lately.

AI agents and skills have come such a long way in the past few months. Gemini and Claude can already use tools to browse the web, read files and run code. With all the new MCP integrations and agent frameworks coming out, it feels like I could write a skill and have an agent look up courses in SIS, read the programme handbook and put together a timetable for me.

I’ve spent months on Holistic Assistant. Could I have just written a skill for an existing agent framework?

<!-- more -->

---

## Watching somebody else build it

Honestly, it stung the first time I saw someone get a similar demo working with an agent, a skill and a few lines of configuration. I’d spent all that time writing scrapers, parsing PDFs, tweaking prompts and building the front end. They could probably get something similar running in an afternoon.

I have to admit I liked the simplicity of their approach.

- The agent can look things up as it goes. I could skip scraping and storing everything in advance.
- It decides what to look up and when. That saves me the trouble of maintaining a knowledge base.
- The framework takes care of managing context.

For a while, it felt like I was using yesterday’s solution to solve today’s problem with RAG.

---

## The trouble with RAG, or how to put the pieces back together

Even before I saw that demo, there was something about my own approach that kept bothering me.

**SIS gives me individual records. A programme handbook tells a continuous story. Somehow the model has to read the two together.**

In SIS, each course has its own record, with a code, credit value, schedule and instructor. I can find out that CSC3100 had three sections in the first term of 2025–26. That’s a very precise answer. Now what do I do with it?

The handbook lays out four years of courses in order. You can see which modules they belong to and what you need to take first. Much of that structure disappears when I extract the PDF as plain text.

**The model does well with a continuous passage. Getting it to connect a pile of individual records is harder.** Give it a big JSON file and it can make sense of each entry. It struggles to work out the sequence CSC1001 → CSC1002 → CSC3100 on its own. The relationship is implicit in the way the handbook is organised, and the fields I pulled out of SIS don’t capture it.

If I give the model the entire PDF, it understands the degree as a whole and then gets little things wrong. I’ve seen it mix up STA2001 and STA2001H.

Getting these two kinds of information to work together is the biggest problem I have with RAG right now.

---

## Why I still want to work on it

After thinking it over for quite a while, I came back to one thing.

**Try finding the data in Holistic Assistant with a Google search.**

Search for “CUHK-SZ CSC3100 prerequisites” and see if you can find a reliable answer. You have to log in to SIS. The programme PDFs are tucked away on different schools’ websites, and they change every year. I can’t count on a public knowledge base or on what ChatGPT or Gemini learned during training to have those details.

However good agents get, somebody still has to show them where to look, how to access SIS and how to read the layout of each PDF. That’s what I’ve spent the past few months doing. **I’ve been taking information scattered across private systems and files in different formats and turning it into a knowledge base I can actually use.**

I could switch to a different agent tomorrow. Rebuilding that knowledge base would take a while.

---

## What next?

I’ve spent enough time wondering whether I should rewrite the whole thing as a skill. I’m going to work on **the quality of the data and the way I make recommendations**.

Here’s what I have in mind.

- **Personal recommendations.** Given a student’s major, year, completed courses and GPA, which courses would make sense for them next term? I’d need to teach a general-purpose agent quite a bit about our degree requirements before I’d trust its suggestions.
- **A graph of course relationships.** I want to pull prerequisites and module membership out of the PDFs and make those relationships explicit. That might help me connect individual SIS records to the bigger picture in the handbook.
- **Several terms of course history.** If I keep saving SIS data, I can start to spot patterns, like a course that’s only offered in the fall. I can’t work that out by looking at this term alone.
- **Feedback.** Let people tell me whether a suggestion was useful and use their answers to improve the next round of recommendations.

I can change the stack and rethink the architecture. As long as there’s something distinctive about the data I’ve collected and what I can do with it, I think the project is worth keeping.

---

I’m still a bit lost, but I’m not giving up. I’ll do what I can for now and figure the rest out as I go.

*You can reach me at [125090445@link.cuhk.edu.cn](mailto:125090445@link.cuhk.edu.cn).*
