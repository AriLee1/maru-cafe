export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`} aria-label="MARU">
      M<span className="colon">:</span>ARU
    </span>
  )
}
