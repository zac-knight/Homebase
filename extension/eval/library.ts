import sample from '../../sample-data/bookmarks.json'
import { buildIndex } from '../src/lib/search'
import type { RecentItem } from '../src/lib/recent'
import type { Bookmark, UsageEvent } from '../src/lib/types'
import type { Library } from '../src/lib/chat'

/** Pages open or visited today, yesterday and last week, at fixed times of day. */
function recentPages(): RecentItem[] {
  const midnight = new Date().setHours(0, 0, 0, 0)
  const now = Date.now()
  const page = (i: number, title: string, url: string, ts: number): RecentItem => ({ id: `r${i}`, title, url, ts, kind: 'visited' })
  return [
    page(1, 'PyTorch: Learn the basics', 'https://pytorch.org/tutorials/beginner/basics/intro.html', Math.max(midnight, now - 60_000)),
    page(2, 'Hugging Face: Transformers quicktour', 'https://huggingface.co/docs/transformers/quicktour', Math.max(midnight, now - 120_000)),
    page(3, 'Apache Kafka quickstart', 'https://kafka.apache.org/quickstart', midnight - 9 * 3_600_000),
    page(4, 'Docker Compose overview', 'https://docs.docker.com/compose/', midnight - 10 * 3_600_000),
    page(5, 'Kubernetes: Pods', 'https://kubernetes.io/docs/concepts/workloads/pods/', midnight - 4 * 86_400_000),
  ]
}

/** The demo library with two pages saved twice, and a fixed history of what was opened. */
export function library(): Library {
  const extra = [
    { title: 'TypeScript docs', url: 'https://typescriptlang.org/docs/handbook/intro.html?utm_source=x', folder: 'Reading' },
    { title: 'regex101 tester', url: 'https://www.regex101.com/', folder: '' },
  ]
  const bookmarks: Bookmark[] = [...sample, ...extra].map((b, i) => ({ id: `d${i}`, url: b.url, title: b.title, folder: b.folder, folderId: b.folder || 'root', folderName: b.folder || 'Bookmarks bar', addedAt: 1000 + i }))
  const opened: [string, number][] = [['JavaScript/Guide', 27], ['typescriptlang.org/docs', 19], ['vite.dev', 12], ['thinking-in-react', 9], ['git-scm', 8]]
  const events: UsageEvent[] = opened.flatMap(([piece, times]) => {
    const url = bookmarks.find((b) => b.url.includes(piece))!.url
    return Array.from({ length: times }, (_, i): UsageEvent => ({ id: `${piece}-${i}`, type: 'open', url, ts: 1, hour: 9, dow: 1 }))
  })
  return { bookmarks, events, index: buildIndex(bookmarks), activity: async () => recentPages() }
}
