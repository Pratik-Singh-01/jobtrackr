import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        Job<span>Trackr</span>
      </Link>
      {user && (
        <nav className="nav-actions">
          <span className="muted hide-sm">Hi, {user.name.split(' ')[0]}</span>
          <Link to="/applications/new" className="btn btn-primary">
            + Add application
          </Link>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </nav>
      )}
    </header>
  );
}
