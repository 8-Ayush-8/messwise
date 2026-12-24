import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loginRequest, meRequest, registerRequest } from '../api/auth';
import http from '../api/http';
import { AuthProvider } from '../context/AuthContext';
import AppRoutes from '../routes/AppRoutes';
import { getToken, saveToken } from '../utils/token';

vi.mock('../api/auth');
// The home pages load data. It never arrives here: only the routing is tested.
vi.mock('../api/menu', () => ({ listMenus: () => new Promise(() => {}) }));
vi.mock('../api/rsvp', () => ({
  myRsvps: () => new Promise(() => {}),
  rsvpSummary: () => new Promise(() => {}),
}));
vi.mock('../api/ratings', () => ({ myRatings: () => new Promise(() => {}) }));
vi.mock('../api/manager', () => ({
  getForecast: () => new Promise(() => {}),
  listAttendance: () => new Promise(() => {}),
}));

const student = { name: 'Asha', role: 'student' };
const manager = { name: 'Ravi', role: 'manager' };
const httpError = (status, message) => ({ response: { status, data: { error: { message } } } });

const open = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );

const heading = (name) => screen.findByRole('heading', { name });
const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
});
afterEach(cleanup);

describe('protected routes', () => {
  test.each(['/student', '/manager', '/unknown'])('%s without a token shows login', async (path) => {
    open(path);
    expect(await screen.findByRole('button', { name: 'Log in' })).toBeTruthy();
  });

  test.each([
    [student, '/manager', 'Mess menu'],
    [student, '/manager/menus', 'Mess menu'],
    [manager, '/student', 'Manager dashboard'],
    [student, '/login', 'Mess menu'],
  ])('%o opening %s lands on %s', async (user, path, expected) => {
    saveToken('t');
    meRequest.mockResolvedValue({ user });
    open(path);
    expect(await heading(expected)).toBeTruthy();
  });

  test('shows loading while the saved token is checked', () => {
    saveToken('t');
    meRequest.mockReturnValue(new Promise(() => {}));
    open('/student');
    expect(screen.getByRole('status').textContent).toContain('Loading');
  });

  test('a rejected token is removed and login is shown', async () => {
    saveToken('old');
    meRequest.mockRejectedValue(httpError(401, 'Invalid or expired token'));
    open('/student');
    expect(await screen.findByRole('button', { name: 'Log in' })).toBeTruthy();
    expect(getToken()).toBeNull();
  });

  test('a server that is down keeps the token and allows a retry', async () => {
    saveToken('t');
    meRequest.mockRejectedValueOnce(new Error('Network Error'));
    meRequest.mockResolvedValue({ user: student });
    open('/student');

    expect((await screen.findByRole('alert')).textContent).toContain('Cannot reach the server');
    expect(getToken()).toBe('t');
    click('Try again');
    expect(await heading('Mess menu')).toBeTruthy();
  });
});

describe('login, register and logout', () => {
  test('login saves the token; logout removes it', async () => {
    loginRequest.mockResolvedValue({ token: 'abc', user: manager });
    open('/login');
    type('Email', 'ravi@example.com');
    type('Password', 'password123');
    click('Log in');

    expect(await heading('Manager dashboard')).toBeTruthy();
    expect(getToken()).toBe('abc');

    click('Log out');
    expect(await screen.findByRole('button', { name: 'Log in' })).toBeTruthy();
    expect(getToken()).toBeNull();
  });

  test('a wrong password shows the server message', async () => {
    loginRequest.mockRejectedValue(httpError(401, 'Wrong email or password'));
    open('/login');
    type('Email', 'ravi@example.com');
    type('Password', 'nope-nope');
    click('Log in');

    expect((await screen.findByRole('alert')).textContent).toBe('Wrong email or password');
    expect(getToken()).toBeNull();
  });

  test('a slow login says the server is waking up after 5 seconds', async () => {
    let fail;
    loginRequest.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    open('/login');
    type('Email', 'ravi@example.com');
    type('Password', 'password123');
    vi.useFakeTimers();
    const waking = () => screen.queryByText(/The server is waking up/);

    try {
      click('Log in');
      await act(() => vi.advanceTimersByTimeAsync(4999));
      expect(waking()).toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(waking().textContent).toBe(
        'The server is waking up. This can take about a minute.'
      );

      await act(async () => fail(httpError(401, 'Wrong email or password')));
      expect(waking()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test('requests wait up to 90 seconds', () => {
    expect(http.defaults.timeout).toBe(90000);
  });

  test('register logs the new student in', async () => {
    registerRequest.mockResolvedValue({ user: student });
    loginRequest.mockResolvedValue({ token: 'new', user: student });
    open('/register');
    type('Name', 'Asha');
    type('Email', 'asha@example.com');
    type(/^Password/, 'password123');
    click('Register');

    expect(await heading('Mess menu')).toBeTruthy();
    expect(getToken()).toBe('new');
  });
});
