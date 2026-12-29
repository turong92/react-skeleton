# @skeleton/tagging

앱 설정이 정한 목록에서 고르는 태그 — 백엔드 `modules/tagging`(+ `tagging-jdbc`)의 짝. 쓰기 폼에서 고르고(`TagPicker`), 대상에 보이고(`TagList`), 목록을 거른다(`TagFilter`). 사용자가 새 태그를 만들어 넣는 칸은 없다.

```tsx
import { createTagsApi, knownTagCodes, TagFilter, TagList, TagPicker } from '@skeleton/tagging'
import { LinkButton } from '@skeleton/ui/router'

const tagsApi = createTagsApi(apiClient)

// 쓰기 폼 — 저장은 앱의 요청에 코드 배열을 실어 보낸다
const { data: groups = [] } = useQuery({
  queryKey: ['tags', 'post'],
  queryFn: () => tagsApi.groups('post'),
})
<TagPicker groups={groups} value={codes} onChange={setCodes} max={5} />
save({ ...form, tags: knownTagCodes(groups, codes) }) // 태그를 안 건드려도 옛 코드는 빼고 보낸다

// 대상에 달린 태그 — 앱의 응답에 실린 { code, label } 배열
<TagList
  tags={post.tags}
  renderLink={(tag) => (
    <LinkButton to={`/posts?tag=${tag.code}`} variant="secondary" size="sm">{tag.label}</LinkButton>
  )}
/>

// 목록 거르기 — 고른 코드를 앱의 목록 조회에 넘긴다
const tags = groups.flatMap((g) => g.tags)
const tag = tags.some((t) => t.code === tagInUrl) ? tagInUrl : null // 목록에 없는 코드는 고르지 않은 것으로
<TagFilter tags={tags} value={tag} onChange={setTag} />
```

## 공개 표면

| 이름                                           | 하는 일                                                                                                                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createTagsApi(client, { basePath })`          | `groups(kind)` = `GET /tags/{kind}`. `basePath` 기본 `/tags`                                                                                                                                                  |
| `TagPicker`                                    | 묶음별 알약. `value` · `onChange` 는 코드 배열(목록 순서). `max` 에 닿으면 안 고른 것은 못 누르고 이유가 보이고 읽힌다(넘었으면 몇 개를 뺄지). 목록에서 빠진 옛 코드는 세지 않고 다음에 고를 때 값에서 빠진다 |
| `knownTagCodes(groups, codes)`                 | 저장하기 직전에 거르는 순수 함수 — 목록에 있는 코드만 목록 순서로. 목록이 비었으면(못 받음) 그대로 돌려준다                                                                                                   |
| `TagList`                                      | 달린 태그. `renderLink` 가 없으면 눌리지 않는 글자, 태그가 없으면 아무것도 안 그린다                                                                                                                          |
| `TagFilter`                                    | 한 줄 거르기. `value` 는 코드 하나 또는 null, 고른 것을 다시 누르면 null. 넘치면 줄 안에서만 옆으로 밀린다                                                                                                    |
| `defaultTagPickerLabels` · `koTagPickerLabels` | `TagPicker` 문구(prop `labels` 로 일부만 바꿔도 된다). `TagList` · `TagFilter` 의 낭독 이름은 `label`                                                                                                         |

`max` 는 서버의 상한 설정과 같은 값을 준다 — 서버도 다시 검사한다. `TagPicker` 는 목록이 빈 동안(불러오는 중) 아무것도 그리지 않고 값도 건드리지 않는다. 사용자가 누르지 않으면 `onChange` 를 부르지 않는다. `TagFilter` 의 `value` 가 `tags` 에 없으면 눌린 단추가 없어 풀 수 없으니, 주소에서 읽은 코드는 위 예처럼 거르고 그 값으로 목록도 조회한다. 로딩 · 실패 모양은 앱의 조회가 그린다.

## 백엔드

`GET /api/v1/tags/{kind}` 만 모듈이 연다(모르는 종류 404). 태그를 다는 경로와 태그로 거른 목록은 앱의 컨트롤러가 만든다.

## 테스트가 재지 않는 것

실제 서버와의 연결.
