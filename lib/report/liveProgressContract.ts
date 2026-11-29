import * as XLSX from "xlsx"
import { excelDate } from "./progressModel"

const text = (v: unknown) => String(v ?? "").trim()
const ready = "Open in desktop Excel, calculate the workbook, then save before uploading. OKD cannot calculate Excel formulas."

/** Recognize Desktop Live explicitly. Normalize only the in-memory project sheet;
 * Main remains untouched and is independently validated by the PV-1 reader. */
export function adaptLiveProgress(w: XLSX.WorkBook): boolean {
  const s = w.Sheets.progress
  if (!s?.['!ref']) return false
  const range = XLSX.utils.decode_range(s['!ref'])
  if (range.e.r > 20000 || range.e.c > 520) throw new Error('progress: exceeds supported report size.')
  const headers = Array.from({length: range.e.c + 1}, (_, c) => text(s[XLSX.utils.encode_cell({r:0,c})]?.v))
  if (!headers.some(h => ['Date','Plan','Actual'].includes(h))) return false
  if (headers.filter(Boolean).length !== 3 || ['Date','Plan','Actual'].some(h => headers.filter(v => v === h).length !== 1)) {
    throw new Error('progress: Desktop Live requires exactly Date, Plan and Actual columns; mixed or ambiguous contracts are unsupported.')
  }
  const main = w.Sheets.main
  if (!main?.['!ref']) throw new Error('Desktop Live requires Main project metadata. Upload the complete workbook.')
  const mr = XLSX.utils.decode_range(main['!ref'])
  if (mr.e.r > 20000 || mr.e.c > 520) throw new Error('Main exceeds supported dimensions.')
  const mh = Array.from({length:mr.e.c+1},(_,c)=>text(main[XLSX.utils.encode_cell({r:3,c})]?.v))
  for (const h of ['Row Type','P/A','Plan Start','Plan Finish']) {
    if (mh.filter(v=>v===h).length !== 1) throw new Error(`Desktop Live Main requires exactly one ${h} column.`)
  }
  const cell = (r:number,h:string) => main[XLSX.utils.encode_cell({r,c:mh.indexOf(h)})] as XLSX.CellObject | undefined
  const projects = []
  for (let r=4;r<=mr.e.r;r++) if (text(cell(r,'Row Type')?.v)==='Project Summary' && text(cell(r,'P/A')?.v)==='P') projects.push(r)
  if (projects.length!==1 || projects[0]!==4 || text(cell(5,'P/A')?.v)!=='A') throw new Error('Desktop Live requires one leading Main project Plan/Actual pair.')
  const dates = ['Plan Start','Plan Finish'].map(h=>{
    const c=cell(4,h)
    if (c?.t==='e' || (c?.f && (c.v===undefined || c.t==='z'))) throw new Error(`Main project ${h}: unavailable saved date. ${ready}`)
    return excelDate(c?.v,Boolean(w.Workbook?.WBProps?.date1904))
  })
  if (dates.some(d=>!d) || dates[1]<dates[0]) throw new Error('Desktop Live requires valid Main project Plan Start/Plan Finish dates.')
  const out = XLSX.utils.aoa_to_sheet([['project_start','project_finish','week_start','plan','actual']])
  for (let r=1;r<=range.e.r;r++) {
    const cells=['Date','Plan','Actual'].map(h=>s[XLSX.utils.encode_cell({r,c:headers.indexOf(h)})] as XLSX.CellObject | undefined)
    if (!cells.some(c=>c?.f || (c?.v!=null && text(c.v)!==''))) continue
    out[XLSX.utils.encode_cell({r,c:0})]={t:'s',v:dates[0]}
    out[XLSX.utils.encode_cell({r,c:1})]={t:'s',v:dates[1]}
    cells.forEach((c,i)=>{
      if (!c) return
      const copy={...c}
      // Never infer units from magnitude or formatting. Preserve empty strings,
      // zero, missing caches and errors; the existing field reader isolates them.
      if(i>0 && copy.v!=null && copy.v!=='') {
        if(typeof copy.v==='number' && Number.isFinite(copy.v)) copy.v*=100
        else if(copy.t!=='e') {copy.t='e';copy.v=15}
      }
      out[XLSX.utils.encode_cell({r,c:i+2})]=copy
    })
  }
  out['!ref']=`A1:E${range.e.r+1}`
  w.Sheets.progress=out
  return true
}
