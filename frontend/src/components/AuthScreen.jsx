import { useState } from 'react';
import logo from '../assets/logo.jpeg';
import { supabase } from '../supabaseClient';
import { EMAIL_PATTERN, getAuthError } from '../lib/helpers';

export default function AuthScreen({ feedback, setError, setNotice, clearFeedback }) {
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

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
