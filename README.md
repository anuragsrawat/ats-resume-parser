# ats-resume-parser

[![CI](https://github.com/anuragsrawat/ats-resume-parser/actions/workflows/ci.yml/badge.svg)](https://github.com/anuragsrawat/ats-resume-parser/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Parse resume PDFs and run **rule-based ATS checks**: two-column layouts, photos, icon fonts, sections, contact details, bullet quality, spelling and skills.

- **No AI, no API keys, no server.** Everything runs locally, in Node or the browser.
- **Deterministic.** The same PDF always gives the same result.
- **Made for real student resumes**, including Word, Google Docs, Canva and LaTeX exports.

This is the open-source parsing and checking core behind [ATS Checker Pro](https://atscheckerpro.com).

## Try it

```bash
npx ats-resume-parser my_resume.pdf
```

```
my_resume.pdf: 1 page(s), 193 words, 8 bullets, parse rate 100%
Sections: summary, education, skills, projects, experience
Contact:  email ✖  phone ✖  LinkedIn ✖  GitHub ✖
Skills:   Python, Java, React, Node.js, SQL, MongoDB, Git, Docker

✖ [critical] No email address found.
✖ [critical] No phone number found.
! [warning] No LinkedIn profile URL.
```

Add `--json` for machine-readable output, or `--experienced` for experienced-candidate rules: 2 pages are fine and a Projects section is not expected.

## Use it in code

```bash
npm install ats-resume-parser
```

```ts
import { readFileSync } from 'node:fs'
import { parseResume, checkResume } from 'ats-resume-parser'

const resume = await parseResume(readFileSync('resume.pdf'))
const result = checkResume(resume, { fileName: 'resume.pdf', level: 'fresher' })

console.log(result.contact)   // { email, phone, linkedin, github }
console.log(result.sections)  // ['education', 'skills', 'projects', ...]
console.log(result.skills)    // ['Java', 'SQL', 'React', ...]
console.log(result.findings)  // [{ id, severity, message, examples }]
```

In the browser, load the PDF with [pdf.js](https://github.com/mozilla/pdf.js) yourself and call `extractResume(pdfDocument, pdfjs.OPS)`.

## What it checks

| Area | Checks |
|---|---|
| Parsing | unreadable/scanned PDFs, parse rate, two-column layouts, images and photos, icon-font junk characters, tiny fonts, file name |
| Bullets | bullets with numbers, action verbs, weak phrases ("responsible for", "worked on") |
| Words | common misspellings, wrongly-cased tech names (Javascript → JavaScript), clichés, repeated words |
| Sections | education, skills, projects / experience; recognises 100+ heading variants |
| Contact | email, phone, LinkedIn URL, GitHub URL, unprofessional email |
| Red flags | personal details (DOB, religion, marital status…), declaration, "references on request", length |

It also returns the parsed data: lines with position and font size, plain text, links, page count, bullets and detected skills.

## What it does *not* do

It gives findings, not a score. The weighted ATS score, step-by-step fixes, role-specific skill lists and job-description keyword matching are on [atscheckerpro.com](https://atscheckerpro.com).

## Contributing

Issues and PRs are welcome, especially:

- resumes that are parsed wrongly (please remove personal details first),
- new section headings, action verbs or misspellings,
- more skills for `src/skills.ts`.

```bash
npm install
npm test
```

## License

MIT
