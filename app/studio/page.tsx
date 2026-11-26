import { notFound, redirect } from "next/navigation";
import { studioAccess } from "@/lib/studio/access";
import StudioClient from "./StudioClient";
export default async function StudioPage() {
  const access = await studioAccess();
  if (access === 404) notFound();
  if (access === 401) redirect("/studio-access");
  if (access !== 200) return <main className="mx-auto max-w-3xl p-8"><h1 className="text-2xl font-semibold">Progress Studio · Closed Beta</h1><p className="mt-4">{access === 403 ? "This account has not been invited, or is inactive. Contact the project owner for access." : "Studio is temporarily unavailable."}</p><a href="/studio-access" className="underline">Use another account</a></main>;
  return <StudioClient/>;
}
