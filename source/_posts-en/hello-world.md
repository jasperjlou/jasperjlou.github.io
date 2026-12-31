---
title: My first post, a little late for the start of Holistic Assistant
description: The day I got this blog online, I was already working on a course planner that could read our degree requirements and look up courses in SIS.
stage: Getting started
---

Today I finally set up this blog and published something on it for the first time.

I’d actually been working on `Holistic Assistant` for a while before that. I want to build an AI academic adviser for students at CUHK-SZ. At the moment, half the information you need is buried in programme PDFs and the rest is in SIS. My idea is to put the two together so that you can ask questions about your courses and work out a plan for your degree.

<!-- more -->

What I’d really like is for it to understand how courses fit together here and give you useful advice while you still have time to change your mind about what to take.

So this is the first entry. I’ll keep writing as I go, from **v0** to **something people can actually use**.

---

## 📚 What I’ve been learning

A few weeks before I started the project, I began working through the things I’d need to build it.

- **Flask** — I started with the official Quickstart and learned how to design a REST API.
- **Gemini API** — I went through the Google AI docs to figure out how to call the model.
- **PDF parsing** — I tried PyPDF2 and looked into the common problems with extracting text.
- **Front end** — I started learning Tailwind CSS and modern JavaScript (ES6+).

---

## 🙏 Thanks

Thanks to **Prof. Ming Yan** and **Prof. Jianmin Jia** for their advice and support early on, and to my **teammates** who helped collect the programme PDFs and other course information.

---

## Hexo quick start (for my future self)

### Create a post

``` bash
$ hexo new "My New Post"
```

### Preview locally

``` bash
$ hexo server
```

### Generate the static files

``` bash
$ hexo generate
```

### Deploy

``` bash
$ hexo deploy
```
