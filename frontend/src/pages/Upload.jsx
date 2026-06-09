import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Upload() {
  const [form, setForm] = useState({ title: '', author: '', description: '' })
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const fileRef = useRef()
  const navigate = useNavigate()

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) setFile(dropped)
  }

  function handleFileChange(e) {
    setFile(e.target.files[0] || null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) return setError('Selecciona un archivo PDF o EPUB')
    if (!form.title.trim()) return setError('El titulo es obligatorio')

    setError('')
    setLoading(true)
    setProgress(0)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('title', form.title.trim())
    formData.append('author', form.author.trim())
    formData.append('description', form.description.trim())

    try {
      await axios.post('/api/books', formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        onUploadProgress: e => {
          if (e.total) setProgress(Math.round((e.loaded * 100) / e.total))
        },
      })
      setSuccess('Libro subido correctamente!')
      setTimeout(() => navigate('/'), 1500)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al subir el libro')
      setProgress(0)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ maxWidth: '620px' }}>
      <div className="page-header">
        <h1>Subir libro</h1>
      </div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div
            className={`file-drop${dragging ? ' active' : ''}`}
            style={{ marginBottom: '1.5rem' }}
            onClick={() => fileRef.current.click()}
            onDrop={handleDrop}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
          >
            <input
              type="file"
              ref={fileRef}
              style={{ display: 'none' }}
              accept=".pdf,.epub"
              onChange={handleFileChange}
            />
            {file ? (
              <p><strong>{file.name}</strong> ({(file.size / 1024 / 1024).toFixed(2)} MB)</p>
            ) : (
              <p>Arrastra un archivo PDF o EPUB aqui, o hace clic para seleccionar</p>
            )}
          </div>

          <div className="form-group">
            <label>Titulo *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Autor</label>
            <input
              type="text"
              value={form.author}
              onChange={e => setForm({ ...form, author: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Descripcion</label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>

          {loading && (
            <div className="progress-wrap">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <p className="progress-label">{progress}% subido</p>
            </div>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Subiendo...' : 'Subir libro'}
          </button>
        </form>
      </div>
    </div>
  )
}
