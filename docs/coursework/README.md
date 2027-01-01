# FarmLink — BTECH Project Coursework Deliverables (Index)

This folder contains coursework deliverables prepared for the BTECH Project Work (2026/2027) brief, using **FarmLink** (this repository) as the proposed innovation.

## Contents

| File | Brief mapping |
|---|---|
| `concept-proposal.md` | Innovation Approval Stage (1–2 page concept proposal) |
| `report.md` | Main 4,000–6,000 word project report (Component A + Component B evidence) |
| `research-instruments.md` | Appendix instruments: questionnaire, interview guide, observation checklist |
| `prototype-evidence.md` | Component B prototyping evidence (flows, diagrams, screenshots, iteration notes) |
| `presentation-slides.md` | 10–15 slide presentation outline/content |
| `implementation-log.md` | "Document everything" log (what was built, verified, and when) |
| `ai-disclosure.md` | Generative AI use disclosure (required by the brief) |
| `screenshots/` | 11 captured prototype screenshots (`.jpg`, see `prototype-evidence.md` §7) |

## Important academic-integrity notes (read first)

- **Student identity fields are placeholders**: `[Student Name]`, `[Index Number]`, `[Department]`, `[Institution]`, `[Supervisor Name]`, `[Date]`. Replace before submission.
- **Fieldwork is not fabricated.** The report includes real secondary research (verified sources) and ready-to-use instruments. Sections marked **[USER FIELDWORK FINDING — TO BE COMPLETED]** are where the student must insert results from questionnaires/interviews/observations they actually conduct.
- **No fake statistics were invented.** Numbers in the report are either (a) from cited sources, (b) measured from the running FarmLink system, or (c) clearly labelled as placeholders.
- **References are real and verified** (DOI/journal/author checked via OpenAlex / publisher pages / World Bank / OWID at time of writing). Verify access links again before final submission and format to your department's exact APA variant if required.

## How to produce the Word document

A `.docx` can be generated from `report.md` (requires Python + `python-docx`, or pandoc if installed):

```powershell
py docs/coursework/build_docx.py
```

The generator script is `build_docx.py` in this folder.
