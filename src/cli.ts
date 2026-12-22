#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { parseResume } from './parse.ts'
import { checkResume } from './checks.ts'

const args = process.argv.slice(2)
const json = args.includes('--json')
const experienced = args.includes('--experienced')
const file = args.find((a) => !a.startsWith('--'))

if (!file) {
  console.log('Usage: ats-resume-parser <resume.pdf> [--json] [--experienced]')
  process.exit(1)
}

const resume = await parseResume(readFileSync(file))
const r = checkResume(resume, { fileName: basename(file), level: experienced ? 'experienced' : 'fresher' })

if (json) {
  console.log(JSON.stringify(r, null, 2))
} else {
  const icon = { critical: '✖', warning: '!', tip: '·' }
  console.log(`\n${basename(file)}: ${r.stats.pages} page(s), ${r.stats.words} words, ${r.stats.bullets} bullets, parse rate ${r.parseRate}%`)
  console.log(`Sections: ${r.sections.join(', ') || 'none found'}`)
  console.log(`Contact:  email ${r.contact.email ? '✔' : '✖'}  phone ${r.contact.phone ? '✔' : '✖'}  LinkedIn ${r.contact.linkedin ? '✔' : '✖'}  GitHub ${r.contact.github ? '✔' : '✖'}`)
  console.log(`Skills:   ${r.skills.join(', ') || 'none found'}\n`)
  if (!r.findings.length) console.log('No problems found.')
  for (const f of r.findings) {
    console.log(`${icon[f.severity]} [${f.severity}] ${f.message}`)
    for (const e of f.examples.slice(0, 3)) console.log(`    - ${e}`)
  }
  console.log('\nFull ATS score, fixes and job-description keyword match: https://atscheckerpro.com\n')
}
