# 그거, 왼손도 돼요?

https://wobeen.github.io/genrank-2027/

왼손잡이가 마우스, 주방칼, 통기타를 사기 직전에 열어서, AI가 추천한 물건 가운데 왼손으로 쓸 수 있는 것을 확인하는 웹 서비스입니다.

지금은 AI에게 물어 추천을 받아도 왼손으로 쓸 수 있는지는 제품마다 따로 찾아야 합니다. 이 서비스는 추천한 물건마다 손 방향을 적고, 가게에 물어볼 문장까지 만들어 줍니다.

> 저장소에 들어 있는 `data/sample/`의 추천과 답변은 지어낸 예시입니다. API 키가 있으면 GenRank.com의 실제 값으로 만듭니다. `data/hand-facts.json`의 손 방향은 실제 정보입니다.

## 실행

Node 22 이상이 필요합니다. 설치할 것은 없습니다.

```sh
npm run build
npm run serve
```

`http://localhost:4173`을 엽니다. 시험은 `npm install` 뒤에 `npm test`로 합니다.

실제 데이터로 만들려면 `GENRANK_API_KEY` 환경 변수를 넣고 `npm run build`를 다시 실행합니다. 키는 만드는 과정에서만 읽고 화면과 저장소에는 남기지 않습니다.

GitHub에서는 저장소 비밀값 `GENRANK_API_KEY`를 넣고 Actions의 `실제 데이터로 만들기`를 실행합니다. 월요일마다 새로 만들어 GitHub Pages에 배포합니다. Settings의 Pages에서 Source를 GitHub Actions로 골라 두어야 합니다.

| 환경 변수 | 쓰는 곳 |
| --- | --- |
| `GENRANK_API_KEY` | GenRank.com API 호출. 없으면 예시 데이터로 만듭니다 |
| `SITE_URL` | 대표 주소, 공유 그림, 사이트맵 |
| `REPO_URL` | 모르는 물건의 정보를 받는 링크 |

## 쓰는 GenRank.com API

| 경로 | 쓰는 곳 |
| --- | --- |
| `GET /runs` | 새 측정 주가 끝났는지 확인 |
| `GET /questions/{slug}/results` | 최근 4주 답에 물건마다 몇 번 나왔는지, 답변 전문에서 왼손을 말한 답 세기 |

처음 만들 때 25번쯤 부르고, 새 주가 나오면 7번쯤 부릅니다. 받은 응답은 `.cache`에 두고 다시 씁니다. 부르는 간격은 2.2초라 분당 30건을 넘지 않습니다.

## 구조

| 파일 | 하는 일 |
| --- | --- |
| `src/genrank-client.mjs` | API 호출, 한도와 오류 처리 |
| `src/load.mjs` | 실제 데이터와 예시 데이터 고르기, 저장해 둔 값 쓰기 |
| `src/answers.mjs` | 왼손을 말한 답 찾기, 추천 횟수에 손 정보 붙이기, 판정 문장 |
| `src/hand.mjs` | 엄지로 그은 호를 보고 손 짐작하기 |
| `src/pages.mjs`, `src/drawings.mjs` | 화면과 그림 |
| `data/hand-facts.json` | 제품 설명과 후기에서 확인한 손 방향과 읽은 곳 |
| `data/sample/` | 예시 데이터 (`npm run sample`로 다시 만듭니다) |

## 쓴 도구와 출처

- 추천 횟수와 답변: GenRank.com
- 왼손잡이 비율: 정화식·정형식(2004), 한국인 1,933명 조사
- 글꼴: Gasoek One, IBM Plex Sans KR (SIL Open Font License, `public/fonts/`에 전문)
- AI 도구: Claude가 아이디어 비교, 코드, 그림, 문구 초안을 만들었습니다. 사람이 고친 부분은 제출 전에 여기에 적습니다.
