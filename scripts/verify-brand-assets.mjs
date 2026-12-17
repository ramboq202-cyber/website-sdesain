import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

const requiredAssets = [
  'assets/brand/logo-horizontal.webp',
  'assets/brand/logo-bulat.webp',
]

for (const asset of requiredAssets) {
  try {
    await access(resolve('dist', asset))
  } catch {
    console.error(`Missing required brand asset in production output: dist/${asset}`)
    process.exitCode = 1
  }
}

if (!process.exitCode) {
  console.log('Brand asset check passed: both official SDESAIN logos are present in dist/.')
}
