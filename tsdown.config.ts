import solid from 'vite-plugin-solid'
import { defineConfig } from 'tsdown'

export default defineConfig({
  plugins: [solid({ ssr: true })],
  dts: {
    build: true,
    //tsgo: true
  },
})
