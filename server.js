const express = require('express');
const multer = require('multer');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(session({
    secret: 'your-secret-key',
    resave: false,
    saveUninitialized: true
}));

// Database setup
const db = new sqlite3.Database('./database.db');
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT,
        resume TEXT
    )`);
});

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// Form submission
app.post('/apply', upload.single('resume'), (req, res) => {
    const { name, email } = req.body;
    const resume = req.file.filename;

    db.run(`INSERT INTO applications (name, email, resume) VALUES (?, ?, ?)`, [name, email, resume], (err) => {
        if(err) return res.send('Error saving application');
        res.send('Application submitted successfully!');
    });
});

// Admin login
app.get('/admin', (req, res) => {
    if(req.session.loggedIn){
        res.sendFile(path.join(__dirname, 'views', 'admin.html'));
    } else {
        res.send(`
            <form method="POST" action="/admin-login">
                <input type="password" name="password" placeholder="Admin password"/>
                <button type="submit">Login</button>
            </form>
        `);
    }
});

app.post('/admin-login', (req, res) => {
    const { password } = req.body;
    if(password === 'admin123'){  // change password
        req.session.loggedIn = true;
        res.redirect('/admin');
    } else {
        res.send('Wrong password');
    }
});

// API for admin to get applications
app.get('/api/applications', (req, res) => {
    if(!req.session.loggedIn) return res.status(401).send('Unauthorized');
    db.all(`SELECT * FROM applications`, [], (err, rows) => {
        if(err) return res.status(500).send('DB error');
        res.json(rows);
    });
});
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'marquettabodamerwoy59@gmail.com',
        pass: '$Wasiu1969' // use app password if 2FA enabled
    }
});

const mailOptions = {
    from: 'marquettabodamerwoy59@gmail.com',
    to: 'towalshortlets@gmail.com',
    subject: 'New Job Application',
    text: `New applicant: ${name}, Email: ${email}, Resume: ${resume}`
};

transporter.sendMail(mailOptions, (error, info) => {
    if(error) console.log(error);
    else console.log('Email sent: ' + info.response);
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));