---
title: "Ch 04 · 10개 섹션 시스템 프롬프트, 8개 내장 도구, JSONL 트리 및 압축"
---

<div class="section-kicker">PI AGENT · CH 04 · CODING AGENT CORE</div>

# Ch 04: 10개 섹션 시스템 프롬프트, 8개 내장 도구, JSONL 트리 및 압축

## 깨지는 순간 보기: 코딩 에이전트의 4대 핵심 장애 모드

아무리 탄탄한 `runLoop`([Ch 03](/ko/pi-agent/ch03/agent-loop))를 갖추더라도, 단순하게 만든 에이전트는 다음 네 가지 실전 코딩 시나리오에서 즉시 무너집니다.

1. **프롬프트 캐시 스래싱**: 스킬이나 도구가 바뀔 때마다 단일 평면 `systemPrompt` 문자열을 덮어쓰면 매 턴마다 Anthropic/OpenAI 프롬프트 캐시가 100% 무효화됩니다.
2. **조용한 파일 손상과 Windows 명령 잘림**: `str.replace()`는 첫 번째 일치 항목만 바꾸며(30줄 아래에 곡선 따옴표 쌍둥이가 있어도 놓칩니다), `rg`는 사용자의 `RIPGREP_CONFIG_PATH` 플래그를 읽어 들여 JSON 파싱을 깨뜨리고, Windows Git Bash는 `argv`로 전달된 8 KB 초과의 셸 명령을 잘라 버립니다.
3. **파괴적 실행 취소**: 평면 `messages.json` 배열을 덮어쓰는 구조에서는 분기가 불가능합니다. 실패한 배포에서 되돌아가는 순간 이전 분기는 영영 사라집니다.
4. **도구 실행 도중의 압축 분할**: `toolResult` 바로 앞에서 대화 기록을 자르면 어시스턴트의 `toolCall`은 요약 쪽에 덩그러니 남고 고아 `toolResult`만 유지된 메시지에 남아, 바로 다음 턴에 HTTP 400 오류를 유발합니다.

`packages/coding-agent/src/core/`는 결정론적인 추가 전용(append-only) 자료 구조로 이 네 가지 문제를 모두 해결합니다.

---

## 1. 10개 섹션 시스템 프롬프트(`<model>` 포함)

Pi `v1.11.0`에서 시스템 프롬프트는 하나의 거대한 문자열이 **아니라**, `buildSystemPromptSections()`(`packages/coding-agent/src/core/system-prompt.ts:138`)가 구성하는 **이름 있는 섹션들의 순서 있는 맵**(`SystemPromptSections = Record<string, string>`)입니다. `preamble`은 태그 없는 텍스트로 출력되고 나머지 모든 섹션은 `<name>\n...\n</name>`으로 감싸지므로, 이후 턴에서 이전 메시지를 고치지 않고도 개별 섹션만 diff하여 패치할 수 있습니다.

