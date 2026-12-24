---
title: "Pi Durable · 한국어 완역판"
outline: false
---

<div class="section-kicker">PI TECHNICAL SERIES · BOOK 02 · v1.11.0</div>

# Pi Durable: Zero to Hero

<div class="book-lede">임의의 `SIGKILL`, 절전, 네트워크 단절을 견뎌 내기: 인메모리 루프를 원자 커밋, 그룹 커밋, 시그널 휴면을 갖춘 크래시 안전 영구 에이전트 엔진으로 바꿉니다.</div>

**Pi Monorepo `v1.11.0`**(`packages/durable` 35,426줄 TS + 7,744줄 명세, `packages/env` 3,591줄 TS + 18,480줄 Rust, 커밋 `a6f957f279`)에 100% 맞춘 두 번째 책입니다.

::: takeaway 핵심 규칙 (The Core Rule)
모든 영구 상태 변경은 단일 원자 커밋 게이트(`Storage.commit`)를 통과하며, 모든 외부 부수효과(LLM 호출, 셸 명령, HTTP 요청)는 **반드시 스토리지 트랜잭션 바깥에서** **부수효과 샌드위치**(의도 체크포인트 → 외부 호출 → 결과 커밋)로 감싸 실행합니다.
:::

## Zero-to-Hero 학습 로드맵 (전 11장 + 12개 인터랙티브 랩)

| 레슨 | 주제 | 해결하는 운영 장애 | 인터랙티브 랩 |
| --- | --- | --- | --- |
| [Lesson 0: Zero to Hero](/ko/pi-durable/zero-to-hero) | SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기 | `deploy()` 6/10단계 `SIGKILL` 이후 JSONL만으로는 부수효과 실행 여부 판별 불가 | `LAB D.1.4`, `D.5.3`, `D.6.5` |
| [Ch 01 · 원자 커밋 게이트](/ko/pi-durable/ch01/atomic-commit-gate) | 핵심 규칙, 개정 불변식 및 17-커밋 턴 | transcript/docs/tasks 찢어진 쓰기, fsync 병목(`persistWithinMs = 1000`), 무한 재시도 루프 | `LAB D.1.4` |
| [Ch 02 · 변경 큐와 장애 처리](/ko/pi-durable/ch02/mutation-queue-failures) | 레코드, 그룹 커밋 및 `SessionFailed` | 커밋 실패 후 스플릿 브레인, 4 ms 디스크 지연으로 인한 ~5 runs/s 한계 | `LAB D.2.4` |
| [Ch 03 · 대화와 컨텍스트](/ko/pi-durable/ch03/conversations-context) | 항목, 10가지 컨텍스트 규칙 및 `control.handoff` | 캐시를 깨는 비선두 시스템 프롬프트, 분기 시 고아 도구 호출 | `LAB D.3.2` |
| [Ch 04 · 문서와 리비전](/ko/pi-durable/ch04/documents-revisions) | 타입 안전 문서, 필수 `checkpointWhen` 및 `LiveDoc` v4 | 끝없이 길어지는 델타 체인, 분기 타임트래블 누락, 유휴 시 `runFailure` 유실 | `LAB D.4.5` |
| [Ch 05 · 태스크, `sleeping` 및 시그널](/ko/pi-durable/ch05/tasks-sleeping-signals) | 6상태 태스크, `defineSignal`, 샌드위치 및 동시성 | 사람 승인 대기 중 메모리 점유, 비안전 부수효과 중복 실행, 무한 크래시 루프 | `LAB D.5.2`, `D.5.3`, `D.5.7` |
| [Ch 06 · 실행, 리플레이 및 압축](/ko/pi-durable/ch06/runs-replay-compaction) | Inbox, `pi.live`, 이중 `replay: "safe"` 및 압축 경합 | 잔류 입력, 파괴적 도구 자동 재실행, 동시 압축 stale 경합 | `LAB D.6.2`, `D.6.5`, `D.6.6` |
| [Ch 07 · 확장, 에이전트 및 서브에이전트](/ko/pi-durable/ch07/extensions-agents-subagents) | 10개 훅, `pi-schema` 도구, 핫 리로드 및 휴면 서브에이전트 | 폴링 루프 CPU 낭비, 실행 중 플러그인 업그레이드 충돌 | `LAB D.7.3` |
| [Ch 08 · 관측과 Transcript](/ko/pi-durable/ch08/observation-transcript) | 윈도우 `watch()`, `ConversationTranscript` 및 10,000-op 병합 | 느린 탭의 서버 OOM, 이중 버퍼(`watchEvents()`는 `v1.5.0`에서 제거) | `LAB D.8.4` |
| [Ch 09 · 5가지 스토리지 백엔드](/ko/pi-durable/ch09/storage-backends) | `Memory`, `Sqlite` v3, `Jsonl` `flushDir`, `IndexedDb`, `StoreStorage` | 정전 시 JSONL 끝단 잘림, 단독 서로게이트 손상, 브라우저 영속화 | `LAB D.9.5` |
| [Ch 11 · Chord v2와 Rust `pi-env`](/ko/pi-durable/ch11/chord-and-pi-env) | `StoreStorage`, `registryReader` 및 18.5K줄 Rust 데몬 | SSH 단절 시 터미널 종료, Windows 고아 프로세스, 포트 개방 없는 NAT 통과 | — |

## 여기서 시작하기

- **1권(`Pi Agent`)에서 이어 오셨다면**: [Lesson 0: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기](/ko/pi-durable/zero-to-hero)부터 시작하세요.
- **Pi Durable + Chord v2 위의 개인용 OS로 넘어가기**: 3권 [Pi Roam](/ko/pi-roam/)으로 이동하세요.

> **출처**: `packages/durable/docs/spec.md`, `packages/durable/docs/group-commit.md`, `packages/durable/src/`, `packages/env/daemon/src/` (`v1.11.0` / `a6f957f279`). [변경 이력](/ko/changelog) · [기여 가이드](/ko/contributing)
