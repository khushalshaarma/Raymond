import React from 'react'
import { motion } from 'framer-motion'

const stateColor = (n) => {
  if (n.inCS) return '#22c55e' // green
  if (n.hasToken) return '#7c3aed' // purple
  if (n.requesting) return '#f59e0b' // yellow
  return '#38bdf8' // blue
}

export default function Node({x,y,node,onClick, showQueue}){
  const fill = stateColor(node)
  return (
    <g transform={`translate(${x},${y})`} style={{cursor:'pointer'}} onClick={onClick}>
      <motion.circle r={34} fill={fill} stroke="#0b1220" strokeWidth={2} initial={{scale:0.9}} animate={{scale:1}} whileHover={{scale:1.06}} />
      <text x={0} y={6} textAnchor="middle" fontSize={13} fill="#041126" fontWeight={700}>{node.id}</text>

      {/* token indicator */}
      {node.hasToken && (
        <g transform="translate(20,-22)">
          <circle r={8} fill="#f0abfc" stroke="#7c3aed" strokeWidth={1.5} />
        </g>
      )}

      {/* queue badge */}
      {showQueue && node.queue && node.queue.length>0 && (
        <g transform="translate(-22,34)">
          <rect x={0} y={0} width={44} height={20} rx={6} fill="#071024" opacity={0.8} />
          <text x={22} y={14} textAnchor="middle" fontSize={11} fill="#e6eef8">{node.queue.join(',')}</text>
        </g>
      )}
    </g>
  )
}
