import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Header with the logout button, shown around the logged-in pages.
export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      {user && (
        <header className="topbar">
          <strong className="brand">MessWise</strong>
          <span className="who">
            {user.name} · {user.role}
          </span>
          <button type="button" className="secondary" onClick={logout}>
            Log out
          </button>
        </header>
      )}
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
