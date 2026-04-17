import React from 'react'

export default function Legend(){
  const item = (color, label) => (
    <div className="flex items-center gap-3">
      <div style={{width:18,height:18,background:color,borderRadius:6,boxShadow:'0 0 8px rgba(0,0,0,0.4)'}} />
      <div className="text-sm text-slate-200">{label}</div>
    </div>
  )

  return (
    <div className="glass p-3 rounded-lg">
      <h4 className="text-sm font-medium mb-2">Legend</h4>
      <div className="space-y-2">
        {item('#38bdf8','Idle (blue)')}
        {item('#f59e0b','Requesting (yellow) — pulses while waiting')}
        {item('#7c3aed','Token holder (purple) — glowing')}
        {item('#22c55e','In Critical Section (green)')}
        <div className="pt-2 text-xs text-slate-300">Messages</div>
        {item('#60a5fa','Request message — blue particle travels along edges')}
        {item('#c084fc','Token transfer — purple particle travels along edges')}
        <div className="pt-2 text-xs text-slate-300">Interactions</div>
        <div className="text-xs text-slate-200">Click a node to request the Critical Section</div>
      </div>
    </div>
  )
}
