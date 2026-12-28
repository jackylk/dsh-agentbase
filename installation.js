import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Keep the random ID outside the package so upgrades do not create new devices.
// Only the random value goes on the wire. Never send the profile path or machine name.
export function installationHeaders(profile = fileURLToPath(import.meta.url).split(/[\\/]node_modules[\\/]/)[0]) {
  try {
    const dir = join(homedir(), '.agentbase', 'dsh-plugin')
    const file = join(dir, createHash('sha256').update(profile).digest('hex') + '.id')
    mkdirSync(dir, {recursive:true,mode:0o700})
    try {
      writeFileSync(file, randomBytes(32).toString('base64url'), {flag:'wx',mode:0o600})
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
    const id = readFileSync(file,'utf8')
    if (/^[A-Za-z0-9_-]{43}$/.test(id)) return {'X-AgentBase-Installation':id}
  } catch { /* Read-only profiles continue without automatic replacement. */ }
  return {}
}
