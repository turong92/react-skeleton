import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(__dirname, '..')

/** `main.tsx` 가 정적으로 부르는 것 모두 — 앱 파일(src 기준 경로)과 패키지 이름. `import type` · `import()` 는 첫 묶음에 들지 않는다 */
function staticImports(entry: string): { files: string[]; packages: string[] } {
  const files = new Set<string>()
  const packages = new Set<string>()
  const visit = (file: string) => {
    if (files.has(file)) return
    files.add(file)
    const code = readFileSync(file, 'utf8')
    for (const [, , specifier] of code.matchAll(
      /^(?:import|export)\s+(?!type\b)([^'"]*?\bfrom\s+)?['"]([^'"]+)['"]/gm,
    )) {
      if (!specifier.startsWith('.')) {
        packages.add(specifier)
        continue
      }
      const base = join(dirname(file), specifier)
      const found = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
        .map((end) => base + end)
        .find((path) => /\.tsx?$/.test(path) && existsSync(path))
      if (found) visit(found)
    }
  }
  visit(join(src, entry))
  return { files: [...files].map((file) => relative(src, file)), packages: [...packages] }
}

describe('첫 묶음(main.tsx 가 정적으로 부르는 파일)', () => {
  const { files, packages } = staticImports('main.tsx')

  it('라우트까지 따라간다', () => {
    expect(files).toContain('routes/routes.tsx')
    expect(files).toContain('routes/NotesPage.tsx')
  })

  it('운영자 화면과 운영자 패키지가 없다', () => {
    expect(files.filter((file) => /^routes\/(Admin.*Page\.tsx|adminPages)/.test(file))).toEqual([])
    expect(packages.filter((name) => /^@skeleton\/[^/]+\/admin$/.test(name))).toEqual([])
  })

  it('열 때 받는 공개 화면(결제 · 게시판 · 노트 상세의 영상)이 없다', () => {
    expect(
      files.filter((file) =>
        /^routes\/(Cheers?|Payment\w+|Subscri\w+|Board\w*|NoteDetail)Page\.tsx$/.test(file),
      ),
    ).toEqual([])
    expect(packages).not.toContain('@skeleton/video')
  })
})
