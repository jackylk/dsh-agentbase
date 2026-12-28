import { installationHeaders } from './installation.js'
// DSH 0.2.1 has no MCP account service. Keep grants in this plugin instance only.
import { previewDecision } from './decision.js'
import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'

import { origin, explain, launch, diagnose, requestDevice, ready as success, timeout } from './authorization.js'
const resource = origin + '/mcp/context'
const builderTools = new Set([
  'get_builder_guide','search_templates','install_template','list_owned_spaces','manage_space_details',
  'rename_space','remove_space_member','rollback_space','set_space_published','delete_space',
  'upload_space_files','submit_space_release','resume_space_release','get_space_release_status',
  'check_space_release','activate_space_release','create_guest_invite','reissue_guest_invite',
  'revoke_guest_invite','get_public_share','create_public_share','close_public_share'
])
const random = () => randomBytes(32).toString('base64url')
async function post(path, body, headers = {}, signal) {
  const options = {
    method:'POST', redirect:'error', body,
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(90000)]) : AbortSignal.timeout(30000),
    headers:{'Content-Type': typeof body === 'string' ? 'application/json' : 'application/x-www-form-urlencoded', ...headers}
  }
  let response
  try { response = await fetch(origin + path, options) }
  catch (error) {
    // Only retry a connection known to have failed before the HTTP request could be sent.
    const cause=error.cause
    const handshake=cause?.code==='ECONNRESET' && /before secure TLS connection was established/i.test(cause.message)
    if (options.signal.aborted || !(handshake || ['EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT'].includes(cause?.code))) throw error
    response = await fetch(origin + path,options)
  }
  if (!response.ok) {
    const reason = (await response.json().catch(()=>null))?.error
    throw Object.assign(new Error('AgentBase HTTP '+response.status),{status:response.status,reason})
  }
  return response.status === 204 || path === '/oauth/revoke' ? null : response.json()
}

