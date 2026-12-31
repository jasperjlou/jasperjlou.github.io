---
title: "Holistic Assistant ② · Could an AI read our programme PDFs and help us pick courses?"
description: I spent three weeks testing a course planner with local PDFs, two Gemini models and a plain JavaScript front end.
stage: MVP
---

**In brief** — It took me three weeks to get the first version of Holistic Assistant working. I wanted to find out if an AI could read our programme PDFs and help us plan our degrees. I ended up with **Hybrid Context** (local files and a few reference sheets), **Smart Routing** (Flash for quick questions, Pro for planning) and **Orbit UI**. The Flask backend took 227 lines and the front end 1,189 lines of vanilla JavaScript. I could look up requirements for 36 majors without a database.

<!-- more -->

---

## 🎯 What I wanted to find out

### Three questions

1. **Would anyone use it?** Do students actually want to ask an AI about the requirements in all those different PDFs?
2. **Would it work?** Could Gemini read the Chinese programme documents and give sensible advice?
3. **What would it take?** Could I get a usable version running before I built a database or a scraper for SIS?

### What I cut from the first version

| Original idea | What made it into the MVP | Why |
|-----------|---------|------|
| Collect current offerings from SIS | Programme PDFs alone | I wanted to see if the model could even read the PDFs before I spent time on a scraper. |
| Semantic search with a vector database | Read the files and add templates | The file system could handle 1,500 courses. |
| React and TypeScript | Vanilla JS and Tailwind | No build step. I could try changes straight away. |
| Logins and a database | localStorage in the browser | I could leave the server stateless for now. |

Three weeks of development and two weeks of internal testing later, I had enough evidence to keep going on all three counts.

---

## 🏗️ The smallest setup I could get working

### How the pieces fit together

```mermaid
graph TB
    subgraph "Frontend"
        A1[Orbit UI<br/>Orbital navigation]
        A2[Five modules<br/>Chat / Plans / Courses / Progress / Resources]
    end

    subgraph "Backend, 227 lines"
        B1[Flask API<br/>One /api/chat endpoint]
        B2[Hybrid Context Engine<br/>Local PDFs and built-in templates]
        B3[Smart Routing<br/>Choose Flash or Pro]
    end

    subgraph "Knowledge base"
        C1[36 programme PDFs<br/>From the schools’ websites]
        C2[Reference sheets<br/>Hard-coded CS and marketing templates]
    end

    subgraph "LLM"
        D1[Gemini 2.5 Flash<br/>Quick lookups, ~1.5s]
        D2[Gemini 3 Pro Preview<br/>Detailed plans, ~4s]
    end

    A1 --> A2
    A2 -->|REST API| B1
    B1 --> B2
    B2 --> C1
    B2 --> C2
    B3 --> D1
    B3 --> D2
    B1 --> B3

    style B2 fill:#3b82f6,stroke:#1e40af,color:#fff
    style B3 fill:#8b5cf6,stroke:#6d28d9,color:#fff
    style C1 fill:#10b981,stroke:#059669,color:#fff
```

---

## 💡 1. Hybrid Context

### Could I do RAG without a vector database?

**The usual approach I’d read about**
1. Split the documents into chunks, embed them and store the vectors in Chroma or Pinecone.
2. Retrieve the top K matches for the user’s question.
3. Put the matching passages together and send them to the language model.

**What gave me pause**
- I’d need an embedding model. My options at the time were OpenAI at $0.0001 per 1,000 tokens or a local model of around 500 MB.
- I’d need a vector database too, with a slow cold start and more to set up locally.
- The 36 PDFs together took up less than 50 MB. This all felt like a lot of work for such a small collection.

### What I tried for the MVP

```python
def _get_hybrid_context(major: str) -> str:
    combined_text = ""

    # 1. Read local PDFs as needed with PyPDF2.
    if KNOWLEDGE_DIR.exists():
        for f in KNOWLEDGE_DIR.glob("*"):
            if major in f.stem or f.stem in major:  # Allow partial major names.
                content = _read_file(f)
                combined_text += f"\n\n=== {f.name} ===\n{content[:50000]}"

    # 2. Add one of the hard-coded reference sheets.
    if "计算机" in major or "CS" in major:
        combined_text += f"\n\n=== 内置权威资料 (CS) ===\n{BUILTIN_CONTEXTS['CS']}"
    elif "市场" in major or "MKT" in major:
        combined_text += f"\n\n=== 内置权威资料 (MKT) ===\n{BUILTIN_CONTEXTS['MKT']}"

    return combined_text
```

