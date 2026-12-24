import { Navigate, Route, Routes } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import ManagerHome from '../pages/ManagerHome';
import MenuForm from '../pages/MenuForm';
import MenuList from '../pages/MenuList';
import RegisterPage from '../pages/RegisterPage';
import StudentHome from '../pages/StudentHome';
import GuestRoute from './GuestRoute';
import ProtectedRoute from './ProtectedRoute';

export default function AppRoutes() {
  const { status, error, retry, logout } = useAuth();

  if (status === 'loading') return <Loading />;

  if (status === 'error') {
    return (
      <main className="card">
        <ErrorMessage message={error} />
        <button type="button" onClick={retry}>
          Try again
        </button>
        <button type="button" className="secondary" onClick={logout}>
          Log out
        </button>
      </main>
    );
  }

  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<Layout />}>
        <Route element={<ProtectedRoute role="student" />}>
          <Route path="/student" element={<StudentHome />} />
        </Route>
        <Route element={<ProtectedRoute role="manager" />}>
          <Route path="/manager" element={<ManagerHome />} />
          <Route path="/manager/menus" element={<MenuList />} />
          <Route path="/manager/menus/new" element={<MenuForm />} />
          <Route path="/manager/menus/:id/edit" element={<MenuForm />} />
        </Route>
      </Route>

      {/* Anything else goes to login, which sends logged-in users home. */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
