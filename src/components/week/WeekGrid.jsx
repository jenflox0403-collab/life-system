import { useEffect, useState } from 'react'
import { todayKey } from '../../lib/date.js'
import { assignLanes, hoursLabel } from '../../lib/timegrid.js'
import DayHourCell from './DayHourCell.jsx'

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일']
const GUTTER = 32 // 왼쪽 시간 칸 폭(px) — 가로로 밀어도 안 따라 움직이게 고정됨

// 고정된 시간 칸 배경 — 반투명이면 밑으로 밀려오는 날짜 칸이 비쳐 보이므로
// 불투명 바탕(surface) 위에 연한 회색 톤을 한 겹 얹어서 같은 색을 냄
const GUTTER_BG = {
  background: 'var(--color-surface)',
  backgroundImage: 'linear-gradient(rgba(0,0,0,0.03), rgba(0,0,0,0.03))',
}

// 이 파일은 주간 플래너 격자 담당
// 오늘 탭 타임블록(시간 행 + 10분 6칸)을 월~일 7개 나란히 붙여 놓은 모양입니다.
export default function WeekGrid({
  dayKeys,
  blocksByDay,
  dayStart,
  dayEnd,
  rowH,
  colMinWidth,
  showTenMin,
  showDetail,
  onPickBlock,
  onPickEmpty,
  onToggleDone,
}) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  // 시간 행 목록 (표 시작 시각부터 1시간씩)
  const rows = []
  for (let t = dayStart; t < dayEnd; t += 60) rows.push({ start: t, end: Math.min(t + 60, dayEnd) })

  // 현재 시각 — 자정을 넘어가는 표에선 이른 새벽을 그날의 연장선(25:00)으로 봄 (오늘 탭과 같은 규칙)
  const todayK = todayKey(now)
  let nowMinutes = now.getHours() * 60 + now.getMinutes()
  if (nowMinutes < dayStart) nowMinutes += 1440
  if (nowMinutes > dayEnd) nowMinutes = null

  // 날짜별로 블록 레인(겹칠 때 나눠 쓸 자리)을 하루치 한 번만 계산
  const lanesByDay = Object.fromEntries(
    dayKeys.map((key) => [key, assignLanes(blocksByDay[key] ?? [], dayStart, dayEnd)]),
  )

  return (
    <div className="overflow-x-auto rounded-xl border border-black/15">
      <div style={{ minWidth: colMinWidth ? GUTTER + colMinWidth * 7 : undefined }}>
        {/* ── 요일 머리 ── */}
        <div className="flex border-b border-black/15">
          <div
            className="sticky left-0 z-20 shrink-0 border-r border-black/15"
            style={{ width: GUTTER, ...GUTTER_BG }}
          />
          {dayKeys.map((key, i) => {
            const isToday = key === todayK
            return (
              <div
                key={`head-${key}`}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 border-l border-black/15 py-1.5 ${
                  isToday ? 'bg-[var(--color-accent)]/[0.1]' : ''
                }`}
                style={{ minWidth: colMinWidth || undefined }}
              >
                <span
                  className={`text-[10px] leading-none ${
                    i >= 5 ? 'text-[var(--color-danger)]' : 'text-[var(--color-muted)]'
                  }`}
                >
                  {DAY_LABELS[i]}
                </span>
                <span
                  className={`text-[13px] font-bold leading-none ${
                    isToday ? 'text-[var(--color-accent)]' : 'text-[var(--color-heading)]'
                  }`}
                >
                  {Number(key.slice(8))}
                </span>
              </div>
            )
          })}
        </div>

        {/* ── 시간 행 × 7일 ── */}
        {rows.map((row) => (
          <div key={row.start} className="flex border-b border-black/15" style={{ height: rowH }}>
            <div
              className="sticky left-0 z-20 flex shrink-0 items-center justify-center border-r border-black/15 text-[11px] font-medium text-[var(--color-text)]"
              style={{ width: GUTTER, ...GUTTER_BG }}
            >
              {Math.floor(row.start / 60) % 24}
            </div>
            {dayKeys.map((key, i) => (
              <DayHourCell
                key={`${key}-${row.start}`}
                dateKey={key}
                dayLabel={DAY_LABELS[i]}
                laneItems={lanesByDay[key]}
                rowStart={row.start}
                rowEnd={row.end}
                rowH={rowH}
                colMinWidth={colMinWidth}
                showTenMin={showTenMin}
                showDetail={showDetail}
                isToday={key === todayK}
                nowMinutes={nowMinutes}
                onPickBlock={onPickBlock}
                onPickEmpty={onPickEmpty}
                onToggleDone={onToggleDone}
              />
            ))}
          </div>
        ))}

        {/* ── 날짜별 합계 ── */}
        <div className="flex">
          <div
            className="sticky left-0 z-20 flex shrink-0 items-center justify-center border-r border-black/15 text-[8px] leading-none text-[var(--color-muted)]"
            style={{ width: GUTTER, ...GUTTER_BG }}
          >
            합
          </div>
          {dayKeys.map((key) => {
            const dayBlocks = blocksByDay[key] ?? []
            const planned = dayBlocks.reduce((sum, b) => sum + Math.max(b.end - b.start, 0), 0)
            const doneCount = dayBlocks.filter((b) => b.done).length
            return (
              <div
                key={`foot-${key}`}
                className="flex min-w-0 flex-1 flex-col items-center gap-0.5 border-l border-black/15 py-1 leading-none"
                style={{ minWidth: colMinWidth || undefined }}
              >
                <span className="text-[10px] font-bold text-[var(--color-heading)]">
                  {hoursLabel(planned) || '–'}
                </span>
                {doneCount > 0 && (
                  <span className="text-[8px] text-[var(--color-muted)]">
                    ✓{doneCount}/{dayBlocks.length}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
