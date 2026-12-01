/**
 * M4 Next-steps와 M6 Tasks 탭이 같은 store 키(`p/{pid}/m4/tasks`)로 공유하는 할 일 목록의 순수 로직.
 */
import type { TaskItem } from '../../types'

/** 미완료 할 일을 유지하는 최대 나이(24시간, ms). */
export const TASK_MAX_AGE_MS = 24 * 60 * 60_000

/** 할 일 렌더러 종류 전체. 모르는 값은 checkbox로 본다. */
export const TASK_KINDS: readonly TaskItem['kind'][] = ['checkbox', 'issue', 'pr']

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/**
 * store의 할 일 목록을 검증한다. id·text가 문자열이 아닌 항목만 버리고, 나머지 필드는 기본값으로 채워
 * 기존 데이터를 잃지 않는다(kind 불명은 checkbox, isDone은 `true`일 때만 완료, createdAt이 숫자가 아니면 0).
 */
export const toTasks = (value: unknown): TaskItem[] =>
  Array.isArray(value)
    ? value
        .filter(isRecord)
        .filter(one => typeof one.id === 'string' && typeof one.text === 'string')
        .map(one => ({
          id: String(one.id),
          text: String(one.text),
          kind: TASK_KINDS.includes(one.kind as TaskItem['kind']) ? (one.kind as TaskItem['kind']) : 'checkbox',
          isDone: one.isDone === true,
          createdAt: typeof one.createdAt === 'number' ? one.createdAt : 0,
        }))
    : []

/** `id`의 완료 상태를 뒤집는다. */
export const toggleTask = (tasks: readonly TaskItem[], id: string): TaskItem[] =>
  tasks.map(one => (one.id === id ? { ...one, isDone: !one.isDone } : one))

/** `id`를 완료 상태로 표시한다. 이미 완료거나 없는 id면 그대로 둔다. */
export const completeTask = (tasks: readonly TaskItem[], id: string): TaskItem[] =>
  tasks.map(one => (one.id === id && !one.isDone ? { ...one, isDone: true } : one))

/**
 * 만든 지 24시간(`TASK_MAX_AGE_MS`)이 지난 미완료 항목만 걸러낸다.
 * 완료 항목은 나이와 무관하게 유지하고, 원래 순서를 보존한다. `createdAt`이 0인 미완료 항목도 `now > TASK_MAX_AGE_MS`면 정리한다.
 */
export const pruneStaleTasks = (tasks: readonly TaskItem[], now: number): TaskItem[] =>
  tasks.filter(one => one.isDone || now - one.createdAt <= TASK_MAX_AGE_MS)
