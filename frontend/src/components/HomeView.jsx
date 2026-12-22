import logo from '../assets/logo.jpeg';
import BottomNav from './BottomNav';

export default function HomeView({ lists, view, navigate, logout, feedback }) {
  return (
    <div className="app">
      <header>
        <img src={logo} className="logo-small" alt="Apex" />
        <button onClick={logout}>Logout</button>
      </header>

      <main>
        <div className="home-hero">
          <img src={logo} className="logo-img" alt="Apex" />
          <h1>Welcome back to Apex</h1>
          <p>
            You have {lists.length} {lists.length === 1 ? 'list' : 'lists'}.
          </p>
        </div>

        {feedback}

        <div className="big-nav">
          <button
            className="big-btn home-btn"
            onClick={() => navigate('home')}
          >
            <span className="big-icon">🏠</span>
            <span>
              <span className="big-title">Home</span>
              <span className="big-sub">Your dashboard</span>
            </span>
          </button>

          <button
            className="big-btn list-btn"
            onClick={() => navigate('lists')}
          >
            <span className="big-icon">📋</span>
            <span>
              <span className="big-title">My Lists</span>
              <span className="big-sub">
                {lists.length} lists • Tap to open
              </span>
            </span>
          </button>
        </div>
      </main>

      <BottomNav view={view} setView={navigate} />
    </div>
  );
}
