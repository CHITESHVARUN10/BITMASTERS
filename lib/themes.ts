export const names = [
  'Assembly',
  'Nocturne',
  'Glacier',
  'Halo',
  'Switch',
  'Odyssey',
  'Contour',
  'Grove',
  'Relay',
  'Flux',
  'Monsoon',
] as const
export type ThemeName = (typeof names)[number]
export const presets: Record<ThemeName, { accent: string; description: string }> = {
  Assembly: { accent: '#ff5b1a', description: 'Machined aluminium with an illuminated core' },
  Nocturne: { accent: '#ffab42', description: 'Assembly in graphite and amber' },
  Glacier: { accent: '#68ccec', description: 'Assembly in cool silver and blue' },
  Switch: { accent: '#2929d9', description: 'Six tactile shortcuts on a lemon poster' },
  Odyssey: { accent: '#ffc885', description: 'A scroll-controlled flight through an eclipse' },
  Contour: { accent: '#2542ca', description: 'A paper folio of flowing ink and interactive prints' },
  Grove: {
    accent: '#f58352',
    description: 'A pixel garden with blossom, lake reflections and fireflies',
  },
  Halo: { accent: '#bdb1ff', description: 'Iridescent sculpture in a midnight sky' },
  Relay: {
    accent: '#214cff',
    description: 'An exploded music player with six scroll-controlled product views',
  },
  Flux: { accent: '#c5fb88', description: 'A luminous point cloud that reshapes as you scroll' },
  Monsoon: {
    accent: '#ffd78a',
    description: 'A glass-sided voyage along Mumbai harbour from afternoon to dusk',
  },
}
export function findTheme(query?: string | string[]) {
  return typeof query === 'string'
    ? names.find((name) => name.toLowerCase() === query.toLowerCase())
    : undefined
}