| 순서 | 섹션 키 | 기본 프롬프트 포함 여부 | 생략 조건 / `v1.11.0` 특수 동작 |
| --- | --- | --- | --- |
| 1 | `preamble` | 예 (6개 중 1번째) | 태그 없음. `SYSTEM.md` 또는 `--system-prompt`로 원문 그대로 대체되며, 이때 섹션 2–4도 생략됨. |
| 2 | `tools` | 예 (6개 중 2번째) | 기본 프롬프트 전용. 숨김 처리되지 않은 선언 도구를 `- name: promptSnippet` 형식으로 나열(없으면 `(none)`). |
| 3 | `rules` | 예 (6개 중 3번째) | 기본 프롬프트 전용. `buildRules()`에서 중복 제거된 규칙(`bash` / `powershell` / `grep` / `find` / `ls`에 맞춰 적응). |
| 4 | `docs` | 예 (6개 중 4번째) | 기본 프롬프트 전용. `README`, `docs/`, `examples/` 경로 안내 — Pi 자체에 대한 질문을 받을 때만 읽음. |
| 5 | `addendum` | 선택 | `APPEND_SYSTEM.md` / `--append-system-prompt` 출처. 비어 있으면 생략. |
| 6 | `project_context` | 선택 | `AGENTS.md` / `CLAUDE.md` 파일을 `<project_instructions path="...">`로 감쌈. 비어 있으면 생략. |
| 7 | `skills` | 선택 | `read` 또는 `bash`가 선택되어 있고(Codemode 뒤에 숨어 `"indirect"`가 된 경우 포함) 스킬이 존재할 때만 포함. |
| 8 | `model` | **예 (6개 중 5번째, 신규!)** | `You are powered by the model ${name} (id: ${id}, provider: ${provider}).`을 렌더링. 모델 전환을 자동 추적! Qwen4 같은 모델은 자신의 이름이 주어지지 않으면 추론량이 크게 줄어들기 때문에 추가됨. |
| 9 | `cwd` | 예 (6개 중 6번째) | 항상 `/` 구분자로 출력. 프리픽스 캐시를 안정적으로 유지하기 위해 현재 시각과 날짜는 의도적으로 생략! |
| 10 | `<custom>` | 선택 | `systemPromptOptions.sections`를 통해 주입하는 확장 섹션. `/^[a-z][a-z0-9_-]*$/` 패턴과 일치해야 함(`preamble` 불가). |

세션 도중 어떤 섹션이든 바뀌면(예: 모델 전환으로 `<model>`이 갱신되거나 MCP 서버 로드로 `<tools>`가 갱신될 때), `diffSystemPromptSections(prev, cur)`는 새 `SystemMessage`에 **섹션 패치**(갱신은 `{ sectionName: fullNewText }`, 삭제는 `{ sectionName: null }`)를 담아 내보내며 이전 메시지는 절대 변경하지 않습니다.

<ManualFigure id="4.1" />

---

## 2. 8개 내장 도구와 `edit`의 6단계 게이트 알고리즘

`packages/coding-agent/src/core/tools/index.ts`는 **8개의 내장 도구**를 제공합니다(`createCodingTools()`는 기본적으로 `read`, `bash`, `edit`, `write` 4개를 활성화하고, `createReadOnlyTools()`는 `read`, `grep`, `find`, `ls`를 선택하며, Windows 네이티브 `powershell`이 추가됩니다).

| 도구 | 소스 | `v1.11.0` 핵심 엔지니어링 불변 조건 |
| --- | --- | --- |
| `read` | `tools/read.ts` | **스트리밍 청크 리더**(스트리밍 가능한 `offset`/`limit` 범위에 `ops.createReadStream` 사용)로 대용량 파일을 RAM에 통째로 버퍼링하지 않으며, 이미지를 자동 감지해 리사이즈함. |
| `bash` | `tools/bash.ts` | `commandTransport: "env"`를 지원 — Windows Git Bash에서 **`PI_BASH_COMMAND`** 환경 변수로 스크립트를 전달하여(`v1.8.0`) 8 KB 초과 `argv` 잘림과 줄바꿈 손상을 제거함. |
| `powershell` | `tools/powershell.ts` | Windows 호스트용 네이티브 PowerShell 실행(`createPowerShellToolDefinition`). |
| `grep` | `tools/grep.ts` | **`rg --no-config --json --line-number --color=never --hidden`**을 호출해 사용자의 `RIPGREP_CONFIG_PATH`가 도구 계약 플래그를 위반하지 못하게 함. |
| `find` / `ls` | `tools/find.ts`, `tools/ls.ts` | 상한이 있고 `.gitignore`를 인식하는 파일 탐색과 결정론적 잘림 메타데이터 제공. |
| `write` | `tools/write.ts` | 실경로(realpath) 단위로 `file-mutation-queue.ts`를 통해 직렬화하여 병렬 도구 호출이 같은 파일에서 경합하지 않게 함. |
| `edit` | `tools/edit.ts`, `edit-diff.ts` | **6단계 게이트 알고리즘**(아래 참고) + **`widenReplacementsToLines()`** + 실제 파일 경로의 **선두 `@` 유지**(CLI `@file` 인자에서만 선두 `@`를 제거해 `@types` / `@scope` 깨짐을 방지). |

