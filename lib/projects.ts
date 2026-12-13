export const origins = [
  'BitMasters',
  'Team project',
  'Personal project',
  'Independent client work',
] as const
export const publicationTypes = ['Project', 'Testimonial', 'Partner'] as const
export const journalTypes = [
  'Note',
  'Meeting',
  'Change',
  'Task',
  'Milestone',
  'Update',
  'Approval',
  'Message',
  'Handover',
] as const
export const isPrivateEntry = (type: string) => ['Note', 'Meeting', 'Change', 'Task'].includes(type)
export const isSolo = (origin: string) =>
  origin === 'Personal project' || origin === 'Independent client work'
