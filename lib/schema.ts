import { callbackTimes, statuses } from './inquiries'
import { names } from './themes'
import { z } from 'zod'
export const text = z.string().trim().max(6000)
const required = text.min(1)
export const email = z.email().max(254).toLowerCase()
export const id = z.string().regex(/^[a-f0-9]{24}$/)
const url = z.union([z.url({ protocol: /^https?$/ }), z.literal('')])
const image = z.string().regex(/^(\/api\/file\/[a-f0-9]{24})?$/)
const money = z.number().nonnegative().max(1e10).multipleOf(0.01)
export const payment = z.object({ id, amount: money, tds: money, reference: text.max(80) })
export const inquiry = z.object({
  name: required.max(100),
  company: text,
  type: required,
  email,
  phone: required.min(7),
  body: required,
  url,
  method: required,
  timing: z.string().refine((v) => callbackTimes.includes(v), 'Choose a day and time window in IST.'),
  budget: text,
  deadline: text,
})
export const site = z.object({
  theme: z.enum(names),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  motion: z.boolean(),
  available: z.boolean(),
  cursor: z.boolean(),
  headline: required.max(42),
  intro: required.max(220),
  founders: z.array(z.object({ name: required, field: required, url, image })).length(3),
  services: z.array(z.tuple([required, required])).length(6),
})
export const triage = z.discriminatedUnion('field', [
  z.object({ id, field: z.literal('owner'), previous: text, value: text }),
  z.object({ id, field: z.literal('status'), previous: text, value: z.enum(statuses) }),
])
export const lead = z.object({
  name: required,
  company: text,
  type: required,
  email: z.union([email, z.literal('')]),
  phone: text,
  body: text,
  url,
  method: text,
  timing: text,
  budget: text,
  deadline: text,
  status: required,
  owner: text,
  next: text,
  notes: text,
})
export const project = z.object({
  title: required,
  client: email,
  name: required,
  body: text,
  url,
  owner: text,
  deadline: text,
  progress: z.number().int().min(0).max(100),
  status: required,
})
export const entry = z.object({
  project: id,
  type: z.enum(['Note', 'Task', 'Milestone', 'Update', 'Approval', 'Message', 'Handover']),
  body: required,
  image,
  owner: text,
  deadline: text,
})
export const publish = z.object({
  title: required,
  type: z.enum(['Project', 'Partner', 'Testimonial']),
  category: text,
  body: text,
  image,
  gallery: z.array(image).max(5).default([]),
  credit: text,
  soloFounder: text.default(''),
  url,
  status: z.enum(['Draft', 'Published']),
})
export const bill = z.object({
  project: id,
  type: z.enum(['Invoice', 'Quotation', 'Receipt']),
  title: required.max(85),
  lines: z
    .array(
      z.object({ item: required.max(54), qty: z.number().int().positive().max(100000), rate: money }),
    )
    .min(1)
    .max(8),
  details: text.max(240),
  deadline: text,
  tax: money,
  discount: money,
  paid: money,
  tds: money,
  body: text.max(230),
})
export const outgoing = z.object({
  email,
  subject: required.max(240),
  body: required,
  reply: text.max(300),
  attachment: z.union([id, z.literal('')]),
})
export const review = z.object({
  business: required.max(120),
  findings: required,
  proposal: required,
  timeline: text,
  before: image,
  after: image,
})
