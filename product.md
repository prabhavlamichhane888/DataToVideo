# Product — Spreadsheet to Video (MVP)

Companion to `engineering.md`. This is the "what + why"; engineering is the "how."

## Overview

SaaS that turns spreadsheet data into professionally animated infographic videos with
no video-editing software. Flow: pick template → download fixed `.xlsx` → fill data →
upload → customize → pay → render → download MP4.

Template-based motion graphics via **Remotion** — not AI image/video generation.
Predefined templates (not arbitrary CSV) keep data entry simple and output consistent.

**Positioning:** "Turn spreadsheet data into animated infographic videos."

**Templates:** Ranking · Leaderboard · Comparison · Bar Chart Race · Timeline.
Example outputs: richest companies, largest countries by population, GDP comparison,
strongest militaries, most valuable brands, top AI models, population growth, market
share evolution.

## Target users

Faceless YouTube creators (finance / geography / education / business / tech / stats),
educators and researchers, and social creators (YouTube, TikTok, Reels). They already
have the information but don't want to animate charts by hand.

**Not for:** video editors, motion designers, data analysts, Excel power users.

## Problem

Infographic videos today need research, chart design, manual animation, editing in
Premiere/After Effects/CapCut, then export tuning — slow and skill-heavy. Many creators
have the data but no efficient path to professional animated output.

## Jobs to be done

1. Turn a structured dataset into a publish-ready infographic video, no editor.
2. Present rankings / comparisons / historical change in a format viewers grasp fast.
3. Automate repetitive animation work to publish more, faster.
4. Get professional motion-graphics quality suitable for public publishing.

## User workflow

1. **Select template** — the type fixes the spreadsheet schema and animation style.
2. **Download spreadsheet** — predefined columns + example rows; structure is fixed.
3. **Enter data** — fill the sheet; required fields and formats are guided. User may
   edit the example rows or replace them entirely.
4. **Upload** — server validates required columns, data types, missing values, row cap,
   template compatibility. On failure → clear field-level errors; rendering is blocked.
5. **Configure** — video title, theme (colors/styling), aspect ratio:
   YouTube Landscape 16:9 or YouTube Shorts 9:16. Animation behavior stays fixed.
6. **Pay** — one render = one paid unit. Rendering cannot begin until payment succeeds.
7. **Render** — automatic; user can leave and return. Status: draft → awaiting payment →
   queued → rendering → completed / failed.
8. **Download** — MP4 ready to publish, no extra editing.

## Functional requirements

- **Templates:** system provides predefined templates, each defining spreadsheet
  structure, animation style, scene sequence, and layout. Users cannot edit internals.
- **Validation:** server validates required fields, types, row limits, and template
  compatibility before rendering; blocks rendering on failure.
- **Customization:** title, theme, aspect ratio only. Animation is fixed per template.
- **Payment:** required before generation; success unlocks rendering for that project.
- **Rendering:** auto-convert sheet data into animated scenes per template → MP4.
- **Status tracking:** user can view current state at any time.
- **Delivery:** completed MP4 available for download from the platform.

## Success metrics

MVP succeeds if: a video is generated in **under 5 minutes**; the whole workflow needs
no editing software; output is YouTube-publish quality; users report meaningful time
savings; users are willing to pay for exports — validating demand for spreadsheet-driven
infographic video generation as a foundation for a larger creator SaaS.

## Scope / roadmap

**MVP (ship first):** the workflow above for the 5 templates, Stripe-gated, MP4 download,
status polling. Nothing else.

**Out of scope for MVP — do not build:**

- *V1 (usability/retention):* auth profiles, generation history, saved projects, more
  templates, brand presets, background music, pre-render preview, duplicate project.
- *V2 (AI-assisted):* CSV upload, Google Sheets / Wikipedia / public-dataset import,
  AI sheet generation, auto icon/image retrieval, auto narration + voices, auto Shorts.
- *V3 (comparison engine):* topic → dataset, AI rankings/comparisons, research layer,
  "Claude vs GPT"-style generation, rankings without spreadsheet input.
- *Later:* documentary story engine, AI cinematic video, full editor, template
  marketplace, team collaboration, multi-platform publishing, SEO/thumbnail gen, agency.

**Why this order:** the MVP pipeline (Remotion templates, render pipeline, payments, user
management, asset + export infra) is reused by every later layer:
Spreadsheet→Video → Dataset→Video → Topic→Dataset→Video → Topic→Story→Documentary.
