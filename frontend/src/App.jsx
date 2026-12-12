
import { useCallback, useEffect, useRef, useState } from 'react';
import logo from './assets/logo.jpeg';
import { supabase } from './supabaseClient';
import './App.css';

const LIST_COLUMNS = 'id, title, created_at, items(is_done)';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const errStyle = { color: '#e5484d', margin: '8px 0' };
const okStyle = { color: '#2a9d5c', margin: '8px 0' };

function formatDate(date) {
  if (!date) return '';
  return new Date(`${date}T00:00:00`).toLocaleDateString();
}

function getAuthError(message = '') {
  const normalized = message.toLowerCase();

  if (
    normalized.includes('invalid login credentials') ||
    normalized.includes('invalid credentials')
  ) {
    return 'Incorrect email or password. Please try again.';
  }

  if (normalized.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }

  if (normalized.includes('password')) {
    return message;
  }

  return message || 'Something went wrong. Please try again.';
}

export default function App() {
  // Authentication
  const [session, setSession] = useState(null);
  const [booting, setBooting] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  // Feedback
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Lists and tasks
  const [lists, setLists] = useState([]);
  const [items, setItems] = useState([]);
  const [newList, setNewList] = useState('');
  const [newItem, setNewItem] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDueDate, setNewDueDate] = useState('');

  // Navigation and task controls
  const [view, setView] = useState('home');
  const [activeList, setActiveList] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const openRequest = useRef(0);
  const userId = session?.user?.id;

  const clearFeedback = () => {
    setError('');
    setNotice('');
  };

  // Restore the Supabase session after refresh and listen for auth changes.
  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      const { data, error: sessionError } = await supabase.auth.getSession();

      if (!mounted) return;

      if (sessionError) setError(sessionError.message);
      setSession(data?.session ?? null);
      setBooting(false);
    }

    restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);

      if (!nextSession) {
        setLists([]);
        setItems([]);
        setActiveList(null);
        setView('home');
        setEditingId(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load only this signed-in user's lists.
  const loadLists = useCallback(async () => {
    if (!userId) {
      setLists([]);
      return;
    }

    const { data, error: queryError } = await supabase
      .from('lists')
      .select(LIST_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(queryError.message);
      return;
    }

    setLists(
      (data ?? []).map((list) => ({
        ...list,
        items: list.items ?? [],
      }))
    );
  }, [userId]);

  useEffect(() => {
    if (userId && view !== 'detail') {
      loadLists();
    }
  }, [userId, view, loadLists]);

  // ---------- AUTHENTICATION ----------

  async function handleAuth(event) {
    event?.preventDefault();
    clearFeedback();

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (authMode === 'register' && password.length < 6) {
      setError('Your password must contain at least 6 characters.');
      return;
    }

    setBusy(true);

    try {
      if (authMode === 'login') {
        const { error: loginError } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });

        if (loginError) {
          setError(getAuthError(loginError.message));
        } else {
          setPassword('');
          setNotice('You are signed in.');
        }
      } else {
        const { data, error: signUpError } =
          await supabase.auth.signUp({
            email: cleanEmail,
            password,
          });

        if (signUpError) {
          setError(getAuthError(signUpError.message));
        } else if (data?.session) {
          setPassword('');
          setNotice('Your account has been created and you are signed in.');
        } else {
          setPassword('');
          setNotice(
            'Account request received. Check your email for a confirmation link, then sign in.'
          );
        }
      }
    } catch {
      setError('Unable to complete that request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    clearFeedback();

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
    } else {
      setPassword('');
      setEmail('');
      setNotice('You have been signed out.');
    }
  }

  // ---------- LISTS ----------

  async function createList(event) {
    event?.preventDefault();

    if (!userId) {
      return setError('Please sign in to create a list.');
    }

    const title = newList.trim();

    if (!title) {
      return setError('Enter a name for your list.');
    }

    clearFeedback();

    const { data, error: insertError } = await supabase
      .from('lists')
      .insert({ title, user_id: userId })
      .select(LIST_COLUMNS)
      .single();

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setLists((current) => [
      { ...data, items: data.items ?? [] },
      ...current,
    ]);

    setNewList('');
    setNotice('List created.');
  }

  async function renameList(list) {
    const enteredTitle = window.prompt('Rename list:', list.title);

    if (enteredTitle === null) return;

    const title = enteredTitle.trim();

    if (!title) {
      setError('A list name cannot be empty.');
      return;
    }

    clearFeedback();

    const { error: updateError } = await supabase
      .from('lists')
      .update({ title })
      .eq('id', list.id)
      .eq('user_id', userId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setLists((current) =>
      current.map((entry) =>
        entry.id === list.id ? { ...entry, title } : entry
      )
    );

    if (activeList?.id === list.id) {
      setActiveList((current) => ({ ...current, title }));
    }

    setNotice('List renamed.');
  }

  async function deleteList(list) {
    const confirmed = window.confirm(
      `Delete "${list.title}" and all its tasks? This cannot be undone.`
    );

    if (!confirmed) return;

    clearFeedback();

    const { error: deleteError } = await supabase
      .from('lists')
      .delete()
      .eq('id', list.id)
      .eq('user_id', userId);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setLists((current) =>
      current.filter((entry) => entry.id !== list.id)
    );

    if (activeList?.id === list.id) {
      setActiveList(null);
      setItems([]);
      setView('lists');
    }

    setNotice('List deleted.');
  }

  // ---------- TASKS / ITEMS ----------

  async function openList(list) {
    if (!userId) return;

    clearFeedback();
    setActiveList(list);
    setView('detail');
    setFilter('all');
    setSearch('');
    setItems([]);
    setEditingId(null);

    const requestId = ++openRequest.current;

    const { data, error: queryError } = await supabase
      .from('items')
      .select('*')
      .eq('list_id', list.id)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (requestId !== openRequest.current) return;

    if (queryError) {
      setError(queryError.message);
      return;
    }

    setItems(data ?? []);
  }

  async function addItem(event) {
    event?.preventDefault();

    if (!userId || !activeList) {
      setError('Open one of your lists before adding a task.');
      return;
    }

    const title = newItem.trim();

    if (!title) {
      setError('Enter a task description.');
      return;
    }

    clearFeedback();

    const newRecord = {
      list_id: activeList.id,
      user_id: userId,
      title,
      is_done: false,
      priority: newPriority,
      due_date: newDueDate || null,
    };

    const { data, error: insertError } = await supabase
      .from('items')
      .insert(newRecord)
      .select()
      .single();

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setItems((current) => [data, ...current]);
    setNewItem('');
    setNewDueDate('');
    setNotice('Task added.');

    await loadLists();
  }

  async function toggleItem(item) {
    clearFeedback();

    const nextDoneState = !item.is_done;

    const { error: updateError } = await supabase
      .from('items')
      .update({ is_done: nextDoneState })
      .eq('id', item.id)
      .eq('user_id', userId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setItems((current) =>
      current.map((entry) =>
        entry.id === item.id
          ? { ...entry, is_done: nextDoneState }
          : entry
      )
    );

    await loadLists();
  }

  async function saveEdit(item) {
    const title = editingTitle.trim();

    if (!title) {
      setError('A task cannot be empty.');
      return;
    }

    clearFeedback();

    const { error: updateError } = await supabase
      .from('items')
      .update({ title })
      .eq('id', item.id)
      .eq('user_id', userId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setItems((current) =>
      current.map((entry) =>
        entry.id === item.id ? { ...entry, title } : entry
      )
    );

    setEditingId(null);
    setEditingTitle('');
    setNotice('Task updated.');
  }

  async function deleteItem(itemId) {
    const { error: deleteError } = await supabase
      .from('items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', userId);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setItems((current) =>
      current.filter((entry) => entry.id !== itemId)
    );

    setNotice('Task deleted.');

    await loadLists();
  }

  function navigate(nextView) {
    clearFeedback();
    setView(nextView);
  }

  // ---------- DERIVED DISPLAY DATA ----------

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

  const feedback = (
    <>
      {error && <p role="alert" style={errStyle}>{error}</p>}
      {notice && <p role="status" style={okStyle}>{notice}</p>}
    </>
  );

  // ---------- LOADING / SIGNED-OUT SCREENS ----------

  if (booting) {
    return (
      <div className="login-wrap">
        <div className="card">
          <p>Loading Apex…</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-wrap">
        <form className="card" onSubmit={handleAuth} noValidate>
          <img src={logo} className="logo-img" alt="Apex logo" />

          <h2>
            {authMode === 'login'
              ? 'Welcome to Apex'
              : 'Create your Apex account'}
          </h2>

          <p>
            {authMode === 'login'
              ? 'Sign in to access your lists.'
              : 'Create an account to start organising your tasks.'}
          </p>

          <label htmlFor="auth-email">Email address</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={
              authMode === 'login'
                ? 'current-password'
                : 'new-password'
            }
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={authMode === 'register' ? 6 : undefined}
            required
          />

          {feedback}

          <button
            type="submit"
            className="btn-primary"
            disabled={busy}
          >
            {busy
              ? 'Please wait…'
              : authMode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>

          <button
            type="button"
            className="btn-create"
            disabled={busy}
            onClick={() => {
              clearFeedback();
              setAuthMode((current) =>
                current === 'login' ? 'register' : 'login'
              );
            }}
          >
            {authMode === 'login'
              ? 'New here? Create an account'
              : 'Already registered? Sign in'}
          </button>

          <p className="hint">
            {authMode === 'login'
              ? 'Use your registered email and password.'
              : 'Use a valid email address and a password of at least 6 characters.'}
          </p>

          <small>© 2026 Apex • Your lists, your rules</small>
        </form>
      </div>
    );
  }

  // ---------- HOME ----------

  if (view === 'home') {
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

  // ---------- LISTS ----------

  if (view === 'lists') {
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

  // ---------- LIST DETAIL / TASKS ----------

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
          <div key={item.id} className="item">
            <input
              type="checkbox"
              checked={Boolean(item.is_done)}
              onChange={() => toggleItem(item)}
              aria-label={`${
                item.is_done ? 'Mark as open' : 'Mark as done'
              }: ${item.title}`}
            />

            {editingId === item.id ? (
              <span className="edit-row">
                <input
                  value={editingTitle}
                  maxLength={200}
                  aria-label="Edit task text"
                  onChange={(event) =>
                    setEditingTitle(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') saveEdit(item);
                    if (event.key === 'Escape') setEditingId(null);
                  }}
                  autoFocus
                />

                <button
                  type="button"
                  onClick={() => saveEdit(item)}
                  aria-label="Save task"
                >
                  ✅
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setEditingTitle('');
                  }}
                  aria-label="Cancel editing"
                >
                  ❌
                </button>
              </span>
            ) : (
              <button
                type="button"
                className={`task-title ${item.is_done ? 'done' : ''}`}
                onClick={() => {
                  setEditingId(item.id);
                  setEditingTitle(item.title);
                }}
                aria-label={`Edit task: ${item.title}`}
              >
                <span>{item.title}</span>

                <small className={`prio ${item.priority ?? 'medium'}`}>
                  {item.priority ?? 'medium'}
                  {item.due_date
                    ? ` • ${formatDate(item.due_date)}`
                    : ''}
                </small>
              </button>
            )}

            <button
              type="button"
              className="del"
              aria-label={`Delete task: ${item.title}`}
              onClick={() => deleteItem(item.id)}
            >
              🗑️
            </button>
          </div>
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

function BottomNav({ view, setView }) {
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
