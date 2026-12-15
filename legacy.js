// DSH 0.2.1 has no MCP account service. Keep grants in this plugin instance only.
import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'

const origin = 'https://agentbase.vip'
const resource = origin + '/mcp/context'
const random = () => randomBytes(32).toString('base64url')
async function post(path, body, headers = {}, signal) {
  const response = await fetch(origin + path, {
    method:'POST', redirect:'error', body,
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(90000)]) : AbortSignal.timeout(30000),
    headers:{'Content-Type': typeof body === 'string' ? 'application/json' : 'application/x-www-form-urlencoded', ...headers}
  })
  if (!response.ok) throw new Error('AgentBase HTTP ' + response.status + (response.status === 401 ? '，请重新连接。' : ''))
  return response.status === 204 || path === '/oauth/revoke' ? null : response.json()
}

export function legacy(ctx) {
  let session, pending, active = true
  function clear() {
    pending?.close()
    pending = session = undefined
  }
  async function connect() {
    if (session) return '已连接。切换账号前请先断开。'
    if (pending) return '请先完成浏览器授权，或断开后重新连接。'
    const verifier = random(), state = random(), start = '/' + random()
    const server = createServer()
    const close = () => {
      clearTimeout(timer)
      server.close()
      if (pending === serverState) pending = undefined
    }
    const serverState = {close}
    const timer = setTimeout(close, 180000)
    pending = serverState
    try {
      await new Promise((resolve, reject) => server.once('error', reject).listen(0,'127.0.0.1',resolve))
      const host = '127.0.0.1:' + server.address().port
      const redirect_uri = 'http://' + host + '/callback'
      const {client_id} = await post('/oauth/register', JSON.stringify({
        client_name:'DSH AgentBase', redirect_uris:[redirect_uri], token_endpoint_auth_method:'none'
      }))
      const authorize = origin + '/oauth/authorize?' + new URLSearchParams({
        client_id, redirect_uri, response_type:'code', resource, state, scope:'apps builder',
        code_challenge_method:'S256', code_challenge:createHash('sha256').update(verifier).digest('base64url')
      })
      let used = false
      server.on('request', async (req,res) => {
        res.setHeader('Cache-Control','no-store')
        res.setHeader('Referrer-Policy','no-referrer')
        res.setHeader('Content-Type','text/plain; charset=utf-8')
        if (req.method !== 'GET' || req.headers.host !== host || used || pending !== serverState) return res.writeHead(403).end()
        if (req.url === start) return res.writeHead(302,{Location:authorize}).end()
        const params = new URLSearchParams(req.url.split('?')[1])
        if (!req.url.startsWith('/callback?') || params.get('state') !== state) return res.writeHead(400).end()
        used = true
        try {
          if (!params.get('code')) return res.end('未授权，返回 DSH 可重新连接。')
          const grant = await post('/oauth/token', new URLSearchParams({
            grant_type:'authorization_code', client_id, redirect_uri, resource,
            code_verifier:verifier, code:params.get('code')
          }))
          if (!active || pending !== serverState) return res.writeHead(410).end()
          session = {client_id, grant, expires:Date.now()+grant.expires_in*1000}
          res.end('已连接 AgentBase。返回 DSH，试试“列出我加入的应用”。')
        } catch { res.writeHead(502).end('授权未完成，请返回 DSH 重新连接。') }
        finally { close() }
      })
      return '请在运行 DSH 的电脑上打开以下链接，核对账号与权限。链接 3 分钟有效，请勿转发。\nhttp://' + host + start
    } catch (error) { close(); throw error }
  }

  const remove = ctx.tools.register({
    name:'agentbase',
    description:'连接 AgentBase 时调用 connect，向用户原样展示链接，请用户自行打开，不要代为授权。授权后用 tools/list 查看工具参数，用 tools/call 调用 list_apps、describe_app 等。disconnect 撤销当前连接。',
    parameters:{type:'object',properties:{method:{type:'string',enum:['connect','tools/list','tools/call','disconnect']},
      name:{type:'string'},arguments:{type:'object',additionalProperties:true}},required:['method'],additionalProperties:false},
    output:{schema:{},render:(_,value)=>[{type:'text',text:typeof value==='string'?value:JSON.stringify(value)}]},
    async execute(input,exec) {
      if (!active) throw new Error('连接器已停用')
      const {method,name} = input
      if (method === 'connect') return connect()
      const current = session
      if (method === 'disconnect') {
        clear()
        if (current) await post('/oauth/revoke',new URLSearchParams({client_id:current.client_id,token:current.grant.refresh_token}))
        return '已断开 AgentBase。'
      }
      if (!current) return '尚未连接，请用户先发起连接 AgentBase。'
      if (!['tools/list','tools/call'].includes(method)) throw new Error('未知操作')
      if (Date.now()+30000 >= current.expires) {
        current.refresh ??= post('/oauth/token',new URLSearchParams({grant_type:'refresh_token',
          client_id:current.client_id,refresh_token:current.grant.refresh_token})).then(grant=>{
          current.grant = grant
          current.expires = Date.now()+grant.expires_in*1000
        }).catch(()=>{if(session===current) clear(); throw new Error('请重新连接 AgentBase')})
          .finally(()=>{current.refresh=undefined})
        await current.refresh
      }
      if (session !== current) throw new Error('已断开')
      const params = method === 'tools/call' ? {name,arguments:input.arguments ?? {}} : {}
      const data = await post('/mcp/context', JSON.stringify({jsonrpc:'2.0',id:random(),method,params}),
        {Authorization:'Bearer '+current.grant.access_token},exec?.signal)
      if (data.error) throw new Error(data.error.message)
      return data.result.structuredContent ?? data.result
    }
  })
  return () => { if (active) { active=false; clear(); remove() } }
}
