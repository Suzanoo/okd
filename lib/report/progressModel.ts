import * as XLSX from "xlsx"
import type { ActivityRow, ProgressEntity, ProgressRow, MonitoringRow } from "@/types/report"

export const TOLERANCE = 0.01
const str = (v: unknown) => String(v ?? "").trim()
export function excelDate(v: unknown, epoch: boolean): string {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) {
    const d = XLSX.SSF.parse_date_code(Math.floor(v), { date1904: epoch })
    if (d) return excelDate(`${d.y}-${String(d.m).padStart(2,"0")}-${String(d.d).padStart(2,"0")}`, false)
  }
  const s = str(v), d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s+"T00:00:00Z") : null
  return d && Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === s ? s : ""
}
// Engine convention: Plan blanks contribute zero. Actual bridges interior gaps
// only between the first and last numeric observation of this exact series.
export function cumulative(values: (number | null)[], plan: boolean) {
  const first = values.findIndex(v => v !== null)
  const last = values.findLastIndex(v => v !== null)
  let sum = 0
  return values.map((v,i) => { sum += v ?? 0; return plan || (first >= 0 && i >= first && i <= last) ? sum : null })
}

export function mainEntities(w: XLSX.WorkBook, progress: ProgressRow[]): ProgressEntity[] | null {
  const s = w.Sheets.main
  if (!s) return null
  const range = XLSX.utils.decode_range(s['!ref'] ?? 'A1')
  if (range.e.r > 20000 || range.e.c > 520) throw new Error("Main exceeds supported dimensions.")
  const cell = (r:number,c:number) => s[XLSX.utils.encode_cell({r,c})] as XLSX.CellObject | undefined
  const headers = Array.from({length:range.e.c+1},(_,c)=>str(cell(3,c)?.v))
  if (!headers.includes('Row Type')) return null
  const required = ['Row Type','WBS','Description','P/A','Activity ID','Outline Level','Amount','Plan Start','Plan Finish']
  for (const h of required) if (headers.filter(v=>v===h).length!==1) throw new Error(`Main requires exactly one ${h} column.`)
  const col = (h:string)=>headers.indexOf(h)
  const value = (r:number,h:string)=>cell(r,col(h))?.v
  const epoch = Boolean(w.Workbook?.WBProps?.date1904)
  const weeks = headers.flatMap((_,c)=>/^W[1-9]\d*$/.test(str(cell(2,c)?.v)) ? [{c,date:excelDate(cell(3,c)?.v,epoch)}] : [])
  if (!weeks.length || weeks.some((v,i)=>!v.date || (i>0 && v.date<=weeks[i-1].date)) || weeks.map(v=>v.date).join()!==progress.map(v=>v.week_start).join()) throw new Error('Main reporting dates do not match progress.')
  const numeric = (r:number,c:number,optional=false) => {
    const a=cell(r,c), location=`main!${XLSX.utils.encode_cell({r,c})}`
    if (a?.t==='e') throw new Error(`${location}: Excel error; correct and recalculate in Excel.`)
    if (a?.f && (a.v===undefined || a.t==='z')) throw new Error(`${location}: formula has no saved result; recalculate and save in Excel.`)
    if (a?.v==null || a.v==='') { if(optional) return null; throw new Error(`${location}: missing number.`) }
    if (typeof a.v!=='number' || !Number.isFinite(a.v) || a.v<0) throw new Error(`${location}: invalid number.`)
    return a.v
  }
  type Raw = ProgressEntity & { p:(number|null)[]; a:(number|null)[] }
  const entities: Raw[]=[], stack: Raw[]=[], ids=new Set<string>(), keys=new Set<string>()
  for(let r=4;r<=range.e.r;r++) {
    const kindText=str(value(r,'Row Type')), pa=str(value(r,'P/A'))
    if (!['Project Summary','WBS','Activity'].includes(kindText)) continue
    if (pa!=='P') throw new Error(`Main row ${r+1}: expected Plan followed by Actual.`)
    if (str(value(r+1,'P/A'))!=='A') throw new Error(`Main row ${r+1}: missing adjacent Actual pair.`)
    const kind=kindText==='Activity'?'activity':kindText==='WBS'?'wbs':'project'
    const id=kind==='activity'?str(value(r,'Activity ID')):null
    if(kind==='activity' && (!id || ids.has(id) || str(value(r+1,'Activity ID'))!==id)) throw new Error(`Main row ${r+1}: missing, duplicate or mismatched Activity ID.`)
    if(id) ids.add(id)
    for(const h of ['WBS','Description']) if(str(value(r+1,h)) && str(value(r+1,h))!==str(value(r,h))) throw new Error(`Main row ${r+1}: inconsistent ${h} in P/A pair.`)
    const level=numeric(r,col('Outline Level'))!
    if(!Number.isInteger(level)) throw new Error('Main outline level must be an integer.')
    while(stack.length && stack.at(-1)!.level>=level) stack.pop()
    if(kind!=='project' && (!stack.length || stack.at(-1)!.level!==level-1)) throw new Error(`Main row ${r+1}: invalid outline hierarchy.`)
    const wbs=str(value(r,'WBS')), key=kind==='activity'?`activity:${id}`:kind==='project'?'project':`wbs:${wbs}`
    if(keys.has(key) || (kind==='wbs'&&!wbs)) throw new Error('Main has duplicate or missing hierarchy identities.')
    keys.add(key)
    const readPeriods=(row:number)=>weeks.map(({c})=>{const n=numeric(row,c,true); if(n!==null && n>1.000001) throw new Error(`Main row ${row+1}: expected 0–1 period fractions.`);return n===null?null:n*100})
    const p=kind==='activity'?readPeriods(r):[], a=kind==='activity'?readPeriods(r+1):[]
    if(p.reduce<number>((sum,n)=>sum+(n??0),0)>100.0001 || a.reduce<number>((sum,n)=>sum+(n??0),0)>100.0001) throw new Error('Main activity increments exceed 100%.')
    const start=excelDate(value(r,'Plan Start'),epoch)||null,finish=excelDate(value(r,'Plan Finish'),epoch)||null
    if ((str(value(r,'Plan Start'))&&!start) || (str(value(r,'Plan Finish'))&&!finish) || (start&&finish&&start>finish)) throw new Error(`Main row ${r+1}: invalid planned dates.`)
    const entity:Raw={key,kind,parent:stack.at(-1)?.key??null,level,id,wbs,activity:str(value(r,'Description')),start,finish,amount:kind==='activity'?numeric(r,col('Amount'))!:0,source:'Main',dates:weeks.map(v=>v.date),plan:[],actual:[],p,a}
    if(!entity.activity) throw new Error('Main contains an empty description.')
    entities.push(entity)
    if(kind!=='activity') stack.push(entity)
    r++
  }
  const leaves=entities.filter(e=>e.kind==='activity'), project=entities.filter(e=>e.kind==='project')
  if(!leaves.length || project.length!==1 || entities[0]!==project[0]) throw new Error('Main requires one leading project and real activities.')
  const byKey=new Map(entities.map(e=>[e.key,e]))
  const belongs=(leaf:Raw,key:string)=>{let parent=leaf.parent;while(parent){if(parent===key)return true;parent=byKey.get(parent)?.parent??null}return false}
  for(const e of entities) {
    if(e.kind!=='activity') {
      const children=leaves.filter(l=>belongs(l,e.key)); e.amount=children.reduce((s,l)=>s+l.amount,0)
      if(e.amount<=0) {e.plan=weeks.map(()=>null);e.actual=weeks.map(()=>null);continue}
      e.p=weeks.map((_,i)=>children.reduce((s,l)=>s+l.amount*(l.p[i]??0),0)/e.amount)
      e.a=weeks.map((_,i)=>children.some(l=>l.a[i]!==null)?children.reduce((s,l)=>s+l.amount*(l.a[i]??0),0)/e.amount:null)
    }
    e.plan=cumulative(e.p,true);e.actual=cumulative(e.a,false)
  }
  if(project[0].amount<=0) throw new Error('Main has no positive project weight; cannot reconcile activity data.')
  for(const [i,row] of progress.entries()) for(const field of ['plan','actual'] as const) {
    const source=project[0][field][i], live=row[field]
    if(live!==null && (source===null || Math.abs(source-live)>TOLERANCE)) throw new Error(`Main ${field} does not reconcile with progress at ${row.week_start}; rebuild/export and recalculate the workbook.`)
  }
  return entities.map(({p,a,...e})=>{void p;void a;return e})
}

