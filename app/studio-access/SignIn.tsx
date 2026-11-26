"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function SignIn() {
  const [error,setError]=useState(""), [pending,setPending]=useState(false);
  return <main className="mx-auto max-w-md px-6 py-12"><h1 className="text-2xl font-semibold">Progress Studio · Closed Beta</h1><p className="mt-3 text-muted-foreground">Invited accounts only. Public OKD workspaces remain available without Studio access.</p>
    <form className="mt-6 space-y-4" onSubmit={async e=>{
      e.preventDefault(); const data=new FormData(e.currentTarget);setPending(true);setError("");
      try { const client=supabaseBrowser();const {error}=await client.auth.signInWithPassword({email:String(data.get("email")),password:String(data.get("password"))});if(error)throw error;window.location.assign("/studio"); }
      catch {setError("Could not sign in. Check your credentials and try again.");setPending(false);}
    }}>
      <label className="block">Email<input className="mt-1 w-full rounded border p-3 bg-background" name="email" type="email" autoComplete="username" required/></label>
      <label className="block">Password<input className="mt-1 w-full rounded border p-3 bg-background" name="password" type="password" autoComplete="current-password" required/></label>
      <button className="rounded bg-foreground text-background px-5 py-3" disabled={pending}>{pending?"Signing in…":"Sign in"}</button>
      {error&&<p role="alert">{error}</p>}
    </form><a className="mt-6 block underline" href="/report">Open public Progress Viewer</a>
  </main>;
}
