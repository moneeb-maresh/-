const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'forasty-secret-key-2026-secure-auth';

// Ensure data directory exists
const DATA_DIR = path.join(__dirname, 'backend', 'data');
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize SQLite database
const dbPath = path.join(DATA_DIR, 'database.db');
const db = new DatabaseSync(dbPath);

// Create tables
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at INTEGER NOT NULL
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        company TEXT NOT NULL,
        location TEXT NOT NULL,
        type TEXT NOT NULL,
        salary TEXT,
        desc TEXT NOT NULL,
        contactEmail TEXT NOT NULL,
        contactPhone TEXT NOT NULL,
        date INTEGER NOT NULL,
        userId TEXT NOT NULL,
        FOREIGN KEY (userId) REFERENCES users(id)
    );
`);

// Seed default employer and mock jobs if database is empty
try {
    const checkUsers = db.prepare('SELECT COUNT(*) as count FROM users');
    const userCount = checkUsers.get().count;

    if (userCount === 0) {
        // Create default employer
        const defaultEmployerId = 'user-default-employer';
        const hashedPassword = bcrypt.hashSync('123456', 10);
        
        const insertUser = db.prepare(`
            INSERT INTO users (id, name, email, password, created_at)
            VALUES (?, ?, ?, ?, ?)
        `);
        insertUser.run(
            defaultEmployerId,
            'صاحب عمل افتراضي',
            'employer@example.com',
            hashedPassword,
            Date.now()
        );

        // Initial mock jobs
        const initialJobs = [
            {
                id: "job-1",
                title: "مهندس برمجيات Full-Stack",
                company: "حلول البرمجة الذكية (SmartTech)",
                location: "remote",
                type: "دوام كامل",
                salary: "1500 - 2000 دولار",
                desc: "نبحث عن مهندس برمجيات ذو خبرة في Node.js و React لبناء وتطوير منصاتنا السحابية. \n\nالمتطلبات الأساسية:\n- خبرة لا تقل عن 3 سنوات في تطوير الويب.\n- معرفة ممتازة بـ JavaScript/TypeScript.\n- خبرة في التعامل مع قواعد البيانات SQL/NoSQL.\n- القدرة على العمل في فريق مرن (Agile) وعن بعد.",
                contactEmail: "careers@smarttech.io",
                contactPhone: "+962790000001",
                date: Date.now() - 3600000 * 4
            },
            {
                id: "job-2",
                title: "مصمم واجهات المستخدم UI/UX Designer",
                company: "وكالة إبداع الرقمية (CreativeAgency)",
                location: "الرياض",
                type: "دوام كامل",
                salary: "8000 - 11000 ريال",
                desc: "مطلوب مصمم واجهات وتجربة مستخدم مبدع للانضمام لفريقنا في الرياض لتصميم تطبيقات هواتف ذكية ومواقع ويب متميزة.\n\nالمتطلبات الأساسية:\n- إتقان تام لأداة Figma وأدوات التصميم الأخرى.\n- فهم قوي لمبادئ تجربة المستخدم وهندسة المعلومات.\n- القدرة على عمل نماذج تفاعلية (Prototypes).\n- إرسال معرض الأعمال (Portfolio) شرط أساسي للنظر في الطلب.",
                contactEmail: "design@creative.sa",
                contactPhone: "+966500000002",
                date: Date.now() - 3600000 * 24
            },
            {
                id: "job-3",
                title: "مدير تسويق رقمي وصانع محتوى",
                company: "شركة زون التجارية",
                location: "عمان",
                type: "دوام جزئي",
                salary: "450 - 600 دينار",
                desc: "نبحث عن محترف تسويق رقمي لإدارة منصات التواصل الاجتماعي الخاصة بالشركة وإطلاق الحملات الإعلانية الممولة.\n\nالمسؤوليات الرئيسية:\n- كتابة محتوى تسويقي وتصميم بوستات بسيطة.\n- إدارة الحملات على فيسبوك، إنستغرام، وتيك توك ومتابعة نتائجها.\n- تحسين محركات البحث (SEO) لموقع الشركة الإلكتروني.\n- إعداد تقارير أداء شهرية.",
                contactEmail: "marketing@zonestore.com",
                contactPhone: "+962780000003",
                date: Date.now() - 3600000 * 48
            },
            {
                id: "job-4",
                title: "مطور تطبيقات هواتف Flutter",
                company: "بوابة المستقبل للاتصالات",
                location: "دبي",
                type: "عقد",
                salary: "12000 - 15000 درهم",
                desc: "فرصة عمل بعقد لمدة 6 أشهر قابلة للتجديد لمطور تطبيقات هاتف باستخدام إطار عمل Flutter لإنجاز مشروع تطبيق تجارة إلكترونية.\n\nالمتطلبات:\n- خبرة سابقة في رفع تطبيقات على App Store و Google Play.\n- إتقان إدارة الحالة (State Management) باستخدام Bloc أو Provider.\n- القدرة على كتابة كود نظيف وقابل للصيانة.\n- الالتزام التام بالتسليم في المواعيد المحددة.",
                contactEmail: "projects@futuregate.ae",
                contactPhone: "+971500000004",
                date: Date.now() - 3600000 * 72
            }
        ];

        const insertJob = db.prepare(`
            INSERT INTO jobs (id, title, company, location, type, salary, desc, contactEmail, contactPhone, date, userId)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const job of initialJobs) {
            insertJob.run(
                job.id,
                job.title,
                job.company,
                job.location,
                job.type,
                job.salary,
                job.desc,
                job.contactEmail,
                job.contactPhone,
                job.date,
                defaultEmployerId
            );
        }
        console.log('Database seeded successfully with default employer and 4 initial jobs.');
    }
} catch (err) {
    console.error('Error seeding database:', err);
}

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(express.static(__dirname)); // Serve frontend static files

