"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { CardData, RBX_CROP, RBX_SCRATCH, drawArtFoil, drawCard, readScratchHash } from "@/lib/giftcard"
import "./raspa.css"

export default function ScratchPage() {
  const [data, setData] = useState<CardData | null>(null)
  const [invalid, setInvalid] = useState(false)
  const [ready, setReady] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const card = useRef<HTMLCanvasElement>(null)
  const foil = useRef<HTMLCanvasElement>(null)
  const reverse = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const load = () => {
      const parsed = readScratchHash(window.location.hash)
      setData(parsed)
      setInvalid(!parsed)
      setReady(false)
      setRevealed(false)
      setFlipped(false)
      setCopied(false)
    }
    load()
    window.addEventListener("hashchange", load)
    return () => window.removeEventListener("hashchange", load)
  }, [])

  useEffect(() => {
    if (!data || !card.current || !foil.current) return
    const top = foil.current
    const draw = async () => {
      await drawCard(card.current!, data, true)
      await drawCard(reverse.current!, data)
      await drawArtFoil(top, data.key)
      setReady(true)
    }
    draw().catch(() => setInvalid(true))
  }, [data])

  const point = (e: React.PointerEvent) => {
    const c = foil.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height }
  }

  const scratch = (e: React.PointerEvent) => {
    if (!last.current) return
    const c = foil.current!
    const ctx = c.getContext("2d")!
    const p = point(e)
    ctx.globalCompositeOperation = "destination-out"
    ctx.lineWidth = c.height * 0.55
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(last.current.x, last.current.y)
    ctx.lineTo(p.x + 0.1, p.y)
    ctx.stroke()
    last.current = p
  }

  const finish = useCallback(() => {
    if (!last.current) return
    last.current = null
    const c = foil.current!
    const px = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data
    let clear = 0
    let total = 0
    for (let i = 3; i < px.length; i += 64) {
      total++
      if (px[i] === 0) clear++
    }
    if (clear / total > 0.55) setRevealed(true)
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data!.code)
      setCopied(true)
    } catch {
      window.prompt("Copiá tu código:", data!.code)
    }
  }


  return (
    <main className="scratch-page">
      {Array.from({ length: 18 }, (_, i) => (
        <i key={i} className="spark" style={{ left: `${(i * 53) % 100}%`, top: `${(i * 37) % 100}%`, animationDelay: `${-i * 0.7}s` }} />
      ))}
      {invalid ? (
        <p>Este enlace no es válido. Pedí uno nuevo a quien te lo envió.</p>
      ) : (
        <>
          <h1>{revealed ? "¡Acá está tu código!" : flipped ? "Raspá para ver tu código" : "Tocá la tarjeta para girarla"}</h1>
          <div className={`scratch-card ${ready ? "in" : ""}`}>
            <div className={`flipper ${flipped ? "flipped" : ""}`}>
              <canvas ref={card} className="face" onClick={() => setFlipped(true)} />
              <div className="back art">
                <canvas ref={reverse} className="art-face" />
                <div
                  className="art-slot"
                  style={{
                    left: `${((RBX_SCRATCH.x - RBX_CROP.x) / RBX_CROP.w) * 100}%`,
                    top: `${((RBX_SCRATCH.y - RBX_CROP.y) / RBX_CROP.h) * 100}%`,
                    width: `${(RBX_SCRATCH.w / RBX_CROP.w) * 100}%`,
                    height: `${(RBX_SCRATCH.h / RBX_CROP.h) * 100}%`,
                  }}
                >
                  <canvas
                    ref={foil}
                    className={`foil ${revealed ? "gone" : ""}`}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId)
                      last.current = point(e)
                      scratch(e)
                    }}
                    onPointerMove={scratch}
                    onPointerUp={finish}
                    onPointerCancel={finish}
                  />
                </div>
              </div>
            </div>
          </div>
          <button className="link" onClick={() => setFlipped(!flipped)}>{flipped ? "Ver el frente" : "Ver el dorso"}</button>
          {revealed ? (
            <>
              <code>{data?.code}</code>
              <button onClick={copy}>{copied ? "Copiado ✓" : "Copiar código"}</button>
            </>
          ) : (
            <button className="link" onClick={() => { setFlipped(true); setRevealed(true) }}>No puedo raspar, mostrar el código</button>
          )}
        </>
      )}
    </main>
  )
}
