import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// The world, actors and game loop share a single Three.js scene and render state.
const src = fileURLToPath(new URL('./src/', import.meta.url))
const files = ['street', 'actors', 'game']
const parts = await Promise.all(
  files.map((name) => readFile(new URL('./src/' + name + '.js', import.meta.url), 'utf8')),
)
const result = await build({
  stdin: { contents: parts.join('\n;\n'), resolveDir: src, sourcefile: 'midnight.js' },
  bundle: true,
  minify: true,
  legalComments: 'eof',
  write: false,
})
// Normalize trailing spaces in embedded GLSL before checking in the bundle.
await writeFile(new URL('./docs/game.js', import.meta.url), result.outputFiles[0].text.replace(/[ \t]+$/gm, ''))