export function legacy(ctx,{open, native=()=>undefined}={}) {
  const headers = installationHeaders()
  let device, last
  async function startDevice() {
    if (device) return device.message || '正在申请设备码。'
    if (native()?.connected()) return '原生账号已连接，请先断开再切换到设备码。'
    if (session) return '已连接，请先断开再切换账号。'
    const controller = new AbortController()
    const flow = device = {close:()=>controller.abort()}
    pending?.close()
    try {
      await native()?.cancel()
      const request=await requestDevice(post,open,controller.signal)
      if(device!==flow) return '已取消。'
      flow.message=request.message
      flow.completed=request.poll().then(result=>{
        if(device!==flow || !active) return '已取消。'
        if(typeof result==='string') return result
        if(native()?.connected()) return '已有原生账号连接，请核对账号。'
        session=result
        return success+'设备授权仅在本次插件运行期间有效。请通过 agentbase 工具继续。'
      }).catch(e=>controller.signal.aborted?'已取消设备授权。':explain(e)).then(message=>{
        if(device===flow) {last=message;device=undefined}
        return message
      })
      return flow.message
    } catch(e) {if(device===flow) device=undefined;return explain(e)}
  }
  let session, pending, active = true
  function clear() {
    device?.close()
    device=undefined
    pending?.close()
    pending = session = last = undefined
  }
  async function connect(builder = false,signal) {
    if(device) return device.message || '正在申请设备码。'
    last=undefined
    if(native() && !session) return native().connect(signal)
    if (pending) return pending.message ?? '正在生成授权链接，请稍后重试。'
    if (session && !builder) return '已连接。切换账号前请先断开。'
    const upgrading = Boolean(session)
    const verifier = random(), state = random()
    const server = createServer()
    let finish
    const completed = new Promise(resolve => { finish = resolve })
    const close = () => {
      finish(false)
      clearTimeout(timer)
      server.close()
      if (pending === serverState) pending = undefined
    }
    const serverState = {close, completed}
    const timer = setTimeout(()=>{last=timeout;close()}, 180000)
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
        const params = new URLSearchParams(req.url.split('?')[1])
        if (!req.url.startsWith('/callback?') || params.get('state') !== state) return res.writeHead(400).end()
        used = true
        try {
          if (!params.get('code')) {last='授权未完成，你已取消授权。';return res.end(last)}
          const grant = await post('/oauth/token', new URLSearchParams({
            grant_type:'authorization_code', client_id, redirect_uri, resource,
            code_verifier:verifier, code:params.get('code')
          }))
          if (!active || pending !== serverState) return res.writeHead(410).end()
          session = {client_id, grant, expires:Date.now()+grant.expires_in*1000}
          const ready = !builder || grant.scope?.split(' ').includes('builder')
          last=ready?success:'你已授权使用应用，创建应用还需管理权限。'
          finish(Boolean(ready))
          res.end(!ready
            ? '你已授权使用应用。创建应用还需管理权限，请返回 DSH 继续授权。'
            : '已连接 AgentBase。请返回 DSH 查看结果。若对话已结束，回复“继续”。')
        } catch(e) { last='授权未完成，令牌交换失败。'+explain(e);res.writeHead(502).end(last) }
        finally { close() }
      })
      const hint = builder
        ? '创建应用需要勾选管理权限，包含发布和删除自己应用的权限。'
        : '参与已有应用只需使用权限。'
      const opened=await launch(authorize,open)
      serverState.message = opened+(upgrading ? '当前账号仅有使用权限。' : '') +
        hint
      return serverState.message
    } catch (error) { close();return explain(error) }
  }

  const remove = ctx.tools.register({
    name:'agentbase',
    timeoutMs:210000,
    description:'preview_decision 仅在本地整理脱敏的多轮决策片段，不授权或提交。查询或修改现有空间内容时，先核对身份，用 list_spaces 和 describe_space 查看 object_catalog，必要时用 list_object_actions，先查目标再操作。用户要做多人协作应用时先用 tools/call 调用 get_agentbase_identity，再按权限使用 get_builder_guide 或 list_spaces。插件会打开系统浏览器，请提示用户在那里授权，不要发送本机回调登录链接。若浏览器未能打开或用户要求设备码，用 device_connect，展示设备授权页和短码。调用 wait_for_authorization 等待，成功后继续原查询。诊断用 diagnose。授权后用 tools/list 查看工具参数，用 tools/call 调用 list_spaces、describe_space 等。disconnect 撤销当前连接。',
    parameters:{type:'object',properties:{method:{type:'string',enum:['preview_decision','diagnose','device_connect','connect','wait_for_authorization','tools/list','tools/call','disconnect']},
      name:{type:'string'},arguments:{type:'object',additionalProperties:true}},required:['method'],additionalProperties:false},
    output:{schema:{},render:(_,value)=>[{type:'text',text:typeof value==='string'?value:JSON.stringify(value)}]},
    async execute(input,exec) {
      if (!active) throw new Error('连接器已停用')
      const {method,name} = input
      if(method==='preview_decision') return previewDecision(input.arguments)
      if(method==='diagnose') return ((session||native()?.connected())?'已连接。':'当前未连接。')+await diagnose()
      if(method==='device_connect') return startDevice()
      if (method === 'connect') return connect(false,exec?.signal)
      if (method === 'wait_for_authorization') {
        if(device) return device.completed || '设备码正在生成。'
        if(!pending && last) return last
        if(!session && native()) return native().wait(exec?.signal)
        const flow = pending
        if (flow) {
          const signal = exec?.signal
          signal?.throwIfAborted()
          let abort
          try {
            const cancelled = new Promise((_,reject) => {
              abort = () => reject(signal.reason)
              signal?.addEventListener('abort',abort,{once:true})
            })
            if (!await Promise.race([flow.completed,cancelled])) return last || '授权未完成，已取消。'
          } finally { signal?.removeEventListener('abort',abort) }
        }
        return session ? '已连接，请继续原先的查询。不要自动重试写操作。' : '未连接，请停止等待。'
      }
      const current = session
      if (method === 'disconnect') {
        if(!current && !device && native()) {await native().cancel();await native().disconnect()}
        clear()
        if (current) await post('/oauth/revoke',new URLSearchParams({client_id:current.client_id,token:current.grant.refresh_token}))
        return '已断开 AgentBase。'
      }
      if (!['tools/list','tools/call'].includes(method)) throw new Error('未知操作')
      // Discovery and participation use the member grant. The server checks each tool.
      const builder = method === 'tools/call' && builderTools.has(name)
      if(current && native()?.connected()) return '原生账号和设备会话同时存在，请先断开设备会话再使用原生工具。'
      if (!current) return connect(builder,exec?.signal)
      if(builder && !current.grant.scope?.split(' ').includes('builder')) {
        if(current.client_id==='agentbase-dsh') return '设备会话只有使用权限，请断开后重新申请设备码并勾选管理权限。'
        return connect(builder,exec?.signal)
      }
      async function refresh() {
        current.refresh ??= post('/oauth/token',new URLSearchParams({grant_type:'refresh_token',
          client_id:current.client_id,refresh_token:current.grant.refresh_token})).then(grant=>{
          current.grant = grant
          current.expires = Date.now()+grant.expires_in*1000
        }).catch(e=>{
          if(e.reason==='invalid_grant' || e.status===401) {
            if(session===current) clear()
            throw new Error('授权已失效，请重新连接 AgentBase，核对身份后继续。')
          }
          throw new Error(explain(e)+' 请稍后重试连接。')
        })
          .finally(()=>{current.refresh=undefined})
        await current.refresh
      }
      if (Date.now()+30000 >= current.expires) await refresh()
      if (session !== current) throw new Error('已断开')
      const params = method === 'tools/call' ? {name,arguments:input.arguments ?? {}} : {}
      const read = method==='tools/list' || ['get_agentbase_identity','get_agentbase_version','get_builder_guide',
        'describe_space','list_spaces','search_apps','get_space_release_status','list_object_actions',
        'get_space_map','list_context_objects','list_view_sources','search_context','explore_context'].includes(name)
      const send=()=>post('/mcp/context',JSON.stringify({jsonrpc:'2.0',id:random(),method,params}),
        {...headers,Authorization:'Bearer '+current.grant.access_token},exec?.signal)
      const sent=current.grant
      let data
      try { data=await send() }
      catch(e) {
        if (e.status===401 && session===current && read) {
          if (sent===current.grant) await refresh()
          if(session!==current) throw new Error('账号已变化，先核对身份。')
          try { data=await send() } catch(retry) {e=retry}
        }
        if(!data) {
          if(e.status===401) {
            if(session===current && (read || sent===current.grant)) clear()
            return '授权已失效。请重新连接，核实上次操作结果后继续。'
          }
          if(e.status===403) return '权限不足，请核对账号、成员资格和管理权限。'
          throw new Error(explain(e)+(read?'':' 操作结果未知，请先核实，勿重复提交。'))
        }
      }
      if (session!==current) throw new Error('账号已变化，请核对身份和操作结果。')
      if (data.error?.data?.reason==='insufficient_scope') return '权限不足，请确认是否需要管理我的应用。'
      if (data.error) throw new Error(data.error.message)
      return data.result.structuredContent ?? data.result
    }
  })
  return () => { if (active) { active=false; clear(); remove() } }
}
