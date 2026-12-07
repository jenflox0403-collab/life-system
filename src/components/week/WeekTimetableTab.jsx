import { useState } from 'react'
import { uid } from '../../lib/uid.js'
import { load, save } from '../../lib/storage.js'
import { useStoredState } from '../../hooks/useStoredState.js'
import { weekDateKeys, weekKey, todayKey } from '../../lib/date.js'
import { countHiddenBlocks, hoursLabel } from '../../lib/timegrid.js'
import BlockEditor from '../today/BlockEditor.jsx'
import WeekGrid from './WeekGrid.jsx'
import WeekTodos from './WeekTodos.jsx'

// 보기 두 가지 — 기본은 "플래너"(오늘 탭 격자를 7개 붙여 놓은 종이 플래너 모양)
// planner: 10분 칸·제목·완료 동그라미까지 다 보임 (가로로 밀어서 봄)
// fit: 높이를 줄여 일주일이 한 화면에 쏙 들어오는 훑어보기용 (색으로만 파악)
const VIEWS = {
  planner: { id: 'planner', label: '플래너', rowH: 40, colMinWidth: 66, showTenMin: true, showDetail: true },
  fit: { id: 'fit', label: '한눈에', rowH: 17, colMinWidth: 0, showTenMin: false, showDetail: false },
}

/** 7일 키 배열 → "12월 1일 ~ 12월 7일" */
function rangeLabel(keys) {
  const [ay, am, ad] = keys[0].split('-').map(Number)
  const [by, bm, bd] = keys[6].split('-').map(Number)
  const prefix = ay === new Date().getFullYear() ? '' : `${ay}년 `
  return by === ay ? `${prefix}${am}월 ${ad}일 ~ ${bm}월 ${bd}일` : `${am}월 ${ad}일 ~ ${by}년 ${bm}월 ${bd}일`
}

