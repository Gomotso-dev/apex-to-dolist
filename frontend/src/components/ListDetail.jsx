import BottomNav from './BottomNav';
import TaskItem from './TaskItem';
import logo from '../assets/logo.jpeg';

export default function ListDetail({ tasks, view, navigate, logout, feedback }) {
  const {
    items, activeList, newItem, setNewItem, newPriority, setNewPriority,
    newDueDate, setNewDueDate, filter, setFilter, search, setSearch, addItem,
  } = tasks;

  const completedCount = items.filter((item) => item.is_done).length;
  const openCount = items.length - completedCount;

  const progress = items.length
    ? Math.round((completedCount / items.length) * 100)
    : 0;

  const filteredItems = items.filter((item) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'done' && item.is_done) ||
      (filter === 'open' && !item.is_done);

    const matchesSearch = item.title
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    return matchesFilter && matchesSearch;
  });
  return (
    <div className="app">
      <header>
        <img src={logo} className="logo-small" alt="Apex" />
        <button onClick={() => navigate('lists')}>My Lists</button>
        <button onClick={logout}>Logout</button>
      </header>

      <main>
        <h1>{activeList?.title ?? 'Your tasks'}</h1>

        <p>
          {openCount} open • {completedCount} of {items.length} completed
        </p>

        <div
          className="bar"
          role="progressbar"
          aria-label="Task completion"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="filters" aria-label="Filter tasks">
          {['all', 'open', 'done'].map((filterName) => (
            <button
              key={filterName}
              type="button"
              className={filter === filterName ? 'active' : ''}
              aria-pressed={filter === filterName}
              onClick={() => setFilter(filterName)}
            >
              {filterName === 'all'
                ? 'All'
                : filterName === 'open'
                  ? 'Open'
                  : 'Done'}
            </button>
          ))}
        </div>

        <input
          className="search"
          type="search"
          aria-label="Search tasks"
          placeholder="🔍 Search tasks..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <form className="add-row" onSubmit={addItem}>
          <input
            aria-label="New task"
            placeholder="Add new task..."
            value={newItem}
            maxLength={200}
            onChange={(event) => setNewItem(event.target.value)}
          />

          <select
            aria-label="Task priority"
            value={newPriority}
            onChange={(event) => setNewPriority(event.target.value)}
          >
            <option value="low">🟢 Low</option>
            <option value="medium">🟡 Medium</option>
            <option value="high">🔴 High</option>
          </select>

          <input
            type="date"
            aria-label="Task due date"
            value={newDueDate}
            onChange={(event) => setNewDueDate(event.target.value)}
          />

          <button type="submit">Add</button>
        </form>

        {feedback}

        {filteredItems.map((item) => (
          <TaskItem key={item.id} item={item} {...tasks} />
        ))}

        {filteredItems.length === 0 && (
          <p className="empty">
            {items.length === 0
              ? 'No tasks yet. Add your first task above.'
              : 'No tasks match this filter or search.'}
          </p>
        )}
      </main>

      <BottomNav view={view} setView={navigate} />
    </div>
  );
}
