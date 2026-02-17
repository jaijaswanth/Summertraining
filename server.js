const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.static('public'));
app.use(express.json());

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads';
        
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        
        cb(null, uploadDir);
    },
    
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const basename = path.basename(file.originalname, ext);
        cb(null, basename + '-' + uniqueSuffix + ext);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }
});

app.post('/upload', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                message: 'No file uploaded' 
            });
        }

        res.json({
            success: true,
            message: 'File uploaded successfully',
            file: {
                filename: req.file.filename,
                originalname: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype,
                path: req.file.path,
                uploadedAt: new Date().toISOString()
            }
        });

        console.log(`File uploaded: ${req.file.filename}`);
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error uploading file' 
        });
    }
});

app.get('/files', (req, res) => {
    try {
        const uploadDir = path.join(__dirname, 'uploads');
        
        if (!fs.existsSync(uploadDir)) {
            return res.json({ 
                success: true, 
                files: [] 
            });
        }

        const files = fs.readdirSync(uploadDir);
        
        const fileList = files.map(filename => {
            const filePath = path.join(uploadDir, filename);
            const stats = fs.statSync(filePath);
            
            return {
                filename: filename,
                size: stats.size,
                uploadedAt: stats.birthtime,
                modifiedAt: stats.mtime
            };
        });

        fileList.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

        res.json({
            success: true,
            files: fileList
        });
    } catch (error) {
        console.error('Error reading files:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error reading files',
            files: [] 
        });
    }
});

app.delete('/delete/:filename', (req, res) => {
    try {
        const filename = req.params.filename;
        
        if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid filename' 
            });
        }

        const filePath = path.join(__dirname, 'uploads', filename);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ 
                success: false, 
                message: 'File not found' 
            });
        }

        fs.unlinkSync(filePath);

        console.log(`File deleted: ${filename}`);

        res.json({
            success: true,
            message: 'File deleted successfully',
            deletedFile: filename
        });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error deleting file' 
        });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log('========================================');
    console.log('   CloudBox Server Running');
    console.log('========================================');
    console.log(`   Local:   http://localhost:${PORT}`);
    console.log(`   Upload Directory: ./uploads`);
    console.log('========================================');
});

