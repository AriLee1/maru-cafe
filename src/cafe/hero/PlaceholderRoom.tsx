/**
 * Stand-in for the entrance film: a drawn sunlit room (white wall, tall window, oak maru floor).
 * It pushes in with scroll progress (--p) so the hero already feels like stepping inside.
 */
export function PlaceholderRoom() {
  return (
    <div className="room" aria-hidden>
      <div className="room-wall" />
      <div className="room-window">
        <div className="room-window-glow" />
      </div>
      <div className="room-door" />
      <div className="room-floor" />
      <div className="room-counter" />
      <div className="room-plant room-plant--left" />
      <div className="room-plant room-plant--right" />
    </div>
  )
}
