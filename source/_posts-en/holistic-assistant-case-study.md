---
title: "Holistic Assistant ③ · Building a RAG academic adviser for 1,500+ students"
description: What it took to put 36 programme PDFs and three terms of SIS data together, and how I decided which bits to send to the language model.
stage: Case study
---

**In brief** — I built an academic adviser for CUHK-SZ students using what I call Hybrid Context RAG. It combines 36 programme PDFs with data on 1,568 courses across three terms in SIS. Students can ask questions at any time and get answers based on university records and their own plans. Most of my time went into extracting course codes from messy PDFs, handling SIS sessions and request limits, keeping the context window under control and getting multiprocessing to work on Windows.

<!-- more -->

---

## 📌 Why I needed two sources

### Where the information lives

To decide whether to take a course at CUHK-SZ, you need information from **two systems that don’t fit together particularly well**.

1. **Programme PDFs**
   - I had 36 documents, 30–50 pages each, covering more than 1,500 course codes.
   - Tables, lists and paragraphs appear in different combinations. Dates like “APRIL2024” and term names like “SPRING” show up in the extracted text.
   - The documents list the courses. I still needed **descriptions, credits and prerequisites**.

2. **The student information system (SIS)**
   - It gives you section details (when, where and who’s teaching) and course information (description, credits and prerequisites).
   - It shows the offerings for **the current term**. I couldn’t download past terms in bulk.
   - I had to use the browser interface. There was no API available to me, and I had to account for session expiry and rate limits.

### What happens when I look up one course

- My programme says I need CSC3100. When is it offered? Which courses do I need to take first?
- SIS tells me CSC3100 has two sections this term. Is it required or optional for me? Which module does it count towards?
- To check everything by hand, I’d end up with more than ten tabs open. I estimated it took about 45 minutes per course.

### What I wanted to build

I wanted a **retrieval system** that could do four things.
1. Extract a structured list of courses from the PDFs with over 95% accuracy.
2. Collect SIS records for 1,568 courses across three terms.
3. Link the two sources in a knowledge base I could use for RAG.
4. Answer a question in everyday language in under two seconds.

**Constraints**
- Stick to university sources to reduce copyright and privacy concerns.
- Run locally, given the limits on reaching external APIs from campus.
- Support Windows. That affected file paths and multiprocessing.

---

## 🔧 Three things that gave me trouble

### 1. Finding real course codes in PDFs

**The first attempt**
I ran `\b([A-Z]{2,5})\s?(\d{4})\b` on the 36 PDFs. I recorded a false positive rate of 40%. The noise I had to filter out included
- dates like `APRIL2024` and `JAN2025`,
- term names like `SPRING` and `FALL`,
- other strings in capitals, such as `TOTAL` and `APRIL`.

**Two things I tried**
- Keeping a list of words to exclude. I kept finding another exception.
- Running OCR and analysing the layout. Most of the files already had readable text, so OCR introduced errors of its own.

**What worked for me was to let the regex collect candidates and ask Gemini to filter them.**
```python
# First pass. Collect as many plausible codes as possible.
candidates = re.findall(r"\b([A-Z]{2,5})\s?(\d{4})\b", pdf_text)

# Second pass. Ask Gemini to filter the candidates.
prompt = f"""
Given candidate codes: {candidates}
Filter out non-course codes (dates, seasons, random words).
Output only valid CUHK course codes in JSON array.
"""
valid_codes = gemini_api.generate(prompt)
```

The false positive rate came down from 40% to 5%. I could add another major’s PDF without rewriting the rules.

### 2. Working with SIS on Windows

**What I ran into**
Our SIS uses PeopleSoft. Three details mattered here.
- The session was tied to the browser and connection and expired after 15 minutes of inactivity.
- Too many requests brought up a CAPTCHA.
- I had to wait for the page to update before the options in a dropdown were available.

**Choosing the browser tools**
| Option | Advantages | Drawbacks | My pick |
|------|------|------|------|
| Selenium | Lots of examples and good documentation | About 200 MB per instance | No |
| Playwright | Lightweight and runs headlessly | The newer API took some debugging | Yes |
| Requests and BeautifulSoup | Fastest of the three | Couldn’t render the JavaScript | No |

**A few implementation details**
```python
# Save the session between runs.
async def save_session():
    await context.storage_state(path="sis_storage_state.json")

# Leave time between successive searches.
await asyncio.sleep(0.6)

# On Windows I used a top-level worker and a pipe for IPC.
def _mp_runner_send_via_pipe(prompt, timeout, pipe):
    result = gemini_api.generate(prompt)
    pipe.send(result)
```

