"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

type Field = { id: string; label: string; valid: boolean; total: string; positive: number; zero: number; milestones: number; errors: string[] };
type Preview = { activities: number; wbs: number; days: number; estimatedCells: number; fields: Field[] };
const inputClass = "mt-1 w-full rounded-lg border border-border bg-background p-3";
export default function StudioClient() {
  const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState<Preview|null>(null);
  const [basis,setBasis]=useState("equal"),[initialization,setInitialization]=useState("xml_field"),[field,setField]=useState("");
  const [cutoff,setCutoff]=useState("5"),[distribution,setDistribution]=useState("auto");
  const [pending,setPending]=useState(""),[error,setError]=useState(""),[download,setDownload]=useState("");
  const url=useRef(""), controller=useRef<AbortController|null>(null);
  const clearDownload=()=>{if(url.current)URL.revokeObjectURL(url.current);url.current="";setDownload("");};
  useEffect(()=>()=>{controller.current?.abort();if(url.current)URL.revokeObjectURL(url.current);},[]);
  const selected=preview?.fields.find(f=>f.id===field);
  const needsField=basis==="amount"&&initialization==="xml_field";
  async function send(operation:"preview"|"create") {
    if(!file)return;
    setError("");clearDownload();setPending(operation);
    const abort=new AbortController();controller.current=abort;
    try {
      const response=await fetch(`/api/studio/${operation}`,{method:"POST",body:file,signal:abort.signal,headers:{
        "Content-Type":"application/xml","X-Studio-Options":JSON.stringify({basis,initialization:basis==="amount"?initialization:"xml_field",field:needsField?field:null,cutoff,distribution}),
      }});
      if(!response.ok){let message="Studio could not complete this request. Please retry.";try{const body=await response.json();message=body.error??message;}catch{}throw new Error(message);}
      if(operation==="preview") {
        const result=await response.json() as Preview;setPreview(result);setField(result.fields.find(f=>f.valid)?.id??"");
      } else {
        const blob=await response.blob();if(!blob.size)throw new Error("No workbook returned. Please retry.");
        url.current=URL.createObjectURL(blob);setDownload(url.current);
      }
    } catch(e) {if(!abort.signal.aborted)setError(e instanceof Error?e.message:"Request failed. Please retry.");}
    finally {if(!abort.signal.aborted)setPending("");}
  }
  return <main className="mx-auto max-w-5xl px-5 py-8 md:px-8" lang="en">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-muted-foreground">Closed Beta</p><h1 className="mt-1 text-3xl font-semibold">Progress Studio</h1><p className="mt-2 text-muted-foreground">Create a Progress Workbook from your P6 or Microsoft Project XML.</p></div>
      <button className="underline text-sm" disabled={!!pending} onClick={async()=>{try{await supabaseBrowser().auth.signOut();window.location.assign("/studio-access");}catch{setError("Could not sign out. Please retry.");}}}>Sign out of Studio</button></div>
    <p className="mt-6 rounded-lg border border-border p-4 text-sm">Upload → Configure → Create → Download. XML is processed temporarily on the server and removed after each request. Workbooks are not stored as projects. Keep your downloaded copy.</p>
    <div className="mt-6 grid gap-6 md:grid-cols-[1fr_18rem]">
      <section className="rounded-xl border border-border p-5 space-y-5" aria-label="Create workbook">
        <fieldset disabled={!!pending} className="space-y-5 disabled:opacity-60">
          <legend className="text-lg font-semibold">1. Upload XML</legend>
          <label className="block">P6 / MSP XML<input className={inputClass} type="file" accept=".xml,application/xml,text/xml" onChange={e=>{
            const next=e.target.files?.[0]??null;setPreview(null);setField("");clearDownload();setError("");
            if(next&&(!/\.xml$/i.test(next.name)||next.size>4_000_000||!next.size)){setFile(null);setError("Choose a non-empty .xml file up to 4 MB. Use Desktop for larger exports.");return;}setFile(next);
          }}/></label>
          <button className="rounded-lg border border-border px-4 py-2" disabled={!file} onClick={()=>send("preview")}>Inspect XML</button>
        </fieldset>
        {preview&&<><p className="text-sm" role="status">{preview.activities} activities · {preview.wbs} WBS · {preview.days} days</p>
          <fieldset disabled={!!pending} className="space-y-4" onChange={clearDownload}>
            <legend className="text-lg font-semibold mb-3">2. Configure</legend>
            <label className="block">Progress weighting<select className={inputClass} value={basis} onChange={e=>setBasis(e.target.value)}><option value="equal">Equal activity weights</option><option value="duration">Planned duration</option><option value="amount">Amount</option></select></label>
            {basis==="amount"&&<><label className="block">Amount source<select aria-label="Amount source" className={inputClass} value={initialization} onChange={e=>setInitialization(e.target.value)}><option value="xml_field">Selected XML numeric field</option><option value="manual_placeholder">Enter Amount later in Excel</option></select></label>
              {needsField?<><label className="block">XML Amount field<select className={inputClass} value={field} onChange={e=>setField(e.target.value)}><option value="">Select a field</option>{preview.fields.map(f=><option key={f.id} value={f.id}>{f.label}{f.valid?"":" — needs correction"}</option>)}</select></label>
                {!preview.fields.length&&<p>No supported numeric fields found. Choose another weighting or enter Amount later.</p>}
                {selected&&<div className="text-sm"><p>Ordinary activity total: {selected.total} · Positive: {selected.positive} · Zero: {selected.zero}</p>{selected.errors.map((e,i)=><p key={i} className="mt-1" role="alert">{e}</p>)}</div>}</>:<p className="text-sm text-muted-foreground">Starts ordinary activities at Amount 1 and milestones at 0. These are progress weights, not contract money. Edit Amount and rebuild in Desktop later.</p>}</>}
            <div className="grid gap-4 sm:grid-cols-2"><label>Weekly cutoff<select className={inputClass} value={cutoff} onChange={e=>setCutoff(e.target.value)}>{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((d,i)=><option key={d} value={String(i+1)}>{d}</option>)}</select></label>
              <label>Plan distribution<select className={inputClass} value={distribution} onChange={e=>setDistribution(e.target.value)}>{["auto","flat","front","back","bell"].map(d=><option key={d} value={d}>{({auto:"Automatic",flat:"Flat",front:"Front-loaded",back:"Back-loaded",bell:"Bell curve"})[d]}</option>)}</select></label></div>
            <p className="text-sm text-muted-foreground">Milestones have zero Progress Weight. Create produces Progress only.</p>
            <button className="rounded-lg bg-foreground text-background px-5 py-3 disabled:opacity-50" disabled={needsField&&!selected?.valid} onClick={()=>send("create")}>3. Create Workbook</button>
          </fieldset></>}
        {pending&&<p role="status" aria-live="polite">{pending==="preview"?"Inspecting XML…":"Creating workbook… Larger schedules may take several minutes. Keep this page open."}</p>}
        {error&&<p role="alert" className="rounded-lg border border-red-500 p-3">{error}</p>}
        {download&&<div role="status" className="space-y-3 rounded-lg border border-border p-4"><p>Workbook ready. Download it before leaving this page.</p><a className="inline-block rounded-lg bg-foreground px-5 py-3 text-background" href={download} download="Progress_Workbook.xlsx">4. Download Progress Workbook</a><p className="text-sm">Then upload it to <Link href="/report" target="_blank" className="underline">Progress Viewer ↗</Link>. No Excel recalculation is needed for a newly created workbook.</p></div>}
      </section>
      <aside className="space-y-4 text-sm"><h2 className="font-semibold">Supported Closed Beta capacity</h2><ul className="list-disc pl-5 space-y-2"><li>XML and download: up to 4 MB each</li><li>Up to 250 activities, including milestones</li><li>Up to 250 WBS and 1,096 planned days</li><li>Up to 110,000 Main cells; combined dimensions also apply</li><li>One conversion at a time per service instance; busy requests can be retried</li></ul><p className="text-muted-foreground">These are bounded Beta limits, not permanent product restrictions. Complex files may reach the runtime limit sooner. Use Progress Studio Desktop when a file exceeds supported capacity.</p><Link href="/report" className="inline-block underline">Progress Viewer</Link></aside>
    </div>
  </main>;
}
