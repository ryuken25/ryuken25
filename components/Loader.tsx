// Shown from the first paint until the island is ready. The mark is drawn as
// far as loading has come (--load, set in Site), one keyframe to the other.
export default function Loader() {
  return (
    <div className="loader" aria-hidden="true">
      <svg viewBox="0 14 100 72">
        <path className="lo-line" pathLength={1} d="M12 26C20 26 22 78 31 78C40 78 43 42 50 42C57 42 60 78 69 78C78 78 80 26 88 26" />
        <path className="lo-key" d="M12 16L22 26L12 36L2 26Z" />
        <path className="lo-key lo-end" d="M88 16L98 26L88 36L78 26Z" />
      </svg>
    </div>
  );
}
