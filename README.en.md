# Cancan

**AI Agent Full-Stack Developer · Founder & Independent PI, REM Lab**

Building AI products for real-world workflows, and exploring character creation and sound through independent research.

[中文](README.md) · **English**

**[Visit my website ↗](https://furinaaa-cancan.github.io/cancan-portfolio/)**

Public website: https://furinaaa-cancan.github.io/cancan-portfolio/

## Selected Work

### Legal Advertising Compliance Agent

An AI workspace for law firms reviewing advertising compliance. It connects the work after an AI-generated draft—verification, revision, sign-off, and final delivery—into a complete workflow.

Developed in collaboration with 上海中申律师事务所 (Shanghai Zhongshen Law Firm). The legal team contributes business rules, real review samples, and professional feedback. I handle product design, AI workflows, full-stack development, system integration, evaluation, and deployment.

The central questions: how to make AI judgments traceable to evidence, keep edits within their intended scope, and deliver results that fit real business processes.

[Explore the project ↗](https://furinaaa-cancan.github.io/cancan-portfolio/projects/legal-ai/)

### REM Lab

**Resonance · Embodiment · Musicality**

An independent research group at Glass Bead Academy, founded by Cancan to explore the visual, vocal, and musical expression of virtual characters.

**Live2D · An entirely AI-based creation workflow**

Using Codex to explore illustration, layer separation, modeling, and animation from scratch for livestreaming and creator-led video content. The focus includes character identity, facial expressions, lip sync, motion control, and playful, exaggerated performance.

**AI Voice · Character voices**

Exploring dataset preparation, character speech synthesis, and multilingual expression, with attention to voice consistency, natural pronunciation, and emotional delivery.

**AI Singing · Musical expression**

Connecting vocal separation, voice conversion, phrase-by-phrase refinement, and mixing, then improving the results through comparative listening.

Current work includes a series on Live2D virtual characters, jelly-like eyes, four-corner head-pose synthesis, full hair assembly, and AI singing covers, alongside independent experiments in interactive 3D scenes.

[Explore REM Lab and selected works ↗](https://furinaaa-cancan.github.io/cancan-portfolio/projects/rem-lab/)

## Glass Bead Academy

**Bring knowledge together. Bring creation into everyday life.**

We look for connections across code, images, voice, and music. Curiosity raises the questions; experiments help clarify them; the results become works that people can watch, hear, and interact with.

The academy is self-invented. The research is taken seriously.

## Join & Collaborate

REM Lab welcomes **interns, graduate students, and research collaborators** who are here out of genuine interest in the work.

Bring something you have made, or a question you want to explore. We value people who experiment, document their process, exchange ideas, and keep refining their work.

Contact: [cancansauce@163.com](mailto:cancansauce@163.com)

Tell us about your background, your interests, and what you would like to build together.

## About This Repository

This repository contains the pages, styles, interactions, and presentation assets for my personal website. It is built with plain HTML, CSS, and JavaScript. HTML pages are published through GitHub Pages; images, videos, fonts, CSS, and JavaScript are served from Alibaba Cloud OSS. See the [OSS deployment guide](tools/OSS_DEPLOY.md) for asset updates.

| Path | Contents |
| --- | --- |
| `index.html` | Personal profile and project links |
| `projects/legal-ai/` | Legal Advertising Compliance Agent project page |
| `projects/rem-lab/` | REM Lab, selected works, and academy philosophy |
| `assets/` | Styles, scripts, fonts, and media |
| `docs/` | Design references and supporting notes |

### Local Preview

With Python 3 installed, run this command from the repository root:

```bash
python3 tools/preview.py 8767
```

Open [http://127.0.0.1:8767/](http://127.0.0.1:8767/) in your browser. No build step is required. By default, the preview reads DAW media from the published release and the workshop game from its own site. To use local files, append `--daw-project "path/to/multitrack-project"` and/or `--workshop "path/to/workshop-checkout"` to the command. The server verifies the DAW release and serves the workshop from its `app/dist` and `fruit-atlas/models` directories.
