import type { TagGroup } from './tagsApi'

/** 목록에 있는 코드만 목록 순서로. 목록이 비었으면(아직 못 받음) 옛 코드인지 알 수 없어 그대로 돌려준다 */
export function knownTagCodes(groups: TagGroup[], codes: string[]): string[] {
  const known = [...new Set(groups.flatMap((group) => group.tags.map((tag) => tag.code)))]
  return known.length === 0 ? codes : known.filter((code) => codes.includes(code))
}
