import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Header, manager menu and sample-data note around the logged-in pages.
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
          {user.role === 'manager' && (
            <nav aria-label="Manager">
              <NavLink to="/manager" end>
                Dashboard
              </NavLink>
              <NavLink to="/manager/menus">Menus</NavLink>
            </nav>
          )}
        </header>
      )}
      <main className="page">
        {user && <p className="note">Sample data: the figures here are for demonstration.</p>}
        <Outlet />
      </main>
    </>
  );
}
