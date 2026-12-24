// Questions with known answers about the demo library. `want` and `url` are pieces of addresses.
// Written by the same hand as the assistant, so treat the scores as a regression check, not as
// proof of how it does on a real library.

export type Kind = 'words' | 'meaning' | 'none' | 'usage' | 'duplicates' | 'folders' | 'change' | 'recent'

export interface Case {
  kind: Kind
  q: string
  /** Tools of which at least one should be called. */
  tools: string[]
  /** Pages that should be among the links. */
  want?: string[]
  /** For changes: the suggestion that should be made. */
  change?: { kind: 'move' | 'rename' | 'remove'; url: string; to?: string }
  /** Other pages it is also right to suggest removing. */
  also?: string[]
  /** Text the reply must contain. */
  says?: RegExp
}

const search = ['search_bookmarks']
const words = (q: string, ...want: string[]): Case => ({ kind: 'words', q, tools: search, want })
const meaning = (q: string, ...want: string[]): Case => ({ kind: 'meaning', q, tools: search, want })
const none = (q: string): Case => ({ kind: 'none', q, tools: search, says: /\b(no|none|not|nothing|couldn't|don't|didn't)\b/i })
const usage = (q: string, tool: string, ...want: string[]): Case => ({ kind: 'usage', q, tools: [tool], want })
const recent = (q: string, ...want: string[]): Case => ({ kind: 'recent', q, tools: ['recent_activity'], want })
const move = (q: string, url: string, to: string): Case => ({ kind: 'change', q, tools: ['propose_move'], change: { kind: 'move', url, to } })
const rename = (q: string, url: string, to: string): Case => ({ kind: 'change', q, tools: ['propose_rename'], change: { kind: 'rename', url, to } })
const remove = (q: string, url: string): Case => ({ kind: 'change', q, tools: ['propose_remove'], change: { kind: 'remove', url } })

export const CASES: Case[] = [
  words('Find my TypeScript bookmark', 'typescriptlang.org'),
  words('Where is the flexbox guide?', 'flexbox'),
  words('Show me the FastAPI tutorial', 'fastapi'),
  words('Do I have anything on Tailwind?', 'tailwindcss'),
  words('Find the Vite page', 'vite.dev'),
  words('Git book', 'git-scm'),
  words('pgvector', 'pgvector'),
  words('SQLite page', 'sqlite.org'),
  words('the Illustrated Transformer', 'illustrated-transformer'),
  words('scikit-learn docs', 'scikit-learn'),
  words('LaTeX', 'overleaf'),
  words('Zotero', 'zotero'),
  words('regex tester', 'regex101'),
  words('crontab', 'crontab'),
  words('rice recipe', 'how-cook-rice'),
  words('sourdough', 'sourdough'),
  words('Skyscanner', 'skyscanner'),
  words('Hacker News', 'ycombinator'),

  meaning('something about making bread at home', 'sourdough'),
  meaning('how can I travel around Europe by rail?', 'seat61'),
  meaning('a cheap place to sleep when backpacking', 'hostelworld'),
  meaning('somewhere to draw diagrams', 'excalidraw'),
  meaning('is my text readable against its background colour?', 'contrastchecker'),
  meaning('why is my database query slow?', 'explain.dalibo', 'use-the-index'),
  meaning('learning about vectors and matrices', '3blue1brown'),
  meaning('which browsers support a web feature', 'caniuse'),
  meaning('tips for debugging a model that will not train', 'recipe'),
  meaning('turning sentences into numbers for similarity', 'sbert'),
  meaning('advice on my career', 'greatwork'),
  meaning('managing citations for an assignment', 'zotero'),
  meaning('booking plane tickets', 'skyscanner'),
  meaning('easy dinners with little washing up', 'one-pot'),
  meaning('how computers store files in browsers to avoid downloading again', 'HTTP/Caching'),
  meaning('practising for my tests', 'past-papers'),
  meaning('organising information from several search engines into one ranking', 'cormacksigir09'),
  meaning('lunches I can cook ahead on a student budget', 'budgetbytes'),

  none('Do I have anything about knitting?'),
  none('Find my gardening bookmarks'),
  none('Where is my car insurance page?'),
  none('Any yoga videos?'),
  none('Show me pages about the stock market'),
  none('Do I have a Netflix bookmark?'),
  none('Find anything on dog training'),
  none('Where is my Rust tutorial?'),

  usage('What do I use most?', 'most_used', 'developer.mozilla.org/en-US/docs/Web/JavaScript', 'typescriptlang'),
  usage('Which bookmarks do I open the most often?', 'most_used', 'typescriptlang'),
  usage('My top 3 bookmarks', 'most_used', 'vite.dev'),
  usage('What are my favourite pages going by how often I open them?', 'most_used', 'typescriptlang'),
  usage('What have I never opened?', 'never_opened'),
  usage('Which bookmarks am I ignoring?', 'never_opened'),
  usage('Show me 5 pages I have not opened yet', 'never_opened'),
  usage('What is gathering dust?', 'never_opened'),

  { kind: 'duplicates', q: 'Do I have any duplicate bookmarks?', tools: ['find_duplicates'], want: ['typescriptlang', 'regex101'] },
  { kind: 'duplicates', q: 'Have I saved anything twice?', tools: ['find_duplicates'], want: ['typescriptlang'] },
  { kind: 'duplicates', q: 'Find repeated pages', tools: ['find_duplicates'], want: ['regex101'] },
  { kind: 'duplicates', q: 'How many pages are saved more than once?', tools: ['find_duplicates'], says: /\b(2|two)\b/i },

  { kind: 'folders', q: 'What folders do I have?', tools: ['list_folders'], says: /Cooking/ },
  { kind: 'folders', q: 'How many bookmarks are in my Travel folder?', tools: ['list_folders'], says: /\b4\b/ },
  { kind: 'folders', q: 'Which folder holds the most?', tools: ['list_folders'], says: /\bDev\b/ },
  { kind: 'folders', q: 'How many are in Cooking?', tools: ['list_folders'], says: /\b4\b/ },

  move('Move the Hacker News bookmark to Reading', 'ycombinator', 'Reading'),
  move('File the Interrail passes page under Travel', 'interrail', 'Travel'),
  move('Put the one-pot pasta recipes in Cooking', 'one-pot', 'Cooking'),
  move('Move the Postgres EXPLAIN visualiser into Databases', 'explain.dalibo', 'Databases'),
  move('File the GPT from scratch video under Machine learning', 'youtube', 'Machine learning'),
  move('Put Python packaging with uv in the Dev folder', 'astral', 'Dev'),
  rename('Rename the Hacker News bookmark to HN', 'ycombinator', 'HN'),
  rename('Retitle the crontab page to Cron helper', 'crontab', 'Cron helper'),
  rename('Rename my Zotero bookmark to References', 'zotero', 'References'),
  remove('Remove the duplicate TypeScript bookmark', 'typescriptlang'),
  remove('Delete the spare copy of regex101', 'regex101'),
  { ...remove('Clean up my duplicate bookmarks', 'typescriptlang'), also: ['regex101'] },

  // "Where was I?": answered from the fixed list of recent pages in library.ts.
  recent('Where was I yesterday?', 'kafka.apache.org', 'docker.com'),
  recent('What was I reading yesterday?', 'kafka.apache.org'),
  recent('What have I been looking at today?', 'pytorch.org', 'huggingface.co'),
  recent('Which tabs was I working on today?', 'pytorch.org'),
  recent('Bring back the page about Kubernetes I had open recently', 'kubernetes.io'),
  recent('I was looking at something about transformers lately, where is it?', 'huggingface.co'),
]

// Kept apart: written before the fixes, never used to tune them. Run with EVAL_SET=heldout.
export const HELD_OUT: Case[] = [
  meaning('how should I structure a web app so it deploys cleanly?', '12factor'),
  meaning('judging whether a suggestion system is any good', 'recsys-evaluation'),
  meaning('squashing lots of dimensions down so I can plot them', 'umap'),
  meaning('that article saying not to chase shiny new tools', 'boringtechnology'),
  meaning('where do I check when my exams are?', 'past-papers'),
  meaning('how do I combine two tables?', 'venn-diagrams'),
  meaning('getting better at writing blog posts', 'on-writing-well'),
  meaning('is a train ticket in Japan worth buying?', 'japan-guide'),
  rename('Rename the FastAPI tutorial to FastAPI basics', 'fastapi', 'FastAPI basics'),
  rename('Change the Excalidraw title to Sketching', 'excalidraw', 'Sketching'),
  move('Move Crontab guru into Dev', 'crontab', 'Dev'),
  move('File the JSON Crack bookmark under Dev', 'jsoncrack', 'Dev'),
]
