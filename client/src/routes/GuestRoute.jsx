import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePath } from '../utils/homePath';

// Login and register are only for people who are not logged in.
export default function GuestRoute() {
  const { user } = useAuth();

  return user ? <Navigate to={homePath(user)} replace /> : <Outlet />;
}
