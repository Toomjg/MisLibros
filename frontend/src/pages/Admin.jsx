import { useState, useEffect } from 'react'
import axios from 'axios'

function formatDate(d) {
  return new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatSize(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` }
}

export default function Admin() {
  const [tab, setTab] = useState('users')
  const [users, setUsers] = useState([])
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadAll() {
    try {
      const [u, b] = await Promise.all([
        axios.get('/api/admin/users', { headers: authHeaders() }),
        axios.get('/api/admin/books', { headers: authHeaders() }),
      ])
      setUsers(u.data)
      setBooks(b.data)
    } catch {
      setError('Error al cargar datos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  async function deleteUser(id) {
    if (!confirm('Eliminar este usuario y todos sus libros?')) return
    try {
      await axios.delete(`/api/admin/users/${id}`, { headers: authHeaders() })
      await loadAll()
    } catch (err) {
      alert(err.response?.data?.error || 'Error al eliminar usuario')
    }
  }

  async function toggleRole(user) {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    try {
      const { data } = await axios.put(
        `/api/admin/users/${user.id}/role`,
        { role: newRole },
        { headers: authHeaders() }
      )
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: data.role } : u))
    } catch {
      alert('Error al cambiar rol')
    }
  }

  async function deleteBook(id) {
    if (!confirm('Eliminar este libro?')) return
    try {
      await axios.delete(`/api/books/${id}`, { headers: authHeaders() })
      setBooks(prev => prev.filter(b => b.id !== id))
    } catch {
      alert('Error al eliminar libro')
    }
  }

  if (loading) return <div className="page"><p>Cargando...</p></div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Panel de Administracion</h1>
        <span style={{ fontSize: '0.9rem', color: '#718096' }}>
          {users.length} usuarios &middot; {books.length} libros
        </span>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="tabs">
        <button className={`tab${tab === 'users' ? ' active' : ''}`} onClick={() => setTab('users')}>
          Usuarios ({users.length})
        </button>
        <button className={`tab${tab === 'books' ? ' active' : ''}`} onClick={() => setTab('books')}>
          Libros ({books.length})
        </button>
      </div>

      {tab === 'users' && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Registro</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge badge-${u.role}`}>{u.role}</span>
                  </td>
                  <td>{formatDate(u.created_at)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => toggleRole(u)}>
                        {u.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u.id)}>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'books' && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Titulo</th>
                <th>Autor</th>
                <th>Tipo</th>
                <th>Tamano</th>
                <th>Subido por</th>
                <th>Fecha</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {books.map(b => (
                <tr key={b.id}>
                  <td>{b.title}</td>
                  <td>{b.author || '-'}</td>
                  <td>
                    <span className={`badge ${b.file_type === 'application/pdf' ? 'badge-pdf' : 'badge-epub'}`}>
                      {b.file_type === 'application/pdf' ? 'PDF' : 'EPUB'}
                    </span>
                  </td>
                  <td>{formatSize(b.file_size)}</td>
                  <td>{b.uploader_name}</td>
                  <td>{formatDate(b.created_at)}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteBook(b.id)}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
