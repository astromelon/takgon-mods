import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { fnv1a } from '../src/shared/hash'
import { t } from '../src/shared/i18n'
import { globalKey, projectId, projectKey } from '../src/shared/keys'
import { parseModsArgs, parsePercent, refusalReason, toPercent } from '../src/shared/settings'
import { TASK_MAX_AGE_MS, completeTask, pruneStaleTasks, toTasks, toggleTask } from '../src/shared/tasks'
import { fit, isWide } from '../src/shared/text'

/** 훅 테스트 시간 제한. 킷 기본 5초는 외부 부하가 겹치면 넘길 수 있다(스위트 3개 동시 실행에서 최대 6.7초 실측). 훅 예산 10초보다 길어, 멈춘 훅은 10초에 건너뛰어진 뒤 단언에서 걸린다. */
const HOOK_TIMEOUT = { timeoutMs: 15_000 } as const

const mods = ($: Engine, args: string) =>
  $.command.run({
    command: 'mods',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 120 },
  })

describe('keys', () => {
  test('projectId는 경로 표기 차이를 무시하고 8자리 hex를 낸다', () => {
    const a = projectId('C:\\workspace\\proj\\')
    const b = projectId('c:/workspace/proj')

    expect(a).toBe(b)
    expect(a).toMatch(/^[0-9a-f]{8}$/)
    expect(projectId('C:\\workspace\\other')).not.toBe(a)
  })

  test('키에 콜론을 쓰지 않고 / 로 네임스페이싱한다', () => {
    expect(projectKey('abcd1234', 'm5', 'linked')).toBe('p/abcd1234/m5/linked')
    expect(globalKey('core', 'modules')).toBe('g/core/modules')
  })
})

describe('i18n', () => {
  test('언어별 문자열과 변수 치환', () => {
    expect(t('ko', 'mods.toggled', { module: 'panel', state: 'off' })).toContain('panel')
    expect(t('en', 'mods.title')).not.toBe(t('ko', 'mods.title'))
  })
})

describe('퍼센트 설정(임계치)', () => {
  test('저장 값은 1~99 정수만, 그 밖은 기본값', () => {
    expect(toPercent(30, 80)).toBe(30)
    expect(toPercent(undefined, 80)).toBe(80)
    expect(toPercent(0, 80)).toBe(80)
    expect(toPercent(100, 75)).toBe(75)
    expect(toPercent(12.5, 80)).toBe(80)
    expect(toPercent('30', 80)).toBe(80)
  })

  test('입력 문자열은 1~99 정수만 받는다', () => {
    expect(parsePercent('30')).toBe(30)
    expect(parsePercent(' 99 ')).toBe(99)
    expect(parsePercent('0')).toBeNull()
    expect(parsePercent('100')).toBeNull()
    expect(parsePercent('abc')).toBeNull()
    expect(parsePercent('5%')).toBeNull()
  })
})

describe('명령 등록 거부 사유', () => {
  test('엔진 메시지에서 refused: 뒤 사유만 꺼내고, 형식이 다르면 메시지 전체를 쓴다', () => {
    const message = `takgon-mods: $.command.register: "/handoff" refused: it is the user's /handoff`
    expect(refusalReason(new Error(message))).toBe("it is the user's /handoff")
    expect(refusalReason(new Error('boom'))).toBe('boom')
    expect(refusalReason('x'.repeat(300)).length).toBeLessThanOrEqual(120)
    expect(refusalReason(undefined)).toBe('')
  })
})