// Authentication Middleware
const authenticateToken = (req, res, next) => {
    const token = req.cookies.token;
    if (!token) {
        return res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً للمتابعة.' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // Fetch user from DB
        const getUser = db.prepare('SELECT id, name, email FROM users WHERE id = ?');
        const user = getUser.get(decoded.id);
        
        if (!user) {
            return res.status(401).json({ error: 'المستخدم غير موجود أو تم حذفه.' });
        }
        
        req.user = user;
        next();
    } catch (err) {
        res.clearCookie('token');
        return res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً.' });
    }
};

/* ==========================================================================
   AUTHENTICATION ENDPOINTS
   ========================================================================== */

// 1. Register User
app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'جميع الحقول مطلوبة.' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'يجب أن تكون كلمة المرور 6 أحرف أو أكثر.' });
    }

    try {
        const userId = 'user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        const hashedPassword = bcrypt.hashSync(password, 12);
        
        const insertUser = db.prepare(`
            INSERT INTO users (id, name, email, password, created_at)
            VALUES (?, ?, ?, ?, ?)
        `);
        
        insertUser.run(userId, name.trim(), email.toLowerCase().trim(), hashedPassword, Date.now());

        // Create and send JWT token
        const token = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '7d' });
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            sameSite: 'strict'
        });

        res.status(201).json({
            message: 'تم تسجيل الحساب بنجاح.',
            user: { id: userId, name: name.trim(), email: email.toLowerCase().trim() }
        });
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'هذا البريد الإلكتروني مسجل بالفعل.' });
        }
        console.error('Registration error:', err);
        res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الحساب.' });
    }
});

// 2. Login User
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
    }

    try {
        const getUser = db.prepare('SELECT * FROM users WHERE email = ?');
        const user = getUser.get(email.toLowerCase().trim());

        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(400).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
        }

        // Create and send JWT token
        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            sameSite: 'strict'
        });

        res.json({
            message: 'تم تسجيل الدخول بنجاح.',
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الدخول.' });
    }
});

// 3. Logout User
app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'تم تسجيل الخروج بنجاح.' });
});

// 4. Get Current User Info (Session check)
app.get('/api/auth/me', (req, res) => {
    const token = req.cookies.token;
    if (!token) {
        return res.json({ user: null });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const getUser = db.prepare('SELECT id, name, email FROM users WHERE id = ?');
        const user = getUser.get(decoded.id);
        
        if (!user) {
            res.clearCookie('token');
            return res.json({ user: null });
        }
        
        res.json({ user });
    } catch (err) {
        res.clearCookie('token');
        res.json({ user: null });
    }
});


/* ==========================================================================
   JOBS API ENDPOINTS
   ========================================================================== */

