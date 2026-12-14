import Showcase, { type Scene } from './Showcase'
import { harbourLights } from './harbourLights'
import { type EditionProps, random } from './shared'
import '@fontsource-variable/bodoni-moda/standard.css'
import './monsoon.css'

const sail: Scene = (root, site, motion) => {
  const lights = harbourLights(root, site, motion)
  return {
    render(position) {
      const t = motion ? position / 6 : 0
      root.style.setProperty('--tide', String(t))
      root.style.setProperty('--night', String(Math.max(0, (t - 0.34) / 0.66)))
      root.style.setProperty('--swell', String(Math.sin(t * 36)))
      lights.render(position)
    },
    dispose: lights.dispose,
  }
}

// A two-deck harbour launch and its broken reflection in the wake.
function Ferry() {
  return (
    <svg className="harbour-launch" viewBox="0 0 460 224">
      <defs>
        <linearGradient id="launch-paint" x2="0" y2="1">
          <stop stopColor="#ff8448" />
          <stop offset=".55" stopColor="#d34226" />
          <stop offset="1" stopColor="#732624" />
        </linearGradient>
        <linearGradient id="launch-shade">
          <stop stopColor="#aca79a" />
          <stop offset="1" stopColor="#fffbdc" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        <path opacity=".5" stroke="#042933" strokeWidth="12" d="M95 174H392L317 184H138L363 190" />
        <path
          stroke="#ffbe76"
          strokeWidth="4"
          d="M124 178h133m25 1h100m-69 6h-71m-91 7h86m70 8h-48m60-7h21m-81 16h-21m-61-8h20"
        />
        <path
          stroke="#fff7ce"
          strokeWidth="3"
          d="M5 176l153-8m-120 14h69m-44 6h32m1-24h103m-89 18h36m220-12h78m-114 5h79m-23 7h39"
        />
      </g>
      <g stroke="#193844" strokeWidth="3" strokeLinejoin="round">
        <path fill="#113642" d="M272 91V17m-127 81V51m92 15h48m-45 0-58 36m89-78 68 76M149 51l62 46" />
        <path fill="#ed593b" stroke="none" d="M271 20q-14-4-28 1t-28 0l14 9-13 9q12 3 26-1t29-1" />
        <path fill="url(#launch-shade)" d="M113 94H348L363 151H105Z" />
        <path fill="#1a4b54" d="M213 93V59h35v37m6-1V70h63l12 25" />
        <path fill="#fff0c2" d="M212 69h37v9h-37zM252 66h68v7h-68zM263 74v21m25-21v21m23-21v21" />
        <path fill="url(#launch-paint)" d="M98 93h253l8 10H95z" />
        <path fill="#164656" d="M113 107h226v24H109z" />
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} stroke="#fdf1cc" strokeWidth="5" d={`M${119 + i * 24} 107v27`} />
        ))}
        <path fill="none" d="M97 144v-19h252l65-14v26m-45-16v12m22-16v13" />
        <path fill="url(#launch-paint)" d="M86 136q190 17 342-10l-31 40q-109 11-299 1z" />
        <path fill="#162f39" d="M97 158q161 12 309-4l-9 13q-109 10-298 1z" />
        <path fill="none" stroke="#ffedbd" d="M93 142q195 15 326-10" />
        {[130, 221, 315, 378].map((x) => (
          <g key={x}>
            <circle cx={x} cy="143" r="10" fill="none" strokeWidth="6" />
            <path d={`M${x} 133v-7`} />
          </g>
        ))}
        <circle cx="180" cy="127" r="11" fill="none" stroke="#ff622d" strokeWidth="5" />
      </g>
      <path
        fill="#fffcdf"
        d="M9 174l75-9 19-9-3 6 11-3 9 7 39 4-80-1zm335-2 44-9 12-12 6 6 17-10-4 11 12 4 26 4z"
      />
    </svg>
  )
}

function Harbour() {
  const rand = random(614)
  return (
    <>
      <div className="harbour-view">
        <img alt="" src="/monsoon/harbour.webp" fetchPriority="high" width="1774" height="887" />
        <svg className="harbour-night" viewBox="0 0 1774 887">
          {Array.from({ length: 115 }, (_, i) => (
            <circle
              key={i}
              cx={rand() * 1774}
              cy={rand() * 303}
              r={rand() * 1.65 + 0.4}
              fill="#fffce4"
            />
          ))}
          {Array.from({ length: 168 }, (_, i) => {
            const x = rand() * 1774,
              y = 617 + rand() * 31
            return (
              <g key={i} opacity={rand() * 0.72 + 0.24} fill="#ffdb8f">
                <circle cx={x} cy={y} r={rand() * 1.9 + 1} />
                <path
                  stroke="#ffdf96"
                  strokeWidth={rand() * 4 + 1}
                  strokeDasharray="2 7 1 14 3 5"
                  opacity=".55"
                  d={`M${x} 670v${rand() * 185}`}
                />
              </g>
            )
          })}
        </svg>
      </div>
      <svg className="sea-birds" viewBox="0 0 175 85" fill="#fff8e0">
        <path id="gull" d="M0 2Q12 -3 26 10Q39 0 53 7Q37 6 25 17Q13 4 0 2" />
        <use href="#gull" transform="translate(76 32) scale(.68) rotate(-16)" />
        <use href="#gull" transform="translate(37 49) scale(.46) rotate(9)" />
        <use href="#gull" transform="translate(131 66) scale(.32)" />
      </svg>
      <div className="harbour-lights">
        <canvas />
      </div>
      <Ferry />
    </>
  )
}

export default function Monsoon(props: EditionProps) {
  return <Showcase {...props} scene={sail} artwork={<Harbour />} />
}
