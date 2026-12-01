import { atom, read, update } from 'claude-code'
import type { CommandSpec, EngineInterface, On, PromptSubmitInput, PromptSubmitResult } from 'claude-code'

import type { CommandRegistration, Lang, TaskItem } from '../../types'
import { globalKey, projectId, projectKey } from '../shared/keys'
import { t } from '../shared/i18n'
import { commandsKey, markNotified, refusalReason, registerCause, toCommandMap } from '../shared/settings'
import { ALL_ON } from '../shared/state'
import { completeTask, pruneStaleTasks, toTasks, toggleTask } from '../shared/tasks'
import { fit } from '../shared/text'
import {
  buildForkPrompt,
  formatPrBadge,
  hadToolUseThisTurn,
  mergeTasks,
  needsCoach,
  openTasks,
  parseCoachArgs,
  parseCoachReply,
  parseNextSteps,
  shouldFork,
} from './logic'
import { tr } from './messages'

const langAtom = atom({ plugin: 'takgon-mods', key: 'lang' } as const, 'ko')
const notifiedAtom = atom({ plugin: 'takgon-mods', key: 'notified' } as const, [])
const commandsAtom = atom({ plugin: 'takgon-mods', key: 'commands' } as const, {})
const modulesAtom = atom({ plugin: 'takgon-mods', key: 'modules' } as const, ALL_ON)
const prAtom = atom({ plugin: 'takgon-mods', key: 'pr' } as const, null)
const tasksAtom = atom({ plugin: 'takgon-mods', key: 'tasks' } as const, [])
const coachOnAtom = atom({ plugin: 'takgon-mods', key: 'coachOn' } as const, true)
const nextOnAtom = atom({ plugin: 'takgon-mods', key: 'nextOn' } as const, true)
const restoredAtom = atom({ plugin: 'takgon-mods', key: 'restored' } as const, [])
const handoffPendingAtom = atom({ plugin: 'takgon-mods', key: 'handoffPending' } as const, false)
const editTargetAtom = atom({ plugin: 'takgon-mods', key: 'editTarget' } as const, null)
const attachConsoleAtom = atom({ plugin: 'takgon-mods', key: 'attachConsole' } as const, false)
const browserAtom = atom({ plugin: 'takgon-mods', key: 'browser' } as const, null)

/**
 * 명령을 등록한다. 같은 이름의 사용자·내장 명령 때문에 거부되면 예외를 삼켜 다른 초기화(이 모듈과 뒤쪽 모듈)를 막지 않고,
 * 명령마다 세션당 1회 toast로 알린다. 결과는 `/mods` 목록용으로 기록한다. `$`는 import 경계를 넘을 수 없어 모듈 파일마다 같은 헬퍼를 둔다.
 */
const registerCommand = async ($: EngineInterface, spec: CommandSpec): Promise<void> => {
  let result: CommandRegistration = { isListed: true }
  try {
    await $.command.register(spec)
  } catch (error) {
    result = { isListed: false, reason: refusalReason(error) }
    try {
      const marked = markNotified(await read($, notifiedAtom), registerCause(spec.name))
      if (marked !== null) {
        await update($, notifiedAtom, () => marked)
        const vars = { name: spec.name, reason: result.reason ?? '' }
        $.ui.toast(t(await read($, langAtom), 'mods.registerRefused', vars))
      }
    } catch {
      // 알림 실패도 초기화를 막지 않는다.
    }
  }
  // `/mods` 목록이 보여 줄 수 있게 결과를 state와 프로젝트 store(`/clear` 뒤 복원용)에 남긴다.
  try {
    await update($, commandsAtom, map => ({ ...map, [spec.name]: result }))
    const key = commandsKey(projectId(await $.session.root()))
    await $.store.set(key, { ...toCommandMap(await $.store.get(key)), [spec.name]: result })
  } catch {
    // 기록 실패도 초기화를 막지 않는다.
  }
}

/** 코치 on/off 전역 store 키. */
const COACH_KEY = globalKey('m4', 'coach')

/** Next-steps on/off 전역 store 키. */
const NEXT_KEY = globalKey('m4', 'next')

/** 코치 판정에 쓰는 작은 모델과 시간 상한. */
const COACH_MODEL = 'haiku'
const COACH_TIMEOUT_MS = 4000

/** 이 시간이 지나도 끝나지 않은 fork는 멈춘 것으로 보고 새로 시작한다. */
const FORK_STUCK_MS = 5 * 60_000

/** task 줄에서 버튼 표식·여백이 차지하는 칸. */
const ROW_CHROME = 8

