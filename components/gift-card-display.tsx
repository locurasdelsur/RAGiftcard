"use client"

import { useRef } from "react"

interface GiftCardDisplayProps {
  templateUrl: string
  code: string
  raffleNumber?: number | null
  platform: string
  product: string
}

export function GiftCardDisplay({ templateUrl, code, raffleNumber, platform }: GiftCardDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null)



  // Platform-specific code box positioning (percentages relative to container)
  const getCodeBoxStyle = (): React.CSSProperties => {
    if (platform === "roblox") {
      // Roblox: slightly higher, bigger text
      return {
        position: "absolute",
        left: "16%",
        top: "54%",
        width: "68%",
        height: "14%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
        padding: "8px",
        boxSizing: "border-box",
      }
    } else if (platform === "steam") {
      // Steam: code box slightly lower
      return {
        position: "absolute",
        left: "18%",
        top: "53%",
        width: "64%",
        height: "10%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
        padding: "4px",
        boxSizing: "border-box",
      }
    }
    return {}
  }

  // Raffle box at bottom left corner - smaller
  const getRaffleBoxStyle = (): React.CSSProperties => {
    return {
      position: "absolute",
      left: "2.5%",
      bottom: "3%",
      padding: "6px 12px",
      backgroundColor: "white",
      borderRadius: "6px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 20,
      border: "1px solid white",
      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden bg-black"
      style={{ aspectRatio: "1080 / 1080" }}
    >
      {/* Background Template Image */}
      <img
        src={templateUrl}
        alt="Gift Card Template"
        className="absolute inset-0 h-full w-full object-cover"
        crossOrigin="anonymous"
        style={{ 
          imageRendering: "crisp-edges",
          WebkitUserSelect: "none",
          userSelect: "none",
        }}
      />

      {/* Code Box Overlay - with better text formatting */}
      {code && (
        <div style={getCodeBoxStyle()}>
          <span
            style={{
              fontSize: platform === "roblox"
                ? "clamp(12px, 2.4vw, 22px)"
                : "clamp(10px, 2vw, 18px)",
              lineHeight: 1.2,
              color: "#000000",
              fontWeight: "700",
              fontFamily: "var(--font-geist-mono), 'Geist Mono', monospace",
              textAlign: "center",
              letterSpacing: "0.5px",
              wordBreak: "break-all",
            }}
          >
            {code}
          </span>
        </div>
      )}

      {/* Raffle Number Box */}
      {raffleNumber && (
        <div style={getRaffleBoxStyle()}>
          <span
            style={{
              fontSize: "clamp(12px, 1.5vw, 18px)",
              color: "#000000",
              fontWeight: "700",
              fontFamily: "var(--font-geist-sans), 'Geist', sans-serif",
              letterSpacing: "0px",
            }}
          >
            Sorteo: {raffleNumber}
          </span>
        </div>
      )}
    </div>
  )
}
