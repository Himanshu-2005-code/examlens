# ExamLens

**Your past papers already know what's coming.**

ExamLens reads a few years of a course's exam papers and tells you what the exam keeps asking. It groups every question by topic, finds questions that repeat across years, estimates how likely each topic is to appear in the next paper, and turns that into a day-by-day revision plan.

Everything runs in your browser. Papers are never uploaded, there is no account, and no API key is needed.

**Live demo:** https://examlens-kappa.vercel.app (click **Try with sample papers** for an instant demo)

![Dashboard: today's sessions, progress, must-do topics](docs/overview.png)

| Topic page | Mock exam marking | Dark mode | Phone |
|---|---|---|---|
| ![Topic page](docs/topic.png) | ![Exam marking](docs/exam-mode.png) | ![Dark mode](docs/dark.png) | ![Phone](docs/mobile.png) |


| | |
|---|---|
| ![Welcome page with the 3D paper scene](docs/screenshots/0-thumbnail-dark.png) | ![Home: what we found](docs/screenshots/2-dashboard.png) |
| ![Ask your papers: matching by meaning with on-device AI](docs/screenshots/3-ask-your-papers.png) | ![Accuracy check on your own papers](docs/screenshots/4-accuracy-check.png) |

## Why

Every student does this by hand before an exam: spread out five years of papers and try to spot the patterns. It takes hours and it's easy to miss things. A question bank of 60–300 questions is small enough to analyse properly, in milliseconds, on the student's own laptop.

## How a student moves through it

1. **Welcome** → "Set up my course" (or "Try the demo in one click").
2. **Set up a course** — three steps: course and exam date → past papers → syllabus (optional).
3. **Home** opens with "Here's what we found" (topics, likeliest topics, repeats, measured accuracy) and a **Your next step** card that always shows the single most useful action.
4. The menu follows the journey: **1 · Learn what matters** (Topics, Repeated questions, Syllabus check, Accuracy check) → **2 · Prepare** (Practice, Mock exam, Revision plan, Focus timer) → **Library** (Past papers, My courses). Every page ends with a **Next step** link to the following one.

## What it does

| Feature | What you get |
|---|---|
| **PDF, scan, photo and text import** | Drop PDFs or phone photos, or paste text. Scanned papers are read with on-device OCR (Tesseract, self-hosted). Questions, sub-parts (`(a)`, `ii)`) and marks (`[5]`, `(6 marks)`, `(2x5)`) are read automatically. |
| **Topic discovery** | Questions are grouped into topics with readable labels (e.g. "ACID Properties · Transaction"). No topic list is needed in advance. |
| **Repeated questions** | Near-identical questions asked in different years, with every year and question number they appeared. |
| **Prediction** | Each topic's chance of appearing in the next paper, its trend (rising / steady / fading / new) and the marks it is expected to carry. |
| **Due topics** | Topics asked on a regular cycle (e.g. every other year) whose turn is next. |
| **Accuracy check** | ExamLens hides your latest paper, predicts it from the older ones, and shows how many marks its top topics would have covered, against picking topics at random. Measured on *your* papers, not a marketing number. |
| **Predicted mock paper** | A full paper in the same layout and marks as your latest one, filled with the likeliest topics in their usual wording. Print it and sit it timed. |
| **Practice mode** | Flashcards of the likeliest questions. Rate each "don't know / shaky / know"; the revision plan gives weak topics more time. |
| **What the paper asks for** | Mix of question types (theory, numerical, code, diagram) and Bloom's levels (remember → create), by marks. |
| **Expected marks share** | Chapter weightage for the next paper. |
| **Topic × year heat map** | Marks per topic per year at a glance, with the prediction as the last column. |
| **Syllabus check** | Paste the syllabus to see which units are hot, which were asked before, and which were **never** examined. |
| **Revision plan** | Pick the exam date and hours per day. Time is split by expected marks and your practice ratings, top topics get a spaced second pass, and the last day is a timed mock paper. Tick sessions off; progress is saved. |
| **Export and share** | Add the plan to Google/Apple/Outlook calendar (.ics), download Markdown, print, or copy a share link for classmates. The papers travel inside the link's `#fragment`, which browsers never send to a server. |
| **Works offline** | Installable app (PWA). After the first visit it works without internet. |
| **Mock exam mode** | Sit the predicted paper under a timer, write answers in the app, then mark yourself: ExamLens ticks the terms past questions use and checks length, suggests a mark, and keeps your score history. |
| **Topic pages** | Every topic gets its own page: chance of appearing, marks by year, every past question, your own notes, a confidence rating and an answer-writing box. |
| **Focus timer** | A Pomodoro timer linked to today's sessions, with study time tracked over the week. |
| **Several courses** | Keep separate papers, plans and progress for each subject; switch from the sidebar. |
| **Edit papers** | Fix OCR mistakes in-app, with a live preview of how each question is read. |
| **Settings** | Dark mode, large text, timer lengths, backup and restore, reset. A built-in Help & FAQ page covers everything else. |

![Accuracy check: predicting 2024 and 2025 from earlier papers](docs/accuracy.png)

## Your data, profiles and saving

- **Saved automatically, on your device.** Every change is written to the browser's local storage the moment you make it, and a "✓ Saved" sign confirms it. There is no server and no database, so papers, notes and progress never leave the device.
- **No accounts.** There's nothing to sign up for. Each subject is a **course** with its own papers, plan, notes and scores; an optional name in Settings personalises the dashboard.
- **Moving and sharing.** Settings → Download backup / Restore from backup moves everything to another device. "Share" makes a link that carries the papers in its `#fragment`.
- **What the dashboard is for:** it's the home screen that answers "what should I do now?" — today's sessions to tick off, progress (plan, practice, last mock score, focus time), the must-do topics and the topic × year heat map, plus a getting-started checklist for new users.

## How it compares

We looked at the live tools students use today: ANALYXX, PaperPredictor, AI Exam Analyzer, Prepzy PYQ, StudyFriend, and open-source projects such as PYQ Lens and PYQ Radar.

| | Typical AI PYQ tools | ExamLens |
|---|---|---|
| Where your papers go | Uploaded to a server / LLM | Stay on your device (OCR included) |
| Account, limits, price | Sign-up, daily caps or paid tiers | None |
| Accuracy | A fixed claim ("94%", "98%") | Measured on your own papers, compared with random |
| Why a topic is predicted | Hidden | Every year it appeared, its marks, trend and cycle |
| Works for any university course | Often tuned to JEE/NEET/CBSE | Any course: topics are discovered, not looked up |
| Offline | No | Yes |
| Mock paper, practice, plan, calendar | Some, in separate places | All linked: practice ratings reshape the plan |

![Predicted mock paper](docs/mock-paper.png)

## How it works

```mermaid
flowchart LR
  A[PDF / text] -->|pdf.js, in browser| B[Question splitter]
  B -->|questions + marks + year| C[Normaliser]
  C -->|tokens + bigrams| D[TF-IDF vectors]
  B -->|question text| M[On-device AI: MiniLM embeddings]
  D --> E[Average-linkage clustering on hybrid similarity]
  M --> E
  E --> F[Topics]
  F --> G[Repeat finder]
  F --> H[Recency-weighted predictor]
  H --> I[Revision planner]
  F --> J[Syllabus matcher]
```

1. **Read** (`src/lib/pdf.ts`, `src/engine/split.ts`). pdf.js extracts text and rebuilds lines from each text item's position. A line-based parser finds main questions and sub-parts, reads marks off the end, and copies a question's lead-in ("Consider the following schedule…") into its short sub-parts so they keep their topic.
2. **Normalise** (`src/engine/text.ts`). Lower-casing, a conservative suffix stemmer, and removal of English stopwords *and exam instruction words* ("explain", "compare", "marks"). Inline schemas like `Employee(eid, name, salary)` and FD notation like `AB->C` are stripped, because those names are specific to one question and would pull same-topic questions apart. Adjacent-word bigrams are added so "foreign key" is a feature of its own.
3. **Vectorise** (`src/engine/vectors.ts`). Sparse TF-IDF with sub-linear term frequency and smoothed IDF. Terms that occur in only one question are damped, since they can't link it to anything else. Vectors are L2-normalised so a dot product is cosine similarity.
4. **Understand meaning, with on-device AI** (`src/lib/ai.worker.ts`, `src/lib/ai.ts`). Hugging Face's [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) sentence model runs in the browser through **Transformers.js** (ONNX Runtime WebAssembly, bundled with the site; only the 23 MB model weights download once from the Hugging Face Hub and are then cached). Each question becomes a 384-dimension meaning vector. Similarity is a blend: `0.5 × keyword cosine + 0.5 × rescaled meaning cosine` (`hybrid` in `vectors.ts`), so "What makes a bank transfer all-or-nothing?" joins "Explain atomicity". Results appear instantly from keywords, then the AI pass replaces them when ready. If the model can't load, keyword matching stays — nothing breaks. On the sample's 3 held-out years the AI raised marks covered by the top topics from **37% to 45%** and the hit rate from **78% to 89%**, and the gain held across nearby settings (weights 0.35–0.65).
5. **Cluster** (`src/engine/cluster.ts`). Average-linkage agglomerative clustering on cosine similarity, stopping at a threshold (adjustable in the UI as Broad / Balanced / Narrow). Linkage sums are updated incrementally on each merge. A second, stricter pass inside each topic finds repeated questions.
6. **Predict** (`src/engine/analyze.ts`). For each topic, `P(next) = (Σ wᵧ·appearedᵧ + 1) / (Σ wᵧ + 2)` with `wᵧ = 0.75^(age in papers)`: a Beta(1,1) prior with exponential recency decay, so a topic asked in the last three papers outranks one asked only in the first three. Expected marks = `P(next) × average marks when asked`. Trend compares the newer half of the papers with the older half.
7. **Plan** (`src/engine/plan.ts`). First passes take 80% of the time, split by the square root of expected marks so small topics still get a slot. The top third of topics get a second revision pass near the end (spaced repetition), and the final day is a mock paper.
8. **Cycles** (`cycleOf` in `analyze.ts`). If a topic's appearances are a fixed gap of 2+ papers apart and the next paper is on that gap, it is marked due and its probability is raised to at least 0.6.
9. **Accuracy check** (`src/engine/backtest.ts`). For each of the last three years (each with at least two earlier papers): run the whole pipeline on earlier papers only, match the hidden paper's questions to the learned topics, and report the share of its marks in the top 30% of topics, the share that k random topics would get on average, and the share on never-seen topics.
10. **Mock paper** (`src/engine/mockPaper.ts`). Copies the latest paper's slots and fills each with the likeliest unused topic whose usual marks fit.
11. **Question classification** (`src/engine/classify.ts`). Transparent verb and pattern rules for question type and Bloom's level.
12. **Syllabus** (`src/engine/syllabus.ts`). Each syllabus line is matched to topics by cosine similarity, ignoring words common to the whole paper (like "database" in a DBMS course). A broad unit can cover several topics. A unit only counts as asked if most of its own words appear in the matched topics, or, with AI on, its meaning clearly matches (cosine ≥ 0.6).
13. **Ask your papers** (`src/engine/search.ts`). The student's own question is embedded and ranked against every past question by the same hybrid similarity.

Analysis and the accuracy check run in a **Web Worker**, so the page stays responsive on large question banks. pdf.js and the OCR engine are **lazy-loaded** only when a file needs them; the OCR engine and English model are copied from npm into `public/ocr` at build time (`scripts/copy-ocr.mjs`), so no third-party CDN is involved.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 64 unit tests (Vitest)
npm run e2e      # 19 browser tests (Playwright): every page, saving, uploads + OCR, exam, timer, sharing, backup, phone, accessibility
npm run lint     # oxlint
npm run build    # type-check + production build
```

## Testing and quality

- **71 unit tests** cover semantic search, the hybrid AI similarity (including paraphrases with no shared words),  parsing, stemming, TF-IDF, clustering, prediction, cycles, the accuracy check, the mock paper, marking, the planner, calendar export, share links, saving and restoring data, and the focus timer.
- **28 browser tests**, plus a **real-model AI test** that loads the actual MiniLM model in Chrome and checks that "how does the database come back after a crash" finds the recovery questions. The browser tests run the real production build in Chrome: every page opens without errors; ratings, notes, plan ticks and settings survive a reload; a course is made from pasted papers; a PDF and a photo are read (the photo by OCR); a paper is corrected and the analysis updates; a mock exam is sat, marked and kept, and an unfinished one survives leaving the page; the focus timer keeps running across pages and logs its minutes; courses are added, renamed, switched and deleted; a share link opens in another browser; a backup is downloaded and restored; back/forward work; on a phone the menus reach every page with nothing wider than the screen; Ask your papers works; the light/dark switch, accent and animation settings persist; and with Hugging Face unreachable the app says so and keeps working; and the welcome page never scrolls sideways at any width.
- **Accessibility:** an automated axe-core scan (WCAG 2.1 A/AA) of every page, in light and dark mode, must find no serious problems. Keyboard focus is always visible and motion stops for users who ask for reduced motion.
- **Resilience:** if a browser blocks the analysis worker, the analysis runs on the main thread; if a page crashes, it shows a recovery message instead of a blank screen; corrupt saved data is ignored rather than breaking the app.
- **CI** runs lint, unit tests, the build and the browser tests on every push.

## Scale

Clustering is average-linkage, so time grows quickly with the number of questions. Measured on a laptop: 100 questions in ~60 ms, 300 in ~150 ms, 600 in ~0.6 s, 1,000 in ~3.7 s — all in a background worker. A typical course (5–10 papers, 100–200 questions) is analysed instantly. Beyond a few thousand questions the first thing to break is clustering time; the fix would be to pre-group questions by shared rare terms before clustering.

## Project layout

```
src/
  engine/          pure TypeScript, no DOM: the whole analysis pipeline
    text.ts        normalising, stemming, features
    split.ts       paper → questions, marks, year
    vectors.ts     TF-IDF and cosine similarity
    cluster.ts     average-linkage agglomerative clustering
    analyze.ts     topics, repeats, predictions
    syllabus.ts    syllabus coverage
    plan.ts        revision planner
    backtest.ts    accuracy check on held-out papers
    mockPaper.ts   predicted paper
    classify.ts    question type and Bloom's level
    marking.ts     key-term and length check for self-marking
    __tests__/     unit tests
  lib/             browser glue: pdf.js, OCR, Web Worker, export, share links
  state/           multi-course store (localStorage), hash router, analysis hook
  pages/           one file per page: dashboard, plan, practice, exam, focus, topics, …
  components/      shared views: app shell and menus, charts, answer box
  data/samples.ts  five sample papers for the demo
```

## Tech

React 19, TypeScript, Vite, pdf.js, Tesseract.js (self-hosted), Workbox PWA, lz-string, Vitest, oxlint, GitHub Actions. Hugging Face Transformers.js with all-MiniLM-L6-v2 for on-device AI. No backend and no API key: the keyword NLP is implemented from scratch in TypeScript, and the AI model runs in the browser.

## Limitations

- OCR quality depends on the scan; blurry photos may need a quick fix in the paper list's text.
- Share links hold the papers' text, so very large question banks make long links.
- Predictions come from patterns in the papers you add, not from the examiner. They show priorities, not promises.
- Topic labels are built from the most distinctive shared words, so they're sometimes terse.

## Next steps

- AI-generated model answers from a small on-device language model, with sources from the student's notes.
- Spaced-repetition scheduling of practice cards across days.
- Hindi and other languages for OCR and stopwords.

## Sample data

The five DBMS papers in `src/data/samples.ts` were written for this project in the style of an undergraduate end-semester exam. They are not copied from any university's papers.

## License

MIT © 2026 Himanshu
