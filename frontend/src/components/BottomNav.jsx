export default function BottomNav({ view, setView }) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        type="button"
        className={view === 'home' ? 'active' : ''}
        aria-current={view === 'home' ? 'page' : undefined}
        onClick={() => setView('home')}
      >
        🏠<span>Home</span>
      </button>

      <button
        type="button"
        className={view === 'lists' ? 'active' : ''}
        aria-label="Lists"
        aria-current={view === 'lists' ? 'page' : undefined}
        onClick={() => setView('lists')}
      >
        📋<span>Lists</span>
      </button>
    </nav>
  );
}
