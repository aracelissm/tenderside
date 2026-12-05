import { redirect } from "next/navigation";

/** Retired: finishing now goes loader -> /manual. Kept so old links still land somewhere. */
export default function DonePage() {
  redirect("/manual");
}