The run finished 1,568 × 3 = 4,704 searches in 24 hours. I recorded a success rate of 99.2%.

### 3. Fitting several terms into the context window

**How much text was I sending?**
I was working with a 128K-token window for Gemini 2.5 Flash. Even a question about a single course could involve
- about 500 tokens from the programme description,
- about 3,000 tokens of SIS data across three terms, with three to five sections per term at roughly 200 tokens each,
- another 1,000 tokens of conversation history.

I expected to run out of space after about ten turns if I kept adding everything back in.

**I split the files by term and loaded them as needed.**

```
knowledge_base/courses_sis_detail/
  courses/
    CSC1001/
      terms/
        2510/metadata.json  # 2025–26, first term
        2520/metadata.json  # 2025–26, second term
        2650/metadata.json  # 2026–27, summer term
```

**Putting the context together**
```python
def build_context(course_code, user_query, user_history):
    # 1. Work out what the student is asking.
    intent = detect_intent(user_query)  # "prerequisite" / "schedule" / "difficulty"

    # 2. Load the terms relevant to this question.
    if "when" in intent or "schedule" in intent:
        terms = ["2510", "2520"]  # Recent terms only
    else:
        terms = ["2510"]  # Default term for this example

    # 3. Assemble the smallest useful context.
    context = {
        "course_meta": load_course_meta(course_code),  # ~500 tokens
        "sis_data": [load_term(course_code, t) for t in terms],  # ~1500 tokens
        "history": user_history[-3:],  # Keep the last three turns.
    }
    return context
```

The average context came down from 4,500 to 2,000 tokens. I could keep a conversation going for more than 15 turns.

---

## 🏗️ How I put Hybrid Context RAG together

### The overall design

```mermaid
graph TB
    subgraph "Data layer"
        A1[Programme PDFs<br/>36 files, ~50 pages each]
        A2[SIS Portal<br/>PeopleSoft, Session-based]
    end

    subgraph "ETL Pipeline"
        B1[Gemini Extractor<br/>PyPDF2 + LLM Denoising]
        B2[Playwright Crawler<br/>Headless + Session Persistence]
    end

    subgraph "Knowledge base"
        C1[Course Codes<br/>all_courses_ai.txt<br/>1568 courses]
        C2[Multi-term SIS Data<br/>courses/*/terms/*/metadata.json<br/>JSON sharding by STRM]
    end

    subgraph "Application layer"
        D1[Flask Backend<br/>Hybrid Context Engine]
        D2[Gemini 2.5 Flash API<br/>128K context window]
        D3[Frontend UI<br/>Tailwind + Vanilla JS]
    end

    subgraph "User interaction"
        E1[Course Roadmap<br/>Clickable courses]
        E2[Chat Interface<br/>Contextual Q&A]
    end

    A1 --> B1
    A2 --> B2
    B1 --> C1
    B2 --> C2
    C1 --> D1
    C2 --> D1
    D1 <-->|Context Assembly| D2
    D2 <-->|LLM Response| D1
    D1 <-->|REST API| D3
    D3 --> E1
    D3 --> E2
    E1 -->|User clicks CSC1001| D1
    E2 -->|User asks question| D1

    style A1 fill:#2d3748,stroke:#4a5568,color:#fff
    style A2 fill:#2d3748,stroke:#4a5568,color:#fff
    style D1 fill:#2b6cb0,stroke:#3182ce,color:#fff
    style D2 fill:#553c9a,stroke:#6b46c1,color:#fff
    style C1 fill:#2c5282,stroke:#3182ce,color:#fff
    style C2 fill:#2c5282,stroke:#3182ce,color:#fff
```

### A closer look at the components

#### 1. Assembling the context

**Why go to all this trouble when I could use a vector database?**

| Option | Strengths | Limitations | Where I’d use it |
|------|------|------|----------|
| **Vector database (Chroma or Pinecone)** | Semantic search at scale | Needs embeddings and takes time to start | Over 10,000 documents, loosely worded questions |
| **Structured JSON and rules** | Very fast exact matches | Little room for loose wording | Under 2,000 documents and structured queries |
| **Hybrid search** | Handles codes and descriptions | Two indexes to maintain | Small and medium collections, mostly structured queries |

