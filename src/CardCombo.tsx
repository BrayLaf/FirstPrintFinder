import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MutableRefObject, type Ref } from 'react'
import { Input } from './kaika'
import { autocomplete } from './scryfall'

interface Props {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  /** `exact` is true when a suggestion was chosen, false for typed text. */
  onSubmit: (text: string, exact: boolean) => void
  /** Hide suggestions, e.g. when the box already shows a loaded card. */
  quiet?: boolean
  autoFocus?: boolean
  inputRef?: Ref<HTMLInputElement>
}

/** Card name box with debounced Scryfall autocomplete. */
export function CardCombo({ label, placeholder, value, onChange, onSubmit, quiet, autoFocus, inputRef }: Props) {
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const abort = useRef<AbortController>()
  const id = useId()
  const local = useRef<HTMLInputElement | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [maxH, setMaxH] = useState<number>()
  const setRef = (el: HTMLInputElement | null) => {
    local.current = el
    if (typeof inputRef === 'function') inputRef(el)
    else if (inputRef) (inputRef as MutableRefObject<HTMLInputElement | null>).current = el
  }
  const clear = () => {
    onChange('')
    setSuggestions([])
    local.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const q = value.trim()
    abort.current?.abort()
    if (q.length < 2 || quiet) { setSuggestions([]); return }
    const ctl = (abort.current = new AbortController())
    const t = setTimeout(async () => {
      try {
        setSuggestions(await autocomplete(q, ctl.signal))
        setActive(-1)
      } catch { /* aborted or offline: keep the previous list */ }
    }, 120)
    return () => { clearTimeout(t); ctl.abort() }
  }, [value, quiet])

  const pick = (name: string, exact: boolean) => {
    setOpen(false)
    setSuggestions([])
    onSubmit(name, exact)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, suggestions.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, -1)) }
    else if (e.key === 'Enter') {
      e.preventDefault()
      const s = suggestions[active]
      if (s) pick(s, true)
      else if (value.trim()) pick(value.trim(), false)
    }
    else if (e.key === 'Escape') setOpen(false)
  }

  const showList = open && suggestions.length > 0

  // On phones the keyboard covers the bottom of the page but not the layout
  // viewport, so a fixed-height list runs under it. Fit the list to what is
  // visible below the box, and refit as the keyboard opens and closes.
  useLayoutEffect(() => {
    if (!showList) return
    const vv = window.visualViewport
    const fit = () => {
      const bottom = local.current?.getBoundingClientRect().bottom
      if (bottom == null) return
      const visibleBottom = vv ? vv.offsetTop + vv.height : window.innerHeight
      // 24px: the gap above the list plus its padding and border, which max-height leaves out.
      setMaxH(Math.max(88, Math.min(340, visibleBottom - bottom - 24)))
    }
    fit()
    vv?.addEventListener('resize', fit)
    vv?.addEventListener('scroll', fit)
    window.addEventListener('scroll', fit, { passive: true })
    return () => {
      vv?.removeEventListener('resize', fit)
      vv?.removeEventListener('scroll', fit)
      window.removeEventListener('scroll', fit)
    }
  }, [showList])

  // Closing the phone keyboard blurs the box; keep the list open then, and close
  // it on a tap outside instead.
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  return (
    <div className="combo" ref={box}>
      <Input
        ref={setRef}
        label={label}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        leading={<span aria-hidden>⌕</span>}
        trailing={value ? (
          <button
            type="button" className="clear-btn" aria-label={`Clear ${label.toLowerCase()}`}
            onMouseDown={(e) => e.preventDefault()} onClick={clear}
          >✕</button>
        ) : undefined}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        // Tabbing to another control closes the list; losing focus to nothing (keyboard dismissed) doesn't.
        onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget)) setOpen(false) }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul className="suggestions" id={`${id}-list`} role="listbox" style={{ maxHeight: maxH }}>
          {suggestions.map((s, i) => (
            <li
              key={s} id={`${id}-${i}`} role="option" aria-selected={i === active}
              className={i === active ? 'on' : undefined}
              onMouseDown={(e) => { e.preventDefault(); pick(s, true) }}
              onMouseEnter={() => setActive(i)}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
