const path = require('path');
const fs = require('fs');
const multer = require('multer');

const baseUploadsDir = path.join(__dirname, '..', 'public', 'uploads');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const folder = (req.body?.folder || req.query?.folder || 'audio').replace(/[^a-zA-Z0-9\-_]/g, '_');
        const dest = path.join(baseUploadsDir, folder);
        fs.mkdirSync(dest, { recursive: true });
        cb(null, dest);
    },
    filename: function (req, file, cb) {
        const safe = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        cb(null, safe);
    }
});

const upload = multer({ storage, limits: { fileSize: 200 * 1024 * 1024 } }); // 200MB limit

// Expose a single-file handler
const handleUpload = [upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const folder = (req.body?.folder || req.query?.folder || 'audio').replace(/[^a-zA-Z0-9\-_]/g, '_');
    // detailed logging for debugging duplicate file issues
    try {
        console.log('[UPLOAD] incoming file:', {
            originalname: req.file.originalname,
            filename: req.file.filename,
            size: req.file.size,
            mimetype: req.file.mimetype,
            folderRequested: folder,
            timestamp: new Date().toISOString()
        });
    } catch (logErr) {
        console.warn('Failed to log upload info', logErr);
    }

    // return path relative to server root (served at /uploads)
    const relPath = `/uploads/${folder}/${req.file.filename}`;
    res.json({ path: relPath, filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype });
}];

module.exports = { handleUpload };
