# Class 10 Recall — CBSE Study Buddy

A fast, mobile-first, static active-recall website for **CBSE Class 10 Board Exams** covering **Chemistry**, **Biology**, and **Social Science** (History, Geography, Political Science, Economics).

Built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero backend, zero build step. Progress is saved locally in the browser using `localStorage`.

---

## Features
1. **Home & Unit-Grouped Chapter Lists:** Three subject tiles with per-chapter progress bars and overall due-card stats.
2. **Spaced-Repetition Flashcards:** Rate each card (*Missed it* / *Almost* / *Got it*). Missed cards return sooner within the session and reset to shorter intervals; mastered cards move to longer intervals (1 → 3 → 7 → 14 days).
3. **Timed CBSE Quizzes & Weak Topics:** Timed board-style MCQs per chapter (with instant explanations and Assertion–Reason questions). Wrong answers build a **Weak Topics** list with targeted missed-question drills.
4. **Label-the-Diagram (Biology):** Interactive tap-to-match & drag-and-drop SVG diagrams across 15 NCERT diagrams: Human Heart, Nephron, Digestive System, Respiratory System, Stomata, Excretory System, Neuron, Human Brain, Human Eye, Reflex Arc, Endocrine Glands, Flower, Female & Male Reproductive Systems, and Seed Germination.
5. **India Map Quiz (History & Geography):** Tap-to-locate practice on the official Survey of India outline map for INC sessions, Satyagrahas, soils, dams, crops, mines, power plants, industrial centres, ports, airports, and corridors.
6. **Chemistry Helper:** Reaction-type sorter (combination, decomposition, displacement, double displacement, redox), interactive Reactivity Series recall drill, and Acid/Base/pH & indicators reference.
7. **3D Shape Viewer:** Interactive `<model-viewer>` explorer for the Human Heart (Biology Ch. 5) and Methane, Ethanol, and Ethanoic Acid (Chemistry Ch. 4), with automatic 2D fallback if offline.
8. **Interactive Recall Lab:** Chronological Timeline Sorter (History, Civics & Economics), Match-Up Pairs (enzymes, common chemical names, dams, political parties), Mendel's Monohybrid Cross Punnett Square Builder, and the 10% Energy Pyramid Challenge.
9. **Ways to Remember (Mnemonics):** Memory hooks, quick comparisons, and common CBSE board exam traps organized by subject and chapter.

---

## Running Locally

Because the site loads study JSON files from `/data` using `fetch()`, run a simple local HTTP server (opening `index.html` directly over `file://` is blocked by browser CORS rules):

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser (or open it on your phone over the same Wi-Fi using your computer's local IP).

---

## Deploying for Free on GitHub Pages

1. Push this repository to GitHub (e.g., `main` branch).
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Choose the **`main`** branch and **`/ (root)`** folder, then click **Save**.
5. After ~1 minute, your site will be live at `https://<your-username>.github.io/<repo-name>/`.

---

## Adding Content & Credits
- All study content lives in `/data`: `data/manifest.json` lists every subject, unit, chapter, its `"topics"` array, and its JSON file path. Every flashcard and quiz `"topic"` must match one entry in that chapter's `"topics"` list.
- Asset sources and open licenses for SVGs and 3D models are documented in [CREDITS.md](CREDITS.md).
- Items flagged `"verify": true` for textbook/syllabus confirmation are tracked in [VERIFY.md](VERIFY.md).
