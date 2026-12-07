import { blockColor, BLOCK_TEXT, minutesToLabel } from '../../lib/categories.js'
import { hourSegments } from '../../lib/timegrid.js'

// 10분 칸 세로 구분선 (가로로 6등분) — 오늘 탭 격자와 같은 모양
const TEN_MIN_LINES =
  'repeating-linear-gradient(to right, rgba(0,0,0,0.07) 0 1px, transparent 1px 16.6667%)'

// 이 파일은 "어느 날짜 × 어느 시간" 한 칸 담당
// 칸 하나 = 1시간. 그 안이 가로로 10분씩 6칸이고, 블록은 그 위에 색 띠로 얹힙니다.
export default function DayHourCell({
  dateKey,
  dayLabel,
  laneItems,
  rowStart,
  rowEnd,
  rowH,
  colMinWidth,
  showTenMin,
  showDetail,
  isToday,
  nowMinutes,
  onPickBlock,
  onPickEmpty,
  onToggleDone,
}) {
  const segments = hourSegments(laneItems, rowStart, rowEnd)
  const span = rowEnd - rowStart
  const hasNow = isToday && nowMinutes !== null && nowMinutes >= rowStart && nowMinutes < rowEnd

  // 누른 가로 위치 → 10분 칸 (오늘 탭에서 칸을 고르는 것과 같은 방식)
  function handleEmptyClick(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 0.999)
    onPickEmpty(dateKey, rowStart + Math.floor(ratio * 6) * 10)
  }

  return (
    <div
      className="relative min-w-0 flex-1 border-l border-black/15"
      style={{
        minWidth: colMinWidth || undefined,
        backgroundColor: isToday ? 'rgba(74,155,201,0.055)' : undefined,
        backgroundImage: showTenMin ? TEN_MIN_LINES : undefined,
      }}
    >
      {/* 빈 칸 누르면 새 블록 */}
      <button
        type="button"
        onClick={handleEmptyClick}
        aria-label={`${dayLabel} ${minutesToLabel(rowStart)} 새 블록`}
        className="absolute inset-0 h-full w-full cursor-pointer"
      />

      {segments.map(({ block, leftPct, widthPct, topPct, heightPct, isHead }) => {
        const segH = (heightPct / 100) * rowH
        // 제목은 자리가 나면 표시 (좁을수록 더 넓은 조각에만) — 글자는 알아서 잘림
        const showTitle = isHead && widthPct >= (showDetail ? 25 : 50)
        // 완료 동그라미는 '플래너' 보기에서 칸이 충분히 클 때만 (좁은 칸에 넣으면 오탭이 남)
        const showCheck = isHead && showDetail && segH >= 24 && widthPct >= 50
        const timeRange = `${minutesToLabel(block.start)}–${minutesToLabel(block.end)}`
        return (
          <div
            key={block.id}
            className="absolute z-[5] overflow-hidden"
            style={{
              left: `${leftPct}%`,
              width: `${widthPct}%`,
              top: `${topPct}%`,
              height: `${heightPct}%`,
              background: blockColor(block),
              color: BLOCK_TEXT,
              opacity: block.done ? 0.45 : 1,
            }}
          >
            {/* 띠 전체 = 수정 버튼 (완료 동그라미만 그 위에 따로 얹힘) */}
            <button
              type="button"
              onClick={() => onPickBlock(dateKey, block)}
              title={`${timeRange} ${block.title ?? ''}`}
              aria-label={`${timeRange} ${block.title ?? '블록'} 수정`}
              className="absolute inset-0 h-full w-full cursor-pointer"
            />

            {(showTitle || showCheck) && (
              <div className="pointer-events-none relative flex h-full items-center gap-1 px-1">
                {showCheck && (
                  <button
                    type="button"
                    onClick={() => onToggleDone(dateKey, block.id)}
                    aria-label={block.done ? '완료 취소' : '완료 체크'}
                    aria-pressed={!!block.done}
                    className="pointer-events-auto flex size-4 shrink-0 items-center justify-center rounded-full border-2 text-[9px] font-bold leading-none"
                    style={{
                      borderColor: block.done ? 'transparent' : 'rgba(0,0,0,0.4)',
                      background: block.done ? 'rgba(0,0,0,0.55)' : 'transparent',
                      color: block.done ? '#fff' : 'inherit',
                    }}
                  >
                    {block.done ? '✓' : ''}
                  </button>
                )}
                {showTitle && (
                  <span
                    className={`min-w-0 truncate font-bold ${showDetail ? 'text-[11px]' : 'text-[9px]'} ${
                      block.done ? 'line-through' : ''
                    }`}
                  >
                    {block.done && !showCheck ? '✓ ' : ''}
                    {block.title}
                  </span>
                )}
              </div>
            )}
          </div>
        )
      })}

      {/* 현재 시각 세로줄 */}
      {hasNow && (
        <div
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-red-500"
          style={{ left: `${((nowMinutes - rowStart) / span) * 100}%` }}
        >
          {showDetail ? (
            <span className="absolute -top-0.5 left-1 rounded bg-red-500 px-1 text-[9px] font-bold text-white">
              {minutesToLabel(nowMinutes)}
            </span>
          ) : (
            <span className="absolute -top-1 -left-[3px] size-2 rounded-full bg-red-500" />
          )}
        </div>
      )}
    </div>
  )
}
