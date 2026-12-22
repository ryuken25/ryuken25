import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

const Lab = dynamic(() => import("./Lab"));

const open = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_LAB === "1";

export const metadata = open ? { title: "Logi sound lab", robots: { index: false } } : {};

export default function Page() {
  if (!open) notFound();
  return <Lab />;
}
