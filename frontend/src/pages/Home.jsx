import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` }
}

export default function Home({ user }) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(null)

  useEffect(() => {
    axios.get('/api/books', { headers: authHeaders() })
      .then(({ data }) => setBooks(data))
      .catch(() => setError('Error al cargar los libros'))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(id) {
    if (!confirm('Eliminar este libro?')) return
    try {
      await axios.delete(`/api/books/${id}`, { headers: authHeaders() })
      setBooks(prev => prev.filter(b => b.id !== id))
    } catch {
      alert('Error al eliminar el libro')
    }
  }

  async function handleDownload(id, filename) {
    setDownloading(id)
    try {
      const { data } = await axios.get(`/api/books/${id}/download`, {
        headers: authHeaders(),
        responseType: 'blob',
      })
      const url = URL.createObjectURL(new Blob([data]))
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Error al descargar el libro')
    } finally {
      setDownloading(null)
    }
  }

  if (loading) return <div className="page"><p>Cargando libros...</p></div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Biblioteca</h1>
        <Link to="/upload" className="btn btn-primary">+ Subir libro</Link>
      </div>

      {error && <div className="error">{error}</div>}

      {books.length === 0 ? (
        <div className="card empty-state">
          <div className="icon">&#128218;</div>
          <p>No hay libros todavia. Se el primero en subir uno.</p>
        </div>
      ) : (
        <div className="books-grid">
          {books.map(book => (
            <div key={book.id} className="book-card">
              <span className={`badge ${book.file_type === 'application/pdf' ? 'badge-pdf' : 'badge-epub'}`}>
                {book.file_type === 'application/pdf' ? 'PDF' : 'EPUB'}
              </span>
              <h3>{book.title}</h3>
              {book.author && <p className="meta">{book.author}</p>}
              {book.description && (
                <p className="meta" style={{ marginTop: '0.2rem' }}>{book.description}</p>
              )}
              <p className="meta" style={{ marginTop: '0.4rem' }}>
                {book.uploader_name} &middot; {formatDate(book.created_at)}
                {book.file_size ? ` · ${formatSize(book.file_size)}` : ''}
              </p>
              <div className="book-actions">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleDownload(book.id, book.filename)}
                  disabled={downloading === book.id}
                >
                  {downloading === book.id ? 'Descargando...' : 'Descargar'}
                </button>
                {(user.role === 'admin' || book.uploaded_by === user.id) && (
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(book.id)}>
                    Eliminar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
