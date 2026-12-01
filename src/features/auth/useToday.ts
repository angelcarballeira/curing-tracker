import { useEffect, useState } from 'react'

// Returns the current date and refreshes it every minute. A PWA can stay open
// for days, and without this the date would be wrong after midnight.
export function useToday(): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer) // stop the timer when the component leaves
  }, [])

  return now
}