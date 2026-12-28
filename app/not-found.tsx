import type { Metadata } from "next";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Not found, wyna.dev", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <main className="lost">
      {/* the opening screen belongs to the island; there is nothing to wait for here */}
      <style>{".loader{display:none!important}"}</style>
      <a href="/" className="brand" aria-label="wyna.dev, home">
        <Logo />
      </a>
      <h1>Nothing here</h1>
      <p>This page does not exist, or it has moved.</p>
      <p className="lead-links">
        <a className="solid" href="/">
          Go to the island
        </a>
      </p>
    </main>
  );
}
