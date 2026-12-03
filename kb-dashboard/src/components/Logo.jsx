import { useEffect, useId, useRef, useState } from 'react'
import mark from '../../assets/icda2.png'

// ICDA stamp. The tooltip opens on hover or keyboard focus, and toggles on click/tap.
export default function Logo() {
  const [pinned, setPinned] = useState(false)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const id = useId()
  const wrap = useRef(null)
  const open = pinned || hover || focus

  useEffect(() => {
    if (!pinned) return
    const away = (e) => wrap.current && !wrap.current.contains(e.target) && setPinned(false)
    const esc = (e) => e.key === 'Escape' && setPinned(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [pinned])

  return (
    <div
      className="logo-wrap"
      ref={wrap}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        type="button"
        className="logo"
        aria-describedby={open ? id : undefined}
        onClick={() => setPinned((p) => !p)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
      >
        ICDA
      </button>
      <img className="logo-mark" src={mark} alt="" aria-hidden="true" draggable="false" />
      {open && (
        <div role="tooltip" id={id} className="logo-tip">
          Intelligent Cloud Document Analyst
        </div>
      )}
    </div>
  )
}
