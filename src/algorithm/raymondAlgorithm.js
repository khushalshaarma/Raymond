// Simplified Raymond algorithm simulator for visualization
export class RaymondSimulator {
  constructor(tree, onStateChange, onLog, speed = 1) {
    // tree: array of nodes {id, parent, children}
    this.nodes = new Map()
    tree.forEach(n => {
      this.nodes.set(n.id, {
        id: n.id,
        parent: n.parent ?? null,
        children: n.children ?? [],
        queue: [],
        hasToken: false,
        inCS: false,
        requesting: false
      })
    })

    // place token at root (node with no parent) by default
    const root = tree.find(n => !n.parent)
    if (root) this.nodes.get(root.id).hasToken = true

    this.onStateChange = onStateChange
    this.onLog = onLog
    this.speed = speed

    this.moving = null // {from,to,progress,path}
    this.messages = [] // moving messages for visualization
    this._msgId = 1
    this.paused = true
  }

  setSpeed(s) { this.speed = s }

  start() { this.paused = false }
  pause() { this.paused = true }
  reset() {
    this.nodes.forEach(n => {
      n.queue = []
      n.hasToken = false
      n.inCS = false
      n.requesting = false
    })
    // root gets token
    const root = Array.from(this.nodes.values()).find(n => !n.parent)
    if (root) root.hasToken = true
    this.moving = null
    this.onStateChange(this.snapshot())
    this.onLog('Simulation reset')
  }

  snapshot() {
    return {
      nodes: Array.from(this.nodes.values()).map(n => ({
        id: n.id,
        queue: [...n.queue],
        hasToken: n.hasToken,
        inCS: n.inCS,
        requesting: n.requesting,
        recent: !!n._recent,
        recentToken: !!n._recentToken
      })),
      messages: this.messages.map(m=>({id:m.id, from:m.from, to:m.to, path:[...m.path], index:m.index, progress:m.progress, type:m.type, requester:m.requester})),
      moving: this.moving ? {path:[...this.moving.path], index:this.moving.index, progress:this.moving.progress, from:this.moving.from, to:this.moving.to} : null
    }
  }

  log(msg) { if (this.onLog) this.onLog(msg) }

  request(nodeId) {
    const node = this.nodes.get(nodeId)
    if (!node) return
    this.log(`Node ${nodeId} requested Critical Section`)
    node.requesting = true
    node.queue.push(nodeId)
    this.propagateRequest(nodeId)
    this.onStateChange(this.snapshot())
  }

  // forward request towards token holder (upwards)
  propagateRequest(nodeId) {
    let curr = this.nodes.get(nodeId)
    if (!curr) return
    if (curr.hasToken) {
      // can directly receive token
      this.sendToken(curr.id, nodeId)
      return
    }
    if (curr.parent) {
      const parentId = curr.parent
      // send a visual request message from curr -> parent
      this.sendMessage(curr.id, parentId, 'request', nodeId)
    }
  }

  sendMessage(fromId, toId, type='request', requester=null){
    const path = this.findPath(fromId, toId)
    if(!path) return
    const msg = {id: this._msgId++, from:fromId, to:toId, path, index:0, progress:0, type, requester}
    this.messages.push(msg)
    this.log(`Message (${type}) sent from ${fromId} to ${toId}${requester?` for ${requester}`:''}`)
    this.onStateChange(this.snapshot())
  }

  // send token along path from 'from' to 'to'
  sendToken(fromId, toId) {
    if (this.moving) return // already moving
    const path = this.findPath(fromId, toId)
    if (!path || path.length < 2) return
    this.log(`Token moved from Node ${fromId} to Node ${toId}`)
    // clear token from source
    this.nodes.get(fromId).hasToken = false
    this.moving = { from: fromId, to: toId, path, index: 0, progress: 0 }
    this.onStateChange(this.snapshot())
  }

  // compute path along tree (simple up then down)
  findPath(a, b) {
    const anc = {}
    let cur = a
    while (cur) { anc[cur]=true; cur = this.nodes.get(cur).parent }
    cur = b
    const pathB = []
    while (cur && !anc[cur]) { pathB.push(cur); cur = this.nodes.get(cur).parent }
    const lca = cur
    if (!lca) return null
    const pathA = []
    cur = a
    while (cur !== lca) { pathA.push(cur); cur = this.nodes.get(cur).parent }
    pathA.push(lca)
    return [...pathA, ...pathB.reverse()]
  }

  // called periodically to advance simulation
  tick(dt = 100) {
    if (this.paused) return
    // advance messages
    for (let i=this.messages.length-1;i>=0;i--) {
      const m = this.messages[i]
      m.progress += (dt/400) * this.speed
      if (m.progress >= 1) {
        m.progress = 0
        m.index += 1
        if (m.index >= m.path.length-1) {
          // arrived
          const dest = m.to
          // process arrival for request messages
          if (m.type === 'request') {
            const parent = this.nodes.get(dest)
            if (parent) {
              parent.queue.push(m.requester)
              this.log(`Request from Node ${m.requester} arrived at Node ${parent.id}`)
              // flash the receiving node briefly for visualization
              parent._recent = true
              setTimeout(()=>{ parent._recent = false; this.onStateChange(this.snapshot()) }, 400 / this.speed)
              // if parent has token and not in CS, immediately serve
              if (parent.hasToken && !parent.inCS) {
                const next = parent.queue.shift()
                if (next) this.sendToken(parent.id, next)
              } else {
                // propagate further if this is the first time parent received this requester
              if (parent.queue.length===1 && parent.parent) {
                // forward request upward
                this.sendMessage(parent.id, parent.parent, 'request', m.requester)
              }
            }
          }
          }
          this.messages.splice(i,1)
          this.onStateChange(this.snapshot())
        } else {
          this.onStateChange(this.snapshot())
        }
      }
    }
    if (this.moving) {
      // advance progress proportional to speed
      this.moving.progress += (dt/500) * this.speed
      if (this.moving.progress >= 1) {
        // move one edge
        this.moving.progress = 0
        const p = this.moving.path
        const idx = this.moving.index
        // step to next node
        this.moving.index += 1
        if (this.moving.index >= p.length-1) {
          // arrived at destination
          const dest = this.moving.to
          this.nodes.get(dest).hasToken = true
          // brief token arrival flash
          const destNode = this.nodes.get(dest)
          if (destNode) {
            destNode._recentToken = true
            setTimeout(()=>{ destNode._recentToken = false; this.onStateChange(this.snapshot()) }, 600 / this.speed)
          }
          this.moving = null
          this.onStateChange(this.snapshot())
          // immediately grant CS if requester
          this.enterCS(dest)
        } else {
          this.onStateChange(this.snapshot())
        }
      }
    } else {
      // check for any node holding token with pending queue
      for (const n of this.nodes.values()) {
        if (n.hasToken && !n.inCS && n.queue.length>0) {
          const next = n.queue.shift()
          this.sendToken(n.id, next)
          break
        }
      }
    }
  }

  enterCS(nodeId) {
    const node = this.nodes.get(nodeId)
    if (!node) return
    if (node.requesting) {
      node.requesting = false
      node.inCS = true
      this.log(`Node ${nodeId} entered Critical Section`)
      this.onStateChange(this.snapshot())
      // schedule release
      setTimeout(() => {
        node.inCS = false
        this.log(`Node ${nodeId} released Critical Section`)
        // after release, if node has queued requests, serve them
        if (node.queue.length>0) {
          const next = node.queue.shift()
          this.sendToken(node.id, next)
        }
        this.onStateChange(this.snapshot())
      }, 1500 / this.speed)
    }
  }
}
