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
      {/* LOWEST BASE LAYER: Graphite Forensic #111315 Background */}
      <div className="absolute inset-0 bg-[#111315]" />

      {/* HORIZONTAL VIDEO LAYER (Main Landscape Atmosphere, Opacity 38%) */}
      <div className="absolute inset-0 z-0 opacity-40">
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
        <div className="hidden xl:block absolute right-0 top-0 bottom-0 w-80 z-0 opacity-45 border-l border-[#30353A] overflow-hidden shadow-2xl">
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

          {/* Subtle Dark Gradient Overlay over Vertical Video */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-[#111315]/40 to-transparent" />
        </div>
      )}

      {/* DARK READABILITY OVERLAY (Subtle Navy-Black Overlay for Text Contrast) */}
      <div className="absolute inset-0 bg-[#111315]/45 backdrop-blur-[0.5px] z-1" />

      {/* GRADIENT MASK FOR TOP HEADER & BOTTOM CONTRAST */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#111315]/70 via-transparent to-[#111315]/80 z-1" />
    </div>
  )
}
