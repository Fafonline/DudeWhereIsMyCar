import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthPage } from '../../pages/AuthPage';

function renderWithRouter(url: string = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/" element={<AuthPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AuthPage', () => {
  it('renders "Sign in with Google" button', () => {
    renderWithRouter('/');
    expect(screen.getByRole('link', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows no error when no error param is present', () => {
    renderWithRouter('/');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('displays an error message when ?error=oauth_failed is present', () => {
    renderWithRouter('/?error=oauth_failed');
    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert.textContent).toMatch(/sign-in with google failed/i);
  });

  it('displays an error message for missing_user_info error', () => {
    renderWithRouter('/?error=missing_user_info');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toMatch(/google account information/i);
  });

  it('displays a generic error message for unknown error codes', () => {
    renderWithRouter('/?error=some_unknown_error');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toMatch(/error occurred/i);
  });

  it('does not show error on cancellation (no error param)', () => {
    renderWithRouter('/');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('Sign in button navigates to /auth/google', () => {
    renderWithRouter('/');
    const link = screen.getByRole('link', { name: /sign in with google/i });
    expect(link).toHaveAttribute('href', '/auth/google');
  });
});
