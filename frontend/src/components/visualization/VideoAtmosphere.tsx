import React from 'react'

interface VideoAtmosphereProps {
  showVerticalPanel?: boolean
  className?: string
}

export const VideoAtmosphere: React.FC<VideoAtmosphereProps> = ({
  showVerticalPanel = true,
  className = '',
}) => {
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none z-0 select-none ${className}`}>
      {/* LOWEST BASE LAYER: Dark Navy background */}
      <div className="absolute inset-0 bg-ec-deepNavy" />

      {/* HORIZONTAL VIDEO LAYER (Main Landscape Atmosphere) */}
      <div className="absolute inset-0 z-0 opacity-25 mix-blend-screen">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
          aria-hidden="true"
        >
          <source src="/videos/bg_horizontal.mp4" type="video/mp4" />
        </video>
      </div>

      {/* DEDICATED VERTICAL VIDEO LAYER (Right-Side Vertical Visual Region on Desktop) */}
      {showVerticalPanel && (
        <div className="hidden xl:block absolute right-0 top-0 bottom-0 w-80 z-0 opacity-30 border-l border-ec-navy/50 overflow-hidden shadow-2xl">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
            aria-hidden="true"
          >
            <source src="/videos/bg_vertical.mp4" type="video/mp4" />
          </video>

          {/* Dark Overlay over Vertical Video */}
          <div className="absolute inset-0 bg-gradient-to-t from-ec-deepNavy via-ec-deepNavy/60 to-transparent" />
        </div>
      )}

      {/* DARK READABILITY OVERLAY (Guarantees 100% Text Legibility) */}
      <div className="absolute inset-0 bg-ec-deepNavy/70 backdrop-blur-[1px] z-1" />

      {/* GRADIENT READABILITY MASK */}
      <div className="absolute inset-0 bg-gradient-to-b from-ec-deepNavy/90 via-transparent to-ec-deepNavy/95 z-1" />
    </div>
  )
}