// 이 파일은 "주간표" 탭 본체 담당 — 일주일 타임블록을 한 화면에서 보고 바로 고치기
export default function WeekTimetableTab() {
  const [allBlocks, setAllBlocks] = useStoredState('timeblocks', {})
  const [allTodos, setAllTodos] = useStoredState('todos', [])
  const [settings] = useStoredState('settings', {})
  const [weekOffset, setWeekOffset] = useState(0)
  // 보기 설정은 화면 설정이라 백업·동기화에 안 섞이게 따로 저장
  const [viewId, setViewId] = useState(() => (load('uiWeek', {}).view === 'fit' ? 'fit' : 'planner'))
  const [editing, setEditing] = useState(null) // null=닫힘, { dateKey, initial }

  const dayStart = settings.timeblockStart ?? 360
  const dayEnd = settings.timeblockEnd ?? 1560 // 새벽 2시까지 (자정 넘어 26:00)
  const view = VIEWS[viewId] ?? VIEWS.planner

  // 보고 있는 주의 기준 날짜 (이번 주에서 7일씩 이동)
  const base = new Date()
  base.setDate(base.getDate() + weekOffset * 7)
  const dayKeys = weekDateKeys(base)
  const isThisWeek = dayKeys.includes(todayKey())

  // 이번 주 전체 집계
  const weekBlocks = dayKeys.flatMap((key) => allBlocks[key] ?? [])
  const plannedMinutes = weekBlocks.reduce((sum, b) => sum + Math.max(b.end - b.start, 0), 0)
  const doneCount = weekBlocks.filter((b) => b.done).length
  const rate = weekBlocks.length === 0 ? null : Math.round((doneCount / weekBlocks.length) * 100)
  const hiddenCount = dayKeys.reduce(
    (sum, key) => sum + countHiddenBlocks(allBlocks[key] ?? [], dayStart, dayEnd),
    0,
  )

  function changeView(id) {
    setViewId(id)
    save('uiWeek', { ...load('uiWeek', {}), view: id })
  }

  /** 블록 저장 — 반드시 그 블록이 속한 날짜 칸에만 씀 */
  function saveBlock(block) {
    const { dateKey } = editing
    const dayBlocks = allBlocks[dateKey] ?? []
    const id = block.id ?? uid()
    const rest = dayBlocks.filter((b) => b.id !== block.id)
    setAllBlocks({ ...allBlocks, [dateKey]: [...rest, { ...block, id }] })
    setEditing(null)
  }

  /** 완료 체크 토글 — 그 블록이 속한 날짜 칸만 건드림 */
  function toggleBlockDone(dateKey, id) {
    const dayBlocks = allBlocks[dateKey] ?? []
    setAllBlocks({
      ...allBlocks,
      [dateKey]: dayBlocks.map((b) => (b.id === id ? { ...b, done: !b.done } : b)),
    })
  }

  function deleteBlock(id) {
    const { dateKey } = editing
    setAllBlocks({ ...allBlocks, [dateKey]: (allBlocks[dateKey] ?? []).filter((b) => b.id !== id) })
    setEditing(null)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* 주 이동 */}
      <section className="sao-card flex items-center justify-between p-4">
        <button
          onClick={() => setWeekOffset((v) => v - 1)}
          className="sao-circle !h-9 !w-9 text-[var(--color-muted)]"
          aria-label="지난주"
        >
          ‹
        </button>
        <div className="text-center">
          <p className="text-xs text-[var(--color-muted)]">
            {isThisWeek ? '이번 주' : `${Number(weekKey(base).slice(6))}주차`}
          </p>
          <h2 className="text-lg font-bold">{rangeLabel(dayKeys)}</h2>
          {!isThisWeek && (
            <button onClick={() => setWeekOffset(0)} className="mt-0.5 text-xs font-bold text-[var(--color-accent)]">
              이번 주로 돌아가기
            </button>
          )}
        </div>
        <button
          onClick={() => setWeekOffset((v) => v + 1)}
          className="sao-circle !h-9 !w-9 text-[var(--color-muted)]"
          aria-label="다음주"
        >
          ›
        </button>
      </section>

      {/* 타임테이블 */}
      <section className="sao-card p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="sao-title font-bold">
            주간 플래너
            {plannedMinutes > 0 && (
              <span className="ml-2 text-sm font-medium text-[var(--color-muted)]">
                계획 {hoursLabel(plannedMinutes)}
                {rate !== null && ` · 실행률 ${rate}%`}
              </span>
            )}
          </h3>
          {/* 보기 전환 */}
          <div className="flex shrink-0 rounded-lg border border-black/10 p-0.5">
            {Object.values(VIEWS).map((v) => (
              <button
                key={v.id}
                onClick={() => changeView(v.id)}
                aria-pressed={viewId === v.id}
                className={`rounded-[6px] px-2 py-1 text-[11px] font-bold transition ${
                  viewId === v.id ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-muted)]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-3 text-xs text-[var(--color-muted)]">
          {viewId === 'planner'
            ? '빈 칸을 탭하면 새 블록, 색칠된 칸을 탭하면 수정 · 한 칸 = 10분 · 띠 왼쪽 동그라미로 완료 체크'
            : '일주일 훑어보기 — 탭하면 수정 · 완료 체크와 10분 칸은 ‘플래너’ 보기에서'}
        </p>

        <WeekGrid
          dayKeys={dayKeys}
          blocksByDay={allBlocks}
          dayStart={dayStart}
          dayEnd={dayEnd}
          rowH={view.rowH}
          colMinWidth={view.colMinWidth}
          showTenMin={view.showTenMin}
          showDetail={view.showDetail}
          onPickBlock={(dateKey, block) => setEditing({ dateKey, initial: block })}
          onPickEmpty={(dateKey, minute) =>
            setEditing({ dateKey, initial: { start: minute, end: Math.min(minute + 60, dayEnd) } })
          }
          onToggleDone={toggleBlockDone}
        />

        {/* 요일별 할 일 — 오늘 탭과 같은 저장소라 그날 오늘 탭에도 그대로 뜸 */}
        <div className="mt-3">
          <WeekTodos
            dayKeys={dayKeys}
            todos={allTodos}
            onChange={setAllTodos}
            todayDateKey={todayKey()}
          />
        </div>

        {hiddenCount > 0 && (
          <p className="mt-3 text-xs text-[var(--color-danger)]">
            표 시간 범위({Math.floor(dayStart / 60)}시~{Math.floor(dayEnd / 60)}시) 밖에 있어 안 보이는 블록 {hiddenCount}개 —
            설정에서 범위를 넓히면 보여요
          </p>
        )}
        <p className="mt-2 text-[11px] text-[var(--color-muted)]">
          아래 ‘할 일’ 칸에 적으면 그날 오늘 탭 To-Do에도 똑같이 올라가요
          {viewId === 'planner' && ' · 좌우로 밀어서 요일을 넘겨요 (시간 칸은 고정)'}
        </p>
      </section>

      {editing && (
        <BlockEditor
          initial={editing.initial}
          dayStart={dayStart}
          dayEnd={dayEnd}
          todos={allTodos.filter((todo) => todo.date === editing.dateKey && !todo.done)}
          onSave={saveBlock}
          onDelete={deleteBlock}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
