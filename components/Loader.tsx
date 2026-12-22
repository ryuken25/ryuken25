// Shown from the first paint until the island is ready. Everything here moves
// with transform or opacity only, so it stays smooth while the scene is being
// built on the main thread.
export default function Loader() {
  return (
    <div className="loader" aria-hidden="true">
      <div className="lo-mark">
        <svg viewBox="0 14 100 72">
          <path className="lo-line" d="M12 26C20 26 22 78 31 78C40 78 43 42 50 42C57 42 60 78 69 78C78 78 80 26 88 26" />
        </svg>
        <i className="lo-wipe" />
        <i className="lo-key" />
        <i className="lo-key lo-end" />
      </div>
    </div>
  );
}