**My implementation**
```python
class HybridContextEngine:
    def __init__(self):
        self.structured_index = {}  # Course code to JSON path
        self.vector_index = ChromaDB()  # Embeddings of course descriptions

    def retrieve(self, query: str) -> dict:
        # 1. Look for an exact course code.
        if course_code := extract_course_code(query):
            return self.load_structured(course_code)

        # 2. Search by meaning for a less specific description.
        semantic_results = self.vector_index.query(query, top_k=3)

        # 3. Combine the results.
        return self.merge_contexts(semantic_results)
```

#### 2. Getting an answer I could check

**What I got from a general question**
```
User: Is CSC3100 difficult?
GPT-4: It covers algorithms and data structures and is generally considered moderately difficult...
```

**What changed when I supplied the course information**
```python
def build_prompt(course_code, user_query, context):
    prompt = f"""
    You are an academic advisor for CUHK-SZ. Answer based ONLY on the provided data.

    === Official Course Data ===
    Course: {context['course_name']}
    Description: {context['description']}
    Prerequisites: {context['prerequisites']}
    Offering (2025-26 T1): {context['sections']}

    === User Question ===
    {user_query}

    === Instructions ===
    - Cite specific data (e.g. "According to SIS, there are three sections this term...")
    - If data is missing, say "The official records do not include this information."
    - Avoid speculation about difficulty/workload
    """
    return prompt

# Output:
# "According to SIS, CSC3100 has three sections in the first term of 2025–26
#  (L01/L02/L03), taught by Pinjia HE and Junjie HU. The prerequisite is CSC1001
#  or its equivalent. The official records do not include a difficulty rating."
```

#### 3. Keeping the programme in order

When I split a programme handbook into fixed chunks for RAG, I lost **connections between courses that appeared pages apart**.

**Why would the chunk size matter?**

Here’s a simplified programme.
```
Year 1:
  - CSC1001 (Prerequisite: None)
  - CSC1002 (Prerequisite: CSC1001)  ← The two entries can be pages apart.
  - MAT1001 (Prerequisite: None)

Year 2:
  - CSC3100 (Prerequisite: CSC1001, CSC1002)  ← This one goes back a whole year.
```

Suppose I cut it up every 512 tokens.
- **Chunk 1** (Page 1-2): "CSC1001, CSC1002..."
- **Chunk 2** (Page 3-4): "CSC3100 (Prerequisite: CSC1001, CSC1002)"
- **The problem.** If I ask about the prerequisites for CSC3100, the retriever might return only the second chunk. The model sees the codes but loses the descriptions of CSC1001 and CSC1002 in the first chunk.

**Reading the requirements in one go**

I tried using **Gemini 1.5 Flash’s context window of over a million tokens** to process the four years of core requirements as one document, about 30–50 pages.

```python
def extract_course_structure(pdf_path: Path) -> str:
    """
    Preserve the order of courses and the dependencies between them.
    """
    # Read all the text in page order with PyPDF2.
    reader = PyPDF2.PdfReader(pdf_path)
    full_text = ""
    for page in reader.pages[:50]:  # Up to 50 pages cover the four years.
        full_text += page.extract_text() + "\n"

    # Pass the whole document to Gemini.
    prompt = f"""
    Parse this Study Scheme document. Extract:
    1. Course codes (e.g., CSC1001)
    2. Prerequisites (which courses require which)
    3. Year-by-year structure
    4. Required vs. Elective classification

    Document:
    {full_text}
    """

    # The roughly 50,000 tokens fit in one Gemini 1.5 Flash request.
    structured_data = gemini_api.generate(prompt, model="gemini-1.5-flash")
    return structured_data
```

**What it cost me in time**

| Method | Latency | Links between courses | Cost | My pick |
|------|---------|-------------|------|------|
| **Fixed chunks** | Low (~200 ms) | Easily lost | Low | No |
| **Semantic chunks** | Medium (~500 ms) | Partly preserved | Medium | No |
| **Whole document** | Medium (~800 ms) | Preserved | Medium | Yes |

**Why PyPDF2?**

Most of the programme PDFs I used at CUHK-SZ already had a text layer. That made PyPDF2 a good fit.
- **Few dependencies.** I could skip Tesseract and the image processing libraries.
- **Speed.** I could extract a file in under 100 ms.
- **Order.** The pages and the flow of the text stayed together.

Two scans still failed, around 6% of the files. For v1, I planned to try the Gemini Vision API for OCR and layout.

---

#### 3.4 Caching in two places

In v0, I used two caches to bring down the response time and the number of tokens I was paying for.

**L1. Keep popular courses in memory**

Python’s `lru_cache` or a global dictionary let me keep the course records people asked for most often in RAM.

- A lookup for a popular course took under 10 ms and needed no network request.

