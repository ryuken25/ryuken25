import dynamic from "next/dynamic";
import { notFound } from "next/navigation";

// Development only. In a production build the whole lab is compiled away and the route answers "not found",
// unless it is built with NEXT_PUBLIC_LAB=1.
const Lab =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_LAB === "1" ? dynamic(() => import("./Lab"), { ssr: false }) : null;

export const metadata = { title: "Logi lab", robots: { index: false, follow: false } };

export default function Page() {
  if (!Lab) notFound();
  return <Lab />;
}