### 왜 `edit`에 6단계 게이트와 `widenReplacementsToLines()`가 필요한가

`edit`은 모든 변경을 실경로별 큐(`file-mutation-queue.ts`) 뒤에서 실행하며, **모든 편집 항목을 원본 파일 기준으로** 6개의 순차 게이트를 통과시켜 검증합니다.
1. **읽기 및 BOM/LF 정규화**: UTF-8 BOM을 제거하고 CRLF와 LF를 판별하며 빈 `oldText`를 거부합니다.
2. **정확 일치 우선, 퍼지 매칭 폴백**: 먼저 모든 편집에 정확 일치를 시도하고, 하나라도 실패하면 `normalizeForFuzzyMatch()`(NFKC, 줄 끝 공백 제거, 스마트 따옴표 → ASCII, 유니코드 대시 → `-`, 특수 공백 → 일반 공백)로 배치 전체를 정규화합니다.
3. **퍼지 공간에서의 유일성 검사**: 정확 일치에서 1건을 찾았더라도 퍼지 공간에서 유일성을 다시 검증하여, 다른 줄에 있는 스마트 따옴표 쌍둥이가 조용히 숨어 넘어가지 못하게 합니다!
4. **정렬 및 겹침 거부**: 치환 구간을 오프셋 순으로 정렬하고 겹치는 범위를 거부합니다(`edits[i] and edits[j] overlap`).
5. **무변경(no-op) 거부 및 `widenReplacementsToLines()`**: 퍼지 경로에서는 `widenReplacementsToLines()`가 각 치환 범위를 실제로 닿는 줄로만 엄격히 확장해 해당 줄만 다시 쓰고, 건드리지 않은 모든 줄의 원본 바이트와 서식은 그대로 보존합니다. 바이트 단위로 동일한 무변경(no-op)은 거부합니다.
6. **단일 원자적 쓰기 경로**: BOM과 줄별 원본 줄바꿈을 복원(`applyReplacementsToOriginal`)한 뒤 디스크에 단 한 번 쓰고, 4줄 컨텍스트의 unified diff를 반환합니다.

<ManualFigure id="4.3" />

---

## 3. 추가 전용 JSONL 트리와 `SessionManager.open()` 스코프 지정

모든 세션 파일(`~/.pi/agent/sessions/.../*.jsonl`)은 **추가 전용 트리**이며, 1행은 `session` 헤더(버전 3, 트리 노드가 **아님**)이고 이후의 모든 행은 `{ id, parentId, type, ... }` 형태를 갖습니다.

- **분기는 절대 기록을 덮어쓰지 않음**: `branch(entryId)`를 호출하면 메모리상의 `leaf` 포인터만 이동합니다. 디스크의 기존 행은 불변으로 유지됩니다.
- **다시 열 때 마지막으로 추가된 행을 결정론적으로 선택**: 세션을 다시 열면 `_buildIndex()`가 파일 순서대로 순회해 마지막 항목을 활성 리프로 설정하고, `parentId` 링크를 따라 `leaf → root`로 활성 컨텍스트 경로를 재구성합니다(`buildSessionProjection()`).
- **스코프가 지정된 `SessionManager.open(path, sessionDir?, cwdOverride?)`**: 세션을 다시 열 때 영속화 디렉터리(`sessionDir`)와 작업 디렉터리 재정의(`cwdOverride`)를 명시적으로 제한하여, 가져오거나 재개한 트리가 잘못된 워크스페이스 폴더로 새어 나가지 않게 합니다.