```python
# L1 Cache Implementation (Simplified)
from functools import lru_cache

@lru_cache(maxsize=2000)
def load_course_meta_cached(course_code: str):
    """L1: In-Memory Hot Cache (~0.1ms latency)"""
    # Read the dictionary already loaded into RAM.
    return COURSE_DB.get(course_code)
```

**L2. Cache long prompts with Gemini**

A collection of programme PDFs could add up to hundreds of thousands of tokens. I used context caching in the Gemini API for that material.

- The API held on to the processed text for a specified time (TTL).
- I could reuse it across requests without sending the PDFs each time. I recorded a reduction of over 90% in input token costs and a shorter wait for the first token (TTFT).

```python
# L2 Cache: Gemini Context Caching
from google.generativeai import caching

def get_cached_pdf_content(pdf_path):
    # Check if cache exists remotely
    if cache := caching.CachedContent.get(name=pdf_path.stem):
        return cache

    # Create new cache (TTL 1 hour)
    content = caching.CachedContent.create(
        model="models/gemini-1.5-flash-001",
        contents=[pdf_text],
        ttl=datetime.timedelta(minutes=60)
    )
    return content
```

#### 3.5 Matching different spellings of a course code

The same course might appear as `CSC-3001` or `CSC 3001`. Sometimes a scan introduced an extra character. I handled those cases in three passes.

1. **Normalise the text.** Convert full-width characters, remove invisible characters and use consistent capitalisation.
2. **Extract candidates.** Use a regular expression to pick out likely course codes.
3. **Try a fuzzy match for what’s left.**
   - I used Levenshtein distance to compare spellings.
   - A similarity threshold (for example, above 0.9) let me look for the intended SIS entry even if a student typed `C$C3001` or the PDF had a scanning error.

```python
# Multi-stage Entity Resolution Pipeline
import re
from rapidfuzz import process, fuzz

def resolve_entity(raw_input: str, valid_codes: list) -> str:
    # 1. Normalization
    clean_input = raw_input.strip().upper().replace(" ", "")

    # 2. Exact Match (O(1))
    if clean_input in valid_codes:
        return clean_input

    # 3. Fuzzy Fallback (Levenshtein Distance)
    # handle OCR errors like "CSC-1001" or "C$C1001"
    match = process.extractOne(
        clean_input,
        valid_codes,
        scorer=fuzz.ratio,
        score_cutoff=90
    )
    if match:
        return match[0]

    return None
```

#### 3.6 Fetching records in advance and separating reads from writes

SIS has maintenance windows and its response times vary. I didn’t want students to have to wait for SIS every time they opened the planner.

- **Background jobs.** I scheduled the main course data to refresh at a quieter time, such as 4 a.m.

- **Separate reads and writes (CQRS).**
   - **Writes.** The sync script (`sis_sync.py`) saves cleaned data to a local key-value store or JSON files.
   - **Reads.** The application answers requests from the local copy.

- **Result.** During SIS downtime the local snapshot was still available. I recorded 100% availability for the test period.

```python
# Async Prefetching Architecture (Simplified)

# Write Path (Background Worker)
# runs via cron/task scheduler
def background_sync():
    print("[Worker] Prefetching SIS data...")
    # Fetch, clean and save the records to JSON.
    subprocess.run(["python", "sis_sync.py", "search-batch", ...])

# Read Path (API Server)
# ZERO dependency on SIS availability
@app.route("/api/course/<code >")
def get_course_info(code):
    # Direct read from local Snapshot (sub-millisecond latency)
    data = load_from_local_snapshot(code)
    if not data:
        return {"status": "stale", "msg": "Syncing..."}
    return data
```

#### 4. Linking records and resolving conflicting information

**What should I do when the PDF and SIS disagree?** I needed a way to choose a source for each kind of question.

**An example**

| Source | When CSC3100 runs | Last updated |
|--------|----------------|-----------|
| **Programme PDF** | “Fall Semester” | Published in 2024 |
| **SIS** | “First term of 2025–26, L01 (Mon 10:00), L02 (Tue 14:00)” | Updated each term |

**Match the course first, then choose which field to use.**

