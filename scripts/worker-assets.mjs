import { copyFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'

// PDFKit and its font engine read these files from the Worker bundle at runtime.
const fonts = 'node_modules/@fontsource/noto-sans/files'
const files = [
  ['node_modules/unicode-properties/data.trie', 'data.trie'],
  ...['400', '700'].map((weight) => {
    const font = `${fonts}/noto-sans-latin-${weight}-normal.woff`
    return [font, font]
  }),
]

for (const [source, name] of files) {
  const target = `.open-next/${name}`
  await mkdir(dirname(target), { recursive: true })
  await copyFile(source, target)
}
