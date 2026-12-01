/** UI 언어. */
export type Lang = 'ko' | 'en'

/** `/mods`로 켜고 끄는 모듈 식별자. */
export type ModuleId =
  | 'i18n'
  | 'integrations'
  | 'composer'
  | 'panel'
  | 'handoff'
  | 'browser'
  | 'edit'
  | 'diagram'

/** 명령 등록 결과. 거부되면 엔진이 준 사유를 남긴다. */
export type CommandRegistration = { isListed: boolean; reason?: string }

/** 모듈별 on/off. 저장된 값이 없는 모듈은 on으로 본다. */
export type ModuleFlags = Record<ModuleId, boolean>

// ── M5 integrations ────────────────────────────────────────────────

/** 현재 브랜치 PR(GitHub, gh pr view) 또는 MR(GitLab, glab mr view) 요약. */
export type PrStatus = {
  number: number
  url: string
  /** `APPROVED` | `CHANGES_REQUESTED` | `REVIEW_REQUIRED` | '' */
  reviewDecision: string
  /** 체크 집계(GitLab은 파이프라인 상태). */
  checks: 'success' | 'failure' | 'pending' | 'none'
  /** 어느 forge의 것인지. 없으면 github(GitHub PR). gitlab이면 배지를 `MR !n`으로 그린다. */
  provider?: 'github' | 'gitlab'
}

/** Linear 이슈 한 건. */
export type IssueItem = { id: string; identifier: string; title: string; url: string; state: string }

// ── M4 composer / M6 tasks ─────────────────────────────────────────

/** Next-steps 후보 한 건. M6 Tasks 탭과 같은 목록을 공유한다. */
export type TaskItem = {
  id: string
  text: string
  /** 렌더러 종류. */
  kind: 'checkbox' | 'issue' | 'pr'
  isDone: boolean
  createdAt: number
}

// ── M6 panel ───────────────────────────────────────────────────────

export type PanelTab = 'pinboard' | 'tasks' | 'agents' | 'usage' | 'handoff' | 'gate'

export type Pin = { id: string; text: string; createdAt: number }

export type AgentRun = {
  agentId: string
  agentType: string
  status: 'running' | 'done' | 'failed'
  startedAt: number
  endedAt?: number
}

export type UsageSnapshot = {
  contextPercent?: number
  contextTokens?: number
  contextWindow: number
  rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[]
  costUsd?: number
  at: number
}

/** 게이트 훅 로그를 남기는 AI 도구 식별자. */
export type GateTool = 'claude' | 'agy' | 'codex'

/** 게이트 훅 로그(JSONL) 한 줄을 정규화한 기록. */
export type GateRecord = {
  ts: string
  at: number
  tool: GateTool
  decision: string
  hits: string[]
  command: string
  cwd: string
}

/** 게이트·파이프라인 동기화 이벤트 한 건. */
export type SyncEvent = { id: number; ts: string; passed: boolean; changed: string[]; summary: string }

/** Gate 탭에 그릴 차단 기록·동기화 이벤트·읽기 실패 출처(`'claude'|'agy'|'codex'|'sync'`) 스냅샷. */
export type GateView = {
  records: GateRecord[]
  sync: SyncEvent[]
  unreadable: string[]
  loadedAt: number
}

// ── M7 handoff ─────────────────────────────────────────────────────

export type HandoffInfo = { path: string; summary: string; createdAt: number }

// ── M2 browser ─────────────────────────────────────────────────────

export type BrowserInfo = {
  url: string
  /** HTTP 상태. 확인 전 또는 실패 시 0. */
  status: number
  title?: string
  consoleErrors: string[]
  /** 마지막 스크린샷 PNG 절대 경로. */
  screenshot?: string
  checkedAt: number
}

// ── M3 edit ────────────────────────────────────────────────────────

export type EditTarget =
  | { kind: 'text'; path: string; startLine: number; endLine: number; excerpt: string }
  | { kind: 'dom'; url: string; selector: string; computedStyle: Record<string, string>; screenshot?: string }

// ── M8 diagram ─────────────────────────────────────────────────────

export type DiagramRender = {
  /** 코드 해시. */
  hash: string
  svgPath?: string
  pngPath?: string
  /** SVG 원문(desktop 표시용, 131072자 이하일 때만). */
  svg?: string
  error?: string
}

declare module 'claude-code' {
  interface PluginState {
    'takgon-mods': {
      // core
      lang: Lang
      modules: ModuleFlags
      projectId: string
      notified: string[]
      /**
       * 이번 세션에 store에서 복원을 마친 모듈 표시('core', 'm4' …). `/clear`·`/resume`은 state를 비우고
       * `session.start`도 다시 오지 않으므로(classic.SessionStart는 user 플러그인에 전달되지 않음), 비어 있으면
       * 다음 프롬프트·명령에서 각 모듈이 다시 복원한다.
       */
      restored: string[]
      /** 명령 이름별 마지막 등록 결과(`p/{pid}/core/commands` 미러). `/mods` 목록이 그린다. */
      commands: Record<string, CommandRegistration>

      // M5 integrations
      pr: PrStatus | null
      issueResults: IssueItem[]
      linkedIssues: IssueItem[]

      // M4 composer (tasks는 M6와 공유)
      tasks: TaskItem[]
      coachOn: boolean
      /** Next-steps 켜짐(`g/m4/next` 미러). */
      nextOn: boolean

      // M6 panel
      panelTab: PanelTab
      pins: Pin[]
      agents: AgentRun[]
      usage: UsageSnapshot | null
      /** 사용량 경고 임계치(%)(`g/m6/threshold` 미러). Usage 탭이 그린다. */
      usageThreshold: number
      /** Gate 탭의 차단 기록·동기화 이벤트 스냅샷. 아직 불러오지 않았으면 null. */
      gate: GateView | null
      /** 마지막으로 해석한 동기화 이벤트 파일(`.sync-events.json`) mtime(ms). 없으면 0. */
      gateSyncMtime: number

      // M7 handoff
      handoff: HandoffInfo | null
      handoffPending: boolean
      handoffFired: boolean
      /** 새 대화 자동 첨부 판정: 아직 안 함 / 이번 프롬프트에 첨부 예약 / 끝남. `/clear`로 state가 비면 'unchecked'로 돌아간다. */
      handoffAuto: 'unchecked' | 'armed' | 'done'
      /** 이번 대화가 시작된 시각(ms). 새 세션의 restore·`/clear` 뒤 첫 ensureRestored에서 기록. 0이면 아직 모름. 이보다 늦게 만든 문서(같은 프로젝트의 다른 진행 중 세션 문서)는 자동 첨부하지 않는다. */
      handoffSince: number

      // M2 browser
      browser: BrowserInfo | null
      attachConsole: boolean

      // M3 edit
      editTarget: EditTarget | null

      // M8 diagram
      diagrams: Record<string, DiagramRender>
      diagramSource: string[]
    }
  }
}