export function snapshotEntities(rows:ActivityRow[], fresh:boolean):ProgressEntity[] {
  const pairs=new Map<string,ActivityRow[]>()
  for(const row of rows){const k=JSON.stringify([row.kind,row.wbs,row.activity]);pairs.set(k,[...(pairs.get(k)??[]),row])}
  const entities:ProgressEntity[]=[]
  for(const [key,pair] of pairs){
    const p=pair.find(r=>r.type==='P')!,a=pair.find(r=>r.type==='A')!
    const sum=(r:ActivityRow)=>{let total=0,available=true;return r.weeks.map(w=>{if(w.value===null)available=false;total+=w.value??0;return available?total:null})}
    entities.push({key,kind:p.kind??'activity',parent:null,level:0,id:null,wbs:p.wbs,activity:p.activity,start:null,finish:null,amount:p.amount,source:fresh?'Create snapshot':'Legacy snapshot',dates:p.weeks.map(w=>w.date),plan:sum(p),actual:sum(a)})
  }
  // Legacy hierarchy is unavailable: do not invent parents from display WBS strings.
  return entities
}
export function classify(plan:number|null,actual:number|null,finish:string|null,start:string|null,cutoff:string):string {
  if(actual===null) return 'No data'
  if(Math.abs(actual-100)<=TOLERANCE) return 'Completed'
  if(finish && finish<cutoff) return 'Overdue against planned finish'
  if(plan===null) return 'No data'
  if(!finish && Math.abs(plan-100)<=TOLERANCE) return 'Plan complete, Actual incomplete'
  if(plan>TOLERANCE && actual===0) return 'Not started'
  if(actual-plan < -TOLERANCE) return 'Behind plan'
  if(actual-plan > TOLERANCE) return 'Ahead of plan'
  if(plan===0 && actual===0) return start && start<cutoff ? 'No planned progress at cutoff' : start ? 'Upcoming' : 'No planned progress at cutoff'
  return 'On plan'
}
export function monitor(entities:ProgressEntity[],cutoff:string):MonitoringRow[] {
  return entities.map(e=>{
    const i=e.dates.findLastIndex(d=>d<=cutoff)
    const ai=e.dates.findLastIndex((d,j)=>d<=cutoff && e.actual[j]!==null)
    const plan=i<0?null:e.plan[i], actual=ai<0?null:e.actual[ai]
    return {...e,actualDate:ai<0?null:e.dates[ai],planAtCutoff:plan,actualAtCutoff:actual,variance:plan===null||actual===null?null:actual-plan,status:classify(plan,actual,e.finish,e.start,cutoff)}
  })
}
