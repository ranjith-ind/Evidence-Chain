import React from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { VideoAtmosphere } from '../visualization/VideoAtmosphere'

export const AppLayout: React.FC = () => {
  return (
    <div className="flex h-screen w-screen bg-ec-deepNavy overflow-hidden font-sans text-slate-200">
      {/* Stable Left Sidebar (Layer z-20) */}
      <Sidebar />

      {/* Main Right Column: Header + Scrollable Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Stable Header Command Bar (Layer z-20) */}
        <Header />

        {/* Scrollable Main Area with Atmospheric Dual Video Background Layer */}
        <div className="flex-1 overflow-y-auto relative">
          {/* Dual Background Video Composition Layer (z-0, pointer-events-none) */}
          <VideoAtmosphere />

          {/* Interactive UI Application Content Layer (z-10) */}
          <main className="relative z-10 p-6 max-w-7xl mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