```python
class HybridRetrievalEngine:
    """
    Entity Linking: PDF course codes → SIS real-time data
    Use SIS as the source of truth when offering details conflict.
    """

    def __init__(self):
        self.pdf_index = {}  # course_code -> PDF metadata
        self.sis_index = {}  # course_code -> SIS multi-term data

    def resolve_course_info(self, course_code: str, query_intent: str) -> dict:
        """
        Pick a source based on the question.
        """
        pdf_data = self.pdf_index.get(course_code, {})
        sis_data = self.sis_index.get(course_code, {})

        # Use SIS for times, locations and instructors.
        if query_intent in ["schedule", "instructor", "location"]:
            if sis_data:
                return {
                    "source": "SIS",
                    "data": sis_data,
                    "confidence": "high",  # Current offering
                    "fallback": pdf_data  # Supplement missing fields with the PDF.
                }

        # Combine descriptions, credits and prerequisites, giving SIS priority.
        if query_intent in ["description", "units", "prerequisites"]:
            merged = {
                **pdf_data,  # Start with the PDF.
                **sis_data   # Add or replace fields when SIS has a value.
            }
            return {
                "source": "Hybrid",
                "data": merged,
                "confidence": "high" if sis_data else "medium"
            }

        return {"source": "PDF", "data": pdf_data}
```

**Linking the records**

```python
def link_pdf_to_sis(pdf_text: str) -> dict:
    """
    1. Extract course codes from the PDF as keys.
    2. Look up each code in the SIS data.
    3. Link the two records in both directions.
    """
    # Extract candidate course codes.
    candidates = re.findall(r"\b([A-Z]{2,5})\s?(\d{4})\b", pdf_text)

    # Use Gemini to filter out dates and term names.
    valid_codes = gemini_filter_codes(candidates)

    # Use the code as the key for the SIS lookup.
    linked_data = {}
    for code in valid_codes:
        sis_info = query_sis_by_code(code)  # Playwright lookup
        linked_data[code] = {
            "pdf_metadata": extract_from_pdf(pdf_text, code),
            "sis_metadata": sis_info,  # Current offering details
            "last_updated": datetime.now()
        }

    return linked_data
```

**Why did I usually go with SIS?**

| Question | Programme PDF | SIS | My choice |
|------|-----|-----|--------|
| **How recent is it?** | Updated yearly | Updated each term | SIS |
| **Is it accurate for this term?** | A course listed for fall may have moved to spring | Reflects the current term | SIS |
| **How much detail is there?** | Course list | Times, rooms, instructors and capacity | SIS |
| **Is it official?** | Yes | Yes | Both, with SIS usually more recent |

So if someone asks when CSC3100 meets this term, I can give them the actual times from SIS (“Mon 10:00, Tue 14:00” in this example). “Fall Semester” leaves too much room for a model to make up the rest.

---

#### 5. Updating course files while the service is running

**How could I update the knowledge base without taking the site down?**

I stored each record in a file and put the files under version control with Git.

```python
knowledge_base/
├── courses_sis_detail/
│   ├── courses/
│   │   ├── CSC1001/
│   │   │   └── terms/
│   │   │       ├── 2510/
│   │   │       │   ├── metadata.json  # Offering details
│   │   │       │   └── detail.json    # Course description
│   │   │       ├── 2520/
│   │   │       └── 2650/
│   │   └── CSC3100/
│   └── all_courses_ai.txt  # Course code index
```

**Replacing a record**

```python
class HotSwappableKnowledgeBase:
    """
    Store the records on the file system.
    I can update them while the app runs, track changes in Git and back them up.
    """

    def update_course(self, course_code: str, term: str, new_data: dict):
        """
        Write a temporary file first, then replace the old file in one operation.
        """
        course_dir = Path(f"knowledge_base/courses/{course_code}/terms/{term}")
        temp_file = course_dir / "metadata.json.tmp"

        # Write the temporary file.
        temp_file.write_text(json.dumps(new_data, indent=2))

        # Replace the previous file.
        temp_file.replace(course_dir / "metadata.json")

        # The backend detects a change via a watcher or a periodic reload.
        self.reload_index()

    def reload_index(self):
        """
        Reload the index only when it is needed.
        """
        self.index = {}
        for course_dir in Path("knowledge_base/courses").iterdir():
            code = course_dir.name
            self.index[code] = self._load_course_metadata(course_dir)
```

**Why did I leave out SQLite and PostgreSQL?**

| Option | Updates | Version control | Deployment | My pick |
|------|----------|---------|-----------|------|
| **SQLite** | May need migrations | Hard to read a binary diff | Needs a schema | No |
| **PostgreSQL** | More administration | Extra tooling | Needs a service | No |
| **Files** | Replace a file | Plain Git diffs | No setup | Yes |

**What that looks like day to day**

1. **Update a course without stopping the service**
   ```bash
   # Replace the file for a single course.
   cp new_metadata.json knowledge_base/courses/CSC1001/terms/2510/metadata.json
   # A watcher or periodic reload picks up the change.
   ```

