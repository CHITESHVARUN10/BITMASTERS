// All interactions are local. Export a plain-text record without sending personal details.
function saveDemo(filename, lines) {
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename + '.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const less = matchMedia('(prefers-reduced-motion: reduce)')
const formatINR = (value) => '₹' + value.toLocaleString('en-IN')
