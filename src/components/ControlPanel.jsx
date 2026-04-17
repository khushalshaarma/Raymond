import React from 'react'
import { Play, Pause, RefreshCw, Shuffle } from 'lucide-react'

export default function ControlPanel({onStart,onPause,onReset,onRandom,speed,onSpeedChange, running}){
  return (
    <div className="glass p-3 rounded-lg flex items-center gap-3">
      <button onClick={running?onPause:onStart} className="px-3 py-2 bg-indigo-600 rounded flex items-center gap-2">
        {running? <Pause size={16}/> : <Play size={16}/>} {running? 'Pause':'Start'}
      </button>
      <button onClick={onReset} className="px-3 py-2 bg-slate-700 rounded flex items-center gap-2"><RefreshCw size={16}/> Reset</button>
      <button onClick={onRandom} className="px-3 py-2 bg-emerald-600 rounded flex items-center gap-2"><Shuffle size={16}/> Random</button>
      <div className="ml-auto flex items-center gap-3">
        <label className="text-sm text-slate-300">Speed</label>
        <input type="range" min="0.25" max="3" step="0.25" value={speed} onChange={e=>onSpeedChange(Number(e.target.value))} />
      </div>
    </div>
  )
}
