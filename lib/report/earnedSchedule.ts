import type { ProgressRow } from '@/types/report'
const day=(date:string)=>Date.parse(date+'T00:00:00Z')/86400000
// Piecewise linear inverse of the observed planned cumulative curve. No extrapolation.
export function earnedSchedule(rows:ProgressRow[], actual:number|null, assessmentDate:string|null):number|null {
  if(actual===null || !Number.isFinite(actual) || actual<0 || actual>100 || !assessmentDate) return null
  const sorted=[...rows].sort((a,b)=>a.week_start.localeCompare(b.week_start))
  if(sorted.length<2 || sorted.some(r=>r.plan===null || !Number.isFinite(r.plan))) return null
  const points=sorted.map(r=>({t:day(r.week_start),p:r.plan!}))
  if(points.some((p,i)=>!Number.isFinite(p.t)||p.p<0||p.p>100.0001||(i>0&&(p.t<=points[i-1].t||p.p<points[i-1].p-1e-8))))return null
  const start=day(sorted[0].project_start)
  if(Number.isFinite(start)&&start<points[0].t)points.unshift({t:start,p:0})
  if(actual<points[0].p || actual>points.at(-1)!.p)return null
  const target=day(assessmentDate);if(!Number.isFinite(target))return null
  // On a plateau choose the last attained point before the next increase.
  const exact=points.filter(p=>Math.abs(p.p-actual)<1e-8)
  if(exact.length) {
    const t=actual===0 || actual>=100-1e-8 ? exact[0].t : exact.at(-1)!.t
    return t-target
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    if(a.p<actual&&actual<b.p)return a.t+(actual-a.p)/(b.p-a.p)*(b.t-a.t)-target
  }
  return null
}
export function actualObservation(rows:ProgressRow[],cutoff:string) {
  return [...rows].filter(r=>r.week_start<=cutoff&&r.actual!==null&&Number.isFinite(r.actual)).sort((a,b)=>a.week_start.localeCompare(b.week_start)).at(-1)??null
}
