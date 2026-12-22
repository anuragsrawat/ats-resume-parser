/*
 * A starter skills dictionary (core programming / web / database / DevOps).
 * Line format:  Display Name|alias|alias>Implied Skill,Implied Skill
 *   - a name starting with "!" is NOT matched itself (only its aliases are)
 *   - an alias starting with "=" is matched case-sensitively (for short or
 *     common words like "C", "R", "Go", "Express")
 *   - "> A,B" means having this skill also counts as having A and B
 *     (e.g. MySQL > SQL), so a resume isn't penalised for being specific.
 * Contributions welcome: add lines in the same format.
 */
const RAW = `
Python
Java
JavaScript|js|es6
TypeScript>JavaScript
!C|=C
C++|cpp
C#|c sharp
!Go|golang|=Go
Rust
Kotlin
!Swift|=Swift
PHP
Ruby
Dart
!R|=R|r programming|rstudio
MATLAB
Scala
Bash|shell scripting|shell script
PowerShell
Solidity
HTML|html5
CSS|css3
React|react.js|reactjs>JavaScript
Next.js|nextjs|next js>React,JavaScript
Angular|angularjs|angular.js>JavaScript
Vue.js|vue|vuejs>JavaScript
Svelte>JavaScript
Redux>React
Tailwind CSS|tailwind|tailwindcss>CSS
Bootstrap>CSS
jQuery>JavaScript
Node.js|nodejs|node js>JavaScript
!Express.js|express.js|expressjs|express js|=Express>Node.js,JavaScript
Django>Python
Flask>Python
FastAPI>Python
Spring Boot|springboot>Java
Spring MVC|spring framework>Java
Hibernate|jpa>Java
ASP.NET|asp.net core|.net core>.NET,C#
.NET|dotnet|.net framework
GraphQL
REST API|rest apis|restful|restful api|restful apis|rest services
Microservices|microservice
WebSockets|websocket|socket.io
Laravel>PHP
Ruby on Rails|rails>Ruby
Android|android development|android studio
Jetpack Compose>Android,Kotlin
Flutter>Dart
React Native>React,JavaScript
iOS
SwiftUI>Swift
XML
SQL
MySQL>SQL
PostgreSQL|postgres>SQL
SQLite>SQL
Oracle Database|oracle db|pl/sql|plsql>SQL
SQL Server|mssql|ms sql>SQL
MongoDB|mongo db|mongo
Redis
Firebase
Supabase
DynamoDB
Elasticsearch
DBMS|database management system|database management systems|database management
Data Structures|dsa|data structure|data structures and algorithms
Algorithms|dsa|algorithm|data structures and algorithms
OOP|oops|object oriented programming|object-oriented programming|object oriented|object-oriented
Operating Systems|operating system|=OS
Computer Networks|computer networking|computer network
System Design|low level design|high level design|=LLD|=HLD
Design Patterns|design pattern
Competitive Programming|leetcode|codeforces|codechef|hackerrank
Git
GitHub>Git
GitLab>Git
Docker
Kubernetes|k8s
`
export interface Skill {
  name: string
  patterns: RegExp[]
  implies: string[]
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
}

function toRegex(alias: string): RegExp {
  const caseSensitive = alias.startsWith('=')
  const a = caseSensitive ? alias.slice(1) : alias
  // "rest api" also matches "REST-API" / "REST  API"
  const body = a.trim().split(/\s+/).map(escapeRegex).join('[\\s-]*')
  return new RegExp(
    `(?<![\\p{L}\\p{N}+#-])${body}(?![\\p{L}\\p{N}+#])`,
    caseSensitive ? 'u' : 'iu',
  )
}

function parse(raw: string): Skill[] {
  const out: Skill[] = []
  for (const line of raw.split('\n')) {
    const l = line.trim()
    if (!l) continue
    const [namesPart, impliesPart] = l.split('>')
    const parts = namesPart.split('|').map((p) => p.trim()).filter(Boolean)
    let name = parts[0]
    const aliases = parts.slice(1)
    const matchName = !name.startsWith('!')
    if (!matchName) name = name.slice(1)
    const patterns = (matchName ? [name, ...aliases] : aliases).map(toRegex)
    const implies = impliesPart
      ? impliesPart.split(',').map((s) => s.trim()).filter(Boolean)
      : []
    out.push({ name, patterns, implies })
  }
  return out
}

export const SKILLS: Skill[] = parse(RAW)
const BY_NAME = new Map(SKILLS.map((s) => [s.name, s]))

export function getSkill(name: string): Skill | undefined {
  return BY_NAME.get(name)
}

export function normalizeText(text: string): string {
  return text
    .replace(/[  -​]/g, ' ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-–]/g, '-')
}

/** All skills present in the text, including implied ones (MySQL => SQL). */
export function findSkills(text: string): Set<string> {
  const t = normalizeText(text)
  const found = new Set<string>()
  for (const s of SKILLS) {
    if (s.patterns.some((p) => p.test(t))) found.add(s.name)
  }
  // expand implications until nothing new is added
  let changed = true
  while (changed) {
    changed = false
    for (const name of [...found]) {
      for (const imp of BY_NAME.get(name)?.implies ?? []) {
        if (!found.has(imp)) {
          found.add(imp)
          changed = true
        }
      }
    }
  }
  return found
}

/** Skills explicitly written in a job description, with how often each appears. */
export function skillCounts(text: string): Map<string, number> {
  const t = normalizeText(text)
  const counts = new Map<string, number>()
  for (const s of SKILLS) {
    let n = 0
    for (const p of s.patterns) {
      n += t.match(new RegExp(p.source, p.flags + 'g'))?.length ?? 0
    }
    if (n > 0) counts.set(s.name, n)
  }
  return counts
}