describe('parseModsArgs', () => {
  test('인자 없음은 목록', () => {
    expect(parseModsArgs('')).toEqual({ kind: 'list' })
  })

  test('모듈 토글', () => {
    expect(parseModsArgs('panel off')).toEqual({ kind: 'toggle', module: 'panel', isOn: false })
    expect(parseModsArgs(' Diagram  ON ')).toEqual({ kind: 'toggle', module: 'diagram', isOn: true })
  })

  test('언어 전환', () => {
    expect(parseModsArgs('lang en')).toEqual({ kind: 'lang', lang: 'en' })
  })

  test('잘못된 입력은 usage', () => {
    expect(parseModsArgs('nope on')).toEqual({ kind: 'usage' })
    expect(parseModsArgs('lang jp')).toEqual({ kind: 'usage' })
    expect(parseModsArgs('panel maybe')).toEqual({ kind: 'usage' })
  })

  test('Object.prototype 속성 이름은 on/off로 보지 않는다', () => {
    expect(parseModsArgs('panel constructor')).toEqual({ kind: 'usage' })
    expect(parseModsArgs('panel __proto__')).toEqual({ kind: 'usage' })
    expect(parseModsArgs('panel tostring')).toEqual({ kind: 'usage' })
    expect(parseModsArgs('constructor on')).toEqual({ kind: 'usage' })
    expect(parseModsArgs('__proto__ off')).toEqual({ kind: 'usage' })
  })
})

describe('/mods 명령', () => {
  test('기본값은 전부 on이고 토글하면 목록에 반영된다', HOOK_TIMEOUT, async ($, on) => {
    mock.store(on)

    const listed = await mods($, '')
    expect(listed.text).toContain('panel')
    expect(listed.text).not.toContain(t('ko', 'mods.state.off'))

    await mods($, 'panel off')
    const after = await mods($, '')

    expect(after.text).toContain(`- panel (${t('ko', 'module.panel')}): ${t('ko', 'mods.state.off')}`)
    expect(after.text).toContain(`- diagram (${t('ko', 'module.diagram')}): ${t('ko', 'mods.state.on')}`)
  })

  test('store에 저장된 설정을 읽는다(g/ 네임스페이스)', HOOK_TIMEOUT, async ($, on) => {
    mock.store(on, { 'g/core/modules': { panel: false }, 'g/i18n/lang': 'en' })

    const listed = await mods($, '')

    expect(listed.text).toContain(t('en', 'mods.title'))
    expect(listed.text).toContain(`- panel (${t('en', 'module.panel')}): off`)
  })

  test('lang en 전환 후 출력이 영어가 된다', HOOK_TIMEOUT, async ($, on) => {
    mock.store(on)

    await mods($, 'lang en')
    const en = await mods($, '')

    expect(en.text).toContain(t('en', 'mods.title'))
  })

  test('잘못된 인자는 사용법을 보여준다', HOOK_TIMEOUT, async ($, on) => {
    mock.store(on)

    const usage = await mods($, 'panel maybe')

    expect(usage.text).toContain('/mods <')
  })
})

describe('빈 store 첫 사용', () => {
  test('/mods 토글과 lang 전환이 g/ 키를 만든다', HOOK_TIMEOUT, async ($, on) => {
    const sets: { key: string; value: unknown }[] = []
    const data = new Map<string, unknown>()
    on('store.get', ($, e) => ({ value: data.get(e.key) }))
    on('store.set', ($, e) => {
      sets.push({ key: e.key, value: e.value })
      data.set(e.key, e.value)
      return { value: undefined }
    })

    await mods($, '')
    expect(sets).toHaveLength(0)

    await mods($, 'panel off')
    await mods($, 'lang en')

    expect(sets.find(one => one.key === 'g/core/modules')?.value).toMatchObject({ panel: false })
    expect(sets.find(one => one.key === 'g/i18n/lang')?.value).toBe('en')
  })
})

describe('text', () => {
  test('fit: 한글·이모지는 2칸으로 세고 넘치면 …로 자른다', () => {
    expect(isWide('a')).toBe(false)
    expect(isWide('가')).toBe(true)
    expect(isWide('😀')).toBe(true)
    expect(fit('abcdef', 4)).toBe('abc…')
    expect(fit('가나다라', 5)).toBe('가나…')
    expect(fit('가나다라마', 6)).toBe('가나…')
    expect(fit('가나다', 6)).toBe('가나다')
    expect(fit('😀😀😀', 5)).toBe('😀😀…')
    expect(fit('a  b\n c', 10)).toBe('a b c')
    expect(fit('abc', 0)).toBe('…')
  })
})

