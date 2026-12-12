export const mark = 'M10 3H30Q40 3 37 11L36 13H7ZM6 16H33Q42 16 38 26H3ZM2 29H34Q32 38 23 38H0Z'
export const founders = [
  { name: 'Pranav Sawant', field: 'Artificial Intelligence & Data Science', url: '', image: '' },
  { name: 'Chitesh Varun', field: 'Information Technology', url: '', image: '' },
  { name: 'Mohammad Ali Sayyed', field: 'Artificial Intelligence & Data Science', url: '', image: '' },
]
export const services = [
  [
    'Web development',
    'From a first storefront to a custom platform with bookings, payments and a dashboard your team can manage.',
  ],
  [
    'Mobile apps',
    'iOS and Android experiences designed around the moments your customers reach for their phones.',
  ],
  [
    'Custom software',
    'Inventory, scheduling and internal business tools tailored to the way your team works.',
  ],
  [
    'AI & data',
    'Turn scattered information into searchable knowledge, practical dashboards and useful predictions.',
  ],
  [
    'Design & 3D',
    'Interactive prototypes, real-time 3D and motion design that show people how a product works.',
  ],
  [
    'Automation',
    'Connect the apps you already use and automate repetitive tasks like reports, reminders and handoffs.',
  ],
]
export const defaults = {
  theme: 'Assembly',
  accent: '#ff5b1a',
  available: true,
  motion: true,
  cursor: true,
  headline: 'We build\nsoftware',
  intro:
    'An independent engineering studio in India building websites, mobile apps and custom software.',
  founders,
  services,
}
export type Site = typeof defaults
export type Exhibit = {
  _id: string
  title: string
  category: string
  body: string
  image: string
  url: string
  gallery: string[]
  credit: string
}

export function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#050505' : '#fff'
}
