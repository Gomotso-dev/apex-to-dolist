import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import AuthScreen from './components/AuthScreen';
import Workspace from './components/Workspace';
import Feedback from './components/Feedback';
import './App.css';

export default function App() {
  const [session, setSession] = useState(null);
  const [booting, setBooting] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    clearFeedback();

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
    } else {
      setNotice('You have been signed out.');
    }
  }

  const feedback = <Feedback error={error} notice={notice} />;
  const messages = { feedback, setError, setNotice, clearFeedback };

  if (booting) {
    return (
      <div className="login-wrap">
        <div className="card">
          <p>Loading Apex…</p>
        </div>
      </div>
    );
  }

  if (!session) return <AuthScreen {...messages} />;

  return (
    <Workspace key={session.user.id} userId={session.user.id} logout={logout} {...messages} />
  );
}
