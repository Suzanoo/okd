"use client";
import { useMemo, useState } from "react";
import type { MonitoringRow } from "@/types/report";
import { controlClass, buttonClass } from "@/app/_components/WorkspaceControls";
const percent = (n:number|null) => n===null ? "—" : `${n.toFixed(2)}%`;
const variance = (n:number|null) => n===null ? "—" : `${n>0?"+":""}${n.toFixed(2)} pp`;
export function ActivityTable({data,amountLabel="Amount / weight"}:{data:MonitoringRow[];amountLabel?:string}) {
  const [attention,setAttention]=useState(false);
  const [treeSearch,setTreeSearch]=useState('');
  const [view,setView]=useState<'activity'|'wbs'>('activity');
  const [query,setQuery]=useState(''),[status,setStatus]=useState(''),[wbs,setWbs]=useState(''),[sort,setSort]=useState('variance');
  const [collapsed,setCollapsed]=useState<Set<string>>(new Set());
  const leaves=data.filter(r=>r.kind==='activity'), hasMetadata=leaves.some(r=>r.id!==null);
  const statuses=Array.from(new Set(leaves.map(r=>r.status))).sort();
  const parents=new Map(data.map(r=>[r.key,r]));
  const under=(r:MonitoringRow,key:string)=>{let p=r.parent;while(p){if(p===key)return true;p=parents.get(p)?.parent??null}return false};
  const matches=leaves.filter(r=>(!attention || ['Behind plan','Overdue against planned finish','Not started','Plan complete, Actual incomplete'].includes(r.status)) && (!query || `${r.id??''} ${r.wbs} ${r.activity}`.toLowerCase().includes(query.toLowerCase())) && (!status||r.status===status) && (!wbs||under(r,wbs)));
  const visible=new Set(matches.map(r=>r.key));
  for(const r of matches){let p=r.parent;while(p){visible.add(p);p=parents.get(p)?.parent??null}}
  const rows=useMemo(()=> {
    if(view==='activity') return [...matches].sort((a,b)=>{
      let result=0;
      if(sort==='variance') result=a.variance===null ? b.variance===null?0:1 : b.variance===null?-1:a.variance-b.variance;
      else if(sort==='finish') result=a.finish===null?b.finish===null?0:1:b.finish===null?-1:a.finish.localeCompare(b.finish);
      else if(sort==='amount') result=b.amount-a.amount;
      else result=(a.id??a.activity).localeCompare(b.id??b.activity);
      return result || a.key.localeCompare(b.key);
    });
    return data.filter(r=>visible.has(r.key)).filter(r=>{let p=r.parent;while(p){if(collapsed.has(p))return false;p=parents.get(p)?.parent??null}return true});
  // These collections deliberately derive from the current data and controls.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[data,view,query,status,wbs,sort,collapsed,attention]);
  if(!data.length) return <section className="mt-6 border-t border-border py-5"><h2 className="text-lg font-semibold">Activity Progress</h2><p className="mt-2 text-sm text-muted-foreground">Activity data unavailable. Resolve the activity-source warning above, then upload the corrected workbook.</p></section>;
  return <section className="mt-6 border-t border-border pt-5" aria-label="Activity monitoring">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Activity Progress</h2><div className="flex gap-2" aria-label="Monitoring view">{(['activity','wbs'] as const).map(v=><button className={buttonClass} key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v==='activity'?'Activity View':'WBS View'}</button>)}</div></div>
    <div className="my-3 flex flex-wrap gap-2">
      <input className={`${controlClass} min-w-0 flex-1`} aria-label="Search activities" placeholder="Search ID, WBS or description" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className={controlClass} aria-label="Activity status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>
      <button className={buttonClass} aria-pressed={attention} onClick={()=>setAttention(!attention)}>Needs attention</button>
      <details className="basis-full rounded-lg border border-border p-2"><summary className="cursor-pointer text-sm">WBS branches {wbs ? `· ${parents.get(wbs)?.wbs}` : '· All'}</summary>
        <input className={`${controlClass} mt-2 w-full`} aria-label="Find WBS" placeholder="Find WBS" value={treeSearch} onChange={e=>setTreeSearch(e.target.value)}/>
        <div className="max-h-60 overflow-auto py-2"><button className={buttonClass} onClick={()=>setWbs('')}>All branches</button>
          {data.filter(r=>r.kind==='wbs'&&(!treeSearch||`${r.wbs} ${r.activity}`.toLowerCase().includes(treeSearch.toLowerCase()))).map(r=><div key={r.key} style={{paddingLeft:Math.min(r.level,8)*12}}><button className="py-2 text-left text-sm" aria-pressed={wbs===r.key} onClick={()=>{setWbs(r.key);setView('wbs');setCollapsed(new Set())}}>{r.wbs} · {r.activity}</button></div>)}
        </div>
      </details>
      {view==='activity'?<select className={controlClass} aria-label="Activity sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="variance">Worst variance first</option><option value="finish" disabled={!hasMetadata}>Planned finish</option><option value="id" disabled={!hasMetadata}>Activity ID</option><option value="amount">Largest amount / weight</option></select>:<><button className={buttonClass} onClick={()=>setCollapsed(new Set())}>Expand all</button><button className={buttonClass} onClick={()=>setCollapsed(new Set(data.filter(r=>r.kind==='wbs').map(r=>r.key)))}>Collapse WBS</button></>}
      <button className={buttonClass} onClick={()=>{setQuery('');setStatus('');setWbs('');setAttention(false)}}>Clear filters</button>
    </div>
    <p role="status" className="mb-2 text-sm text-muted-foreground">{matches.length} of {leaves.length} activities · {statuses.filter(s=>matches.some(r=>r.status===s)).map(s=>`${s}: ${matches.filter(r=>r.status===s).length}`).join(' · ')}</p>
    {!hasMetadata&&<p className="mb-3 text-sm text-muted-foreground">Legacy snapshot: Activity IDs, planned dates and reliable parent hierarchy are unavailable. Date/ID sorting and WBS filtering are disabled.</p>}
    {view==='wbs'&&<p className="mb-3 text-sm text-muted-foreground">WBS values cover the whole WBS, including activities hidden by filters. Amount-weighted rollups with no positive denominator are unavailable.</p>}
    <div className="space-y-4 md:hidden">
      {rows.map(r=><article key={r.key} className="rounded-xl border border-border bg-surface p-3">
        <p className="text-sm text-muted-foreground">{r.wbs} · {r.id ?? r.kind}</p><h3 className="font-semibold">{r.activity}</h3>
        {view==='wbs'&&r.kind!=='activity'&&<button className={buttonClass} aria-expanded={!collapsed.has(r.key)} onClick={()=>setCollapsed(old=>{const next=new Set(old);next.has(r.key)?next.delete(r.key):next.add(r.key);return next})}>{collapsed.has(r.key)?'Expand branch':'Collapse branch'}</button>}
        <p className="my-2 text-sm">{r.kind==='activity'?r.status:'Whole '+r.kind} · {variance(r.variance)}</p>
        <div className="space-y-3">
          {(['plan','actual'] as const).map(t=><div key={t} className="rounded-xl border border-border p-3"><div className="mb-2 flex justify-between text-sm"><strong>{t==='plan'?'Plan':'Actual'}</strong><span>{(t==='plan'?r.planAtCutoff:r.actualAtCutoff)===null?'—':(r.amount*(t==='plan'?r.planAtCutoff!:r.actualAtCutoff!)/100).toLocaleString('en-US',{maximumFractionDigits:0})}</span></div><ProgressBar value={t==='plan'?r.planAtCutoff:r.actualAtCutoff} tone={t}/>{t==='actual'&&<p className="mt-1 text-xs text-muted-foreground">Data date: {r.actualDate??'—'}</p>}</div>)}
        </div>
        <details className="mt-3 text-sm"><summary>Activity details</summary><p>Start: {r.start??'—'} · Finish: {r.finish??'—'}</p><p>{amountLabel}: {r.amount.toLocaleString()}</p></details>
      </article>)}
    </div>
    <div className="overflow-x-auto rounded-xl border border-border" tabIndex={0} aria-label="Activity progress table">
      <table className="w-full min-w-[1000px] text-sm"><thead className="bg-surface text-left"><tr>{['Activity / WBS','Activity ID','Planned start','Planned finish',amountLabel,'Plan','Actual','Variance','Status'].map(t=><th key={t} className="px-3 py-3 font-medium whitespace-nowrap">{t}</th>)}</tr></thead><tbody>
        {rows.map(r=><tr key={r.key} className={`border-t border-border ${r.kind!=='activity'?'bg-surface font-medium':''}`}>
          <td className="px-3 py-3 max-w-[360px]"><div style={{paddingInlineStart:view==='wbs'?Math.min(r.level,8)*12:0}}>{view==='wbs'&&r.kind!=='activity'&&hasMetadata&&<button className="mr-2 min-h-8 min-w-8 border border-border rounded" aria-label={`${collapsed.has(r.key)?'Expand':'Collapse'} ${r.activity}`} aria-expanded={!collapsed.has(r.key)} onClick={()=>setCollapsed(old=>{const next=new Set(old);if(next.has(r.key))next.delete(r.key);else next.add(r.key);return next})}>{collapsed.has(r.key)?'+':'−'}</button>}<span className="block text-xs text-muted-foreground">{r.kind} · {r.wbs || 'Project'}</span>{r.activity}</div></td>
          <td className="px-3 py-3">{r.id??'—'}</td><td className="px-3 py-3 whitespace-nowrap">{r.start??'—'}</td><td className="px-3 py-3 whitespace-nowrap">{r.finish??'—'}</td>
          <td className="px-3 py-3 text-right tabular-nums">{r.amount.toLocaleString('en-US',{maximumFractionDigits:2})}</td>
          <td className="px-3 py-3 tabular-nums"><ProgressBar value={r.planAtCutoff} tone="plan"/></td><td className="px-3 py-3 tabular-nums"><ProgressBar value={r.actualAtCutoff} tone="actual"/><span className="text-xs text-muted-foreground">{r.actualDate ?? "No observation"}</span></td>
          <td className={`px-3 py-3 tabular-nums whitespace-nowrap ${r.variance===null?'text-muted-foreground':r.variance<-.01?'text-danger':r.variance>.01?'text-success':''}`}>{variance(r.variance)}</td><td className="px-3 py-3">{r.kind==='activity'?r.status:'Whole '+r.kind}</td>
        </tr>)}
      </tbody></table>
      {!rows.length&&<p className="p-5 text-muted-foreground">No matching activities. Clear filters to show all activities.</p>}
    </div>
  </section>;
}

function ProgressBar({value,tone}:{value:number|null;tone:'plan'|'actual'}) {
  return <div className="flex min-w-36 items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-border"><div className={`h-full rounded-full ${tone==='plan'?'bg-blue-500':'bg-emerald-500'}`} style={{width:`${Math.max(0,Math.min(100,value??0))}%`}}/></div><span className="w-16 text-right text-sm tabular-nums">{percent(value)}</span></div>
}
