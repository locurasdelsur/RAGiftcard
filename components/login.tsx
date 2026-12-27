"use client"

import { useEffect, useState } from "react"

const KEY = "clave-giftcard"

export function Login({ onEnter }: { onEnter: (password: string) => void }) {
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const enter = async (password: string) => {
    setBusy(true)
    setError("")
    try {
      const res = await fetch("/api/login", { method: "POST", headers: { "x-app-password": encodeURIComponent(password) } })
      if (res.ok) {
        try {
          localStorage.setItem(KEY, password)
        } catch {}
        onEnter(password)
        return
      }
      try {
        localStorage.removeItem(KEY)
      } catch {}
      setError((await res.json()).error)
    } catch {
      setError("No se pudo conectar. Intenta de nuevo.")
    }
    setBusy(false)
  }

  // Recuerda la clave en este dispositivo
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY)
      if (saved) enter(saved)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          enter(value)
        }}
        className="w-full max-w-xs space-y-4 text-center"
      >
        <h1 className="text-2xl font-bold text-white">Ingresá la clave</h1>
        <input
          type="password"
          aria-label="Clave"
          autoComplete="current-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white"
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-emerald-500 p-3 font-bold text-white disabled:opacity-60">
          {busy ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  )
}
