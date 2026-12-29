import type { TagGroup } from '../tagsApi'

const tags = (labels: string[]) => labels.map((label) => ({ code: label.toLowerCase(), label }))

export const groups: TagGroup[] = [
  {
    code: 'topic',
    label: 'Topic',
    tags: tags(['Travel', 'Food', 'Music', 'Design', 'Photography', 'Gardening']),
  },
  { code: 'mood', label: 'Mood', tags: tags(['Calm', 'Funny', 'Thoughtful']) },
]
export const allTags = groups.flatMap((group) => group.tags)
