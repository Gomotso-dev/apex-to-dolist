import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { LIST_COLUMNS } from '../lib/helpers';

export default function useLists({ userId, view, setError, setNotice, clearFeedback }) {
  const [lists, setLists] = useState([]);
  const [newList, setNewList] = useState('');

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

    setNotice('List deleted.');
  }

  return { lists, newList, setNewList, loadLists, createList, renameList, deleteList };
}
