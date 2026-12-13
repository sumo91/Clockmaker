import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'include-three-license',
      apply: 'build',
      transformIndexHtml(html) {
        const license = readFileSync(new URL('./node_modules/three/LICENSE', import.meta.url), 'utf8')
        return html + '\n<!--\n' + license + '-->\n'
      },
    },
  ],
})
