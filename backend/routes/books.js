const router = require('express').Router();
const multer = require('multer');
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'application/epub+zip'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF y EPUB'));
    }
  },
});

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT b.id, b.title, b.description, b.author, b.filename, b.file_type,
             b.file_size, b.created_at, b.uploaded_by,
             u.name AS uploader_name
      FROM books b
      JOIN users u ON b.uploaded_by = u.id
      ORDER BY b.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

router.post('/', authenticate, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Archivo requerido' });

  const { title, description, author } = req.body;
  if (!title) return res.status(400).json({ error: 'El título es obligatorio' });

  try {
    const result = await pool.query(
      `INSERT INTO books (title, description, author, filename, file_type, file_data, file_size, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, title, description, author, filename, file_type, file_size, created_at, uploaded_by`,
      [title, description || null, author || null, req.file.originalname,
       req.file.mimetype, req.file.buffer, req.file.size, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

router.get('/:id/download', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT filename, file_type, file_data FROM books WHERE id = $1',
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Libro no encontrado' });

    const { filename, file_type, file_data } = result.rows[0];
    res.setHeader('Content-Type', file_type);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.send(file_data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query('SELECT uploaded_by FROM books WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Libro no encontrado' });

    if (req.user.role !== 'admin' && result.rows[0].uploaded_by !== req.user.id) {
      return res.status(403).json({ error: 'Sin permiso para eliminar este libro' });
    }

    await pool.query('DELETE FROM books WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

module.exports = router;
