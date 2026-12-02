export const outlets = ['A1', 'A2', 'B1', 'B2']
export const ports = [1, 2, 3, 4]
export const jobs = [
  { title: 'Bring the teacher online', device: 'Teacher PC', room: 'Classroom', outlet: 'A2',
    brief: 'The teacher has plugged the computer into the wall. Finish the connection in the cabinet.' },
  { title: 'Open the library desk', device: 'Library PC', room: 'Library', outlet: 'B2',
    brief: 'The library computer needs a connection too. Leave the teacher online while you add it.' },
  { title: 'Connect the printer', device: 'Shared printer', room: 'Library', outlet: 'B1',
    brief: 'The printer sits beside the library computer, but each has its own wall outlet. Read the printer’s label.' },
  { title: 'Move the teacher’s desk', device: 'Teacher PC', room: 'Classroom', outlet: 'A1', from: 'A2',
    brief: 'The teacher has plugged the PC into a new wall outlet. In the cabinet, move the patch cord from the old panel socket to the new one. Leave its switch end plugged in.' },
]

export function newGame() {
  return { job: 0, stage: 'panel', connections: {}, heldPort: null, clue: 0, feedback: '' }
}

export function hintsFor(state) {
  const job = jobs[state.job]
  if (state.stage === 'unplug') return [
    'Find the cabinet socket that is still connected to the teacher’s old desk.',
    `Select panel socket ${job.from} to unplug that end. Its switch end stays in place.`,
  ]
  if (state.stage === 'switch') return [
    'A switch joins devices to the network. Its port number can be different from the wall label.',
    `Choose switch port ${ports.find(port => !state.connections[port])}. It is free.`,
  ]
  return [
    'The cable hidden in the wall has the same label at both ends. Look at the wall outlet next to the device.',
    `Select ${job.outlet} on the patch panel. It matches the wall outlet for the ${job.device.toLowerCase()}.`,
  ]
}

export function play(state, action) {
  const job = jobs[state.job]
  const feedback = text => ({ ...state, feedback: text })
  if (action.type === 'restart') return newGame()
  if (state.stage === 'done') return state
  if (state.stage === 'connected') {
    if (action.type !== 'next') return state
    const next = state.job + 1
    if (next === jobs.length) return { ...state, stage: 'done' }
    return { ...state, job: next, stage: jobs[next].from ? 'unplug' : 'panel', feedback: '', clue: 0 }
  }
  if (action.type === 'hint') return { ...state, clue: Math.min(state.clue + 1, hintsFor(state).length) }
  if (action.type === 'panel' && outlets.includes(action.value)) {
    if (state.stage === 'unplug') {
      if (action.value !== job.from) return feedback('Leave the other sockets alone. Find the old outlet listed on the desk card.')
      const connections = { ...state.connections }
      const heldPort = ports.find(port => connections[port] === job.from)
      delete connections[heldPort]
      return { ...state, connections, heldPort, stage: 'panel', clue: 0, feedback: 'One end is loose. Plug it into the panel socket for the new desk.' }
    }
    if (state.stage !== 'panel') return feedback('The panel end is in. Choose a free port on the switch below.')
    if (action.value !== job.outlet) return feedback(`Socket ${action.value} leads to a different wall outlet. Compare both the letter and the number.`)
    if (state.heldPort !== null) {
      return { ...state, connections: { ...state.connections, [state.heldPort]: job.outlet }, heldPort: null, stage: 'connected', clue: 0, feedback: '' }
    }
    return { ...state, stage: 'switch', clue: 0, feedback: 'Labels match. Now plug the other end into any free switch port.' }
  }
  if (action.type === 'switch' && ports.includes(action.value)) {
    if (state.stage !== 'switch') return feedback(state.stage === 'unplug' ? 'Keep the switch end in place. Unplug the old panel socket first.' : 'Start at the patch panel. Find the label that matches the wall outlet.')
    if (state.connections[action.value]) return feedback(`Port ${action.value} is in use. Choose a port marked Free to keep the other device online.`)
    return { ...state, connections: { ...state.connections, [action.value]: job.outlet }, stage: 'connected', clue: 0, feedback: '' }
  }
  return state
}