2. **See what changed in Git**
   ```bash
   git diff knowledge_base/courses/CSC1001/terms/2510/metadata.json
   # Which courses changed, when and who updated them?
   ```

3. **Make a backup**
   ```bash
   # The whole knowledge base fits in one folder.
   tar -czf knowledge_base_backup_2025-12-24.tar.gz knowledge_base/
   ```

4. **Roll back a change**
   ```bash
   # If I make a mistake, I can revert the commit.
   git checkout HEAD~1 -- knowledge_base/courses/CSC1001/
   ```

**The trade-off in milliseconds**

| Operation | Files | SQLite | PostgreSQL |
|------|-----------------|--------|------------|
| **Read one course** | ~5 ms (file I/O) | ~1 ms (index) | ~2 ms (network and query) |
| **Batch update** | ~50 ms (replace files) | ~20 ms (bulk insert) | ~30 ms (bulk insert) |
| **Version control** | Git | Export first | Export first |
| **Deployment** | No setup | Schema | Service |

With under 2,000 documents I was happy to spend about 5 ms on a read instead of 1 ms. I could make changes without stopping the service and review them in Git.

---

#### 6. Choosing between Gemini 2.5 Flash and 3.0

| | Gemini 2.5 Flash | Gemini 3.0 (Pro) | My choice |
|------|------------------|-------------------|----------|
| **Median response time** | ~1.5 s | ~4 s | Flash for a shorter wait |
| **Reasoning across turns** | Fair, weaker after 3–4 turns | Coherent across 10+ turns | Flash with the last three turns |
| **Cost** | $0.075 per million tokens | $0.35 per million tokens | Flash on my budget |
| **Context window** | 128K | 1M | Flash had enough room |

**Ideas for v1**
- Use **Flash** to identify the question and handle simple lookups.
- Send questions like “Can you plan my semester?” to **Gemini 3.0**.
- Reuse cached context when somebody asks about the same course again.

---

## 📊 Results and feedback

### Performance

| Metric | Target | Result | How I checked |
|------|------|------|----------|
| **Coverage** | >90% | 95.2% (1,493/1,568 courses) | Checked against the SIS course list |
| **Extraction accuracy** | >95% | 96.8% | Manually compared the PDFs and output for a sample of 100 courses |
| **Median response time** | <2 s | 1.7 s | Load test with 500 real questions |
| **95th percentile response time** | <5 s | 3.2 s | Complex questions involving three terms |
| **Availability** | >99% | 99.8% | Two-week beta, including two planned maintenance windows |

### What people said

**From the 15 students in the beta**
> “I can finally ask when a course is running without opening ten tabs.”
> “Much quicker than waiting for a reply from the university office, and the information is accurate.”

**Feedback from Prof. Jianmin Jia**
- He liked the idea of starting with university records instead of collecting course reviews by hand.
- He suggested estimating the workload of a whole semester. What happens if I take A, B and C together?
- He also suggested getting more specific about the parts of a course people find difficult and the mistakes they tend to make.

---

## 🔍 Decisions I’d make again

### 1. Clean up the data first

In my tests, Gemini 2.5 Flash with a clean set of documents did better than GPT-4 with poor or missing context.

Here’s what I recorded on questions about prerequisites.
- GPT-4 without retrieval got 62% right. It often answered from outdated information.
- Gemini Flash with Hybrid Context got 96.8% right.

The next time I have a choice between cleaning the data, tuning a model and trying a different one, I’ll start with the data.

### 2. Tell people when a record is missing

An early version would make up an answer when somebody asked about a course I didn’t have.
```
User: What is URM4160?
Incorrect answer: It’s a course on urban management... (I had no record of it.)
```

**I changed the code to make the missing data explicit.**
```python
if course_code not in knowledge_base:
    return {
        "status": "NOT_FOUND",
        "message": f"I couldn’t find {course_code} in the official records.\n"
                   "1. It might not have run in any of the three terms in 2025–26.\n"
                   "2. The code might have a typo.\n"
                   "Try searching SIS yourself or ask the university office."
    }
```

### 3. Decide what information belongs in the system

I stuck to the university’s programme documents and SIS. I left student reviews from sites like Kayuan out of the first version.

**My reasons**
- I was concerned about privacy and defamation.
- Course reviews are subjective. Two students can mean very different things when they call a course easy.
- The official sources change on a schedule I can keep up with.

**Two ideas I’d want reviewed before going ahead**
- Let students tick a box to say they’d taken a course, without leaving a written review.
- Show anonymised enrolment totals.