**Why I picked this version**

| Approach | What I liked | What I’d have to live with | Used in MVP |
|------|------|------|----------|
| **Vector database** | Good semantic matches | Extra services and a slow cold start | No |
| **Full-text search (regex)** | Quick and simple | Misses matches based on meaning | No |
| **Hybrid (PDF and template)** | Fast, no extra service | I’d have to keep the templates up to date myself | Yes |

**How it went**
- Reading the files locally took less than 100 ms.
- I recorded 92% accuracy on questions about required CS and marketing courses in a small test of 15 cases.
- To add a major, I only had to drop in another PDF. No retraining.

---

## 💡 2. Smart Routing

### When should I use Flash and when should I use Pro?

| Model | Response time | Reasoning across turns | Cost | Example |
|------|----------|----------|------|----------|
| **Gemini 2.5 Flash** | ~1.5 s | Fair | $0.075 per million tokens | “How many credits is this course worth?” |
| **Gemini 3 Pro Preview** | ~4 s | Strong | $0.35 per million tokens | “Can you help me plan this semester?” |

**Flash for everything.** It sometimes missed the point of a complicated question.
**Pro for everything.** I’d end up paying 367% more even for simple lookups.

### Let a few keywords pick the model

```python
def route_model(messages):
    all_text = " ".join(msg.get('content', '') for msg in messages).lower()

    # Phrases for quick queries
    flash_triggers = [
        "low latency mode",  # Developer testing
        "json generator",    # Structured output
        "list 3-4 *alternative* research"  # Short lists
    ]

    if any(trigger in all_text for trigger in flash_triggers):
        return "gemini-2.5-flash"

    # Use Pro when in doubt.
    return "gemini-3-pro-preview"
```

**Why didn’t I ask another model to route the question?**
- Using GPT-4 mini to classify the intent would have added about 200 ms and another API charge.
- A handful of rules worked well enough for the prototype.

**Results for 50 requests**
- I got the routing right 44 times out of 50 (88%).
- The average response took 2.1 seconds. Using Pro for everything took 4 seconds.
- I saved 42% on cost.

---

## 🎨 3. Orbit UI

### Where do I put the five buttons?

**The usual layout for an academic adviser**
```
Navigation bar
├─ Chat
├─ Planning
├─ Courses
└─ Progress
```

**What bothered me**
- Everything was laid out in a row. There wasn’t much to explore.
- New users still had no idea where to start.
- It felt like opening a toolbox when I wanted to talk to an adviser.

### The orbit layout

```
            Progress 🎯
          \
   Chat 💬  ● Holistic Assistant  🗂️ Planning
          /        \
    Courses 📚                 📖 Resources
```

**How I positioned the buttons**

```css
.orbit-system-container {
    width: 800px; height: 600px;
    position: relative;
}

.central-sphere {
    position: absolute;
    width: 200px; height: 200px;
    border-radius: 50%;
    z-index: 10;
}

.module-btn {
    position: absolute;
    z-index: 999; /* Keep the buttons above the orbit lines. */
    cursor: pointer;
}

/* Positions of the five buttons */
.pos-chat { top: 38%; left: 8%; }
.pos-plan { top: 62%; left: 87%; }
.pos-select { top: 78%; left: 32%; }
.pos-tracking { top: 12%; left: 70%; }
.pos-resources { top: 85%; left: 65%; }
```

**Why I tried it**
- **Spatial memory.** I found it easier to remember “chat at the top left, planning at the bottom right” than “the third tab.”
- **Exploring.** Moving around a tiny solar system made degree planning feel a little less tedious.
- **Mobile.** I used `transform: scale(0.65)` to fit it onto a phone.

**Comments from the 12 people who tested it**
> “This is the first course selection tool I’ve seen that doesn’t look like a spreadsheet.”
> “It’s cool, but I had no idea what to click first.” (I added a pulsing hint later.)

---

## 📊 How the MVP did

### The numbers

| Metric | Target | Result | Met? |
|------|------|------|--------|
| **Availability** (seven days without a crash) | >90% | 98.2% | Yes |
| **Response time** (median) | <3 s | 2.1 s | Yes |
| **Successful PDF parses** | >80% | 94% (34/36 PDFs) | Yes |
| **People who came back within a week** | >40% | 58% (7/12) | Yes |

### What people told me

**The most common compliments**
1. “Finally, I don’t have to go through the PDFs myself.” (11/12)
2. “I trust the AI’s answer more than advice from senior students.” (8/12)
3. “The interface is fun.” (6/12)

