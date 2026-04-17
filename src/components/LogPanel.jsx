import React from 'react'

export default function LogPanel({logs}){
  return (
    <div className="glass p-3 rounded-lg h-64 overflow-auto">
      <h3 className="text-sm font-medium mb-2">Algorithm Log</h3>
      <ul className="text-xs space-y-1">
        {logs.slice().reverse().map((l,i)=>(
          <li key={i} className="text-slate-200">{l}</li>
        ))}
      </ul>
    </div>
  )
}