---

## 🚀 What I had in mind for v1

### Where v0 fell short

| Limitation | Why | Idea for v1 |
|------|------|-------------|
| **One course at a time** | I hadn’t built comparisons | Add `compare(CSC3100, CSC3160)` |
| **Very little history** | I’d collected only three terms (2025–26 and summer 2026–27) | Go back to 2023–24 and 2024–25 |
| **Everyone gets the same answer** | The recommendations ignore the student’s background | Adjust the weights by major and year |
| **New courses** | No history for a course like CSC4999 | Try zero-shot inference from the syllabus |

### What I wanted to build

#### 1. A semester workload check, suggested by Prof. Jia

Say I type “I’m thinking of taking CSC3100, MAT2040 and PHY1002 this semester.” Here’s an example of the answer I’d like.
- Total credits: 12
- Estimated workload: high (three theory courses)
- Timetable clash: CSC3100 L01 overlaps with MAT2040 L02
- Suggestion: move PHY1002 to next term and take a general education course in its place

**A first sketch**
```python
def analyze_semester_load(courses: List[str], user_profile: dict):
    # 1. Get the timetable.
    schedule = build_schedule_matrix(courses)

    # 2. Check for clashes.
    conflicts = detect_time_conflicts(schedule)

    # 3. Estimate the workload from previous terms.
    workload = estimate_workload(courses, user_profile['gpa'], user_profile['major'])

    # 4. Suggest changes.
    if workload > THRESHOLD:
        alternatives = suggest_lighter_courses(courses)

    return {
        "conflicts": conflicts,
        "workload": workload,
        "suggestions": alternatives
    }
```

#### 2. Let Flash route the harder questions to 3.0

```python
class AdaptiveRouter:
    def route(self, query: str, complexity: int):
        if complexity < 3:  # Times, credits and other quick questions
            return self.gemini_flash.generate(query)
        else:  # Planning a term or comparing several courses
            return self.gemini_3_pro.generate(query)

    def estimate_complexity(self, query: str) -> int:
        # Rules and a small classifier
        if "compare" in query or "plan" in query:
            return 5
        elif "when" in query or "who" in query:
            return 1
        else:
            return 3
```

#### 3. More detail on individual courses

- **Syllabuses.** Collect PDFs from instructors’ personal sites with their permission.
- **Past grades.** Consider grade distributions if the university makes them public and privacy requirements allow it.
- **Prerequisite graph.** Record the links between courses, for example CSC1001 → CSC3100 → CSC3170.

---

## 🎓 What I learned as a first-year student

### Technical skills

**Before this project**
- I thought RAG meant putting a stack of documents into a vector database.
- I didn’t know what a context limit meant in practice.
- I’d never had to handle request limits on a live system.

**Afterwards**
- I could see where combining structured and semantic search helped.
- Picking between Flash and 3.0 made me work through the trade-offs for myself.
- I’d learned how Playwright manages sessions and what I could and couldn’t pickle for multiprocessing on Windows.

### A few other things

**How far to take the first version**
I could have spent a month on a course catalogue scraper. For v0, I went with the smallest version I could put in front of students and used three terms of data to see if they needed it.

**Listening to students**
During testing I kept hearing “Is it running this term?” How many times a course had run in the past mattered much less to people. That changed the order in which I worked on the data.

**Writing it down**
Choosing Flask over FastAPI had seemed obvious at the time. Halfway through writing this post I realised how many decisions like that one I’d made without spelling out what I was giving up. Writing them down helped me understand my own judgement.

---

## 🔗 Appendix

### The stack

| Part | Tool | Version | Why I used it |
|------|----------|------|----------|
| **Front end** | Vanilla JS and Tailwind CSS | - | Lightweight, no build step |
| **Backend** | Flask | 3.0 | A simple REST API and access to Python libraries |
| **LLM** | Gemini 2.5 Flash | - | Fast and affordable |
| **Browser automation** | Playwright | 1.40 | Headless support and lower overhead than Selenium |
| **Data processing** | PyPDF2 and regex | - | Most files already had text |
| **Knowledge base** | Local JSON files | - | Fewer than 2,000 documents |

### Code samples

#### 1. Assembling the context

