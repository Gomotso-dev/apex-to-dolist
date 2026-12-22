import { useRef, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function useItems({ userId, loadLists, setView, setError, setNotice, clearFeedback }) {
  const [items, setItems] = useState([]);
  const [activeList, setActiveList] = useState(null);
  const [newItem, setNewItem] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const openRequest = useRef(0);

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
    if (!window.confirm('Delete this task? This cannot be undone.')) return;

    clearFeedback();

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

  return {
    items, activeList, newItem, setNewItem, newPriority, setNewPriority,
    newDueDate, setNewDueDate, filter, setFilter, search, setSearch,
    editingId, setEditingId, editingTitle, setEditingTitle,
    openList, addItem, toggleItem, saveEdit, deleteItem,
  };
}
