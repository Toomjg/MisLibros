import { Link } from 'react-router-dom'

export default function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">Biblioteca Digital</Link>
      <div className="navbar-links">
        <Link to="/">Libros</Link>
        <Link to="/upload">Subir libro</Link>
        {user.role === 'admin' && <Link to="/admin">Admin</Link>}
        <span className="navbar-user">
          {user.name}
          {user.role === 'admin' && (
            <span className="badge badge-admin" style={{ marginLeft: '0.4rem' }}>admin</span>
          )}
        </span>
        <button className="btn btn-secondary btn-sm" onClick={onLogout}>Salir</button>
      </div>
    </nav>
  )
}