```python
def build_hybrid_context(course_code: str, user_query: str) -> str:
    """
    Put together a structured prompt for Gemini.

    Args:
        course_code: Course identifier, such as CSC1001.
        user_query: The student's original question.

    Returns:
        A structured prompt string.
    """
    # 1. Read the course details from the programme.
    meta = load_course_meta(course_code)

    # 2. Collect SIS records for several terms.
    terms_data = []
    for term in ["2510", "2520", "2650"]:
        path = f"courses/{course_code}/terms/{term}/metadata.json"
        if os.path.exists(path):
            terms_data.append(load_json(path))

    # 3. Structure the prompt.
    context = f"""
    === Official Course Information ===
    Course Code: {course_code}
    Course Name: {meta.get('name', 'N/A')}
    Description: {meta.get('description', 'No description available')}
    Prerequisites: {meta.get('prerequisites', 'None')}

    === Offering History (Recent 3 Semesters) ===
    {format_terms_summary(terms_data)}

    === User Query ===
    {user_query}

    === Instructions ===
    - Answer based ONLY on the data above
    - If information is missing, say "The official records don’t say."
    - Identify the term (e.g. "According to SIS for the first term of 2025–26...")
    """
    return context
```

#### 2. Calling Gemini with a timeout

```python
import multiprocessing as mp
from multiprocessing import Pipe

def call_gemini_with_timeout(prompt: str, timeout: float = 45.0) -> str:
    """
    Set a hard time limit on the Gemini API call using multiprocessing.

    Args:
        prompt: Input prompt.
        timeout: Time limit in seconds.

    Returns:
        The model’s response as text.

    Raises:
        TimeoutError: No response within the time limit.
    """
    parent_conn, child_conn = Pipe()

    # Use a top-level target function on Windows.
    process = mp.Process(
        target=_mp_runner,
        args=(prompt, child_conn)
    )

    process.start()
    process.join(timeout=timeout)

    if process.is_alive():
        process.terminate()
        process.join()
        raise TimeoutError(f"Gemini call timeout after {timeout}s")

    return parent_conn.recv()

def _mp_runner(prompt: str, pipe):
    """Top-level function for multiprocessing on Windows."""
    model = genai.GenerativeModel("gemini-2.5-flash")
    response = model.generate_content(prompt)
    pipe.send(response.text)
```

---

## 📚 References & Further Reading

1. **RAG Systems**:
   - Lewis et al. (2020). "[Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401)". NeurIPS 2020.

2. **Hybrid Retrieval**:
   - Ma et al. (2023). "[Fine-Tuning LLaMA for Multi-Stage Text Retrieval](https://arxiv.org/abs/2310.08319)". arXiv preprint.

3. **Context Window Management**:
   - OpenAI (2023). "[Best Practices for Prompt Engineering](https://platform.openai.com/docs/guides/prompt-engineering)".

4. **Anti-Scraping Strategies**:
   - Imperva (2022). "[Bot Management Best Practices](https://www.imperva.com/learn/application-security/bot-management/)".

---

## 🏆 Three things I’d like to remember

1. **The data sets a limit on what the system can do.**
   For my RAG setup, getting clean, structured records mattered more than choosing between GPT-4 and Gemini.

2. **Make missing information obvious.**
   I’d much rather get an “I don’t know” (`[NORESULT]`) than something the model made up.

3. **Use the first version to answer a question.**
   I can spend two weeks finding out whether students want a feature before I put three months into a course catalogue scraper.

---

## 📚 What I studied on the way to v2

Between late November and mid-December, I spent more time on a few things I’d only touched on in the MVP.

### Collecting and processing data
- **Playwright.** I worked through the documentation on browser automation, session handling and request limits.
- **Gemini Vision API.** I tried reading PDFs and images with a model that could use both the text and the layout.
- **Regular expressions and AI.** I looked for a way to improve extraction accuracy without paying for a model call on everything.

### Engineering
- **Multiprocessing on Windows.** I learned how Python serialises objects and passes them between processes with pipes and queues.
- **Handling failures.** I read about exponential backoff and circuit breakers.
- **Data structures.** I worked on a JSON schema that could grow by course and term.

### Improving retrieval
- **Context windows.** I experimented with loading only the records a particular question called for.
- **Hybrid retrieval.** I combined exact course code lookups with semantic search over descriptions.

---

## 🙏 Thanks

- **Prof. Ming Yan and Prof. Jianmin Jia** gave me technical and product advice at several points in the project. Their suggestions about data quality and what to do when something goes wrong shaped a lot of the design.
- **My teammates** helped collect programme PDFs, put the course lists in order and test the early versions. A lot of what I changed later came out of those first tests.

---

*The Holistic Assistant repository for this version was private.*
*You can reach me at [125090445@link.cuhk.edu.cn](mailto:125090445@link.cuhk.edu.cn).*
