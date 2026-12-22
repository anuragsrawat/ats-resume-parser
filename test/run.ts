// Run: npm test
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { parseResume, checkResume, type CheckResult } from '../src/index.ts'

const DIR = new URL('./fixtures/', import.meta.url)
async function check(name: string): Promise<CheckResult> {
  const resume = await parseResume(readFileSync(new URL(name, DIR)))
  return checkResume(resume, { fileName: 'Rahul_Sharma_Resume.pdf' })
}
const ids = (r: CheckResult) => r.findings.map((f) => f.id)
let failed = 0
async function test(name: string, fn: () => Promise<void>) {
  try { await fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '\n    ', (e as Error).message) }
}

await test('good resume has no warnings', async () => {
  const r = await check('good.pdf')
  assert.equal(r.findings.filter((f) => f.severity !== 'tip' && f.id !== 'too-short').length, 0, JSON.stringify(ids(r)))
  assert.ok(r.contact.email && r.contact.phone && r.contact.linkedin && r.contact.github)
  assert.ok(r.skills.includes('Java') && r.skills.includes('SQL'))
})
await test('scanned image is unreadable', async () => assert.deepEqual(ids(await check('scanned-image.pdf')), ['unreadable']))
await test('two-column layout detected', async () => assert.ok(ids(await check('two-column.pdf')).includes('multi-column')))
await test('photo detected', async () => assert.ok(ids(await check('with-photo.pdf')).includes('images')))
await test('missing contact detected', async () => {
  const r = ids(await check('no-contact.pdf'))
  assert.ok(r.includes('no-linkedin') && r.includes('no-github'))
})
await test('weak bullets detected', async () => {
  const r = ids(await check('weak-bullets.pdf'))
  assert.ok(r.includes('weak-phrases') || r.includes('few-action-verbs') || r.includes('few-numbers'), JSON.stringify(r))
})
await test('missing sections detected', async () => assert.ok(ids(await check('missing-sections.pdf')).includes('missing-section')))
await test('clichés detected', async () => assert.ok(ids(await check('cliches.pdf')).includes('buzzwords')))
await test('2-page fresher resume flagged', async () => assert.ok(ids(await check('two-pages.pdf')).includes('too-long')))
await test('old format red flags', async () => {
  const r = ids(await check('old-format.pdf'))
  assert.ok(r.includes('personal-details') || r.includes('declaration'), JSON.stringify(r))
})
await test('same input gives same output', async () => {
  assert.deepEqual(await check('good.pdf'), await check('good.pdf'))
})

if (failed) { console.log(`\n${failed} failed`); process.exit(1) }
console.log('\nall passed')
