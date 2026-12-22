import type { ParsedResume } from './types.ts'
import {
  collectBullets,
  firstWord,
  isQuantified,
  PAST_VERBS,
  PRESENT_VERBS,
  snippet,
  splitSections,
  WEAK_PHRASES,
  type SectionId,
} from './structure.ts'
import { findBuzzwords, findMisspellings, findRepeatedWords, findTechCaseErrors } from './text-checks.ts'
import { findSkills, normalizeText } from './skills.ts'

/*
 * Rule-based resume checks. Each check reports what it found; it does not
 * produce a score. Everything here is deterministic: the same PDF always
 * gives the same result.
 */

export type Severity = 'critical' | 'warning' | 'tip'

export type FindingId =
  | 'unreadable'
  | 'multi-column'
  | 'images'
  | 'junk-characters'
  | 'small-font'
  | 'file-name'
  | 'no-bullets'
  | 'few-numbers'
  | 'few-action-verbs'
  | 'weak-phrases'
  | 'misspellings'
  | 'tech-case'
  | 'buzzwords'
  | 'repeated-words'
  | 'missing-section'
  | 'no-email'
  | 'no-phone'
  | 'no-linkedin'
  | 'no-github'
  | 'unprofessional-email'
  | 'personal-details'
  | 'declaration'
  | 'references-on-request'
  | 'too-long'
  | 'too-short'

export interface Finding {
  id: FindingId
  severity: Severity
  message: string
  /** The lines or words from the resume that triggered the finding. */
  examples: string[]
}

export interface Contact {
  email: string | null
  phone: string | null
  linkedin: string | null
  github: string | null
}

export interface CheckResult {
  /** false when the PDF has (almost) no selectable text, e.g. a scan */
  readable: boolean
  /** % of characters that came out as readable text */
  parseRate: number
  sections: SectionId[]
  contact: Contact
  /** skills found from the built-in dictionary (see skills.ts) */
  skills: string[]
  bullets: string[]
  stats: {
    pages: number
    words: number
    bullets: number
    quantifiedBullets: number
    actionVerbBullets: number
    multiColumn: boolean
    images: number
    medianFontSize: number
  }
  findings: Finding[]
}

export interface CheckOptions {
  /** the PDF's file name, for the file-name check */
  fileName?: string
  /** 'fresher' expects 1 page and a Projects section (default 'fresher') */
  level?: 'fresher' | 'experienced'
  /** expect a GitHub link (default true) */
  expectGithub?: boolean
}

const GENERIC_FILE_NAMES =
  /^(?:resume|cv|my ?resume|my ?cv|document|untitled|download|file|new)\b|final|copy|v\d|\(\d\)|\d{6,}|scan|img|whatsapp/i

const UNPROFESSIONAL_EMAIL =
  /cute|sexy|babu|baby|rockstar|king|queen|angel|devil|prince|princess|hacker|killer|lover|dude|swag|cool|crazy|007|420/i

const PERSONAL_INFO: [RegExp, string][] = [
  [/date of birth|\bd\.?o\.?b\b/i, 'Date of birth'],
  [/\bage\s*[:\-–]\s*\d{2}\b/i, 'Age'],
  [/\bgender\s*[:\-–]|\bsex\s*[:\-–]/i, 'Gender'],
  [/marital status/i, 'Marital status'],
  [/\breligion\b/i, 'Religion'],
  [/\bcaste\b/i, 'Caste'],
  [/\bnationality\b/i, 'Nationality'],
  [/father'?s name|mother'?s name/i, "Parents' names"],
]

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/
const PHONE_RE = /\+?\d[\d\s\-().]{8,16}\d/g

