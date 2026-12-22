/*
 * Word-level checks: common spelling mistakes, tech names written wrongly,
 * clichés and repeated words. Rule-based and conservative: it's better to
 * miss a mistake than to flag a correct word.
 */

/** wrong -> right. Only words that are almost never correct in a resume. */
const MISSPELLINGS: Record<string, string> = {
  acheive: 'achieve', acheived: 'achieved', acheivement: 'achievement', acheivements: 'achievements',
  recieve: 'receive', recieved: 'received', managment: 'management', developement: 'development',
  enviroment: 'environment', enviornment: 'environment', experiance: 'experience', expirience: 'experience',
  knowlege: 'knowledge', knowledgable: 'knowledgeable', responsable: 'responsible',
  responsiblity: 'responsibility', responsibilty: 'responsibility', succesfully: 'successfully',
  sucessfully: 'successfully', successfuly: 'successfully', succesful: 'successful', sucessful: 'successful',
  techonology: 'technology', tecnology: 'technology', techincal: 'technical', implimented: 'implemented',
  implimentation: 'implementation', maintainance: 'maintenance', maintenence: 'maintenance',
  comunication: 'communication', communicaton: 'communication', colaborated: 'collaborated',
  colaboration: 'collaboration', proffesional: 'professional', profesional: 'professional',
  seperate: 'separate', seperately: 'separately', definately: 'definitely', occured: 'occurred',
  calender: 'calendar', independant: 'independent', neccessary: 'necessary', necesary: 'necessary',
  accomodate: 'accommodate', commitee: 'committee', certficate: 'certificate', certfication: 'certification',
  enginnering: 'engineering', engineerng: 'engineering', graduaton: 'graduation', langauge: 'language',
  langauges: 'languages', programing: 'programming', programer: 'programmer', applicaton: 'application',
  databse: 'database', algorithem: 'algorithm', stucture: 'structure', efficent: 'efficient',
  efficency: 'efficiency', perfomance: 'performance', performence: 'performance', useing: 'using',
  accross: 'across', begining: 'beginning', beleive: 'believe', buisness: 'business',
  bussiness: 'business', collage: 'college', untill: 'until', strenghts: 'strengths', strenths: 'strengths',
  skils: 'skills', hobbys: 'hobbies', internshp: 'internship', univercity: 'university',
  universty: 'university', batchelor: 'bachelor', labratory: 'laboratory', excellant: 'excellent',
  dedicted: 'dedicated', analysys: 'analysis', reasearch: 'research', reserch: 'research',
  softwares: 'software', informations: 'information', knowledges: 'knowledge',
}

/** Tech names written in the wrong case. [accepted wrong forms, correct form] */
const TECH_TERMS: [string[], string][] = [
  [['javascript', 'Javascript'], 'JavaScript'],
  [['typescript', 'Typescript'], 'TypeScript'],
  [['github', 'Github'], 'GitHub'],
  [['gitlab', 'Gitlab'], 'GitLab'],
  [['mysql', 'Mysql', 'MySql'], 'MySQL'],
  [['mongodb', 'Mongodb', 'MongoDb', 'mongoDB'], 'MongoDB'],
  [['postgresql', 'Postgresql', 'PostgreSql'], 'PostgreSQL'],
  [['nodejs', 'Nodejs', 'NodeJs', 'node.js', 'Node.Js'], 'Node.js'],
  [['expressjs', 'Expressjs', 'express.js'], 'Express.js'],
  [['nextjs', 'Nextjs', 'next.js'], 'Next.js'],
  [['reactjs', 'react.js', 'Reactjs'], 'React'],
  [['html', 'Html', 'html5', 'Html5'], 'HTML'],
  [['css', 'Css', 'css3', 'Css3'], 'CSS'],
  [['sql', 'Sql'], 'SQL'],
  [['python'], 'Python'],
  [['java'], 'Java'],
  [['linkedin', 'Linkedin'], 'LinkedIn'],
  [['jquery', 'Jquery', 'JQuery'], 'jQuery'],
  [['aws', 'Aws'], 'AWS'],
  [['api', 'Api', 'apis', 'Apis'], 'API'],
  [['json', 'Json'], 'JSON'],
  [['docker'], 'Docker'],
  [['kubernetes'], 'Kubernetes'],
  [['powerbi', 'Powerbi', 'PowerBi', 'power bi'], 'Power BI'],
  [['c++'], 'C++'],
  [['dsa', 'Dsa'], 'DSA'],
  [['dbms', 'Dbms'], 'DBMS'],
  [['tensorflow', 'Tensorflow'], 'TensorFlow'],
  [['pytorch', 'Pytorch'], 'PyTorch'],
  [['numpy', 'Numpy'], 'NumPy'],
  [['firebase'], 'Firebase'],
  [['figma'], 'Figma'],
  [['vscode', 'vs code', 'Vs Code', 'Vscode'], 'VS Code'],
  [['leetcode', 'Leetcode'], 'LeetCode'],
  [['hackerrank', 'Hackerrank'], 'HackerRank'],
  [['codechef', 'Codechef'], 'CodeChef'],
  [['kotlin'], 'Kotlin'],
  [['flutter'], 'Flutter'],
  [['django'], 'Django'],
  [['tableau'], 'Tableau'],
]

