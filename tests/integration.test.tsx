import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { projectId } from '../src/shared/keys'

/** 훅 테스트 시간 제한. 킷 기본 5초는 외부 부하가 겹치면 넘길 수 있다(스위트 3개 동시 실행에서 최대 6.7초 실측). 훅 예산 10초보다 길어, 멈춘 훅은 10초에 건너뛰어진 뒤 단언에서 걸린다. */
const HOOK_TIMEOUT = { timeoutMs: 15_000 } as const

const START = { cwd: 'C:/proj', surface: 'terminal', isInteractive: true } as const

/**
 * 엔진 자리: 세션 시작·루트·프로세스 실행에 답하고, 명령 등록을 기록한다.
 * `refused`에 든 이름은 사용자 스킬·명령과 겹친 것처럼 등록을 거부한다(실제 세션: `"/handoff" refused: it is the user's /handoff`).
 */
const engine = (
  on: On,
  refused: readonly string[],
): { attempts: string[]; listed: string[]; toasts: string[] } => {
  const attempts: string[] = []
  const listed: string[] = []
  const toasts: string[] = []
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.root', () => ({ value: 'C:/proj' }))
  on('command.register', ($, e) => {
    attempts.push(e.name)
    if (refused.includes(e.name)) {
      // 엔진의 거부는 deny로 답한다(테스트 훅이 throw하면 '훅 건너뜀'으로 처리돼 사유가 전달되지 않는다).
      return { deny: `"/${e.name}" refused: it is the user's /${e.name}` }
    }
    listed.push(e.name)
    return { value: { command: e.name } }
  })
  on('process.run', () => ({
    value: { exitCode: 1, stdout: '', stderr: 'not a git repository', isStdoutTruncated: false, isStderrTruncated: false },
  }))
  on('fs.exists', () => ({ value: false }))
  on('ui.toast', ($, e) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  return { attempts, listed, toasts }
}

const mods = ($: Engine, args = '') =>
  $.command.run({
    command: 'mods',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 120 },
  })

describe('/mods 명령 등록 상태', () => {
  test('모듈 줄마다 명령 등록 성공(✓)·거부(✗와 사유)를 함께 보여준다', HOOK_TIMEOUT, async ($, on) => {
    engine(on, ['browse'])
    const clock = mock.clock(on)
    mock.store(on)
    mock.env(on, {})
    await $.session.start(START)
    await clock.settle()

    const text = (await mods($)).text ?? ''

    expect(text).toMatch(/- panel .*\/panel ✓ \/pin ✓/)
    expect(text).toMatch(/- browser .*\/browse ✗ \(it is the user's \/browse\)/)
    expect(text).toMatch(/- handoff .*\/tk-handoff ✓/)
    // 명령이 없는 모듈(i18n)은 명령 표시가 붙지 않는다.
    expect(text).not.toMatch(/- i18n .*✓/)
  })

  test('/clear 뒤처럼 state가 비어 있으면 프로젝트 store의 마지막 등록 결과로 보여준다', HOOK_TIMEOUT, async ($, on) => {
    engine(on, [])
    mock.store(on, {
      [`p/${projectId('C:/proj')}/core/commands`]: {
        edit: { isListed: false, reason: "it is the user's /edit" },
        issue: { isListed: true },
      },
    })

    const text = (await mods($)).text ?? ''

    expect(text).toMatch(/- edit .*\/edit ✗ \(it is the user's \/edit\)/)
    expect(text).toMatch(/- integrations .*\/issue ✓/)
    expect(text).toMatch(/- panel .*\/panel \?/)
  })
})

describe('모듈 초기화 격리', () => {
  test('한 모듈의 명령 이름이 사용자 명령과 겹쳐 거부돼도 나머지 모듈 명령은 모두 등록된다', HOOK_TIMEOUT, async ($, on) => {
    const world = engine(on, ['handoff', 'tk-handoff'])
    const clock = mock.clock(on)
    mock.store(on)
    mock.env(on, {})

    await $.session.start(START)
    await clock.settle()

    expect(world.attempts).toContain('tk-handoff')
    for (const name of ['mods', 'coach', 'tk-next', 'panel', 'pin', 'issue', 'browse', 'edit']) {
      expect(world.listed).toContain(name)
    }
  })

  test('등록이 거부된 명령마다 이름과 사유를 toast로 1회 알리고, 다른 모듈 등록은 계속된다', HOOK_TIMEOUT, async ($, on) => {
    const world = engine(on, ['browse', 'issue'])
    const clock = mock.clock(on)
    mock.store(on)
    mock.env(on, {})

    await $.session.start(START)
    await clock.settle()

    const refusedToasts = world.toasts.filter(text => text.includes('등록하지 못했습니다'))
    expect(refusedToasts).toHaveLength(2)
    expect(refusedToasts.find(text => text.includes('/browse'))).toContain("it is the user's /browse")
    expect(refusedToasts.find(text => text.includes('/issue'))).toBeDefined()
    expect(world.listed).toContain('edit')
  })

  test('거부가 없으면 등록 실패 toast가 없다', HOOK_TIMEOUT, async ($, on) => {
    const world = engine(on, [])
    const clock = mock.clock(on)
    mock.store(on)
    mock.env(on, {})

    await $.session.start(START)
    await clock.settle()

    expect(world.toasts.filter(text => text.includes('등록하지 못했습니다'))).toEqual([])
  })

  test('코어 설정을 store에서 읽지 못해도 /mods를 등록하고 다른 모듈 초기화는 계속된다', HOOK_TIMEOUT, async ($, on) => {
    const world = engine(on, [])
    const clock = mock.clock(on)
    on('store.get', ($, e) => (e.key === 'g/core/modules' ? { deny: 'store unreadable' } : { value: undefined }))
    on('store.set', () => ({ value: undefined }))
    mock.env(on, {})

    await $.session.start(START)
    await clock.settle()

    for (const name of ['mods', 'coach', 'tk-next', 'panel', 'pin', 'issue', 'browse', 'edit', 'tk-handoff']) {
      expect(world.listed).toContain(name)
    }
  })

  test('M7 명령은 사용자 /handoff 스킬과 겹치지 않게 tk-handoff로 등록한다', HOOK_TIMEOUT, async ($, on) => {
    const world = engine(on, [])
    const clock = mock.clock(on)
    mock.store(on)
    mock.env(on, {})

    await $.session.start(START)
    await clock.settle()

    expect(world.listed).toContain('tk-handoff')
    expect(world.listed).not.toContain('handoff')
  })
})