/** 현재 프로젝트의 task store 키. */
const tasksKey = async ($: EngineInterface): Promise<string> =>
  projectKey(projectId(await $.session.root()), 'm4', 'tasks')

/** composer 모듈이 켜져 있는지. */
const isOn = async ($: EngineInterface): Promise<boolean> => (await read($, modulesAtom)).composer

/** 시계를 안전하게 읽는다. 실패하면 undefined(호출부는 정리를 건너뛴다). */
const safeNow = async ($: EngineInterface): Promise<number | undefined> => {
  try {
    return await $.clock.now()
  } catch {
    return undefined
  }
}

/** store에서 Next-steps·코치 설정과 task 목록을 불러와 state에 둔다(store에는 쓰지 않는다). */
const restore = async ($: EngineInterface): Promise<void> => {
  const coach = await $.store.get(COACH_KEY)
  const next = await $.store.get(NEXT_KEY)
  await update($, coachOnAtom, () => coach !== false)
  await update($, nextOnAtom, () => next !== false)
  const rawTasks = toTasks(await $.store.get(await tasksKey($)))
  const now = await safeNow($)
  const tasks = now === undefined ? rawTasks : pruneStaleTasks(rawTasks, now)
  await update($, tasksAtom, () => tasks)
}

/**
 * 이번 세션에 아직 복원하지 않았으면 store에서 불러온다. `/clear`·`/resume`은 state(복원 표시 포함)를 비우고
 * `session.start`를 다시 보내지 않으므로, 이 모듈의 훅에 처음 들어올 때 다시 채운다.
 */
const ensureRestored = async ($: EngineInterface): Promise<void> => {
  try {
    if ((await read($, restoredAtom)).includes('m4')) {
      return
    }
    await update($, restoredAtom, list => (list.includes('m4') ? list : [...list, 'm4']))
    try {
      await restore($)
    } catch {
      // 훅 실패로 번지면 같은 이벤트의 뒤쪽 훅이 건너뛰어지므로 삼키고, 다음 진입에서 다시 시도한다.
      await update($, restoredAtom, list => list.filter(one => one !== 'm4')).catch(() => undefined)
    }
  } catch {
    // restoredAtom 읽기·갱신 실패도 훅 밖으로 내보내지 않는다.
  }
}

/** 같은 프로세스 안에서 task store 읽기-수정-쓰기가 겹쳐 쓰기를 덮어쓰지 않게 직렬화한다. */
let taskWriteQueue: Promise<void> = Promise.resolve()

/** task 목록을 store 기준으로(24시간 초과 미완료 정리 뒤) 갱신해 state와 store에 함께 쓴다. */
const saveTasks = async ($: EngineInterface, fn: (tasks: TaskItem[]) => TaskItem[]): Promise<void> => {
  const run = taskWriteQueue.then(async () => {
    const key = await tasksKey($)
    const stored = toTasks(await $.store.get(key))
    const now = await safeNow($)
    const base = now === undefined ? stored : pruneStaleTasks(stored, now)
    const next = fn(base)
    await $.store.set(key, next)
    await update($, tasksAtom, () => next)
  })
  taskWriteQueue = run.catch(() => undefined)
  await run
}

/** 체크 토글: 완료 상태를 뒤집어 저장한다. */
const onToggle = async ($: EngineInterface, id: string): Promise<void> => {
  await saveTasks($, tasks => toggleTask(tasks, id))
}

/** task 텍스트를 플러그인 메시지로 제출하고(asUser 없음), drop되지 않으면 완료로 표시한다. */
const onSubmitTask = async ($: EngineInterface, id: string, text: string): Promise<void> => {
  const result = await $.prompt.submit({ text })
  if (typeof result === 'object' && result !== null && 'drop' in result && result.drop !== undefined) {
    return
  }
  try {
    await saveTasks($, tasks => completeTask(tasks, id))
  } catch {
    // 제출 뒤 완료 기록 실패는 삼킨다.
  }
}

/** 이번 턴에 도구를 썼고 간격이 지났으면 fork로 다음 작업 후보를 만든다. 실패는 조용히 무시한다. */
const suggestNextSteps = async (
  $: EngineInterface,
  lastAt: number | undefined,
): Promise<number | undefined> => {
  const now = await $.clock.now()
  const hadTools = hadToolUseThisTurn(await $.session.messages())
  if (!shouldFork(hadTools, lastAt, now)) {
    return lastAt
  }
  const lang = await read($, langAtom)
  const existing = pruneStaleTasks(await read($, tasksAtom), now)
  const reply = await $.model.fork({ prompt: buildForkPrompt(lang, existing) })
  if (!reply.isAnswered) {
    // nothing-to-fork는 요청이 없었으니 간격도 소모하지 않는다.
    return reply.reason === 'nothing-to-fork' ? lastAt : now
  }
  const steps = parseNextSteps(reply.text)
  // fork 도중 `/tk-next off`가 되면 결과를 버린다.
  if (steps.length > 0 && (await read($, nextOnAtom))) {
    await saveTasks($, tasks => mergeTasks(tasks, steps, now))
  }
  return now
}

