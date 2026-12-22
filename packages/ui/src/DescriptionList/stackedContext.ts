import { createContext } from 'react'

/** 좁은 자리를 만드는 부품(`DetailLayout` 옆 칸)이 켠다 — 안의 `DescriptionList` 가 이름을 값 위에 쌓는다 */
export const StackedContext = createContext(false)
