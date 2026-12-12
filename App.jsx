import { useState, useEffect, useRef } from 'react';
import logo from './assets/logo.jpeg';
import { supabase } from './supabaseClient';
import './App.css';

const LIST_COLUMNS = 'id, title, created_at, items(is_done)';
const errStyle = { color: '#e5484d', margin: '8px 0' };
const okStyle = { color: '#2a9d5c', margin: '8px 0' };

// 'YYYY-MM-DD' parsed as local time (avoids the off-by-one-day UTC bug)
const fmtDate = d => new Date(d + 'T00:00:00').toLocaleDateString();

export default function App() {
  const [session, setSession] = useState(null);
  const [booting, setBooting] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [lists, setLists] = useState([]);
  const [items, setItems] = useState([]);
  const [newList, setNewList] = useState('');
  const [newItem, setNewItem] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState('home');
  const [activeList, setActiveList] = useState(null);
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const openReq = useRef(0);

  const userId = session?.user?.id;

  // Session: restore on refresh, and react to login/logout/expiry
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setBooting(false); });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) { setLists([]); setItems([]); setActiveList(null); setView('home'); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Refresh list counts whenever we are on home/lists
  useEffect(() => {
    if (userId && view !== 'detail') loadLists();
  }, [userId, view]);

  async function loadLists() {
    const { data, error } = await supabase.from('lists').select(LIST_COLUMNS).order('created_at', { ascending: false });
    if (error) return setError(error.message);
    setLists(data);
  }

  // ---------- AUTH ----------
  async function auth(mode) {
    setError(''); setNotice('');
    const mail = email.trim().toLowerCase();
    if (!mail || !password) return setError('Enter your email and password.');
    if (!mail.includes('@')) return setError('Enter a valid email address.');
    if (mode === 'register' && password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error) setError(/invalid login/i.test(error.message) ? 'Wrong email or password.' : error.message);
      } else {
        const { data, error } = await supabase.auth.signUp({ email: mail, password });
        const exists = 'An account with this email already exists. Sign in instead.';
        if (error) setError(/already registered/i.test(error.message) ? exists : error.message);
        else if (data.user && data.user.identities?.length === 0) setError(exists);
        else if (!data.session) setNotice('Check your email to confirm your account, then sign in.');
      }
    } finally { setBusy(false); }
  }

  async function logout() { await supabase.auth.signOut(); }

  // ---------- LISTS ----------
  async function createList() {
    const title = newList.trim();
    if (!title) return setError('Enter a name for the list.');
    setError('');
    const { data, error } = await supabase.from('lists').insert({ title }).select(LIST_COLUMNS).single();
    if (error) return setError(error.message);
    setLists([data, ...lists]); setNewList('');
  }

  async function renameList(l) {
    const title = window.prompt('Rename list', l.title)?.trim();
    if (!title) return;
    setError('');
    const { error } = await supabase.from('lists').update({ title }).eq('id', l.id);
    if (error) return setError(error.message);
    setLists(lists.map(x => (x.id === l.id ? { ...x, title } : x)));
  }

  async function deleteList(l) {
    if (!window.confirm(`Delete "${l.title}" and all its tasks? This cannot be undone.`)) return;
    setError('');
    const { error } = await supabase.from('lists').delete().eq('id', l.id);
    if (error) return setError(error.message);
    setLists(lists.filter(x => x.id !== l.id));
  }

  // ---------- ITEMS ----------
  async function openList(l) {
    setActiveList(l); setView('detail'); setFilter('all'); setSearch(''); setItems([]); setError('');
    const req = ++openReq.current;
    const { data, error } = await supabase.from('items').select('*').eq('list_id', l.id).order('created_at', { ascending: false });
    if (req !== openReq.current) return; // a newer open request superseded this one
    if (error) return setError(error.message);
    setItems(data);
  }

  async function addItem() {
    const title = newItem.trim();
    if (!title) return setError('Enter a task.');
    setError('');
    const { data, error } = await supabase.from('items')
      .insert({ list_id: activeList.id, title, priority: newPriority, due_date: newDueDate || null })
      .select().single();
    if (error) return setError(error.message);
    setItems([data, ...items]); setNewItem(''); setNewDueDate('');
  }

  async function toggleItem(item) {
    const is_done = !item.is_done;
    const { error } = await supabase.from('items').update({ is_done }).eq('id', item.id);
    if (error) return setError(error.message);
    setItems(items.map(i => (i.id === item.id ? { ...i, is_done } : i)));
  }

  async function saveEdit(item) {
    const title = editingTitle.trim();
    if (!title) return setError('A task cannot be empty.');
    setError('');
    const { error } = await supabase.from('items').update({ title }).eq('id', item.id);
    if (error) return setError(error.message);
    setItems(items.map(i => (i.id === item.id ? { ...i, title } : i)));
    setEditingId(null);
  }

  async function deleteItem(id) {
    const { error } = await supabase.from('items').delete().eq('id', id);
    if (error) return setError(error.message);
    setItems(items.filter(i => i.id !== id));
  }

  function go(next) { setError(''); setView(next); }

  const errorBar = error && <p role="alert" style={errStyle}>{error}</p>;

  // ---------- SCREENS ----------
  if (booting) return <div className="login-wrap"><p>Loading…</p></div>;

  if (!session) return (
    <div className="login-wrap">
      <form className="card" onSubmit={e => { e.preventDefault(); auth('login'); }}>
        <img src={logo} className="logo-img" alt="Apex Logo" />
        <h2>Welcome to Apex</h2>
        <p>Sign in to continue</p>
        <input type="email" autoComplete="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
        {error && <p role="alert" style={errStyle}>{error}</p>}
        {notice && <p role="status" style={okStyle}>{notice}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>Sign In</button>
        <button type="button" className="btn-create" disabled={busy} onClick={() => auth('register')}>Create Account</button>
        <p className="hint">New here? Enter an email and password, then tap <b>Create Account</b>.</p>
        <small>© 2026 Apex • Your lists, your rules</small>
      </form>
    </div>
  );

  if (view === 'home') return (
    <div className="app">
      <header><img src={logo} className="logo-small" alt="Apex" /><button onClick={logout}>Logout</button></header>
      <main>
        <div className="home-hero"><img src={logo} className="logo-img" alt="Apex" /><h1>Welcome back to Apex</h1><p>You have {lists.length} {lists.length === 1 ? 'list' : 'lists'}.</p></div>
        {errorBar}
        <div className="big-nav">
          <button className="big-btn home-btn" onClick={() => go('home')}><span className="big-icon">🏠</span><span><span className="big-title">Home</span><span className="big-sub">Your dashboard</span></span></button>
          <button className="big-btn list-btn" onClick={() => go('lists')}><span className="big-icon">📋</span><span><span className="big-title">My Lists</span><span className="big-sub">{lists.length} lists • Tap to open</span></span></button>
        </div>
      </main>
      <BottomNav view={view} setView={go} />
    </div>
  );

  if (view === 'lists') return (
    <div className="app">
      <header><img src={logo} className="logo-small" alt="Apex" /><button onClick={logout}>Logout</button></header>
      <main>
        <h1>My Lists</h1>
        <div className="add-row">
          <input placeholder="+ New list title" value={newList} maxLength={100} onChange={e => setNewList(e.target.value)} onKeyDown={e => e.key === 'Enter' && createList()} />
          <button onClick={createList}>Create</button>
        </div>
        {errorBar}
        {lists.length === 0 && <p className="empty">No lists yet. Create one above.</p>}
        {lists.map(l => {
          const open = l.items.filter(i => !i.is_done).length;
          return (
            <div key={l.id} className="list-card" onClick={() => openList(l)}>
              <span>📋 {l.title} <small>({open} open)</small></span>
              <button className="del" aria-label={`Rename ${l.title}`} onClick={e => { e.stopPropagation(); renameList(l); }}>✏️</button>
              <button className="del" aria-label={`Delete ${l.title}`} onClick={e => { e.stopPropagation(); deleteList(l); }}>🗑️</button>
            </div>
          );
        })}
      </main>
      <BottomNav view={view} setView={go} />
    </div>
  );

  const done = items.filter(i => i.is_done).length;
  const progress = items.length ? Math.round((done / items.length) * 100) : 0;
  const filtered = items.filter(i => (filter === 'all' ? true : filter === 'done' ? i.is_done : !i.is_done) && i.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app">
      <header><img src={logo} className="logo-small" alt="Apex" /><button onClick={() => go('lists')}>My Lists</button></header>
      <main>
        <h1>{activeList?.title}</h1>
        <p>{items.length - done} open • {done} of {items.length} completed</p>
        <div className="bar"><div style={{ width: `${progress}%` }} /></div>
        <div className="filters">{['all', 'open', 'done'].map(f => <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>

        <input className="search" placeholder="🔍 Search tasks..." value={search} onChange={e => setSearch(e.target.value)} />

        <div className="add-row"><input placeholder="Add new task..." value={newItem} maxLength={200} onChange={e => setNewItem(e.target.value)} onKeyDown={e => e.key === 'Enter' && addItem()} /></div>
        <div className="add-row">
          <select value={newPriority} onChange={e => setNewPriority(e.target.value)}>
            <option value="low">🟢 Low</option>
            <option value="medium">🟡 Medium</option>
            <option value="high">🔴 High</option>
          </select>
          <input type="date" value={newDueDate} onChange={e => setNewDueDate(e.target.value)} />
          <button onClick={addItem}>Add</button>
        </div>
        {errorBar}

        {filtered.map(item => (
          <div key={item.id} className="item">
            <input type="checkbox" checked={item.is_done} onChange={() => toggleItem(item)} aria-label={`Mark "${item.title}" as done`} />
            {editingId === item.id ? (
              <span className="edit-row">
                <input value={editingTitle} maxLength={200} onChange={e => setEditingTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveEdit(item)} autoFocus />
                <button onClick={() => saveEdit(item)}>✅</button>
                <button onClick={() => setEditingId(null)}>❌</button>
              </span>
            ) : (
              <span className={item.is_done ? 'done' : ''} onClick={() => { setEditingId(item.id); setEditingTitle(item.title); }}>
                {item.title}
                <small className={`prio ${item.priority}`}>{item.priority} {item.due_date ? '• ' + fmtDate(item.due_date) : ''}</small>
              </span>
            )}
            <button className="del" aria-label={`Delete "${item.title}"`} onClick={() => deleteItem(item.id)}>🗑️</button>
          </div>
        ))}
        {filtered.length === 0 && <p className="empty">Nothing here. Add a task above. Tap a task to edit it.</p>}
      </main>
      <BottomNav view={view} setView={go} />
    </div>
  );
}

function BottomNav({ view, setView }) {
  return (
    <nav className="bottom-nav">
      <button className={view === 'home' ? 'active' : ''} onClick={() => setView('home')}>🏠<span>Home</span></button>
      <button className={view === 'lists' ? 'active' : ''} onClick={() => setView('lists')}>📋<span>Lists</span></button>
    </nav>
  );
}