const BUZZWORDS: [RegExp, string][] = [
  [/\bhard[\s-]?working\b/i, 'hardworking'],
  [/\bquick learner\b/i, 'quick learner'],
  [/\bteam player\b/i, 'team player'],
  [/\bself[\s-]?motivated\b/i, 'self-motivated'],
  [/\bgo[\s-]getter\b/i, 'go-getter'],
  [/\bresults?[\s-](?:oriented|driven)\b/i, 'result-oriented'],
  [/\bdetail[\s-]oriented\b/i, 'detail-oriented'],
  [/\bthink outside the box\b/i, 'think outside the box'],
  [/\bsynergy\b/i, 'synergy'],
  [/\bdynamic (?:individual|person|professional)\b/i, 'dynamic individual'],
  [/\bpassionate\b/i, 'passionate'],
  [/\b(?:sincere|punctual|honest)\b/i, 'sincere / punctual / honest'],
  [/\bdedicated (?:and|individual|person)\b/i, 'dedicated'],
  [/\bbest of my (?:knowledge|ability)\b/i, 'to the best of my knowledge'],
]

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
}

const TECH_REGEXES = TECH_TERMS.map(([wrong, right]) => ({
  right,
  // case-sensitive; not part of a longer word, URL or email
  re: new RegExp(`(?<![\\w.@/+#-])(?:${wrong.map(escapeRegex).join('|')})(?![\\w+#]|\\.[a-z])`, 'g'),
}))

/** Remove URLs and emails so "github.com/name" isn't flagged as "github". */
function withoutLinks(text: string): string {
  return text.replace(/\S*(?:@|\/|www\.|\.com|\.in|\.io|\.dev|\.app)\S*/gi, ' ')
}

export interface WordFix {
  wrong: string
  right: string
}

export function findMisspellings(text: string): WordFix[] {
  const out = new Map<string, string>()
  for (const w of withoutLinks(text).match(/[A-Za-z]+/g) ?? []) {
    const right = MISSPELLINGS[w.toLowerCase()]
    if (right) out.set(w, w[0] === w[0].toUpperCase() ? right[0].toUpperCase() + right.slice(1) : right)
  }
  return [...out].map(([wrong, right]) => ({ wrong, right }))
}

export function findTechCaseErrors(text: string): WordFix[] {
  const t = withoutLinks(text)
  const out = new Map<string, string>()
  for (const { re, right } of TECH_REGEXES) {
    for (const m of t.match(re) ?? []) out.set(m, right)
  }
  return [...out].map(([wrong, right]) => ({ wrong, right }))
}

export function findBuzzwords(text: string): string[] {
  return BUZZWORDS.filter(([re]) => re.test(text)).map(([, label]) => label)
}

/** "the the", "and and" */
export function findRepeatedWords(text: string): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(/\b([A-Za-z]{2,})\s+\1\b/gi)) out.add(m[0])
  return [...out]
}