/** 이 프롬프트에 다른 모듈(M7 인수인계·M3 수정 대상·M2 콘솔 에러)이 맥락을 붙일 예정인지. 대기·지정 상태 기준이다. */
const willAttachContext = async ($: EngineInterface): Promise<boolean> => {
  const modules = await read($, modulesAtom)
  if (modules.handoff && (await read($, handoffPendingAtom))) {
    return true
  }
  if (modules.edit && (await read($, editTargetAtom)) !== null) {
    return true
  }
  const browser = await read($, browserAtom)
  return modules.browser && (await read($, attachConsoleAtom)) && browser !== null && browser.consoleErrors.length > 0
}

/** 모호한 요청이면 다듬은 버전을 제안하고 사용자가 고른 대로 진행한다. 실패는 원문 통과. */
const coachPrompt = async (
  $: EngineInterface,
  e: PromptSubmitInput,
  next: (e: PromptSubmitInput) => Promise<PromptSubmitResult>,
): Promise<PromptSubmitResult> => {
  const isSkipped =
    !(await isOn($)) ||
    !(await read($, coachOnAtom)) ||
    (e.attachments?.length ?? 0) > 0 ||
    !needsCoach(e.text) ||
    // 첨부될 맥락이 있으면 짧은 프롬프트("이어서", "고쳐줘")도 모호하지 않다(M2·M3·M7은 M4 뒤에서 붙인다).
    (await willAttachContext($))
  if (isSkipped) {
    return next(e)
  }
  const lang = await read($, langAtom)
  // 판정 호출이 거부(차단된 모델 등)돼도 훅 실패로 번지지 않게 여기서 잡는다. 훅이 실패해 `.catch`가 답하면
  // 같은 이벤트에 걸린 다른 모듈(M2·M3·M7의 context 첨부)까지 건너뛰어진다.
  let verdict: ReturnType<typeof parseCoachReply> = null
  try {
    const reply = await $.model.complete({
      model: COACH_MODEL,
      system: tr(lang, 'coach.system'),
      prompt: tr(lang, 'coach.prompt', { text: e.text }),
      maxTokens: 300,
      timeoutMs: COACH_TIMEOUT_MS,
    })
    verdict = reply.isAnswered ? parseCoachReply(reply.text) : null
  } catch {
    return next(e)
  }
  if (verdict === null || !verdict.ambiguous || verdict.refined === '' || verdict.refined === e.text.trim()) {
    return next(e)
  }

  const keep = tr(lang, 'coach.keep')
  const refined = tr(lang, 'coach.refined')
  const cancel = tr(lang, 'coach.cancel')
  let answer: string
  try {
    answer = await $.ui.ask(tr(lang, 'coach.question', { refined: verdict.refined }), {
      options: [keep, refined, cancel],
      header: tr(lang, 'coach.header'),
    })
  } catch {
    return next(e)
  }
  if (answer === refined) {
    return next({ ...e, text: verdict.refined })
  }
  if (answer === cancel) {
    return { drop: tr(lang, 'coach.dropped') }
  }
  return next(e)
}

/**
 * M4: 프롬프트 위 Composer Bar.
 *
 * - band(`AbovePrompt`): M5의 PR 배지와 미완료 Next-steps 최대 3개. 표시할 것이 없거나 설문 중이면 엔진에 맡긴다.
 * - Next-steps: 도구를 쓴 턴이 끝나면(2분 간격) `$.model.fork`로 후보를 만들어 `tasks`(M6와 공유)에 더한다.
 * - Prompt-coach: 사용자가 직접 친 짧고 모호한 요청만 작은 모델로 판정하고 `$.ui.ask`로 고르게 한다.
 */
