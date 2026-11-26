import { notFound } from "next/navigation";
import { studioEnabled } from "@/lib/studio/access";
import SignIn from "./SignIn";
export default function StudioAccess() {
  if (!studioEnabled()) notFound();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return <main className="p-8">Studio sign-in is not configured.</main>;
  return <SignIn/>;
}
