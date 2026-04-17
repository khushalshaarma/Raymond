import React, { useMemo, useRef, useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import { ReactFlowProvider, ReactFlow, Background, Controls, MiniMap } from 'reactflow'
import 'reactflow/dist/style.css'

// Helper: fixed positions for the requested tree layout
const rfNodesBase = [
  { id: '1', position: { x: 400, y: 50 }, data: { label: 'Node 1' } },
  { id: '2', position: { x: 250, y: 200 }, data: { label: 'Node 2' } },
  { id: '3', position: { x: 550, y: 200 }, data: { label: 'Node 3' } },
  { id: '4', position: { x: 200, y: 350 }, data: { label: 'Node 4' } },
  { id: '5', position: { x: 350, y: 350 }, data: { label: 'Node 5' } },
]

const rfEdges = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e2-4', source: '2', target: '4' },
  { id: 'e2-5', source: '2', target: '5' }
]

function CustomNode({ data }){
  const state = data.state || {}
  const fill = state.inCS? 'var(--cs-green)' : state.hasToken? 'var(--token-purple)' : state.requesting? 'var(--req-yellow)' : 'var(--idle-blue)'
  const glowId = `glow-${data.label.replace(/\s+/g,'')}`
  return (
    <motion.div whileHover={{ scale: 1.06 }} style={{width:92,height:92,display:'flex',alignItems:'center',justifyContent:'center'}}>
      <svg width={92} height={92}>
        <defs>
          <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g>
          <motion.circle cx={46} cy={46} r={36} fill={fill} stroke="rgba(6,8,15,0.6)" strokeWidth={2}
            style={{filter: state.hasToken ? `url(#${glowId})` : undefined}}
            animate={state.requesting ? { boxShadow: ['0 0 0px rgba(0,0,0,0)', '0 0 12px rgba(250, 200, 20, 0.6)'] } : {}}
          />
          <text x={46} y={52} fontSize={13} textAnchor="middle" fill="#041126" fontWeight={800}>{data.label}</text>
          {state.recent && (
            <motion.circle cx={46} cy={18} r={6} fill="var(--msg-blue)" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.3}} />
          )}
          {state.recentToken && (
            <motion.circle cx={70} cy={18} r={6} fill="var(--token-purple)" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.35}} />
          )}
        </g>
      </svg>
    </motion.div>
  )
}