export const registerComposer = (on: On): void => {
  let lastForkAt: number | undefined
  // fork는 시간 상한이 없어 멈출 수 있다. 시작 시각을 남겨 FORK_STUCK_MS가 지나면 끝난 것으로 본다.
  let forkStartedAt: number | undefined

  on('session.start', { isInteractive: true }, async ($, e, next) => {
    try {
      await ensureRestored($)
      let lang: Lang = 'ko'
      try {
        lang = await read($, langAtom)
      } catch {
        // 기본 언어로 진행한다.
      }
      await registerCommand($, {
        name: 'coach',
        description: tr(lang, 'coach.description'),
        argumentHint: '[on|off]',
      })
      await registerCommand($, {
        name: 'tk-next',
        description: tr(lang, 'next.description'),
        argumentHint: '[on|off]',
      })
    } catch {
      // 초기화 실패가 같은 플러그인의 뒤쪽 session.start 훅을 막지 않게 한다.
    }
    return next(e)
  })

  on('turn.complete', { reason: 'answer' }, async ($, e, next) => {
    await ensureRestored($)
    const result = await next(e)
    const now = await $.clock.now()
    const isForking = forkStartedAt !== undefined && now - forkStartedAt < FORK_STUCK_MS
    if (e.agentId === undefined && !isForking && (await isOn($)) && (await read($, nextOnAtom))) {
      // fork는 시간 상한을 줄 수 없어 턴 마무리를 붙잡지 않도록 타이머로 떼어 낸다. 한 번에 하나만 돈다.
      const startedAt = now
      forkStartedAt = startedAt
      $.clock.after(0, async () => {
        try {
          lastForkAt = await suggestNextSteps($, lastForkAt)
        } catch {
          // Next-steps는 부가 기능이므로 실패해도 조용히 넘어간다.
        } finally {
          // 멈췄다 풀려난 오래된 fork가 새 fork의 표시를 지우지 않게 자기 표시일 때만 해제한다.
          if (forkStartedAt === startedAt) {
            forkStartedAt = undefined
          }
        }
      })
    }
    return result
  })

  on('prompt.submit', { origin: { kind: 'composer' } }, async ($, e, next) => {
    await ensureRestored($)
    return coachPrompt($, e, next)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'coach' }, async ($, e) => {
    await ensureRestored($)
    const lang = await read($, langAtom)
    if (!(await isOn($))) {
      return { text: tr(lang, 'coach.moduleOff') }
    }
    const action = parseCoachArgs(e.args)
    if (action.kind === 'usage') {
      return { text: tr(lang, 'coach.usage') }
    }
    if (action.kind === 'set') {
      await $.store.set(COACH_KEY, action.isOn)
      await update($, coachOnAtom, () => action.isOn)
    }
    const isCoachOn = action.kind === 'set' ? action.isOn : await read($, coachOnAtom)
    return { text: tr(lang, 'coach.state', { state: tr(lang, isCoachOn ? 'coach.on' : 'coach.off') }) }
  })

  on('command.run', { command: 'tk-next' }, async ($, e) => {
    await ensureRestored($)
    const lang = await read($, langAtom)
    if (!(await isOn($))) {
      return { text: tr(lang, 'coach.moduleOff') }
    }
    const action = parseCoachArgs(e.args)
    if (action.kind === 'usage') {
      return { text: tr(lang, 'next.usage') }
    }
    if (action.kind === 'set') {
      await $.store.set(NEXT_KEY, action.isOn)
      await update($, nextOnAtom, () => action.isOn)
    }
    const isNextOn = action.kind === 'set' ? action.isOn : await read($, nextOnAtom)
    return { text: tr(lang, 'next.state', { state: tr(lang, isNextOn ? 'coach.on' : 'coach.off') }) }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await isOn($))) {
      return next(e)
    }
    const pr = await read($, prAtom)
    const tasks = (await read($, nextOnAtom)) ? openTasks(await read($, tasksAtom)) : []
    if (pr === null && tasks.length === 0) {
      return next(e)
    }
    const lang = await read($, langAtom)
    const width = e.props.bodyColumns
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" width={width}>
        {pr === null ? null : (
          <Box key="pr-badge">
            <Text weight="semibold" wrap="truncate-end">
              {formatPrBadge(lang, pr)}
            </Text>
          </Box>
        )}
        {tasks.map(one => {
          const chip = one.kind === 'checkbox' ? '' : `[${tr(lang, `task.kind.${one.kind}`)}] `
          const label = fit(`${chip}${one.text}`, Math.max(width - ROW_CHROME, 8))
          return (
            <Box key={`row-${one.id}`} flexDirection="row" gap={1}>
              {one.kind === 'checkbox' ? (
                <Button
                  key={`check-${one.id}`}
                  plain
                  label={one.isDone ? '[x]' : '[ ]'}
                  onPress={() => onToggle($, one.id)}
                />
              ) : null}
              <Button key={`task-${one.id}`} plain label={label} onPress={() => onSubmitTask($, one.id, one.text)} />
            </Box>
          )
        })}
      </Box>
    )
  })
}
