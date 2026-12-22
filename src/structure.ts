import type { PdfLine } from './types.ts'

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

export type SectionId =
  | 'summary'
  | 'education'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'certifications'
  | 'achievements'
  | 'other'

const SECTION_HEADINGS: Record<SectionId, string[]> = {
  summary: [
    'summary', 'professional summary', 'profile', 'profile summary', 'career objective',
    'objective', 'about me', 'career summary', 'professional profile',
  ],
  education: [
    'education', 'educational qualification', 'educational qualifications',
    'academic qualification', 'academic qualifications', 'academics', 'academic details',
    'education details', 'academic background', 'qualifications', 'academic profile',
  ],
  skills: [
    'skills', 'technical skills', 'key skills', 'core skills', 'skill set', 'skillset',
    'technical proficiency', 'technologies', 'tech stack', 'core competencies',
    'skills & tools', 'skills and tools', 'tools & technologies', 'tools and technologies',
    'programming skills', 'skills summary', 'relevant skills', 'technical expertise',
    'technical skills & tools', 'skills & interests', 'skills and interests',
  ],
  projects: [
    'projects', 'academic projects', 'personal projects', 'key projects', 'major projects',
    'project', 'projects undertaken', 'notable projects', 'project work', 'technical projects',
    'project experience',
  ],
  experience: [
    'experience', 'work experience', 'professional experience', 'internship', 'internships',
    'internship experience', 'employment history', 'work history', 'employment',
    'experience & internships', 'internships & experience', 'training', 'trainings',
    'industrial training', 'internships & trainings', 'relevant experience',
  ],
  certifications: [
    'certifications', 'certification', 'certificates', 'courses', 'licenses & certifications',
    'licenses and certifications', 'online courses', 'certifications & courses',
    'courses & certifications', 'trainings & certifications', 'certifications & achievements',
  ],
  achievements: [
    'achievements', 'awards', 'accomplishments', 'honors', 'honours', 'awards & achievements',
    'achievements & awards', 'extracurricular activities', 'extra curricular activities',
    'positions of responsibility', 'position of responsibility', 'leadership', 'activities',
    'co curricular activities', 'hackathons', 'achievements & activities',
  ],
  other: [
    'hobbies', 'interests', 'languages', 'languages known', 'personal details',
    'personal information', 'personal profile', 'declaration', 'references', 'strengths',
    'hobbies & interests', 'hobbies and interests', 'contact', 'contact details',
  ],
}

const HEADING_LOOKUP = new Map<string, SectionId>()
for (const [id, phrases] of Object.entries(SECTION_HEADINGS) as [SectionId, string[]][]) {
  for (const p of phrases) HEADING_LOOKUP.set(p.replace(/[^a-z&]/g, ''), id)
}

/** Bullet symbols, including Private Use Area glyphs from Word's Symbol font. */
export const BULLET_RE = /^\s*(?:[•●○◦▪■□►▸➢➤✓✔⁃∙·*\-–—]|[-])\s*/

function headingKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z&]/g, '')
}

/**
 * Recognise a heading, including combined ones like "Experience / Internships"
 * or "Certifications & Achievements". Returns every section it names.
 */
function matchHeading(s: string): SectionId[] {
  const whole = HEADING_LOOKUP.get(headingKey(s))
  if (whole) return [whole]
  const parts = s.split(/\s*(?:\/|&|\||,|\band\b)\s*/i).filter((p) => p.trim())
  if (parts.length < 2) return []
  const ids = parts.map((p) => HEADING_LOOKUP.get(headingKey(p)))
  return ids.every(Boolean) ? (ids as SectionId[]) : []
}

/** A line that is only a heading, e.g. "TECHNICAL SKILLS" or "E D U C A T I O N". */
function pureHeading(text: string): SectionId[] {
  const t = text.trim().replace(/:$/, '')
  if (t.length > 45 || BULLET_RE.test(t)) return []
  return matchHeading(t)
}

/** "Technical Skills: Java, Python" — section present, written inline. */
function inlineHeading(text: string): SectionId[] {
  const i = text.indexOf(':')
  if (i <= 0 || i > 40 || BULLET_RE.test(text)) return []
  return matchHeading(text.slice(0, i))
}

export function splitSections(lines: PdfLine[]) {
  const sections = new Map<SectionId, PdfLine[]>()
  const present = new Set<SectionId>()
  let current: SectionId | null = null
  for (const line of lines) {
    const h = pureHeading(line.text)
    if (h.length) {
      current = h[0]
      for (const id of h) present.add(id)
      if (!sections.has(current)) sections.set(current, [])
      // keep filler headings ("Personal Details") with their section so they
      // can be excluded from the word count along with the content
      if (current === 'other') sections.get(current)!.push(line)
      continue
    }
    for (const id of inlineHeading(line.text)) present.add(id)
    if (current) sections.get(current)!.push(line)
  }
  present.delete('other')
  return { sections, present }
}