function TokenNode(){
  return (
    <motion.div style={{width:26,height:26,display:'flex',alignItems:'center',justifyContent:'center'}} animate={{ y: [0, -6, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>
      <svg width={26} height={26}>
        <defs>
          <radialGradient id="tg" cx="50%" cy="30%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#c084fc" stopOpacity="1" />
          </radialGradient>
        </defs>
        <circle cx={13} cy={13} r={10} fill="url(#tg)" stroke="#7c3aed" />
      </svg>
    </motion.div>
  )
}

export default function TreeGraph({nodes, edges, tokenMoving, onNodeClick}){
  const wrapperRef = useRef(null)

  // map current simulator node states by id
  const stateMap = useMemo(()=>{
    const arr = Array.isArray(nodes) ? nodes : (nodes && nodes.nodes ? nodes.nodes : [])
    const m = new Map(); arr.forEach(n=>m.set(n.id, n)); return m
  },[nodes])

  // messages from simulator snapshot
  const messages = (nodes && !Array.isArray(nodes) && nodes.messages) ? nodes.messages : []

  const nodeTypes = useMemo(()=>({ customNode: CustomNode, token: TokenNode }), [])
  const [hover, setHover] = useState(null)

  const clearHover = useCallback(()=> setHover(null), [])

  const onNodeClickInner = useCallback((event, node) => {
    if(onNodeClick) onNodeClick(node.id)
  },[onNodeClick])

  // helper to find edge id given two node ids (undirected)
  const findEdgeId = useCallback((a,b)=>{
    const e = rfEdges.find(ed => (ed.source===a && ed.target===b) || (ed.source===b && ed.target===a))
    return e ? e.id : null
  },[])

  // build nodes for ReactFlow combining base nodes and dynamic message/token particles
  const rfNodes = useMemo(()=>{
    const base = rfNodesBase.map(n=>({
      ...n,
      type: 'customNode',
      data: { label: n.data.label, state: stateMap.get(n.id) }
    }))

    // add message particles as temporary nodes so they move with pan/zoom
    messages.forEach(m => {
      if (m.path && m.path.length>1){
        const idx = m.index
        const prog = m.progress
        const fromId = m.path[idx]
        const toId = m.path[idx+1]
        const fromNode = rfNodesBase.find(x=>x.id===fromId)
        const toNode = rfNodesBase.find(x=>x.id===toId)
        if(fromNode && toNode){
          const x = fromNode.position.x + (toNode.position.x - fromNode.position.x) * prog
          const y = fromNode.position.y + (toNode.position.y - fromNode.position.y) * prog
          base.push({ id: `msg-${m.id}`, position: { x, y }, type: 'token', data: { color: m.type==='request' ? '#60a5fa' : '#a78bfa' }, draggable:false, selectable:false })
        }
      }
    })

    // token moving particle
    if(tokenMoving && tokenMoving.path && tokenMoving.path.length>1){
      const path = tokenMoving.path
      const idx = tokenMoving.index
      const prog = tokenMoving.progress
      const fromId = path[idx]
      const toId = path[idx+1]
      const fromNode = rfNodesBase.find(x=>x.id===fromId)
      const toNode = rfNodesBase.find(x=>x.id===toId)
      if(fromNode && toNode){
        const x = fromNode.position.x + (toNode.position.x - fromNode.position.x) * prog
        const y = fromNode.position.y + (toNode.position.y - fromNode.position.y) * prog
        base.push({ id: 'token-moving', position: { x, y }, type: 'token', data: { color:'#c084fc' }, draggable:false, selectable:false })
      }
    }

    return base
  },[stateMap, messages, tokenMoving])

  // build edges and add glow when message/token traverses them
  const rfEdgesStyled = useMemo(()=>{
    // determine active edges due to messages or token
    const active = new Set()
    messages.forEach(m=>{
      if(m.path && m.path.length>1){
        const a = m.path[m.index]
        const b = m.path[m.index+1]
        const eid = findEdgeId(a,b)
        if(eid) active.add(eid)
      }
    })
    if(tokenMoving && tokenMoving.path && tokenMoving.path.length>1){
      const a = tokenMoving.path[tokenMoving.index]
      const b = tokenMoving.path[tokenMoving.index+1]
      const eid = findEdgeId(a,b)
      if(eid) active.add(eid)
    }

    return rfEdges.map(e=>({
      ...e,
      type: 'smoothstep',
      animated: active.has(e.id),
      style: active.has(e.id) ? { stroke: '#60a5fa', strokeWidth: 4, filter: 'drop-shadow(0 0 8px rgba(96,165,250,0.95))' } : { stroke: '#475569', strokeWidth: 2 }
    }))
  },[messages, tokenMoving, findEdgeId])

  return (
    <div className="glass p-2 rounded-lg">
      <div className="react-flow-wrapper" ref={wrapperRef} style={{width:'100%',height:520}}>
        <ReactFlowProvider>
          <ReactFlow nodes={rfNodes} edges={rfEdgesStyled} fitView onNodeClick={onNodeClickInner}
            onNodeMouseEnter={(e, node) => {
              const st = stateMap.get(node.id) || {}
              setHover({type:'node', id: node.id, label: node.data.label, state: st, x: e.clientX, y: e.clientY})
            }}
            onNodeMouseMove={(e,node)=> setHover(h=>h?{...h,x:e.clientX,y:e.clientY}:h)}
            onNodeMouseLeave={(e,node)=> clearHover()}
            onEdgeMouseEnter={(e, edge)=> setHover({type:'edge', id: edge.id, source: edge.source, target: edge.target, x: e.clientX, y: e.clientY})}
            onEdgeMouseMove={(e,edge)=> setHover(h=>h?{...h,x:e.clientX,y:e.clientY}:h)}
            onEdgeMouseLeave={(e,edge)=> clearHover()}
            nodeTypes={nodeTypes} fitViewOptions={{padding:0.2}} panOnScroll zoomOnScroll zoomOnPinch>
            <Background gap={16} color="#0f172a" />
            <Controls />
            <MiniMap />
          </ReactFlow>
          {hover && (
            <div style={{position:'fixed', left: hover.x + 12, top: hover.y + 12, zIndex:9999}}>
              <div className="glass p-2 rounded-md text-sm max-w-xs">
                {hover.type==='node' ? (
                  <div>
                    <div className="font-semibold text-slate-100">{hover.label} (Node {hover.id})</div>
                    <div className="text-xs text-slate-300">State: {hover.state.inCS? 'In CS' : hover.state.hasToken? 'Token holder' : hover.state.requesting? 'Requesting' : 'Idle'}</div>
                    <div className="text-xs text-slate-300">Queue: {(hover.state.queue && hover.state.queue.length>0) ? hover.state.queue.join(', ') : '—'}</div>
                  </div>
                ) : (
                  <div>
                    <div className="font-semibold text-slate-100">Edge {hover.id}</div>
                    <div className="text-xs text-slate-300">{hover.source} → {hover.target}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </ReactFlowProvider>
      </div>
    </div>
  )
}
