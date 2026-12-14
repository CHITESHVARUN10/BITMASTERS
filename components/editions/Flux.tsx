import Showcase from './Showcase'
import { particles } from './particleField'
import type { EditionProps } from './shared'
import './flux.css'

export default function Flux(props: EditionProps) {
  return <Showcase {...props} scene={particles} artwork={<canvas />} />
}