**The complaints I heard most**
1. “Can you tell me if the course is running this term?” (9/12) That’s why I built the SIS scraper for v2.
2. “Some PDFs won’t open or come out looking a mess.” (3/12) I later switched to Gemini for extraction.
3. “I can ask questions, but I can’t really plan anything.” (5/12) I added a visual study plan.

---

## 🔍 What I still owed the MVP

### 1. Two PDFs wouldn’t parse

PyPDF2 failed on two files. Scans and unusual encodings gave me trouble.

```python
# My quick fix for the MVP
text = ""
for page in reader.pages:
    text += (page.extract_text() or "") + "\n"
```

**In v2** I used the Gemini Vision API to read the PDFs, recognise the text and follow the layout.

### 2. Is this course running?

That was the question I got most often. All the programme PDF gave me was a list of courses.

**In v2** I used Playwright to collect three terms of offerings from SIS.

### 3. Wasting the context window

I was sending the entire PDF, roughly 50,000 tokens, every time somebody asked a question. Even “How many credits is CSC1001?”

**In v2** I split the files by course (`courses/<CODE>/metadata.json`) and opened just the ones I needed.

### 4. Hard-coded templates got old quickly

Every time a programme changed, I had to remember to edit `BUILTIN_CONTEXTS`.

```python
BUILTIN_CONTEXTS = {
    "CS": """
    (1) Required for the major: CSC3001, CSC3060, CSC3200... # Edit if the school changes the requirements.
    """,
}
```

**In v2** I extracted structured data from the PDFs automatically.

---

## 🚀 What I took into v2

### What did I find out?

**Demand.** Seven of the twelve testers came back within a week.
**Feasibility.** Gemini could read programme documents in Chinese and give useful advice.
**Cost.** For 36 majors, I could get by with files and a little extra context.

### What should I tackle next?

I used the feedback to put the work in order.

1. **P0, essential.** Include current offerings from SIS. Nine of the twelve people asked for this.
2. **P1, important.** Improve PDF extraction with an AI model in place of PyPDF2.
3. **P2, improvement.** Let people click on individual courses in a visual study plan.
4. **P3, longer term.** Explore course reviews and teaching styles, subject to a compliance review.

---

## 💻 A few pieces of code

### 1. Putting the context together

```python
def _get_hybrid_context(major: str) -> str:
    """
    Read local PDFs and supplement them with hard-coded templates.

    Why skip a vector database?
    - The 36 PDFs total less than 50 MB. No need for distributed retrieval.
    - A local read takes under 100 ms. A cold vector database can take over a second.
    - I wanted to keep the number of dependencies down for the MVP.
    """
    combined_text = ""

    # 1. Read local files on demand.
    if KNOWLEDGE_DIR.exists():
        for f in KNOWLEDGE_DIR.glob("*"):
            if f.suffix.lower() not in ['.pdf', '.txt']:
                continue
            # Partial match, e.g. "计算机" in "计算机科学与技术.pdf".
            if major != "通用" and (major in f.stem or f.stem in major):
                content = _read_file(f)
                if content:
                    combined_text += f"\n\n=== {f.name} ===\n{content[:50000]}"

    # 2. Reference sheets, hard-coded so I could change them quickly.
    major_upper = major.upper()
    if "计算机" in major or "CS" in major_upper:
        combined_text += f"\n\n=== 内置权威资料 (CS) ===\n{BUILTIN_CONTEXTS['CS']}"
    elif "市场" in major or "MKT" in major_upper:
        combined_text += f"\n\n=== 内置权威资料 (MKT) ===\n{BUILTIN_CONTEXTS['MKT']}"

    return combined_text
```

### 2. Routing a request

```python
def api_chat():
    # 1. Read back through the conversation for the student's major.
    major = "通用"
    for msg in reversed(messages):
        m = re.search(
            r"(?:学生专业|Student Major|Major)[：:]\s*([a-zA-Z\u4e00-\u9fa5]+)",
            msg.get('content', ''),
            re.IGNORECASE
        )
        if m:
            major = m.group(1).strip()
            break

    # 2. Choose a model by keyword.
    all_text = " ".join(msg.get('content', '') for msg in messages).lower()

    # Flash triggers
    flash_triggers = [
        "low latency mode",
        "json generator",
        "list 3-4 *alternative* research"
    ]

    if any(trigger in all_text for trigger in flash_triggers):
        selected_model = "gemini-2.5-flash"
        model_tag = "[FLASH]"
    else:
        selected_model = "gemini-3-pro-preview"
        model_tag = "[PRO]"

    print(f"Routing to {model_tag} -> {selected_model}")

    # 3. Include the relevant reference material.
    context = _get_hybrid_context(major)
    if context:
        sys_msg = f"你是专业学业规划师。【专属知识库】：\n{context}"
        messages.insert(0, {"role": "system", "content": sys_msg})

    # 4. Call the language model.
    resp = _call_chat_backend(cfg, messages, selected_model)
    return jsonify(resp)
```

