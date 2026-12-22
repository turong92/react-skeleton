# @skeleton/inquiry

문의 · 의견 받기 사용자 화면 — 백엔드 `modules/inquiry`(+ `inquiry-jdbc`)의 짝. 한 줄 폼(종류 · 내용 · 답장 받을 이메일)으로 질문 · 제안 · 오류 신고를 받는다. 로그인 없이도 되고, 로그인했으면 클라이언트가 붙인 토큰으로 계정이 붙는다.

| 내보내기                                                            | 하는 일                                                                                                                                                    |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createInquiryApi(client, { basePath? })`                           | `send(input)` → `POST /inquiries`(202). 공백을 떼고 빈 선택 칸은 보내지 않는다. 기본 경로는 백엔드 모듈이 여는 `/api/v1/inquiries`                         |
| `useInquiryForm(api, options)`                                      | 폼 상태 · 검증 · 전송. 문구를 모르고, 오류는 갈래(`invalid` · `captcha` · `tooMany` · `other`)만 돌려준다. 틀린 곳은 한 번 보내 보려 한 뒤부터             |
| `ContactForm`                                                       | 종류(`ChoiceGroup`) · 내용 · 이메일 · 앱이 꽂는 사람 확인 · 고지 자리(`beforeSubmit`). 보낸 뒤 `onSent({ hasEmail })` — 「잘 받았어요」 화면은 앱이 정한다 |
| `FaqList`                                                           | 자주 묻는 질문 접기 목록(`<details>`). 질문 · 답은 앱이 `sections` 로 준다                                                                                 |
| `inquiryProblem(error)` · `inquiryFieldProblems(input)`             | 실패 · 칸 검사를 한 낱말로                                                                                                                                 |
| `defaultInquiryLabels` · `koInquiryLabels` · `resolveInquiryLabels` | 문구(영어 기본 · 한국어) — 일부만 바꿀 수 있다                                                                                                             |

```tsx
const inquiryApi = createInquiryApi(apiClient)

// 로그인하지 않은 사람에게 서버가 사람 확인(Turnstile)을 켜 뒀다면 — 위젯은 `@skeleton/captcha-turnstile`
const turnstile = useTurnstileToken()
<ContactForm
  api={inquiryApi}
  lang="ko"
  context="screen:help"
  signedIn={Boolean(principal)}
  defaultEmail={verifiedEmail}
  captcha={principal ? undefined : { token: turnstile.token, reset: turnstile.reset, widget: <Turnstile siteKey={siteKey} {...turnstile.widgetProps} /> }}
  onSent={() => setSent(true)}
/>
```

- 백엔드 사람 확인은 기본이 **통과**다. 켜지 않았다면 `captcha` 를 주지 않는다(서버가 토큰을 보지 않는다).
- `context` 는 앱이 붙이는 ≤100자 문자열이다(어느 화면에서 왔는지) — 서버는 뜻을 모르고 운영자 목록에 그대로 보인다.
- 오류 코드는 `INQUIRY.INVALID` · `INQUIRY.CAPTCHA_FAILED` · `INQUIRY.TOO_MANY`(`@skeleton/api-client` 의 `ErrorCodes`).
- 스토리: `Packages/inquiry/ContactForm` · `Packages/inquiry/FaqList` · `Packages/inquiry/admin/AdminInquiries`.

## 운영 화면 `@skeleton/inquiry/admin`

운영자가 문의를 읽고 답한다. 데이터는 `InquiryAdminApi`(`list` · `get` · `reply` · `setStatus` · `revealReplyEmail`)로 받는다 — HTTP 모양을 이 패키지가 정하지 않는다. 서버의 `GET /api/v1/admin/inquiries` 는 쪽 없이 줄 수 있고 이메일 원문을 그대로 주므로, 앱이 어댑터에서 이메일을 가리고(`replyEmailMasked`) 원문은 `revealReplyEmail` 로만 내준다. 어드민이 DB 를 직접 읽는다면 그쪽에서 채워도 된다.

| 이름                                                                        | 하는 일                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AdminInquiries`                                                            | 목록 — 상태(기본 처리 전 · 처리됨 · 전체)로 거르고 쪽을 넘긴다. 줄마다 가린 이메일 · 「열기」(`onOpen(id)`, 라우팅은 앱)                                                                                                             |
| `AdminInquiryDetail`                                                        | 상세 — 본문 · 가린 이메일(「보기」를 눌러야 원문, 서버가 열람을 기록한다) · 답장 쓰기 · 처리 표시. 문의당 답은 하나라 답이 있으면 칸이 사라진다                                                                                      |
| `INQUIRY_PERMISSIONS`                                                       | `inquiry.read` · `inquiry.handle` · `inquiry.reveal`. `can(key)` 가 `handle` 을 거절하면 답장 칸과 처리 단추가, `reveal` 을 거절하면 「보기」가 숨는다. 답장은 보내기 전에 한 번 더 묻는다(되돌릴 수 없다) — 판정은 서버가 다시 한다 |
| `useInquiryAdminList` · `useInquiryAdminDetail` · `useInquiryAdminMutation` | TanStack Query 훅(staleTime 60초 · 재시도 1회). 바꾸고 나면(실패해도) 이 `basePath` 의 조회를 다시 읽는다                                                                                                                            |
| `defaultInquiryAdminLabels` · `koInquiryAdminLabels`                        | 문구(prop `labels` 로 일부만 바꿔도 된다)                                                                                                                                                                                            |

오류: 답이 이미 있으면(409 `INQUIRY.ALREADY_REPLIED`) 안내하고 상세를 다시 읽는다. 없는 문의(404 `INQUIRY.NOT_FOUND`)와, 목록 조회의 404(운영 경로가 꺼진 서버)는 따로 말한다. 403 은 권한 없음.
