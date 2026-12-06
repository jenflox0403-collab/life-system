import TimerTab from './TimerTab.jsx'

// 이 파일은 타이머 전체화면 담당 — 하단 탭 대신 플로팅 버튼으로 열리는 창
// 안에 들어가는 내용(포모도로)은 기존 타이머 화면을 그대로 씁니다.
export default function TimerOverlay({ onClose }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto" style={{ background: 'var(--color-bg)' }}>
      <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-2 border-b border-black/10 bg-white/80 px-5 py-3.5 backdrop-blur">
        <h2 className="sao-title text-lg font-bold text-[var(--color-heading)]">타이머</h2>
        <button onClick={onClose} aria-label="닫기" className="sao-circle !h-9 !w-9 text-lg text-[var(--color-muted)]">
          ×
        </button>
      </div>
      <div className="sos-enter mx-auto w-full max-w-xl flex-1 px-5 py-5 pb-16">
        <TimerTab />
      </div>
    </div>
  )
}
