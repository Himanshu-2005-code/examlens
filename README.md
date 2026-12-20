# ExamLens

**Your past papers already know what's coming.**

ExamLens reads a few years of a course's exam papers and tells you what the exam keeps asking. It groups every question by topic, finds questions that repeat across years, estimates how likely each topic is to appear in the next paper, and turns that into a day-by-day revision plan.

Everything runs in your browser. Papers are never uploaded, there is no account, and no API key is needed.

**Live demo:** https://examlens-kappa.vercel.app (click **Try with sample papers** for an instant demo)

![Overview: must-do topics and topic × year heat map](docs/overview.png)

## Why

Every student does this by hand before an exam: spread out five years of papers and try to spot the patterns. It takes hours and it's easy to miss things. A question bank of 60–300 questions is small enough to analyse properly, in milliseconds, on the student's own laptop.

## What it does

| Feature | What you get |
|---|---|
| **PDF and text import** | Drop PDFs or paste text. Questions, sub-parts (`(a)`, `ii)`) and marks (`[5]`, `(6 marks)`, `(2x5)`) are read automatically. |
| **Topic discovery** | Questions are grouped into topics with readable labels (e.g. "ACID Properties · Transaction"). No topic list is needed in advance. |
| **Repeated questions** | Near-identical questions asked in different years, with every year and question number they appeared. |
| **Prediction** | Each topic's chance of appearing in the next paper, its trend (rising / steady / fading / new) and the marks it is expected to carry. |
| **Topic × year heat map** | Marks per topic per year at a glance, with the prediction as the last column. |
| **Syllabus check** | Paste the syllabus to see which units are hot, which were asked before, and which were **never** examined. |
| **Revision plan** | Pick the exam date and hours per day. Time is split by expected marks, top topics get a spaced second pass, and the last day is a timed mock paper made of the most-repeated questions. Tick sessions off; progress is saved. |
| **Export** | Download the whole report and plan as Markdown, or print the plan. |

![Revision plan](docs/plan.png)

## How it works

```mermaid
flowchart LR
  A[PDF / text] -->|pdf.js, in browser| B[Question splitter]
  B -->|questions + marks + year| C[Normaliser]
  C -->|tokens + bigrams| D[TF-IDF vectors]
  D --> E[Average-linkage clustering]
  E --> F[Topics]
  F --> G[Repeat finder]
  F --> H[Recency-weighted predictor]
  H --> I[Revision planner]
  F --> J[Syllabus matcher]
```

1. **Read** (`src/lib/pdf.ts`, `src/engine/split.ts`). pdf.js extracts text and rebuilds lines from each text item's position. A line-based parser finds main questions and sub-parts, reads marks off the end, and copies a question's lead-in ("Consider the following schedule…") into its short sub-parts so they keep their topic.
2. **Normalise** (`src/engine/text.ts`). Lower-casing, a conservative suffix stemmer, and removal of English stopwords *and exam instruction words* ("explain", "compare", "marks"). Inline schemas like `Employee(eid, name, salary)` and FD notation like `AB->C` are stripped, because those names are specific to one question and would pull same-topic questions apart. Adjacent-word bigrams are added so "foreign key" is a feature of its own.
3. **Vectorise** (`src/engine/vectors.ts`). Sparse TF-IDF with sub-linear term frequency and smoothed IDF. Terms that occur in only one question are damped, since they can't link it to anything else. Vectors are L2-normalised so a dot product is cosine similarity.
4. **Cluster** (`src/engine/cluster.ts`). Average-linkage agglomerative clustering on cosine similarity, stopping at a threshold (adjustable in the UI as Broad / Balanced / Narrow). Linkage sums are updated incrementally on each merge. A second, stricter pass inside each topic finds repeated questions.
5. **Predict** (`src/engine/analyze.ts`). For each topic, `P(next) = (Σ wᵧ·appearedᵧ + 1) / (Σ wᵧ + 2)` with `wᵧ = 0.75^(age in papers)`: a Beta(1,1) prior with exponential recency decay, so a topic asked in the last three papers outranks one asked only in the first three. Expected marks = `P(next) × average marks when asked`. Trend compares the newer half of the papers with the older half.
6. **Plan** (`src/engine/plan.ts`). First passes take 80% of the time, split by the square root of expected marks so small topics still get a slot. The top third of topics get a second revision pass near the end (spaced repetition), and the final day is a mock paper.
7. **Syllabus** (`src/engine/syllabus.ts`). Each syllabus line is matched to topics by cosine similarity, ignoring words common to the whole paper (like "database" in a DBMS course). A broad unit can cover several topics. A unit only counts as asked if most of its own words appear in the matched topics.

Analysis runs in a **Web Worker**, so the page stays responsive on large question banks. pdf.js is **lazy-loaded** only when a file is added.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 33 unit tests (Vitest)
npm run lint     # oxlint
npm run build    # type-check + production build
```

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
    __tests__/     unit tests
  lib/             browser glue: pdf.js, Web Worker, export
  components/      React views
  data/samples.ts  five sample papers for the demo
```

## Tech

React 19, TypeScript, Vite, pdf.js, Vitest, oxlint, GitHub Actions. No backend and no external AI service: the NLP is implemented from scratch in about 850 lines of TypeScript.

## Limitations

- Scanned (image-only) PDFs have no text layer; paste their text instead. OCR in the browser is a planned next step.
- Predictions come from patterns in the papers you add, not from the examiner. They show priorities, not promises.
- Topic labels are built from the most distinctive shared words, so they're sometimes terse.

## Next steps

- In-browser OCR (Tesseract.js) for scanned papers.
- Optional small sentence-embedding model for paraphrased questions.
- Share a course's analysis with classmates through a link.
- Spaced-repetition flashcards for repeated questions.

## Sample data

The five DBMS papers in `src/data/samples.ts` were written for this project in the style of an undergraduate end-semester exam. They are not copied from any university's papers.

## License

MIT © 2026 Himanshu
