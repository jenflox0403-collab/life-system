// 이 파일은 주간 플래너의 블록 자리 계산 담당
// 오늘 탭 타임블록과 같은 구조로 그립니다 — 세로는 "시간 행", 가로는 "그 시간 안의 10분 칸".
// 예) 16:20~17:30 블록 = 16시 행의 3번째 칸부터 끝까지 + 17시 행의 처음부터 3번째 칸까지

/**
 * 하루 블록에 '레인' 번호를 매김.
 * 레인 = 시간이 겹치는 블록들이 서로 안 가리게 행 높이를 위아래로 나눠 쓰는 자리.
 * 겹치는 게 없으면 모두 lanes=1 (행 전체 높이 사용).
 * @param {Array} blocks [{ id, title, start, end, ... }] — start·end는 "자정부터 몇 분"
 * @param {number} dayStart 표 시작 분 (예: 360 = 06:00)
 * @param {number} dayEnd   표 종료 분 (예: 1560 = 다음날 02:00)
 * @returns {Array} [{ block, start, end, lane, lanes }] — start·end는 표 범위로 잘린 값
 */
export function assignLanes(blocks, dayStart, dayEnd) {
  if (dayEnd <= dayStart) return []

  // 표 범위 안으로 잘라내기 (범위를 완전히 벗어난 블록은 그릴 수 없으니 제외)
  const visible = blocks
    .map((block) => ({
      block,
      start: Math.max(block.start, dayStart),
      end: Math.min(block.end, dayEnd),
    }))
    .filter((item) => item.end > item.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)

  const out = []
  let cluster = [] // 서로 시간이 맞물린 블록 묶음
  let clusterEnd = -Infinity

  function flush() {
    if (cluster.length === 0) return
    const laneEnds = [] // 각 레인에 마지막으로 놓인 블록의 종료 시각
    for (const item of cluster) {
      let lane = laneEnds.findIndex((lastEnd) => lastEnd <= item.start)
      if (lane === -1) {
        laneEnds.push(item.end)
        lane = laneEnds.length - 1
      } else {
        laneEnds[lane] = item.end
      }
      item.lane = lane
    }
    for (const item of cluster) out.push({ ...item, lanes: laneEnds.length })
    cluster = []
    clusterEnd = -Infinity
  }

  for (const item of visible) {
    if (item.start >= clusterEnd) flush() // 앞 묶음과 안 겹치면 묶음 마감
    cluster.push(item)
    clusterEnd = Math.max(clusterEnd, item.end)
  }
  flush()

  return out
}

/**
 * 한 시간 행(rowStart~rowEnd)에 걸치는 블록 조각들.
 * 가로(left·width) = 그 시간 안에서 몇 분부터 몇 분까지인지,
 * 세로(top·height) = 겹칠 때 나눠 쓰는 레인 자리.
 * @returns {Array} [{ block, leftPct, widthPct, topPct, heightPct, isHead }]
 */
export function hourSegments(laneItems, rowStart, rowEnd) {
  const span = rowEnd - rowStart
  if (span <= 0) return []

  return laneItems
    .filter((item) => item.start < rowEnd && item.end > rowStart)
    .map((item) => {
      const from = Math.max(item.start, rowStart)
      const to = Math.min(item.end, rowEnd)
      return {
        block: item.block,
        leftPct: ((from - rowStart) / span) * 100,
        widthPct: ((to - from) / span) * 100,
        topPct: (item.lane / item.lanes) * 100,
        heightPct: 100 / item.lanes,
        isHead: item.start >= rowStart, // 이 행에서 시작하는 조각에만 제목을 적음
      }
    })
}

/** 표 범위 밖이라 안 보이는 블록 개수 (데이터가 조용히 사라진 걸로 오해하지 않게) */
export function countHiddenBlocks(blocks, dayStart, dayEnd) {
  return blocks.filter((b) => Math.min(b.end, dayEnd) <= Math.max(b.start, dayStart)).length
}

/** 분 합계 → "3.5h" 같은 짧은 표기 (0이면 빈 문자열) */
export function hoursLabel(minutes) {
  if (!minutes) return ''
  const hours = minutes / 60
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`
}
