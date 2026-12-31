# Jiarui (Jasper) Lou · 娄家瑞

My personal website in [English](https://jasperjlou.me/) and [中文](https://jasperjlou.me/zh/). I study computer science and engineering at CUHK-Shenzhen. I’m interested in machine learning and human–AI interaction, especially how agents learn and reason and how to evaluate them.

The [research page](https://jasperjlou.me/research/) describes my experiments, what I measured and what I still want to find out. The [projects](https://jasperjlou.me/projects/), [notes](https://jasperjlou.me/notes/) and [background](https://jasperjlou.me/about/) have their own pages.

## Site topology

```mermaid
flowchart LR
    P[Project content\nMarkdown / structured frontmatter] --> A[Astro content collections]
    N[Notes / dated posts] --> A
    H[Homepage / site metadata] --> A
    T[TinaCMS local editor] --> P
    T --> H

    A --> B[Astro static build]
    B --> C[Validation\nAstro check + CI]
    C --> G[GitHub Actions deploy]
    G --> S[GitHub Pages]
    S --> D[jasperjlou.me]
```

## Current stack

- **Astro 7** for the static site and content collections.
- **TinaCMS** for local visual/content editing.
- **TypeScript** for site data and components.
- **GitHub Actions** for validation and deployment.
- **GitHub Pages** with the custom domain `jasperjlou.me`.
- Node.js **24+** as declared by the repository.

## Content structure

| Path | Purpose |
| --- | --- |
| `src/content/projects/`, `src/content/projects-zh/` | English project records and corresponding Chinese text |
| `source/_posts/`, `source/_posts-en/` | Chinese originals and their English versions, paired by filename |
| `src/content/home/` | English (`home.json`) and Chinese (`zh.json`) profiles |
| `src/pages/` | Astro page routes |
| `src/components/` | Reusable page/project components |
| `src/data/` | Site metadata and project grouping |
| `tina/` | TinaCMS collections and editing schema |
| `.github/workflows/` | CI and GitHub Pages deployment |

## Publishing in both languages

| Content | English | 中文 |
| --- | --- | --- |
| Profile | `/` | `/zh/` |
| Research | `/research/` | `/zh/research/` |
| Projects, notes, archives, tags, categories and about | Existing paths | Same paths prefixed with `/zh` |
| Dated posts | `/en/YYYY/MM/DD/slug/` | Original `/YYYY/MM/DD/slug/` |
| Feed | `/en/rss.xml` | Original `/rss.xml` |

The language switch and alternate links use the same route helpers. Keep the same heading levels in both versions of each post so readers can switch languages mid-article. Dates, project associations, categories, tags and slugs come from the Chinese original. A new post can appear in Chinese before its English version is ready.

The English project record owns the review date, links, metrics and images. Pair it with Chinese copy using the same filename and order of images, references and metrics. Leave the repository URL blank for private projects and include only material cleared for publication. See [the editing guide](BLOG_EDITING_GUIDE.md) for the authoring workflow.

## Local development

```bash
npm ci
npm run dev
```

Run the site without the Tina editing layer:

```bash
npm run dev:site
```

Validate a production build:

```bash
npm run validate
```

## Branch and deployment model

The repository's default branch is `source`. Source content and site code are maintained there, while GitHub Actions builds and deploys the public site. Generated deployment output should not be edited as the source of truth.

### Production Tina Home preview

Both home documents can be edited in Tina. The live preview targets the English homepage. GitHub Pages publishes the site, Tina editor and `/tina-preview/home.json`. Astro generates that artifact from the public Home query and the same components used on the homepage. A Cloudflare Workers Free route at `jasperjlou.me/tina-island/home` reads it and renders each draft in memory. The response uses `Cache-Control: no-store`.

The daily Pages check runs `python3 scripts/check-production-pages.py --preview`. It opens the published home form, renders a temporary edit and checks that the public homepage stays unchanged. It requires no Tina credentials. The Pages release check omits `--preview` so an independent Worker outage cannot roll back a healthy static site.

The Worker source is [cloudflare/tina-home-preview.js](cloudflare/tina-home-preview.js). Deploy changes to that file to the `jasper-tina-home-preview` Worker in the Cloudflare dashboard. Keep its route exact and leave `workers.dev` and preview URLs disabled. Normal Home content and layout changes use the existing Pages workflow. To roll back the Worker, restore its previous version or remove that single route to disable live preview.
