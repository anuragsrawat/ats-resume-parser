# Contributing

Thanks for helping! Good first contributions:

- **Section headings** the parser misses → `SECTION_HEADINGS` in `src/structure.ts`
- **Action verbs** → `PAST_VERBS` in `src/structure.ts`
- **Common misspellings / tech-name casing** → `src/text-checks.ts`
- **Skills** → the `RAW` list in `src/skills.ts` (format is explained at the top of the file)

Rules:

1. Run `npm test` before opening a PR.
2. Never commit a real person's resume. Make a test PDF with made-up details.
3. Checks must stay deterministic and conservative: it is better to miss a problem than to flag a correct resume.
