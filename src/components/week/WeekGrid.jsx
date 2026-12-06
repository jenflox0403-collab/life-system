import { useEffect, useState } from 'react'
import { blockColor, BLOCK_TEXT, minutesToLabel } from '../../lib/categories.js'
import { layoutDayBlocks, hoursLabel } from '../../lib/timegrid.js'
import { todayKey } from '../../lib/date.js'

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일']
const GUTTER = 30 // 왼쪽 시간 눈금 칸 폭(px)

// 이 파일은 일주일 타임테이블 격자 담당
// 가로 = 월~일 7칸, 세로 = 시간(위에서 아래로 흐름). 블록은 자기 날짜 칸 안에 띠로 앉습니다.
export default function WeekGrid({
  dayKeys,
  blocksByDay,
  dayStart,
  dayEnd,
  rowH,
  colMinWidth,
  onPickBlock,
  onPickEmpty,
}) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const span = dayEnd - dayStart
  const gridH = (span / 60) * rowH
  const dense = rowH < 24 // 빽빽한 모드에선 글자를 더 작게

  // 왼쪽에 적을 시각 눈금 (표 시작 시각부터 1시간 간격)
  const hourTicks = []
  for (let t = dayStart; t < dayEnd; t += 60) hourTicks.push(t)

  // ── 현재 시각 줄이 어느 칸에 들어가는지 ──
  // 새벽(예: 01:00)은 표가 자정을 넘어 이어지는 경우 "어제 칸의 25:00"으로 봅니다.
  const rawNow = now.getHours() * 60 + now.getMinutes()
  let nowDayKey = null
  let nowMinutes = 0
  if (rawNow >= dayStart && rawNow <= dayEnd) {
    nowDayKey = todayKey(now)
    nowMinutes = rawNow
  } else if (rawNow + 1440 <= dayEnd) {
    nowDayKey = todayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
    nowMinutes = rawNow + 1440
  }
  const todayK = todayKey(now)

  // 빈 칸을 누른 위치 → 30분 단위 시각으로 변환
  function handleEmptyClick(event, dateKey) {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientY - rect.top) / rect.height
    const raw = dayStart + Math.round((ratio * span) / 30) * 30
    const minute = Math.min(Math.max(raw, dayStart), Math.max(dayEnd - 30, dayStart))
    onPickEmpty(dateKey, minute)
  }

  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `${GUTTER}px repeat(7, minmax(0, 1fr))`,
          gridTemplateRows: `auto ${gridH}px auto`,
          minWidth: colMinWidth ? GUTTER + colMinWidth * 7 : undefined,
        }}
      >
        {/* ── 1행: 요일 머리 ── */}
        <div className="border-b border-black/15" />
        {dayKeys.map((key, i) => {
          const isToday = key === todayK
          return (
            <div
              key={`head-${key}`}
              className={`flex flex-col items-center gap-0.5 border-b border-l border-black/15 py-1.5 ${
                isToday ? 'bg-[var(--color-accent)]/[0.1]' : ''
              }`}
            >
              <span className={`text-[10px] leading-none ${i >= 5 ? 'text-[var(--color-danger)]' : 'text-[var(--color-muted)]'}`}>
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

        {/* ── 2행: 시간 눈금 + 날짜 7칸 ── */}
        {/* 눈금은 %로 올려서, 설정에서 표 시간 범위를 바꿔도 격자선과 안 어긋나게 함 */}
        <div className="relative bg-black/[0.03]">
          {hourTicks.map((t) => (
            <span
              key={t}
              className="absolute inset-x-0 text-center text-[9px] leading-none text-[var(--color-muted)]"
              style={{ top: `calc(${((t - dayStart) / span) * 100}% + 2px)` }}
            >
              {Math.floor(t / 60) % 24}
            </span>
          ))}
        </div>

        {dayKeys.map((key, i) => {
          const dayBlocks = blocksByDay[key] ?? []
          const laid = layoutDayBlocks(dayBlocks, dayStart, dayEnd)
          const isToday = key === todayK
          return (
            <div
              key={`col-${key}`}
              className="relative border-l border-black/15"
              style={{
                backgroundColor: isToday ? 'rgba(74,155,201,0.055)' : undefined,
                backgroundImage: `repeating-linear-gradient(to bottom, rgba(0,0,0,0.09) 0 1px, transparent 1px ${rowH}px)`,
              }}
            >
              {/* 빈 시간 누르면 새 블록 (격자 전체를 덮는 투명 버튼) */}
              <button
                type="button"
                onClick={(event) => handleEmptyClick(event, key)}
                aria-label={`${DAY_LABELS[i]}요일 빈 시간에 블록 추가`}
                className="absolute inset-0 h-full w-full cursor-pointer"
              />

              {/* 블록 띠 */}
              {laid.map(({ block, topPct, heightPct, leftPct, widthPct }) => {
                const px = (heightPct / 100) * gridH
                const showTitle = px >= 14
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => onPickBlock(key, block)}
                    title={`${minutesToLabel(block.start)}–${minutesToLabel(block.end)} ${block.title ?? ''}`}
                    className="absolute z-[5] overflow-hidden rounded-[3px] text-left transition active:scale-[0.97]"
                    style={{
                      top: `${topPct}%`,
                      height: `${heightPct}%`,
                      minHeight: 3,
                      left: `calc(${leftPct}% + 1px)`,
                      width: `calc(${widthPct}% - 2px)`,
                      background: blockColor(block),
                      color: BLOCK_TEXT,
                      opacity: block.done ? 0.45 : 1,
                      boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)',
                    }}
                  >
                    {showTitle && (
                      <span
                        className={`block px-1 pt-px font-bold leading-[1.15] ${dense ? 'text-[9px]' : 'text-[11px]'} ${
                          block.done ? 'line-through' : ''
                        }`}
                      >
                        {block.done ? '✓ ' : ''}
                        {block.title}
                      </span>
                    )}
                  </button>
                )
              })}

              {/* 현재 시각 가로줄 (오늘 칸에만) */}
              {nowDayKey === key && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red-500"
                  style={{ top: `${((nowMinutes - dayStart) / span) * 100}%` }}
                >
                  <span className="absolute -top-[3px] -left-0.5 size-2 rounded-full bg-red-500" />
                </div>
              )}
            </div>
          )
        })}

        {/* ── 3행: 날짜별 합계 ── */}
        <div className="border-t border-black/15 bg-black/[0.03] py-1 text-center text-[8px] leading-none text-[var(--color-muted)]">
          합
        </div>
        {dayKeys.map((key) => {
          const dayBlocks = blocksByDay[key] ?? []
          const planned = dayBlocks.reduce((sum, b) => sum + Math.max(b.end - b.start, 0), 0)
          const doneCount = dayBlocks.filter((b) => b.done).length
          return (
            <div
              key={`foot-${key}`}
              className="flex flex-col items-center gap-0.5 border-l border-t border-black/15 py-1 leading-none"
            >
              <span className="text-[10px] font-bold text-[var(--color-heading)]">{hoursLabel(planned) || '–'}</span>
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
  )
}
