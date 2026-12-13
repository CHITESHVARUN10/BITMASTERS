import { useState } from 'react'
import { callbackTime, callbackTimes, days, windows } from '@/lib/inquiries'

export function Availability({ initial = '', required = false }) {
  const known = callbackTimes.includes(initial)
  const [day, setDay] = useState(known ? initial.split(', ')[0] : 'Any day')
  const [slot, setSlot] = useState(known ? initial.split(', ')[1].slice(0, -4) : '')
  const [legacy, keepLegacy] = useState(!known && !!initial)
  return (
    <div className="callback">
      <input
        type="hidden"
        name="timing"
        value={legacy ? initial : slot ? callbackTime(day, slot) : ''}
      />
      {legacy ? (
        <div>
          <p>Availability on file — {initial}</p>
          <button type="button" onClick={() => keepLegacy(false)}>
            Change availability
          </button>
        </div>
      ) : (
        <>
          <label>
            Preferred day
            <select value={day} onChange={(e) => setDay(e.target.value)}>
              {days.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label>
            Time window (IST)
            <select value={slot} required={required} onChange={(e) => setSlot(e.target.value)}>
              <option value="">{required ? 'Choose a time' : 'No preference'}</option>
              {windows.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </>
      )}
    </div>
  )
}
