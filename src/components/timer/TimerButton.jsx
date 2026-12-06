import { usePomodoro } from '../../hooks/usePomodoro.js'
import { IconTimer } from '../ui/icons.jsx'

// 이 파일은 '타이머' 플로팅 버튼 담당 — 말씀 버튼 바로 위에 떠 있음
// 타이머가 돌아가는 중엔 대신 미니 타이머(남은 시간)가 그 자리에 나오므로 여기선 숨깁니다.
export default function TimerButton({ onOpen }) {
  const pomo = usePomodoro()
  if (pomo.status !== 'idle') return null

  return (
    <button
      onClick={onOpen}
      aria-label="타이머 열기"
      className="fixed bottom-56 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full border border-black/10 bg-white/95 text-[var(--color-heading)] shadow-[0_6px_18px_rgba(60,75,90,0.22)] backdrop-blur transition active:scale-90"
    >
      <IconTimer width={24} height={24} />
    </button>
  )
}
