import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import AuthPage from '../pages/AuthPage';
import { authApi } from '../api/applications';

vi.mock('../api/applications', async (orig) => {
  const mod = await orig();
  return { ...mod, authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn() } };
});

const renderPage = (mode) =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <AuthPage mode={mode} />
      </AuthProvider>
    </MemoryRouter>
  );

beforeEach(() => vi.clearAllMocks());

describe('AuthPage', () => {
  it('shows client-side validation errors without calling the API', async () => {
    renderPage('register');
    await userEvent.click(screen.getByRole('button', { name: /sign up/i }));

    expect(screen.getByText(/name must be at least 2/i)).toBeInTheDocument();
    expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('stores the token on successful login', async () => {
    authApi.login.mockResolvedValue({ user: { id: '1', name: 'Asha', email: 'a@b.co' }, token: 'jwt123' });
    renderPage('login');

    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.co');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password1');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(authApi.login).toHaveBeenCalledWith({ email: 'a@b.co', password: 'Password1' });
    expect(localStorage.getItem('jobtrackr_token')).toBe('jwt123');
  });

  it('shows the server error message on failed login', async () => {
    authApi.login.mockRejectedValue({ response: { data: { error: { message: 'Invalid email or password' } } } });
    renderPage('login');

    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.co');
    await userEvent.type(screen.getByLabelText(/password/i), 'nope');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });
});
