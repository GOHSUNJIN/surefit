import { useEffect, useRef, useState } from 'react'

export default function ImageCropModal({ file, aspectRatio = 1, onConfirm, onCancel }) {
  const isWide = aspectRatio >= 2
  const CW = isWide ? 420 : 280
  const CH = Math.round(CW / aspectRatio)
  const OUT_W = isWide ? 1200 : 512
  const OUT_H = isWide ? 400 : 512

  const [src, setSrc] = useState(null)
  const [nat, setNat] = useState({ w: 1, h: 1 })
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [applying, setApplying] = useState(false)
  const imgRef = useRef(null)
  const drag = useRef(null)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setSrc(url)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onCancel])

  const baseScale = nat.w && nat.h ? Math.max(CW / nat.w, CH / nat.h) : 1

  const clampOffset = (ox, oy, z = zoom) => {
    const ts = baseScale * z
    const mx = Math.max(0, (nat.w * ts - CW) / 2)
    const my = Math.max(0, (nat.h * ts - CH) / 2)
    return { x: Math.min(mx, Math.max(-mx, ox)), y: Math.min(my, Math.max(-my, oy)) }
  }

  const startDrag = (cx, cy) => {
    drag.current = { cx, cy, ox: offset.x, oy: offset.y }
  }
  const moveDrag = (cx, cy) => {
    if (!drag.current) return
    const { cx: sx, cy: sy, ox, oy } = drag.current
    setOffset(clampOffset(ox + cx - sx, oy + cy - sy))
  }
  const endDrag = () => { drag.current = null }

  const handleZoom = (v) => {
    const z = Number(v)
    setZoom(z)
    setOffset(o => clampOffset(o.x, o.y, z))
  }

  const handleApply = () => {
    if (!imgRef.current || !nat.w) return
    setApplying(true)
    const ts = baseScale * zoom
    const srcX = nat.w / 2 - CW / (2 * ts) - offset.x / ts
    const srcY = nat.h / 2 - CH / (2 * ts) - offset.y / ts
    const srcW = CW / ts
    const srcH = CH / ts
    const canvas = document.createElement('canvas')
    canvas.width = OUT_W
    canvas.height = OUT_H
    canvas.getContext('2d').drawImage(imgRef.current, srcX, srcY, srcW, srcH, 0, 0, OUT_W, OUT_H)
    canvas.toBlob(blob => { setApplying(false); onConfirm(blob) }, 'image/jpeg', 0.92)
  }

  const ts = baseScale * zoom

  return (
    <div className="modal modal--crop" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onCancel} />
      <div className="crop-modal">
        <div className="crop-modal__header">
          <span className="crop-modal__title">Adjust photo</span>
          <button className="modal__x" onClick={onCancel} aria-label="Close">×</button>
        </div>
        <div className="crop-modal__stage">
          <div
            className={'crop-modal__frame' + (isWide ? '' : ' crop-modal__frame--circle')}
            style={{ width: CW, height: CH }}
            onMouseDown={e => { e.preventDefault(); startDrag(e.clientX, e.clientY) }}
            onMouseMove={e => moveDrag(e.clientX, e.clientY)}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
            onTouchStart={e => startDrag(e.touches[0].clientX, e.touches[0].clientY)}
            onTouchMove={e => { e.preventDefault(); moveDrag(e.touches[0].clientX, e.touches[0].clientY) }}
            onTouchEnd={endDrag}
          >
            {src && (
              <img
                ref={imgRef}
                src={src}
                alt="Photo being cropped"
                onLoad={e => setNat({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
                style={{
                  position: 'absolute',
                  width: nat.w * ts,
                  height: nat.h * ts,
                  left: `calc(50% + ${offset.x}px)`,
                  top: `calc(50% + ${offset.y}px)`,
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
                draggable={false}
                alt=""
              />
            )}
          </div>
          <p className="crop-modal__hint">Drag to reposition</p>
        </div>
        <div className="crop-modal__controls">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="7" cy="7" r="5.5"/><path d="M11 11l3 3"/><path d="M5 7h4"/>
          </svg>
          <input
            type="range" className="crop-modal__slider"
            min="1" max="3" step="0.01" value={zoom}
            onChange={e => handleZoom(e.target.value)}
          />
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="7" cy="7" r="5.5"/><path d="M11 11l3 3"/><path d="M5 7h4M7 5v4"/>
          </svg>
        </div>
        <div className="crop-modal__actions">
          <button className="btn btn--ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn--solid" onClick={handleApply} disabled={applying || !src}>
            {applying ? 'Applying…' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  )
}
