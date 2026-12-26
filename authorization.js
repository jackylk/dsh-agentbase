import { execFile } from 'node:child_process'
import timers from 'node:timers/promises'

export const origin = 'https://agentbase.vip'
const deviceClient = 'agentbase-dsh'
export const ready = '已连接 AgentBase。继续原来的读取或规划操作，不自动重试写入。'
export const timeout = '授权未完成，等待已超时。若浏览器已确认但 DSH 没有收到回调，请选择设备码连接。'

export function explain(error) {
  if (error instanceof BrowserUnavailable) return error.message
  const code = String(error?.cause?.code || error?.code || error?.name)
  if (code==='ECONNRESET') return '网络连接被中断。请检查公司代理或网关，确认能访问 agentbase.vip。'
  if (/CERT|TLS|SSL|SELF_SIGNED/.test(code)) return 'HTTPS 证书校验失败。请联系公司的网络管理员检查证书信任。'
  if (/ENOTFOUND|EAI_AGAIN/.test(code)) return '无法解析 agentbase.vip，请检查 DNS 或公司网络。'
  if (/EADDR|EACCES|EPERM/.test(code)) return '无法启动本机回调，请选择设备码连接。'
  if (/Timeout|ETIMEDOUT/.test(code)) return '连接超时，请检查网络或代理。'
  if (error?.status) return 'AgentBase HTTP '+error.status+'。请检查服务或公司网关。'
  return '无法连接 AgentBase，请检查网络或代理。'
}

// Only permit the two fixed HTTPS destinations. Never invoke a command shell.
export async function launch(url, open = openBrowser) {
  const dest = new URL(url)
  if (dest.origin!==origin || dest.username || dest.password ||
      !['/oauth/authorize','/browser/device'].includes(dest.pathname)) throw new Error('授权地址无效')
  // The DSH guest browser blocks navigation to its own MCP loopback listener.
  // Keep OAuth URLs in the system browser. Only the device page is safe in chat.
  const device = dest.pathname === '/browser/device'
  try {
    await open(dest.href)
    return device ? '请在设备授权页输入下方设备码。' :
      '请在本机系统浏览器中完成 AgentBase 授权。若没有弹出窗口，请说「用设备码连接 AgentBase」。'
  } catch {
    if (device) return '请打开下方设备授权页。'
    throw new BrowserUnavailable()
  }
}

class BrowserUnavailable extends Error {
  constructor() { super('未能打开系统浏览器，请改用 device_connect 获取设备码。无需等待本机回调。') }
}

function openBrowser(url) {
  const [command,args] = process.platform==='darwin' ? ['/usr/bin/open',[url]]
    : process.platform==='win32' ? ['rundll32.exe',['url.dll,FileProtocolHandler',url]]
    : ['xdg-open',[url]]
  return new Promise((resolve,reject)=>execFile(command,args,{timeout:4500,windowsHide:true},
    err=>err ? reject(err) : resolve()))
}

export async function diagnose() {
  try {
    const r = await fetch(origin+'/.well-known/oauth-authorization-server',
      {signal:AbortSignal.timeout(10000),redirect:'error'})
    if (!r.ok) return explain({status:r.status})
    const data = await r.json()
    if (data.issuer!==origin || data.token_endpoint!==origin+'/oauth/token') return '授权服务返回了意外内容，请检查代理或网络登录页。'
    return '授权服务可达。此检查不验证登录和回调。'+(data.device_authorization_endpoint ? '若本机回调受限，可以使用设备码。':'')
  } catch (e) { return explain(e) }
}

export function nativeFlow(manager,open) {
  const view = () => manager.list().find(v=>v.name==='agentbase')
  const running = a=>a && !['authorized','cancelled','failed'].includes(a.phase)
  let id, link, starting
  async function connect(signal) {
    try {
      if (view()?.status.state==='connected') return ready+'请使用原生 AgentBase MCP 工具。'
      let attempt=view()?.authorization
      if (!running(attempt)) attempt=await manager.startAuthorization('agentbase')
      id=attempt.id
      for (let i=0; i<300; i++) {
        if (attempt?.id!==id) return '授权请求已更换，请检查账号面板。'
        if (attempt.phase==='waiting-browser' && attempt.authorizationUrl) {
          if (link?.id===id) return link.message
          const hint=await launch(attempt.authorizationUrl,open)
          const message=hint+' 查看空间只需使用权限，创建应用才需要勾选「管理我的应用」。'
          link={id,message}
          return message
        }
        if (attempt.phase==='authorized') return ready
        if (attempt.phase==='cancelled') return '已取消授权。'
        if (attempt.phase==='failed') return 'DSH 原生授权失败。请检查账号面板或改用设备码。'
        await timers.setTimeout(150,undefined,{signal})
        attempt=view()?.authorization
      }
      return timeout
    } catch(e) {
      signal?.throwIfAborted()
      if(e instanceof BrowserUnavailable) return explain(e)
      return explain(e)+' 可改用设备码连接。'
    }
  }
  return {
    connect(signal) { return starting ??= connect(signal).finally(()=>{starting=undefined}) },
    async wait(signal) {
      for(let i=0;i<360;i++){
        const v=view(), a=v?.authorization
        if(v?.status.state==='connected') return ready+'请使用原生 AgentBase MCP 工具。'
        if(!id || a?.id!==id || a.phase==='cancelled') return '未找到正在进行的授权或授权已取消。'
        if(a.phase==='failed') return '授权未完成，请检查账号面板。回调受限时可改用设备码。'
        await timers.setTimeout(500,undefined,{signal})
      }
      return timeout
    },
    async cancel() {
      const a=view()?.authorization
      if(running(a)) await manager.cancelAuthorization('agentbase',a.id)
      id=link=undefined
    },
    connected:()=>view()?.status.state==='connected',
    disconnect:()=>manager.signOut('agentbase')
  }
}

// RFC 8628. Only the short user code is visible to the model.
export async function requestDevice(post,open,signal) {
  const client_id=deviceClient
  const data=await post('/oauth/register',new URLSearchParams({client_id,scope:'apps builder'}),{},signal)
  if(data.verification_uri!==origin+'/browser/device' || !/^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(data.user_code)
      || !data.device_code) throw new Error('设备授权响应无效')
  const until=Date.now()+Math.min(180,data.expires_in)*1000
  const message=await launch(data.verification_uri,open)+'\n[登录并授权 AgentBase]('+data.verification_uri+
    ')\n设备码：'+data.user_code+'（3 分钟有效，请勿转发）。仅输入你本人发起的设备码。创建应用请勾选「管理我的应用」。'
  return {message,async poll() {
    let seconds=Math.max(5,data.interval || 5)
    while(Date.now()<until) {
      await timers.setTimeout(seconds*1000,undefined,{signal})
      if(Date.now()>=until) break
      try {
        const grant=await post('/oauth/token',new URLSearchParams({client_id,device_code:data.device_code,
          grant_type:'urn:ietf:params:oauth:grant-type:device_code'}),{},signal)
        return {client_id,grant,expires:Date.now()+grant.expires_in*1000}
      } catch(e) {
        if(e.reason==='authorization_pending') continue
        if(e.reason==='slow_down') {seconds+=5;continue}
        if(e.reason==='access_denied') return '已取消设备授权。'
        if(e.reason==='expired_token') break
        throw e
      }
    }
    return '设备码已过期，请重新申请。'
  }}
}
