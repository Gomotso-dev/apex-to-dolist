import { useState } from 'react';
import useLists from '../hooks/useLists';
import useItems from '../hooks/useItems';
import HomeView from './HomeView';
import ListsView from './ListsView';
import ListDetail from './ListDetail';

// Mounted once per signed-in user, so all data resets on logout.
export default function Workspace({ userId, logout, feedback, setError, setNotice, clearFeedback }) {
  const [view, setView] = useState('home');
  const messages = { setError, setNotice, clearFeedback };
  const listState = useLists({ userId, view, ...messages });
  const tasks = useItems({ userId, loadLists: listState.loadLists, setView, ...messages });

  function navigate(nextView) {
    clearFeedback();
    setView(nextView);
  }

  const shared = { view, navigate, logout, feedback };

  if (view === 'home') return <HomeView lists={listState.lists} {...shared} />;

  if (view === 'lists') {
    return <ListsView {...listState} openList={tasks.openList} {...shared} />;
  }

  return <ListDetail tasks={tasks} {...shared} />;
}