export function findContact(resume: ParsedResume): Contact {
  const text = normalizeText(resume.text)
  const all = text + '\n' + resume.links.join('\n')
  const phone = (text.match(PHONE_RE) ?? []).find((m) => {
    const digits = m.replace(/\D/g, '')
    return digits.length >= 10 && digits.length <= 13
  })
  return {
    email: text.match(EMAIL_RE)?.[0] ?? null,
    phone: phone?.trim() ?? null,
    linkedin: all.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_%-]+/i)?.[0] ?? null,
    github: all.match(/(?:https?:\/\/)?github\.com\/[A-Za-z0-9-]+/i)?.[0] ?? null,
  }
}

export function checkResume(resume: ParsedResume, options: CheckOptions = {}): CheckResult {
  const { fileName, level = 'fresher', expectGithub = true } = options
  const fresher = level === 'fresher'
  const text = normalizeText(resume.text)
  const findings: Finding[] = []
  const add = (id: FindingId, severity: Severity, message: string, examples: string[] = []) =>
    findings.push({ id, severity, message, examples })

  const visibleChars = text.replace(/\s/g, '').length
  const readable = visibleChars >= 150
  // U+E000–U+F8FF (icon fonts) and U+FFFD (replacement char), minus bullet glyphs
  const junk =
    (text.match(/[\uE000-\uF8FF\uFFFD]/g) ?? []).length -
    resume.lines.filter((l) => /^[\uE000-\uF8FF]/.test(l.text)).length
  const parseRate = readable ? Math.round(100 * (1 - Math.max(0, junk) / Math.max(1, visibleChars))) : 0

  const { sections, present } = splitSections(resume.lines)
  const filler = new Set(sections.get('other') ?? [])
  const words = resume.lines
    .filter((l) => !filler.has(l))
    .flatMap((l) => l.text.split(/\s+/))
    .filter((w) => /[A-Za-z]/.test(w)).length

  const bodyLines = [...(sections.get('experience') ?? []), ...(sections.get('projects') ?? [])]
  const { items: bullets } = collectBullets(bodyLines.length ? bodyLines : resume.lines)
  const startsWithVerb = (b: string) => PAST_VERBS.has(firstWord(b)) || PRESENT_VERBS.has(firstWord(b))
  const actionCount = bullets.filter(startsWithVerb).length
  const quantCount = bullets.filter(isQuantified).length
  const contact = findContact(resume)

  const result: CheckResult = {
    readable,
    parseRate,
    sections: [...present],
    contact,
    skills: [...findSkills(text)],
    bullets,
    stats: {
      pages: resume.pageCount,
      words,
      bullets: bullets.length,
      quantifiedBullets: quantCount,
      actionVerbBullets: actionCount,
      multiColumn: resume.multiColumn,
      images: resume.imageCount,
      medianFontSize: Math.round(resume.medianFontSize * 10) / 10,
    },
    findings,
  }

  if (!readable) {
    add('unreadable', 'critical', 'Almost no selectable text. The PDF is probably a scan or an image, so an ATS sees a blank page.')
    return result
  }

  /* ---------- layout & parsing ---------- */
  if (resume.multiColumn) add('multi-column', 'warning', 'Two-column layout detected. Many ATS read across the page and mix the columns.')
  if (resume.imageCount > 0) add('images', 'warning', `${resume.imageCount} image(s) or graphic(s) found. ATS cannot read text inside images.`)
  if (junk >= 3) add('junk-characters', 'warning', `${junk} unreadable symbols found, usually from icon fonts.`)
  if (resume.medianFontSize > 0 && resume.medianFontSize < 8.5) {
    add('small-font', 'warning', `Body text is about ${resume.medianFontSize.toFixed(1)}pt, which is too small.`)
  }
  if (fileName) {
    const base = fileName.replace(/\.pdf$/i, '').trim()
    if (GENERIC_FILE_NAMES.test(base) || !/[a-z]{3,}/i.test(base)) {
      add('file-name', 'tip', `"${fileName}" does not say whose resume it is.`)
    }
  }

  /* ---------- bullets & wording ---------- */
  if (bullets.length === 0) {
    add('no-bullets', 'warning', 'No bullet points found under projects or experience.')
  } else {
    const quantRatio = quantCount / bullets.length
    if (quantRatio < 0.4) {
      add('few-numbers', quantRatio < 0.2 ? 'warning' : 'tip', `${quantCount} of ${bullets.length} bullet points contain a number.`,
        bullets.filter((b) => !isQuantified(b)).map((b) => snippet(b)))
    }
    const actionRatio = actionCount / bullets.length
    if (actionRatio < 0.7) {
      add('few-action-verbs', actionRatio < 0.4 ? 'warning' : 'tip', `${actionCount} of ${bullets.length} bullet points start with an action verb.`,
        bullets.filter((b) => !startsWithVerb(b)).map((b) => snippet(b)))
    }
    const weak = bullets.filter((b) => WEAK_PHRASES.some((p) => p.test(b)))
    if (weak.length) add('weak-phrases', 'warning', `${weak.length} bullet point(s) use weak phrases like "responsible for".`, weak.map((b) => snippet(b)))
  }

  const misspelt = findMisspellings(text)
  if (misspelt.length) add('misspellings', 'warning', `${misspelt.length} common spelling mistake(s).`, misspelt.map((f) => `${f.wrong} → ${f.right}`))
  const techCase = findTechCaseErrors(text)
  if (techCase.length) add('tech-case', 'tip', `${techCase.length} tech name(s) written in the wrong case.`, techCase.map((f) => `${f.wrong} → ${f.right}`))
  const buzz = findBuzzwords(text)
  if (buzz.length) add('buzzwords', 'tip', `${buzz.length} cliché(s) found.`, buzz)
  const repeated = findRepeatedWords(text)
  if (repeated.length) add('repeated-words', 'tip', 'Repeated words found.', repeated)

  /* ---------- sections ---------- */
  const expected: SectionId[] = fresher
    ? ['education', 'skills', 'projects']
    : ['experience', 'skills', 'education']
  const missing = expected.filter((s) => !present.has(s))
  if (missing.length) add('missing-section', 'warning', `Missing section(s): ${missing.join(', ')}.`, missing)

  /* ---------- contact ---------- */
  if (!contact.email) add('no-email', 'critical', 'No email address found.')
  if (!contact.phone) add('no-phone', 'critical', 'No phone number found.')
  if (!contact.linkedin) add('no-linkedin', 'warning', /linkedin/i.test(text) ? 'LinkedIn is mentioned but there is no profile URL.' : 'No LinkedIn profile URL.')
  if (expectGithub && !contact.github) add('no-github', 'warning', /github/i.test(text) ? 'GitHub is mentioned but there is no profile URL.' : 'No GitHub profile URL.')
  if (contact.email && UNPROFESSIONAL_EMAIL.test(contact.email.split('@')[0])) {
    add('unprofessional-email', 'warning', 'The email address may look unprofessional.', [contact.email])
  }

  /* ---------- red flags ---------- */
  const personal = PERSONAL_INFO.filter(([re]) => re.test(text)).map(([, label]) => label)
  if (personal.length) add('personal-details', 'warning', 'Personal details that are not needed and can cause bias.', personal)
  if (/i hereby declare|\bdeclaration\b/i.test(text)) add('declaration', 'tip', 'A declaration section is not needed.')
  if (/references?\s+(?:are\s+)?(?:available\s+)?(?:up)?on\s+request/i.test(text)) {
    add('references-on-request', 'tip', '"References available on request" is not needed.')
  }

  const pages = resume.pageCount
  if ((fresher && pages >= 2) || (!fresher && pages >= 3)) {
    add('too-long', (fresher && pages > 2) || (!fresher && pages > 3) ? 'critical' : 'warning', `Resume is ${pages} pages.`)
  }
  if (words < 120) add('too-short', 'critical', `Only about ${words} words.`)
  else if (words < 200) add('too-short', 'warning', `Only about ${words} words.`)

  const rank: Record<Severity, number> = { critical: 0, warning: 1, tip: 2 }
  findings.sort((a, b) => rank[a.severity] - rank[b.severity])
  return result
}
