import { useState } from 'react'
import { uid } from '../../lib/uid.js'

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일']
const GUTTER = 32 // 위 플래너 격자의 시간 칸과 같은 폭 (세로줄이 맞아떨어지게)
const COL_MIN = 132 // 글자를 적으려면 이 정도는 있어야 함

// 하루치 할 일 칸 — 체크 + 글자(탭하면 수정) + 맨 아래 입력칸
function DayTodoColumn({ dateKey, label, isWeekend, isToday, items, onAdd, onPatch, onRemove }) {
  const [text, setText] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState('')

  function submit(event) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onAdd(dateKey, trimmed)
    setText('')
  }

  function startEdit(todo) {
    setEditingId(todo.id)
    setDraft(todo.text)
  }

  // 수정 저장 (빈 값이면 그냥 닫기 — 실수로 다 지우고 나가도 안 날아감)
  function commitEdit(todo) {
    const next = draft.trim()
    if (next && next !== todo.text) onPatch(todo.id, { text: next })
    setEditingId(null)
  }

  const remaining = items.filter((todo) => !todo.done).length

  return (
    <div
      className="flex min-w-0 flex-1 flex-col border-l border-black/15 p-1.5"
      style={{ minWidth: COL_MIN, backgroundColor: isToday ? 'rgba(74,155,201,0.055)' : undefined }}
    >
      <div className="mb-1 flex items-baseline justify-center gap-1">
        <span className={`text-[10px] ${isWeekend ? 'text-[var(--color-danger)]' : 'text-[var(--color-muted)]'}`}>
          {label}
        </span>
        <span className={`text-[12px] font-bold ${isToday ? 'text-[var(--color-accent)]' : 'text-[var(--color-heading)]'}`}>
          {Number(dateKey.slice(8))}
        </span>
        {remaining > 0 && <span className="text-[9px] text-[var(--color-muted)]">{remaining}</span>}
      </div>

      <ul className="flex flex-col gap-1">
        {items.map((todo) => (
          <li key={todo.id} className="flex items-start gap-1">
            <input
              type="checkbox"
              checked={!!todo.done}
              onChange={() => onPatch(todo.id, { done: !todo.done })}
              aria-label={`${todo.text} 완료`}
              className="app-check mt-px !size-4"
            />
            {editingId === todo.id ? (
              <input
                value={draft}
                autoFocus
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') commitEdit(todo)
                  if (event.key === 'Escape') setEditingId(null)
                }}
                onBlur={() => commitEdit(todo)}
                className="min-w-0 flex-1 rounded-[4px] border border-[var(--color-accent)] px-1 py-0.5 text-[12px] outline-none"
              />
            ) : (
              <span
                onClick={() => startEdit(todo)}
                className={`min-w-0 flex-1 cursor-text break-words text-[12px] leading-snug ${
                  todo.done ? 'text-[var(--color-muted)] line-through' : ''
                }`}
              >
                {todo.text}
              </span>
            )}
            <button
              type="button"
              onClick={() => onRemove(todo.id)}
              aria-label="할 일 삭제"
              className="shrink-0 px-0.5 text-[11px] leading-none text-black/20 hover:text-red-400"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="mt-1">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="+ 할 일"
          aria-label={`${label}요일 할 일 추가`}
          className="w-full rounded-[4px] border border-dashed border-black/15 bg-transparent px-1.5 py-1 text-[12px] outline-none placeholder:text-black/25 focus:border-solid focus:border-[var(--color-accent)]"
        />
      </form>
    </div>
  )
}

// 이 파일은 주간 플래너 아래 "요일별 할 일" 칸 담당
// 오늘 탭과 같은 할 일 저장소를 써서, 여기 적으면 그날 오늘 탭에도 그대로 뜹니다.
export default function WeekTodos({ dayKeys, todos, onChange, todayDateKey }) {
  function addTodo(dateKey, text) {
    onChange([...todos, { id: uid(), text, date: dateKey, urgent: false, important: false, done: false }])
  }

  function patchTodo(id, changes) {
    onChange(todos.map((todo) => (todo.id === id ? { ...todo, ...changes } : todo)))
  }

  function removeTodo(id) {
    onChange(todos.filter((todo) => todo.id !== id))
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black/15">
      <div className="flex" style={{ minWidth: GUTTER + COL_MIN * 7 }}>
        <div
          className="sticky left-0 z-20 flex shrink-0 items-center justify-center border-r border-black/15 text-[9px] leading-tight text-[var(--color-muted)]"
          style={{
            width: GUTTER,
            background: 'var(--color-surface)',
            backgroundImage: 'linear-gradient(rgba(0,0,0,0.03), rgba(0,0,0,0.03))',
          }}
        >
          할 일
        </div>
        {dayKeys.map((key, i) => (
          <DayTodoColumn
            key={key}
            dateKey={key}
            label={DAY_LABELS[i]}
            isWeekend={i >= 5}
            isToday={key === todayDateKey}
            items={todos.filter((todo) => todo.date === key)}
            onAdd={addTodo}
            onPatch={patchTodo}
            onRemove={removeTodo}
          />
        ))}
      </div>
    </div>
  )
}
