// Purely local. Only process selected, redacted quotes. Never read the session or contact MCP.
const labels = {background:'背景', option:'备选', constraint:'约束', decision:'决定', result:'结果'}
export function previewDecision(input) {
  const {format, excerpts, space, audience, change, rationale} = input ?? {}
  const text = value => typeof value === 'string' && value.trim() && !value.includes('\0')
  if (![space,audience,change].every(text) || !['exchange_v1','dialogues_sql'].includes(format))
    throw Error('先核实空间、可见成员、主变更和分享接口。')
  if (!['quoted','unstated'].includes(rationale) || !Array.isArray(excerpts) || excerpts.length < 2 || excerpts.length > 24)
    throw Error('选取 2–24 条用户和 Agent 原话，标注是否有用户明确说出的理由。')
  let decided=false, result=false, context=false
  const messages=excerpts.map((row,i)=>{
    const {role,stage,quote}=row ?? {}
    if (!Object.hasOwn(labels,stage) || !['user','agent'].includes(role) || !text(quote) ||
        Object.keys(row).some(k=>!['role','stage','quote'].includes(k)))
      throw Error('只接受已脱敏的用户或 Agent 原话及阶段。')
    if (stage==='decision') {
      if (role!=='user') throw Error('决定须引用用户原话。')
      decided=true
    }
    if (stage==='result') {
      if (role!=='agent' || !decided) throw Error('执行结果应在用户决定之后。')
      result=true
    }
    if (role==='user' && !decided && ['background','constraint'].includes(stage)) context=true
    return {role,text:`〔${i+1} · ${labels[stage]} · 节选〕${quote}`}
  })
  if (!decided || !result || (rationale==='quoted' && !context))
    throw Error('请补上决定前的用户背景或约束、最终决定和执行结果。未说明原因时用 unstated，不要推断。')
  const byRole = role => messages.filter(m=>m.role===role).map(m=>m.text).join('\n')
  const fields = format==='exchange_v1' ? {question:byRole('user'), answer:byRole('agent')} : {messages}
  if (format==='exchange_v1' && ([...fields.question].length>800 || [...fields.answer].length>1200))
    throw Error('超出问答字数限制。保留关键背景与决定，缩短节选后重新预览，不要截断或拆成多次提交。')
  return {space,audience,change,format,fields,shared:false,
    notice:rationale==='unstated'?'用户未明确说明原因，不推断动机。请核对后选择是否分享。':'请核对原话和脱敏范围后选择是否分享。'}
}
