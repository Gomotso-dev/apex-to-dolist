import BottomNav from './BottomNav';
import logo from '../assets/logo.jpeg';

export default function ListsView({ lists, newList, setNewList, createList, renameList, deleteList, openList, view, navigate, logout, feedback }) {
  return (
    <div className="app">
      <header>
        <img src={logo} className="logo-small" alt="Apex" />
        <button onClick={logout}>Logout</button>
      </header>

      <main>
        <h1>My Lists</h1>

        <form className="add-row" onSubmit={createList}>
          <input
            aria-label="New list name"
            placeholder="+ New list title"
            value={newList}
            maxLength={100}
            onChange={(event) => setNewList(event.target.value)}
          />
          <button type="submit">Create</button>
        </form>

        {feedback}

        {lists.length === 0 && (
          <p className="empty">
            No lists yet. Create your first list above.
          </p>
        )}

        {lists.map((list) => {
          const openTasks = (list.items ?? []).filter(
            (item) => !item.is_done
          ).length;

          return (
            <div key={list.id} className="list-card">
              <button
                type="button"
                className="list-open"
                onClick={() => openList(list)}
                aria-label={`Open ${list.title}`}
              >
                <span>📋 {list.title}</span>
                <small>({openTasks} open)</small>
              </button>

              <button
                type="button"
                className="del"
                aria-label={`Rename ${list.title}`}
                onClick={() => renameList(list)}
              >
                ✏️
              </button>

              <button
                type="button"
                className="del"
                aria-label={`Delete ${list.title}`}
                onClick={() => deleteList(list)}
              >
                🗑️
              </button>
            </div>
          );
        })}
      </main>

      <BottomNav view={view} setView={navigate} />
    </div>
  );
}