<ManualFigure id="4.6" />

---

## 4. 압축 절단점, `turnPrefixMessages` 및 `notices.compactionCosts`

투영된 컨텍스트 토큰 수가 `contextWindow - reserveTokens`에 근접하거나(`isContextOverflow()`가 복구를 트리거할 때 포함), `packages/coding-agent/src/core/compaction/compaction.ts`는 **`compaction` 항목 하나를 추가하여** 이전 기록을 압축합니다. 여기서도 이전 JSONL 행은 결코 수정하지 않습니다.

1. **역방향 토큰 계산**: 최신 항목에서 거꾸로 토큰을 세어 `keepRecentTokens` 분량을 원문 그대로 보존합니다.
2. **유효 절단점 정렬(`findProjectedCutPoint`)**: **절단점은 절대 `toolResult` 위에 놓일 수 없습니다!** 후보 위치가 `toolResult`에 걸리면 다음 유효한 `user` 또는 `assistant` 경계로 앞으로 밀어 `toolCall`과 `toolResult`가 항상 같은 쪽에 남도록 합니다.
3. **분할 턴 접두사 요약(`turnPrefixMessages`)**: 거대한 단일 에이전트 턴이 `keepRecentTokens`보다 많은 토큰을 차지하면 절단점이 턴 도중(`assistant` 메시지 위)에 놓입니다. 그 턴의 `user` 프롬프트부터 절단점까지의 메시지는 **`turnPrefixMessages`**가 되어, 이전 기록(`≤ 0.8 × reserveTokens`, 기본값 13,107)과는 별도의 전용 호출(`≤ 0.5 × reserveTokens`, 기본값 8,192)로 요약됩니다.
4. **전체 시스템 프롬프트 스냅샷과 비용 가시화**: 추가되는 `compaction` 항목은 `{ summary, firstKeptEntryId, systemMessage }`를 저장하여 투영 시 절단 이전의 오래된 시스템 메시지를 대체합니다. `v1.6.1+`에서는 `notices.compactionCosts`를 설정하면 압축용 LLM 호출의 정확한 달러 비용과 토큰 비용이 UI에 직접 표시됩니다.

<ManualFigure id="4.8" />

---

## 직접 깨뜨려 보기

1. **퍼지 중복 함정 테스트**: 위 `FIG. 4.3`에서 *"정확 일치는 유일하나 퍼지 중복"* 프리셋을 선택해 보세요. 정확 문자열 검색에서는 딱 한 번만 일치했는데도 `edit`이 쓰기를 거부하는 이유는 무엇일까요?
2. **추가 없이 분기하기**: `FIG. 4.6`에서 `branch(u1)`과 `reopen`(세션 다시 열기) 사이를 전환해 보세요. `branch(u1)`을 호출하고 새 메시지를 보내지 *않은 채* 즉시 Pi를 종료하면, 파일을 다시 열었을 때 어느 리프가 활성화될까요?
3. **압축 슬라이더를 `T`(`toolResult`) 위로 드래그하기**: `FIG. 4.8`에서 후보 절단 위치를 초록색 `T` 항목 위로 옮겨 보세요. 가위가 앞으로 뛰어넘는 모습을 지켜보고 `turnPrefixMessages`가 나타나는 경우와 비어 있는 경우를 확인해 보세요.

**다음 장**: [Ch 05 · 설정 스키마, 신뢰 사다리, 35개 메서드 확장 기능 및 실행 모드 →](/ko/pi-agent/ch05/config-trust-extensions)

> **출처**: `packages/coding-agent/src/core/system-prompt.ts`, `packages/coding-agent/src/core/tools/{index,read,bash,grep,edit,edit-diff,path-utils}.ts`, `packages/coding-agent/src/core/session-manager.ts`, `packages/coding-agent/src/core/compaction/compaction.ts`.
