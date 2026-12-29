# @skeleton/follow

대상(사람 · 글 묶음 · 채널 …)을 팔로우하고 대상마다 알림을 켜고 끈다 — 백엔드 `modules/follow`(+ `follow-jdbc`)의 짝.

```tsx
import { createFollowsApi, FollowAlertToggle, FollowButton, useFollow } from '@skeleton/follow'

const followsApi = createFollowsApi(apiClient)

function AuthorFollow({ author }: { author: AuthorDetail }) {
  const follow = useFollow(followsApi, {
    kind: 'author',
    id: author.id,
    accountId: me?.id ?? null,
    state: author.follow, // 앱의 상세 응답에 실린 { following, alert, since }
    onChange: () => queryClient.invalidateQueries({ queryKey: ['author', author.id] }),
  })
  return (
    <>
      <FollowButton follow={follow} onSignInRequired={() => navigate('/login')} />
      <FollowAlertToggle follow={follow} />
    </>
  )
}
```

모듈에는 「이 대상을 팔로우하나」만 묻는 경로가 없다 — 처음 상태는 앱이 자기 상세 응답에 싣는다(서버에서 `Follows` 로 읽는다). 응답이 계정마다 다르니 앱의 조회 키에도 계정 id 를 넣는다. 안 그러면 계정을 바꾼 직후 앞 계정의 응답이 `state` 로 들어온다.

`state` 를 다시 읽는 앱은 **`onChange` 를 꼭 준다**(조회를 다시 읽거나 캐시를 고친다). `state` 는 값이 달라질 때만 따라가므로, 안 주면 앱의 값이 누르기 전에 머물러 나중에 같은 값으로 다시 읽은 것을 알아보지 못하고 화면이 서버와 어긋난다.

한 화면에 같은 대상이 여러 번 나오면 `useFollow` 를 한 번만 부르고 그 답을 나눠 준다 — 훅을 따로 부르면 서로의 누름을 모르고 요청 순서도 지켜지지 않는다.

## 공개 표면

| 이름                                     | 하는 일                                                                                                                                                                                                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createFollowsApi(client, { basePath })` | `follow` · `unfollow` · `setAlert` · `list(kind, { cursor, size })`(내가 팔로우하는 대상, `{ items, nextCursor }`). `basePath` 기본 `/follows`                                                            |
| `useFollow(api, options)`                | 대상 하나의 상태와 `toggle()` · `setAlert(on)`. 누르면 바로 비치고 실패하면 돌아간다. 화면에 있는 동안 요청은 하나씩 보내고 마지막에 누른 것으로 끝난다. `onChange` 는 서버가 확인한 상태가 바뀐 뒤 한 번 |
| `FollowButton`                           | 팔로우 · 취소(`aria-pressed`, 팔로우 중이면 체크 그림). 로그인하지 않았으면 `onSignInRequired`                                                                                                            |
| `FollowAlertToggle`                      | 알림 스위치. 서버가 팔로우를 확인하기 전에는 그리지 않는다                                                                                                                                                |
| `default…Labels` · `ko…Labels`           | `FollowButton` · `FollowAlert` 문구(prop `labels` 로 일부만 바꿔도 된다). 목록에 단추가 여럿이면 `follow: 'Follow Mina'` 처럼 대상 이름을 넣는다                                                          |

## 오류

오류는 부품 아래 `role="alert"` 로 말한다. 토스트를 따로 띄우지 않는다.

- 409 `FOLLOW.LIMIT_REACHED`: 되돌리고 상한 안내.
- 409 `FOLLOW.NOT_FOLLOWING`: 다른 곳에서 이미 취소한 대상 — 단추를 「안 함」으로 맞추고 알린다. 다시 팔로우하지 않는다(그 뒤에 사용자가 「팔로우」를 직접 눌렀으면 그것은 보낸다).
- 404(없어졌거나 안 보이는 대상): 되돌리고 볼 수 없다고 말한다. 다시 누르라고 하지 않는다.
- 429: 되돌리고 잠시 기다리라고 말한다.
- 그 밖(네트워크 등): 되돌리고 다시 누르라고 말한다.

보내는 중에 앱이 새 `state` 를 주면 들고 있다가, 요청이 실패하면 그 값으로 맞춘다. 성공하면 서버의 답이 더 새것이라 답을 쓴다.

## 화면을 떠날 때

- 훅이 화면에서 내려가면(언마운트 · `key` 바뀜) 아직 안 보낸 요청은 버린다. 이미 나간 요청의 답은 `onChange` 로 알린다 — 그사이 계정이 바뀌었을 수 있으니 `onChange` 가 고치는 조회 키에는 **누를 때의 계정 id** 가 들어 있어야 한다.
- 화면에 있는 채 계정(`accountId`)이 바뀌면 `onChange` 도 부르지 않는다. 계정을 바꿀 때는 `accountId` 를 토큰과 함께, 또는 먼저 null 로 바꾼다.
- 이미 나간 요청은 거두지 못한다. 그래서 답이 오기 전에 연달아 누르고 바로 떠나면 **마지막에 누른 것이 저장되지 않을 수 있다** — 다음에 읽은 `state` 가 서버의 값이다.
- 훅은 그대로이고 대상(`kind` · `id`)만 바뀌면 계정이 같으니 앞 대상에 마지막에 누른 것까지 보낸다.

## 백엔드

`/api/v1/follows` 를 모듈이 연다(모두 로그인 필요): `PUT · DELETE /{kind}/{id}` · `PUT /{kind}/{id}/alert` · `GET /{kind}`.

## 테스트가 재지 않는 것

실제 서버와의 연결.
