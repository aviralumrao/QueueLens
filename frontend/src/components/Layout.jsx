import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ThemeToggle } from '../Theme.jsx';

const cls = ({ isActive }) => (isActive ? 'on' : '');

export default function Layout() {
  const { user, logout } = useAuth();
  const isAdmin = user.role === 'ADMIN';

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="wordmark" to="/equipment">QueueLess</Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/equipment" className={cls}>Equipment</NavLink>
            <NavLink to="/bookings" className={cls}>My bookings</NavLink>
            {isAdmin && <NavLink to="/admin" end className={cls}>Requests</NavLink>}
            {isAdmin && <NavLink to="/admin/equipment" className={cls}>Manage equipment</NavLink>}
          </nav>
          <div className="account">
            <ThemeToggle />
            <span>{user.email}</span>
            <button type="button" className="link-btn" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
