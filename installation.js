import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { hostname, homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Keep the random ID outside the package so upgrades do not create new devices.
// The editable display name is never used as an installation key.
export const platformName = {darwin:'macOS',win32:'Windows',linux:'Linux'}[process.platform]
export function cleanName(value) {
  return String(value || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,'').trim()
    .slice(0,48).replace(/[\uD800-\uDBFF]$/,'').trim()
}
function computerName() {
  if (process.env.AGENTBASE_DEVICE_NAME !== undefined) return cleanName(process.env.AGENTBASE_DEVICE_NAME)
  if (process.platform === 'darwin') {
    try {
      const name=cleanName(execFileSync('/usr/sbin/scutil',['--get','ComputerName'],
        {encoding:'utf8',timeout:1000,stdio:['ignore','pipe','ignore']}))
      if (name) return name
    } catch { /* Fall back to the local host name. */ }
  }
  try { return cleanName(hostname().replace(/\.local$/i,'')) } catch { return '' }
}
export const deviceName=computerName()

export function installationHeaders(profile = fileURLToPath(import.meta.url).split(/[\\/]node_modules[\\/]/)[0]) {
  const headers = {}
  if (deviceName) {
    headers['X-AgentBase-Device']=Buffer.from(deviceName).toString('base64url')
    if (platformName) headers['X-AgentBase-Platform']=platformName
  }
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
    if (/^[A-Za-z0-9_-]{43}$/.test(id)) headers['X-AgentBase-Installation']=id
  } catch { /* Read-only profiles continue without automatic replacement. */ }
  return headers
}
