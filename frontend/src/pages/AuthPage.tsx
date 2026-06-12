import React from 'react';
import { useSearchParams } from 'react-router-dom';

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    gap: '2rem',
    padding: '2rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  card: {
    background: '#fff',
    borderRadius: '1rem',
    padding: '2.5rem 3rem',
    boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1.5rem',
    maxWidth: '400px',
    width: '100%',
  },
  title: {
    fontSize: '1.8rem',
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: '1rem',
    color: '#666',
    textAlign: 'center',
  },
  googleButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1.5rem',
    border: '1px solid #ddd',
    borderRadius: '0.5rem',
    background: '#fff',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '500',
    color: '#333',
    textDecoration: 'none',
    transition: 'box-shadow 0.2s',
    width: '100%',
    justifyContent: 'center',
  },
  errorBox: {
    background: '#fee2e2',
    border: '1px solid #fca5a5',
    borderRadius: '0.5rem',
    padding: '0.75rem 1rem',
    color: '#dc2626',
    fontSize: '0.9rem',
    width: '100%',
    textAlign: 'center',
  },
};

const ERROR_MESSAGES: Record<string, string> = {
  oauth_failed: 'Sign-in with Google failed. Please try again.',
  missing_user_info: 'Could not retrieve your Google account information. Please try again.',
  missing_sub: 'Could not verify your Google identity. Please try again.',
  db_error: 'A server error occurred. Please try again later.',
};

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const errorCode = searchParams.get('error');
  const errorMessage = errorCode ? (ERROR_MESSAGES[errorCode] ?? 'An error occurred. Please try again.') : null;

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={{ fontSize: '3rem' }}>🚗</div>
        <h1 style={styles.title}>Dude, Where Is My Car?</h1>
        <p style={styles.subtitle}>Save your parking spot and find it later on a map.</p>

        {errorMessage && (
          <div style={styles.errorBox} role="alert">
            {errorMessage}
          </div>
        )}

        <a
          href="/auth/google"
          style={styles.googleButton}
          aria-label="Sign in with Google"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Sign in with Google
        </a>
      </div>
    </div>
  );
}
