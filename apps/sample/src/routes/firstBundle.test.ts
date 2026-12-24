import { existsSync, readdirSync, readFileSync } from 'node:fs'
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

  // 이 셋은 첫 묶음에서도 배럴로 부른다 — 선언이 없으면 화면을 나눠도 패키지 전체가 첫 묶음에 남는다
  it.each(['auth', 'payment', 'board'])('@skeleton/%s 는 CSS 말고 부수효과가 없다', (name) => {
    const root = join(__dirname, '../../../../packages', name)
    const { sideEffects } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    expect(sideEffects).toEqual(['**/*.css'])
    const bare = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\./.test(file))
      .filter((file) =>
        /^import\s+['"](?!.*\.css['"])/m.test(readFileSync(join(root, 'src', file), 'utf8')),
      )
    expect(bare).toEqual([])
  })
})
