import { ArrowUpRight, Check, Ticket, Mail, CalendarDays, Orbit, Plane } from 'lucide-react'

// Project the visible meridians of a spinning sphere. The orbital planes
// intersect its equator in the surrounding CSS 3D space.
function LunarGrid({ progress }: { progress: number }) {
  const paths = []
  for (let meridian = 0; meridian < 24; meridian++) {
    const longitude = (meridian * Math.PI) / 12 + progress * 2.7
    if (Math.cos(longitude) < 0) continue
    const x = 100 * Math.sin(longitude)
    paths.push(<path key={meridian} d={`M0 -100 A${Math.abs(x)} 100 0 0 ${x > 0 ? 1 : 0} 0 100`} />)
  }
  return (
    <svg viewBox="-100 -100 200 200" fill="none" stroke="#ffe4bb80" strokeWidth=".42">
      {paths}
      {Array.from({ length: 15 }, (_, i) => {
        const latitude = ((i - 7) * Math.PI) / 16
        const y = 100 * Math.sin(latitude),
          x = 100 * Math.cos(latitude)
        return <path key={i} d={`M${-x} ${y}h${x * 2}`} />
      })}
    </svg>
  )
}

// Six views of one imaginary booking system. All optical depth and movement
// come from the same scroll position as the camera, including in reverse.
export function FlightModel({ scene, progress }: { scene: number; progress: number }) {
  return (
    <div className={'flight-model model-' + scene} aria-hidden>
      <div className="lunar-stage">
        {scene === 0 && (
          <div className="lunar-browser lunar-glass">
            <div className="lunar-bar">
              <i />
              <i />
              <i />
              <span>luna.example</span>
            </div>
            <div className="lunar-site">
              <b>
                <Orbit /> Luna
              </b>
              <strong>
                Beyond
                <br />
                Earth.
              </strong>
              <span>
                Find a flight <ArrowUpRight />
              </span>
              <div className="lunar-disc" />
            </div>
          </div>
        )}
        {scene === 1 && (
          <div className="lunar-phone lunar-glass">
            <i />
            <b>
              <Orbit /> Luna
            </b>
            <strong>Boarding pass</strong>
            <div className="lunar-disc" />
            <div className="lunar-ticket">
              <b>
                Earth <Plane /> Moon
              </b>
              <span>Flight &nbsp; LU 07 &nbsp; · &nbsp; Seat &nbsp; 04A</span>
              <div />
            </div>
          </div>
        )}
        {scene === 2 && (
          <div className="lunar-console lunar-glass">
            <b>
              <Orbit /> Luna &nbsp; / &nbsp; Flight operations
            </b>
            <strong>Crew schedule</strong>
            {['Pilot', 'Co-pilot', 'Engineer', 'Flight surgeon'].map((role, i) => (
              <div className="crew-row" key={role}>
                {role}
                <i style={{ marginLeft: [3, 17, 6, 25][i] + '%' }} />
              </div>
            ))}
            <div className="crew-ready">
              <Check /> Crew assigned
            </div>
          </div>
        )}
        {scene === 3 && (
          <div className="lunar-chart lunar-glass">
            <b>
              <Orbit /> Luna &nbsp; / &nbsp; Forecast
            </b>
            <strong>Seat demand</strong>
            <div className="lunar-bars">
              {[30, 45, 39, 55, 52, 64, 61, 79, 72, 85, 96, 90].map((h, i) => (
                <i key={i} style={{ height: h + '%' }} />
              ))}
            </div>
            <div className="lunar-axis">
              <span>Jan</span>
              <span>Jun</span>
              <span>Dec</span>
            </div>
          </div>
        )}
        {scene === 4 && (
          <div className="lunar-orbit">
            <div className="lunar-disc">
              <LunarGrid progress={progress} />
            </div>
            <i />
            <i />
            <i />
          </div>
        )}
        {scene === 5 && (
          <div className="lunar-flow">
            {[Ticket, CalendarDays, Mail].map((Icon, i) => (
              <div className="lunar-glass" key={i}>
                <Icon />
                <strong>{['Booking received', 'Seat reserved', 'Pass sent'][i]}</strong>
                <Check />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="model-label">Luna &nbsp; / &nbsp; Travel concept</div>
    </div>
  )
}
