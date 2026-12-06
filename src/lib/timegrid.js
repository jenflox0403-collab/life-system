// 이 파일은 주간 타임테이블의 블록 자리 계산 담당
// 세로로 흐르는 하루 칸 안에서, 블록이 "위에서 몇 % 지점에 몇 % 높이로" 앉을지 계산해요.
// 시간이 겹치는 블록은 서로 가리지 않도록 가로로 나란히 나눠 놓습니다.

/**
 * 하루치 블록을 격자 좌표(%)로 변환.
 * @param {Array} blocks  [{ id, title, start, end, ... }] — start·end는 "자정부터 몇 분"
 * @param {number} dayStart 표 시작 분 (예: 360 = 06:00)
 * @param {number} dayEnd   표 종료 분 (예: 1560 = 다음날 02:00)
 * @returns {Array} [{ block, topPct, heightPct, leftPct, widthPct, lanes }]
 */
export function layoutDayBlocks(blocks, dayStart, dayEnd) {
  const span = dayEnd - dayStart
  if (span <= 0) return []

  // 표 범위 안으로 잘라내기 (범위를 완전히 벗어난 블록은 그릴 수 없으니 제외)
  const visible = blocks
    .map((block) => ({
      block,
      start: Math.max(block.start, dayStart),
      end: Math.min(block.end, dayEnd),
    }))
    .filter((item) => item.end > item.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)

  const laid = []
  let cluster = [] // 서로 시간이 맞물린 블록 묶음
  let clusterEnd = -Infinity

  // 한 묶음을 레인(세로 칼럼)으로 나눠서 좌표 확정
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
    const lanes = laneEnds.length
    for (const item of cluster) {
      laid.push({
        block: item.block,
        topPct: ((item.start - dayStart) / span) * 100,
        heightPct: ((item.end - item.start) / span) * 100,
        leftPct: (item.lane / lanes) * 100,
        widthPct: 100 / lanes,
        lanes,
      })
    }
    cluster = []
    clusterEnd = -Infinity
  }

  for (const item of visible) {
    if (item.start >= clusterEnd) flush() // 앞 묶음과 안 겹치면 묶음 마감
    cluster.push(item)
    clusterEnd = Math.max(clusterEnd, item.end)
  }
  flush()

  return laid
}

/** 표 범위 밖이라 안 보이는 블록 개수 (데이터가 조용히 사라진 걸로 오해하지 않게) */
export function countHiddenBlocks(blocks, dayStart, dayEnd) {
  return blocks.filter((b) => Math.min(b.end, dayEnd) <= Math.max(b.start, dayStart)).length
}

/** 분 합계 → "3.5시간" 같은 짧은 표기 (0이면 빈 문자열) */
export function hoursLabel(minutes) {
  if (!minutes) return ''
  const hours = minutes / 60
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`
}