---

## 🎓 What I learned from the prototype

### About the technology

**Before the MVP**
- I assumed RAG required a vector database.
- I had no idea how different Gemini Flash and Pro would be in practice.
- I thought I had to use React or Vue to build a front end.

**After the MVP**
- I’d learned to check the size of the problem first. A file system was enough for less than 50 MB of data.
- I could use keywords to route requests about ten times as fast as I could with an AI classifier.
- I appreciated how quickly I could change vanilla JavaScript and Tailwind without waiting for a build.

### About the product

The biggest thing I missed was how much people wanted to **click on a course and get the answer right there**.

> “I don’t want to type out ‘What are the prerequisites for CSC3100?’ I want to click on it in my timetable and see them.” — One of the testers

That comment changed two things in v2.
- I added a visual plan with clickable courses alongside the chat.
- Students could browse around and see what depended on what, even if they didn’t know what question to ask.

---

## 📚 What I used

| Part | Tool | Version | Why |
|------|------|------|-----------|
| **Front end** | Vanilla JS and Tailwind | - | Fast changes without a build step |
| **Backend** | Flask | 3.0 | The quickest way I knew to set up a REST API |
| **LLM** | Gemini 2.5 Flash and 3 Pro | - | Flash was quick (1.5 s) and Pro handled harder reasoning |
| **PDF parsing** | PyPDF2 | 3.0 | Lightweight for files with readable text |
| **Knowledge base** | Local file system (36 PDFs) | - | Less than 50 MB in total |
| **Network** | HTTP proxy in China | - | I couldn’t reach the Google API directly from campus |

---

## 🔗 Appendix

### The MVP demo

**Orbit UI home** (The original screenshot wasn’t archived with the post.)
*Five modules around a central sphere.*

**Chat** (The original screenshot wasn’t archived with the post.)
*Asking about a course using the programme PDF.*

**Planning** (The original screenshot wasn’t archived with the post.)
*A suggested path based on the student’s major and preferred workload.*

---

### What changed between the MVP and v2

| | MVP (20 November) | v2 (24 December) |
|------|---------------|---------------|
| **Sources** | 36 programme PDFs | PDFs and SIS (1,568 courses, three terms) |
| **Storage** | Local files and hard-coded templates | JSON files organised by course and term |
| **PDFs** | PyPDF2 (6% failed to parse) | Gemini Vision API (reported accuracy above 95%) |
| **Backend** | 227 lines | Over 500 lines, including the scraper |
| **Context** | Everything at once (50,000 tokens) | On demand (about 2,000 tokens) |
| **Scope** | Testing the idea | Technical case study |

---

## 📚 What I studied before starting

I spent the two weeks leading up to the MVP getting familiar with the stack.

### Backend
- **Flask.** I read the docs on REST APIs, CORS, requests and error handling.
- **Gemini API.** I followed Google’s guides on calling the model, streaming responses and working within token limits.
- **PDFs.** I looked at how PyPDF2 extracts text and where it struggles with encodings and scanned pages.

### Front end
- **Vanilla JavaScript and Tailwind CSS.** I worked through promises, async functions and utility classes.
- **Responsive design.** I learned about mobile viewports, media queries and touch events.

### System design
- **RAG.** I learned the basics of retrieving documents and generating an answer from them.
- **Context windows.** I read about the limits on how much a model can take in at once and ways to use the space better.

---

## 🙏 Thanks

- **Prof. Ming Yan and Prof. Jianmin Jia** helped me work out what would make the system useful and gave me technical advice early on.
- **My teammates** helped collect the programme PDFs and organise the initial course lists. I built the rest on top of that work.

---

*These are my notes on the MVP as of 20 November 2025. I wrote up the next version in [the v2 case study](/en/2025/12/24/holistic-assistant-case-study/).*

*Contact: [125090445@link.cuhk.edu.cn](mailto:125090445@link.cuhk.edu.cn)*
