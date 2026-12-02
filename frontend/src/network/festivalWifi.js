// Coordinates use a 10 by 7 floor plan. The signal model is simplified for play.
const booth = (name, x, y) => ({ name, x, y })
const mount = (label, x, y) => ({ label, x, y })

const hallMounts = [mount('A', 1.6, 3.6), mount('B', 3.7, 2.4), mount('C', 8.6, 5.4), mount('D', 7.6, 2.7)]
const hallBooths = [booth('Ticket desk', 1.3, 1.1), booth('Main stage', 8, 1), booth('Live camera', 3, 6)]
const hallWall = { x: 5, top: 0, bottom: 7 }

export const rounds = [
  {
    title: 'Open the courtyard', venue: 'School courtyard', units: 1,
    brief: 'The gates open in five minutes. Find one spot that reaches the ticket desk, the stage and the camera.',
    booths: [booth('Ticket desk', 1.7, 1.1), booth('Main stage', 7.7, 1.3), booth('Live camera', 5.2, 5.9)],
    mounts: [mount('A', 1.7, 3.9), mount('B', 4.75, 2.8), mount('C', 8.6, 4.1)],
    hints: ['Signal fades with distance. Compare a spot at the edge with one near the middle of the three booths.', 'Try B. It keeps all three booths within reach of one unit.'],
    lesson: 'A central spot can reach several booths with one Wi-Fi unit.',
  },
  {
    title: 'Get around the wall', venue: 'Assembly hall', units: 1,
    brief: 'The show moves indoors. A thick partition stands beside the stage. Find a spot with a clear path to the performers.',
    booths: [booth('Ticket desk', 4.8, 6), booth('Main stage', 6.7, 1), booth('Live camera', 8.6, 3.4)],
    mounts: [mount('A', 3.9, 2.6), mount('B', 2, 4.5), mount('C', 6.6, 4.2), mount('D', 8.8, 5.9)],
    wall: { x: 5.2, top: 0, bottom: 4.6 },
    hints: ['Trace an imaginary line from the unit to each booth. A thick wall along that line weakens the signal.', 'Try C. It faces the stage and camera, and the path to the ticket desk passes the end of the wall.'],
    lesson: 'A clear path around the partition helped all three booths receive a usable signal.',
  },
  {
    title: 'Cover both wings', venue: 'Festival pavilion', units: 2,
    brief: 'The pavilion has two wings divided by a thick wall. You now have a second wired Wi-Fi unit. Give each wing coverage.',
    booths: hallBooths, mounts: hallMounts, wall: hallWall,
    hints: ['On the left, find a spot between the desk and the camera. Leave the second unit for the stage on the right.', 'Put one unit at A for the desk and camera, then one at D for the stage.'],
    lesson: 'Two units on opposite sides of a wall can serve separate parts of the venue.',
  },
  {
    title: 'Save the live finale', venue: 'Festival pavilion', units: 2, carryOver: true,
    brief: 'The camera crew has moved across the wall for the final song. Your units are still in place. A new mount, E, is ready near the crew.',
    booths: [hallBooths[0], hallBooths[1], booth('Live camera', 5.9, 6.2)],
    mounts: [...hallMounts, mount('E', 6.7, 4.1)], wall: hallWall,
    hints: ['Check which booth lost coverage. Keep the ticket desk online and move the unit on the stage side.', 'Tap D to pick up that unit. Tap E to install it between the camera and the stage.'],
    lesson: 'When a device moves, test the other booths again before signing off.',
  },
]

function barsFrom(mount, booth, wall) {
  let distance = Math.hypot(mount.x - booth.x, mount.y - booth.y)
  if (wall && (mount.x - wall.x) * (booth.x - wall.x) < 0) {
    const crossingY = mount.y + (booth.y - mount.y) * (wall.x - mount.x) / (booth.x - mount.x)
    if (crossingY >= wall.top && crossingY <= wall.bottom) distance += 3
  }
  if (distance <= 2.5) return 3
  if (distance <= 3.55) return 2
  return distance <= 5 ? 1 : 0
}

export function reception(round, installed) {
  const active = round.mounts.filter(mount => installed.includes(mount.label))
  return round.booths.map(booth => Math.max(0, ...active.map(mount => barsFrom(mount, booth, round.wall))))
}