// 1. Get All Jobs
app.get('/api/jobs', (req, res) => {
    try {
        const getJobs = db.prepare('SELECT * FROM jobs ORDER BY date DESC');
        const jobs = getJobs.all();
        res.json(jobs);
    } catch (err) {
        console.error('Error fetching jobs:', err);
        res.status(500).json({ error: 'حدث خطأ أثناء جلب الوظائف.' });
    }
});

// 2. Create Job (Requires Authentication)
app.post('/api/jobs', authenticateToken, (req, res) => {
    const { company, title, location, type, salary, contactEmail, contactPhone, desc } = req.body;

    if (!company || !title || !location || !type || !contactEmail || !contactPhone || !desc) {
        return res.status(400).json({ error: 'الحقول الإجبارية مطلوبة.' });
    }

    try {
        const jobId = 'job-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
        
        const insertJob = db.prepare(`
            INSERT INTO jobs (id, title, company, location, type, salary, desc, contactEmail, contactPhone, date, userId)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insertJob.run(
            jobId,
            title.trim(),
            company.trim(),
            location.trim(),
            type,
            salary ? salary.trim() : null,
            desc.trim(),
            contactEmail.trim(),
            contactPhone.trim(),
            Date.now(),
            req.user.id
        );

        res.status(201).json({
            message: 'تم إضافة فرصة العمل بنجاح.',
            job: {
                id: jobId,
                title,
                company,
                location,
                type,
                salary,
                desc,
                contactEmail,
                contactPhone,
                date: Date.now(),
                userId: req.user.id
            }
        });
    } catch (err) {
        console.error('Error creating job:', err);
        res.status(500).json({ error: 'حدث خطأ أثناء إضافة الوظيفة.' });
    }
});

// 3. Edit Job (Requires Auth & Ownership)
app.put('/api/jobs/:id', authenticateToken, (req, res) => {
    const jobId = req.params.id;
    const { company, title, location, type, salary, contactEmail, contactPhone, desc } = req.body;

    if (!company || !title || !location || !type || !contactEmail || !contactPhone || !desc) {
        return res.status(400).json({ error: 'الحقول الإجبارية مطلوبة.' });
    }

    try {
        // Find job first to check ownership
        const getJob = db.prepare('SELECT * FROM jobs WHERE id = ?');
        const job = getJob.get(jobId);

        if (!job) {
            return res.status(404).json({ error: 'فرصة العمل المطلوبة غير موجودة.' });
        }

        // Strict Backend Authorization Check
        if (job.userId !== req.user.id) {
            return res.status(403).json({ error: 'ليس لديك صلاحية لتعديل هذه الوظيفة.' });
        }

        // Update job
        const updateJob = db.prepare(`
            UPDATE jobs
            SET title = ?, company = ?, location = ?, type = ?, salary = ?, desc = ?, contactEmail = ?, contactPhone = ?
            WHERE id = ?
        `);

        updateJob.run(
            title.trim(),
            company.trim(),
            location.trim(),
            type,
            salary ? salary.trim() : null,
            desc.trim(),
            contactEmail.trim(),
            contactPhone.trim(),
            jobId
        );

        res.json({ message: 'تم تحديث فرصة العمل بنجاح.' });
    } catch (err) {
        console.error('Error updating job:', err);
        res.status(500).json({ error: 'حدث خطأ أثناء تعديل الوظيفة.' });
    }
});

// 4. Delete Job (Requires Auth & Ownership)
app.delete('/api/jobs/:id', authenticateToken, (req, res) => {
    const jobId = req.params.id;

    try {
        // Find job first to check ownership
        const getJob = db.prepare('SELECT * FROM jobs WHERE id = ?');
        const job = getJob.get(jobId);

        if (!job) {
            return res.status(404).json({ error: 'فرصة العمل المطلوبة غير موجودة.' });
        }

        // Strict Backend Authorization Check
        if (job.userId !== req.user.id) {
            return res.status(403).json({ error: 'ليس لديك صلاحية لحذف هذه الوظيفة.' });
        }

        // Delete job
        const deleteJob = db.prepare('DELETE FROM jobs WHERE id = ?');
        deleteJob.run(jobId);

        res.json({ message: 'تم حذف فرصة العمل بنجاح.' });
    } catch (err) {
        console.error('Error deleting job:', err);
        res.status(500).json({ error: 'حدث خطأ أثناء حذف الوظيفة.' });
    }
});

// Catch-all route to serve index.html for page loads
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
