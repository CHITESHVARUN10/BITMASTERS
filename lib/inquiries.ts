// These are recurring preferences in India, not booked appointments.
export const days = [
  'Any day',
  'Weekdays',
  'Weekends',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]
export const windows = ['8–10 am', '10 am–12 pm', '12–2 pm', '2–4 pm', '4–6 pm', '6–8 pm', '8–10 pm']
export const callbackTime = (day: string, slot: string) => day + ', ' + slot + ' IST'
export const callbackTimes = days.flatMap((day) => windows.map((slot) => callbackTime(day, slot)))
export const statuses = [
  'New inquiry',
  'Prospect',
  'Reviewed',
  'Contacted',
  'Meeting',
  'Proposal sent',
  'Won',
  'Lost',
] as const