describe('tasks', () => {
  test('toTasks: id·text가 문자열이면 유지하고 나머지는 기본값으로 채운다(M4·M6 공통)', () => {
    const loose = toTasks([
      { id: 'a', text: 'x', kind: 'weird', isDone: 'yes', createdAt: 'now' },
      { id: 'b', text: 'y', kind: 'pr', isDone: true, createdAt: 5 },
      { id: 1, text: 'z' },
      null,
    ])
    expect(loose).toEqual([
      { id: 'a', text: 'x', kind: 'checkbox', isDone: false, createdAt: 0 },
      { id: 'b', text: 'y', kind: 'pr', isDone: true, createdAt: 5 },
    ])
    expect(toTasks('nope')).toEqual([])
    expect(toggleTask(loose, 'a')[0]?.isDone).toBe(true)
    expect(loose[0]?.isDone).toBe(false)
  })

  test('pruneStaleTasks: 24시간 초과 미완료만 빼고(경계 포함·완료·순서 유지), createdAt 0도 정리한다', () => {
    const now = 2 * TASK_MAX_AGE_MS
    const tasks = [
      { id: 'zero', text: 't0', kind: 'checkbox' as const, isDone: false, createdAt: 0 },
      { id: 'stale', text: 't1', kind: 'issue' as const, isDone: false, createdAt: now - TASK_MAX_AGE_MS - 1 },
      { id: 'doneOld', text: 't2', kind: 'checkbox' as const, isDone: true, createdAt: 0 },
      { id: 'exact', text: 't3', kind: 'pr' as const, isDone: false, createdAt: now - TASK_MAX_AGE_MS },
      { id: 'fresh', text: 't4', kind: 'checkbox' as const, isDone: false, createdAt: now - 1000 },
    ]

    expect(pruneStaleTasks(tasks, now).map(one => one.id)).toEqual(['doneOld', 'exact', 'fresh'])
    // now가 24시간 이하이면 createdAt 0도 유지한다.
    expect(pruneStaleTasks([tasks[0]!], TASK_MAX_AGE_MS).map(one => one.id)).toEqual(['zero'])
    expect(pruneStaleTasks([tasks[0]!], TASK_MAX_AGE_MS + 1)).toEqual([])
  })

  test('completeTask: 해당 id만 완료로 바꾸고 이미 완료·없는 id는 그대로 둔다', () => {
    const tasks = [
      { id: 'a', text: 'x', kind: 'checkbox' as const, isDone: false, createdAt: 1 },
      { id: 'b', text: 'y', kind: 'pr' as const, isDone: true, createdAt: 2 },
    ]
    const completed = completeTask(tasks, 'a')
    expect(completed[0]?.isDone).toBe(true)
    expect(tasks[0]?.isDone).toBe(false)
    expect(completeTask(tasks, 'b')[1]).toBe(tasks[1])
    expect(completeTask(tasks, 'missing')).toEqual(tasks)
  })
})

describe('hash', () => {
  // projectId·다이어그램 캐시 이름이 이 값에 달려 있다. 바뀌면 store의 프로젝트 데이터가 새 키로 갈라져 사라진 것처럼 보인다.
  test('fnv1a는 기존 키와 같은 고정 값을 낸다', () => {
    expect(fnv1a('')).toBe('811c9dc5')
    expect(fnv1a('a')).toBe('e40c292c')
    expect(fnv1a('한글')).toBe('b75d6ac1')
    expect(projectId('C:\\proj')).toBe('b1a59c26')
    expect(projectId('c:/dev/takgon-mods/')).toBe('42eec6b5')
  })
})
