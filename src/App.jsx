import React, { useEffect, useRef, useState } from 'react'
import TreeGraph from './components/TreeGraph'
import ControlPanel from './components/ControlPanel'
import LogPanel from './components/LogPanel'
import Legend from './components/Legend'
import { RaymondSimulator } from './algorithm/raymondAlgorithm'

const initialTree = [
  {id:'1', parent:null, children:['2','3']},
  {id:'2', parent:'1', children:['4','5']},    
  {id:'3', parent:'1', children:[]},
  {id:'4', parent:'2', children:[]},
  {id:'5', parent:'2', children:[]}
]

export default function App(){
  const [sim, setSim] = useState(null)
  const [nodeStates, setNodeStates] = useState(initialTree.map(n=>({id:n.id, queue:[], hasToken: n.parent===null, inCS:false, requesting:false})))
  const [logs, setLogs] = useState([])
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const tickRef = useRef(null)

  useEffect(()=>{
    const s = new RaymondSimulator(initialTree, (snapshot)=>{
      // snapshot now contains {nodes, messages, moving}
      setNodeStates(snapshot.nodes)
      // keep moving/messages available via sim reference
    }, (msg)=>{
      setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`])
    }, speed)
    setSim(s)
    // ensure initial snapshot
    const snap = s.snapshot()
    setNodeStates(snap.nodes)
    // cleanup
    return ()=>{
      if(tickRef.current) clearInterval(tickRef.current)
    }
  },[])

  useEffect(()=>{
    if(sim) sim.setSpeed(speed)
  },[speed,sim])

  const start = ()=>{
    if(!sim) return
    sim.start()
    setRunning(true)
    if(tickRef.current) clearInterval(tickRef.current)
    tickRef.current = setInterval(()=>{
      sim.tick(120)
    }, 120)
  }
  const pause = ()=>{
    if(!sim) return
    sim.pause()
    setRunning(false)
    if(tickRef.current) clearInterval(tickRef.current)
  }
  const reset = ()=>{
    if(!sim) return
    sim.reset()
    setLogs([])
  }
  const randomRequests = ()=>{
    if(!sim) return
    const ids = initialTree.map(n=>n.id)
    const choose = ()=> ids[Math.floor(Math.random()*ids.length)]
    // fire several random requests spaced out
    for(let i=0;i<5;i++){
      setTimeout(()=>{
        sim.request(choose())
      }, i*600)
    }
  }

  const handleNodeClick = (id)=>{
    if(!sim) return
    sim.request(id)
  }

  // tokenMoving state: map from sim.moving to friendly shape
  const tokenMoving = sim && sim.moving ? {path: sim.moving.path, index: sim.moving.index, progress: sim.moving.progress} : null

  const nodesWithMessages = sim ? sim.snapshot() : {nodes: nodeStates, messages: []}

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <header className="mb-6 flex items-center gap-4">
        <h1 className="text-2xl font-bold">Raymond’s Tree-Based Mutual Exclusion Simulator</h1>
      </header>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <TreeGraph nodes={nodesWithMessages} edges={[]} tokenMoving={tokenMoving} onNodeClick={handleNodeClick} />
          <div className="mt-4">
            <ControlPanel onStart={start} onPause={pause} onReset={reset} onRandom={randomRequests} speed={speed} onSpeedChange={setSpeed} running={running} />
          </div>
        </div>
        <div className="col-span-1 space-y-4">
          <Legend />
          <LogPanel logs={logs} />
        </div>
      </div>
    </div>
  )
}