/* ------------------------------------------------------------------ */
/* Bullet points                                                       */
/* ------------------------------------------------------------------ */

export const PAST_VERBS = new Set(
  `achieved accelerated analyzed analysed architected audited authored automated awarded benchmarked
  boosted built calculated classified cleaned collaborated compiled conducted configured containerized
  containerised contributed coordinated crafted created cut debugged decreased delivered deployed designed
  developed devised documented drove earned engineered enhanced established evaluated exceeded executed
  expanded extracted facilitated fetched forecasted generated guided handled hosted identified implemented
  improved increased influenced initiated integrated introduced launched led maintained managed mentored
  migrated modeled modelled monitored negotiated optimized optimised orchestrated organized organised
  oversaw owned partnered performed pioneered planned predicted prepared presented processed programmed
  promoted published ranked recruited redesigned reduced refactored reported researched resolved
  restructured revamped reviewed scaled scraped secured selected simplified sold solved spearheaded
  streamlined structured supported taught tested trained transformed translated upgraded utilized
  utilised validated visualized visualised volunteered won wrote fine-tuned set`
    .split(/\s+/)
    .filter(Boolean),
)

export const PRESENT_VERBS = new Set(
  `develop develops build builds design designs implement implements manage manages lead leads create
  creates maintain maintains optimize optimizes optimise collaborate collaborates deploy deploys integrate
  integrates analyze analyzes analyse automate automates write writes test tests`
    .split(/\s+/)
    .filter(Boolean),
)

export const WEAK_PHRASES = [
  /\bresponsible for\b/i,
  /\bworked on\b/i,
  /\bhelped (?:with|in|to)\b/i,
  /\bassisted (?:in|with)\b/i,
  /\binvolved in\b/i,
  /\bduties included\b/i,
  /\btasked with\b/i,
  /\bpart of a team\b/i,
]

export function isQuantified(text: string): boolean {
  const cleaned = text
    .replace(/\b(?:19|20)\d{2}\b/g, ' ') // years
    .replace(/\b(?:python|java|angular|vue|html|css|es|ios|android|php|web)\s?\d+(?:\.\d+)?\b/gi, ' ') // versions
    .replace(/\b[a-z]+\d+\b/gi, ' ') // things like "s3", "ec2"
  return /\d/.test(cleaned)
}

export interface Bullets {
  items: string[]
  /** false when the work is written as plain paragraphs */
  structured: boolean
}

const CONTINUATION_RE = /^[a-z0-9(,&%]/

export function collectBullets(lines: PdfLine[]): Bullets {
  const items: string[] = []
  let open = false

  // 1. Bullet symbols that are real text (•, -, ▪ …)
  for (const l of lines) {
    if (BULLET_RE.test(l.text)) {
      items.push(l.text.replace(BULLET_RE, ''))
      open = true
    } else if (open && CONTINUATION_RE.test(l.text)) {
      items[items.length - 1] += ' ' + l.text
    } else {
      open = false
    }
  }
  if (items.length) return { items: clean(items), structured: true }

  // 2. Bullet symbols drawn as graphics (LaTeX, many templates): bullet text
  //    is indented further right than the project/job title lines.
  const minX = Math.min(...lines.map((l) => l.x))
  const indented = (l: PdfLine) => l.x > minX + 4
  if (lines.some(indented)) {
    open = false
    for (const l of lines) {
      if (!indented(l)) {
        open = false
      } else if (open && CONTINUATION_RE.test(l.text)) {
        items[items.length - 1] += ' ' + l.text
      } else {
        items.push(l.text)
        open = true
      }
    }
    if (items.length) return { items: clean(items), structured: true }
  }

  // 3. Plain paragraphs: treat sentence-like lines as bullets
  for (const l of lines) if (l.text.length > 50) items.push(l.text)
  return { items: clean(items), structured: false }
}

function clean(items: string[]): string[] {
  return items.map((b) => b.trim()).filter((b) => b.length > 15)
}

export function firstWord(text: string): string {
  return (text.trim().toLowerCase().match(/^[a-z-]+/) ?? [''])[0]
}

/** Shorten a bullet for display as an example. */
export function snippet(text: string, max = 110): string {
  return text.length > max ? text.slice(0, max).trimEnd() + '…' : text
}
