export const LIST_COLUMNS = 'id, title, created_at, items(is_done)';
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const errStyle = { color: '#e5484d', margin: '8px 0' };
export const okStyle = { color: '#2a9d5c', margin: '8px 0' };

export function formatDate(date) {
  if (!date) return '';
  return new Date(`${date}T00:00:00`).toLocaleDateString();
}

export function getAuthError(message = '') {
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
