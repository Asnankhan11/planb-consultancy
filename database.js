'use strict';

const bcrypt = require('bcryptjs');
const { createDatabase, unavailableError } = require('./lib/database-adapter');
let db;
try { db = createDatabase(); } catch {
    console.error('Database configuration is invalid; writes are disabled.');
    db = {mode: 'unavailable', configured: false, available: false, close: async () => {}};
}

const schema = [
    `CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY, title TEXT NOT NULL, company TEXT NOT NULL, location TEXT NOT NULL, salary TEXT, type TEXT, status TEXT NOT NULL DEFAULT 'Details pending', description TEXT, created_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS applications (id INTEGER PRIMARY KEY AUTOINCREMENT, application_id TEXT UNIQUE, request_hash TEXT, job_id INTEGER, name TEXT NOT NULL, mobile TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', city TEXT, qualification TEXT, experience TEXT, resume_url TEXT, resume_file_id TEXT, status TEXT DEFAULT 'Pending', notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS admission_enquiries (id INTEGER PRIMARY KEY AUTOINCREMENT, enquiry_id TEXT UNIQUE, student_name TEXT NOT NULL, mobile TEXT NOT NULL, whatsapp_number TEXT, email TEXT, qualification TEXT, interested_course TEXT, preferred_college TEXT, preferred_city TEXT, admission_type TEXT, additional_requirements TEXT, status TEXT DEFAULT 'New', notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS traffic (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT UNIQUE, views INTEGER DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
    `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, icon TEXT DEFAULT 'briefcase', display_order INTEGER DEFAULT 0, status TEXT DEFAULT 'Active')`,
    `CREATE TABLE IF NOT EXISTS paid_services (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, price_display TEXT NOT NULL, price_numeric INTEGER DEFAULT 0, short_desc TEXT, features TEXT, enquiry_tag TEXT, display_order INTEGER DEFAULT 0, status TEXT DEFAULT 'Active')`,
    `CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, company TEXT, city TEXT, rating INTEGER DEFAULT 5, text TEXT NOT NULL, photo_url TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS galleries (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, image_url TEXT NOT NULL, caption TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS activity_feed (id INTEGER PRIMARY KEY AUTOINCREMENT, action_type TEXT NOT NULL, description TEXT NOT NULL, timestamp TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS visitor_sessions (session_id TEXT PRIMARY KEY, ip_address TEXT, last_active TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS stored_files (id TEXT PRIMARY KEY, bytes BLOB NOT NULL, mime_type TEXT NOT NULL, filename TEXT NOT NULL, private INTEGER NOT NULL DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS media (id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT NOT NULL, original_name TEXT NOT NULL, category TEXT NOT NULL, mime_type TEXT, size INTEGER, url TEXT NOT NULL, file_id TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS team_members (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, designation TEXT NOT NULL, mobile TEXT, email TEXT, linkedin TEXT, instagram TEXT, bio TEXT, photo_url TEXT, display_order INTEGER DEFAULT 0, status TEXT DEFAULT 'Active', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS success_stories (id INTEGER PRIMARY KEY AUTOINCREMENT, candidate_name TEXT NOT NULL, testimonial TEXT NOT NULL, photo_url TEXT, company_logo_url TEXT, offer_letter_url TEXT, salary_slip_url TEXT, video_url TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_courses (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, level TEXT NOT NULL, duration TEXT NOT NULL, thumbnail_key TEXT NOT NULL DEFAULT 'hr', access_type TEXT NOT NULL DEFAULT 'FREE', price REAL NOT NULL DEFAULT 0, original_price REAL, passing_percentage INTEGER NOT NULL DEFAULT 70, status TEXT NOT NULL DEFAULT 'Published', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, question_text TEXT NOT NULL, category TEXT NOT NULL, difficulty TEXT NOT NULL, answer_structure TEXT NOT NULL, improvement_tips TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Published', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_enrollments (id INTEGER PRIMARY KEY AUTOINCREMENT, enrollment_ref TEXT NOT NULL UNIQUE, course_id INTEGER NOT NULL, candidate_name TEXT NOT NULL, candidate_email TEXT NOT NULL, candidate_mobile TEXT NOT NULL, payment_status TEXT NOT NULL DEFAULT 'Not Required', access_granted INTEGER NOT NULL DEFAULT 1, authorized_by_admin_id INTEGER, authorized_at TEXT, status TEXT NOT NULL DEFAULT 'Enrolled', created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(candidate_email, course_id))`,
    `CREATE TABLE IF NOT EXISTS academy_lessons (id INTEGER PRIMARY KEY AUTOINCREMENT, course_id INTEGER NOT NULL, lesson_order INTEGER NOT NULL DEFAULT 1, is_mandatory INTEGER NOT NULL DEFAULT 1, is_free_preview INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL, summary TEXT NOT NULL, content_body TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_lesson_progress (id INTEGER PRIMARY KEY AUTOINCREMENT, enrollment_id INTEGER NOT NULL, lesson_id INTEGER NOT NULL, completed_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(enrollment_id, lesson_id))`,
    `CREATE TABLE IF NOT EXISTS academy_payments (id INTEGER PRIMARY KEY AUTOINCREMENT, enrollment_id INTEGER NOT NULL, course_id INTEGER NOT NULL, provider TEXT NOT NULL DEFAULT 'modular-manual', amount REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'INR', payment_ref TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'Pending', verified_by_admin_id INTEGER, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, verified_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS academy_assessment_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, course_id INTEGER NOT NULL, question_order INTEGER NOT NULL DEFAULT 1, question_text TEXT NOT NULL, option_a TEXT NOT NULL, option_b TEXT NOT NULL, option_c TEXT NOT NULL, option_d TEXT NOT NULL, correct_option TEXT NOT NULL, explanation TEXT NOT NULL, marks INTEGER NOT NULL DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_assessment_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, attempt_ref TEXT NOT NULL UNIQUE, enrollment_id INTEGER NOT NULL, course_id INTEGER NOT NULL, score_marks INTEGER NOT NULL, total_marks INTEGER NOT NULL, score_percentage REAL NOT NULL, passing_percentage INTEGER NOT NULL, passed INTEGER NOT NULL DEFAULT 0, answers_json TEXT NOT NULL, submitted_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_certificates (id INTEGER PRIMARY KEY AUTOINCREMENT, certificate_id TEXT NOT NULL UNIQUE, enrollment_id INTEGER NOT NULL UNIQUE, course_id INTEGER NOT NULL, attempt_id INTEGER NOT NULL, candidate_name TEXT NOT NULL, candidate_email TEXT NOT NULL, course_title TEXT NOT NULL, score_percentage REAL NOT NULL, passing_percentage INTEGER NOT NULL, issued_at TEXT DEFAULT CURRENT_TIMESTAMP, revoked INTEGER NOT NULL DEFAULT 0, UNIQUE(candidate_email, course_id))`,
    `CREATE TABLE IF NOT EXISTS academy_ai_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, session_ref TEXT NOT NULL UNIQUE, candidate_email TEXT NOT NULL, candidate_name TEXT NOT NULL, role_track TEXT NOT NULL, mode TEXT NOT NULL, language TEXT NOT NULL, english_coaching INTEGER NOT NULL DEFAULT 0, total_questions INTEGER NOT NULL DEFAULT 3, current_question_index INTEGER NOT NULL DEFAULT 1, overall_score INTEGER, status TEXT NOT NULL DEFAULT 'Active', report_json TEXT, provider_mode TEXT NOT NULL DEFAULT 'structured-rubric', created_at TEXT DEFAULT CURRENT_TIMESTAMP, completed_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS academy_ai_turns (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER NOT NULL, turn_number INTEGER NOT NULL, question_text TEXT NOT NULL, answer_text TEXT NOT NULL, response_mode TEXT NOT NULL DEFAULT 'TEXT', score INTEGER NOT NULL, evaluation_json TEXT NOT NULL, followup_question TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS academy_ai_usage (id INTEGER PRIMARY KEY AUTOINCREMENT, candidate_email TEXT NOT NULL, session_ref TEXT NOT NULL, provider TEXT NOT NULL, mode TEXT NOT NULL, language TEXT NOT NULL, turn_count INTEGER NOT NULL DEFAULT 1, usage_date TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS offer_coupons (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, discount_amount REAL NOT NULL DEFAULT 3001, is_active INTEGER NOT NULL DEFAULT 1, expires_at TEXT, usage_count INTEGER NOT NULL DEFAULT 0, max_uses INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS offer_registrations (id INTEGER PRIMARY KEY AUTOINCREMENT, registration_id TEXT NOT NULL UNIQUE, full_name TEXT NOT NULL, mobile TEXT NOT NULL, whatsapp_number TEXT NOT NULL, email TEXT NOT NULL, dob TEXT NOT NULL, gender TEXT, city TEXT NOT NULL, state TEXT NOT NULL, highest_qualification TEXT NOT NULL, graduation_status TEXT NOT NULL, experience_type TEXT NOT NULL, total_experience TEXT NOT NULL, previous_company TEXT, preferred_job_type TEXT NOT NULL, preferred_work_mode TEXT NOT NULL, expected_salary TEXT NOT NULL, preferred_shift TEXT NOT NULL, laptop_available TEXT NOT NULL, internet_available TEXT NOT NULL, package_name TEXT NOT NULL DEFAULT 'New Year Career Launch 2027', regular_price REAL NOT NULL DEFAULT 10000, coupon_code TEXT, discount_amount REAL NOT NULL DEFAULT 0, final_price REAL NOT NULL DEFAULT 10000, initial_payment_due REAL NOT NULL DEFAULT 3000, paid_amount REAL NOT NULL DEFAULT 0, remaining_balance REAL NOT NULL DEFAULT 10000, payment_status TEXT NOT NULL DEFAULT 'Not Paid', pipeline_status TEXT NOT NULL DEFAULT 'New Registration', consent_accepted INTEGER NOT NULL DEFAULT 1, admin_notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS offer_payments (id INTEGER PRIMARY KEY AUTOINCREMENT, receipt_id TEXT NOT NULL UNIQUE, registration_id TEXT NOT NULL, amount REAL NOT NULL, payment_type TEXT NOT NULL DEFAULT 'Initial', gateway TEXT NOT NULL DEFAULT 'razorpay', gateway_order_id TEXT, transaction_id TEXT, status TEXT NOT NULL DEFAULT 'Payment Initiated', notes TEXT, verified_by_admin_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP, verified_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS offer_agreement_acceptances (id INTEGER PRIMARY KEY AUTOINCREMENT, registration_id TEXT NOT NULL, agreement_version TEXT NOT NULL, terms_version TEXT NOT NULL, refund_policy_version TEXT NOT NULL, accepted_at TEXT NOT NULL, package_price REAL NOT NULL, initial_payment_amount REAL NOT NULL, outstanding_balance REAL NOT NULL, coupon_code TEXT, acceptance_status TEXT NOT NULL DEFAULT 'Accepted', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS offer_bank_config (id INTEGER PRIMARY KEY CHECK (id = 1), account_holder TEXT NOT NULL, bank_name TEXT NOT NULL, account_number TEXT NOT NULL, ifsc_code TEXT NOT NULL, upi_id TEXT, branch TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1, updated_by_admin_id INTEGER, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS offer_audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, registration_id TEXT, payment_id INTEGER, admin_id INTEGER, action TEXT NOT NULL, details TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`
];

async function initialize() {
    if (!db.configured) return false;
    await db.batch(schema);
    // Migrations preserve existing applicant data. Ignore only the documented duplicate-column condition.
    for (const sql of [
        'ALTER TABLE applications ADD COLUMN application_id TEXT',
        'ALTER TABLE applications ADD COLUMN request_hash TEXT',
        'ALTER TABLE applications ADD COLUMN resume_file_id TEXT',
        'ALTER TABLE admission_enquiries ADD COLUMN enquiry_id TEXT',
        'ALTER TABLE media ADD COLUMN file_id TEXT',
        "ALTER TABLE academy_courses ADD COLUMN access_type TEXT NOT NULL DEFAULT 'FREE'",
        'ALTER TABLE academy_courses ADD COLUMN price REAL NOT NULL DEFAULT 0',
        'ALTER TABLE academy_courses ADD COLUMN original_price REAL',
        'ALTER TABLE academy_courses ADD COLUMN passing_percentage INTEGER NOT NULL DEFAULT 70',
        "ALTER TABLE academy_enrollments ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'Not Required'",
        'ALTER TABLE academy_enrollments ADD COLUMN access_granted INTEGER NOT NULL DEFAULT 1',
        'ALTER TABLE academy_enrollments ADD COLUMN authorized_by_admin_id INTEGER',
        'ALTER TABLE academy_enrollments ADD COLUMN authorized_at TEXT',
        "ALTER TABLE offer_registrations ADD COLUMN agreement_version TEXT DEFAULT 'NY2027-V1.0'",
        "ALTER TABLE offer_registrations ADD COLUMN terms_version TEXT DEFAULT 'NY2027-TERMS-V1.0'",
        "ALTER TABLE offer_registrations ADD COLUMN refund_policy_version TEXT DEFAULT 'NY2027-REFUND-V1.0'",
        'ALTER TABLE offer_registrations ADD COLUMN agreement_accepted_at TEXT',
        'ALTER TABLE offer_registrations ADD COLUMN balance_due_date TEXT',
        'ALTER TABLE offer_registrations ADD COLUMN refund_completed_weeks INTEGER NOT NULL DEFAULT 0',
        'ALTER TABLE offer_registrations ADD COLUMN refund_deduction_amount REAL NOT NULL DEFAULT 0',
        'ALTER TABLE offer_registrations ADD COLUMN refundable_amount REAL NOT NULL DEFAULT 0',
        "ALTER TABLE offer_registrations ADD COLUMN refund_status TEXT NOT NULL DEFAULT 'None'",
        'ALTER TABLE offer_registrations ADD COLUMN refund_notes TEXT',
        'ALTER TABLE offer_payments ADD COLUMN utr_number TEXT',
        'ALTER TABLE offer_payments ADD COLUMN transaction_date TEXT',
        'ALTER TABLE offer_payments ADD COLUMN proof_file_id TEXT',
        'ALTER TABLE offer_payments ADD COLUMN rejection_reason TEXT'
    ]) {
        try { await db.execute(sql); } catch (error) { if (!/duplicate column/i.test(error.message)) throw error; }
    }
    await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_app_id ON applications(application_id) WHERE application_id IS NOT NULL');
    await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_admission_enquiry_id ON admission_enquiries(enquiry_id) WHERE enquiry_id IS NOT NULL');
    // Preserve source IDs; do not silently remap jobs 2/3/4 to database IDs 1/2/3.
    const jobs = require('./jobs.json');
    await db.batch(jobs.map(job => ({
        sql: 'INSERT INTO jobs (id,title,company,location,salary,type,status,description,created_at) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,company=excluded.company,location=excluded.location,salary=excluded.salary,type=excluded.type,status=excluded.status,description=excluded.description,created_at=excluded.created_at',
        args: [job.id,job.title,job.company,job.location,job.salary,job.type,job.status || 'Details pending',job.description,job.created_at]
    })));
    // Revoke the historical, publicly-known bootstrap password rather than leaving it valid after upgrade.
    const legacy = await db.execute('SELECT id,password FROM admins WHERE username=?', ['admin']);
    if (legacy.rows[0] && await bcrypt.compare('admin123', legacy.rows[0].password)) await db.execute('DELETE FROM admins WHERE id=?', [legacy.rows[0].id]);
    const username = process.env.ADMIN_USERNAME;
    const hash = process.env.ADMIN_PASSWORD_HASH;
    if (username && hash && /^\$2[aby]\$\d{2}\$/.test(hash) && !await bcrypt.compare('admin123', hash)) {
        await db.execute('INSERT INTO admins (username,password) VALUES (?,?) ON CONFLICT(username) DO UPDATE SET password=excluded.password', [username,hash]);
    }
    const { INITIAL_COURSES, INITIAL_QUESTIONS } = require('./lib/academy-data');
    const { INITIAL_LESSONS, INITIAL_ASSESSMENT_QUESTIONS } = require('./lib/academy-seed');
    const courseCount = await db.execute('SELECT COUNT(*) AS n FROM academy_courses');
    if (Number(courseCount.rows[0]?.n || 0) === 0) {
        await db.batch(INITIAL_COURSES.map(c => ({
            sql: 'INSERT OR IGNORE INTO academy_courses (id, slug, title, category, description, level, duration, thumbnail_key, access_type, price, original_price, passing_percentage, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            args: [c.id, c.slug, c.title, c.category, c.description, c.level, c.duration, c.thumbnail_key || 'hr', c.access_type || 'FREE', Number(c.price || 0), c.original_price ?? null, Number(c.passing_percentage || 70), c.status || 'Published']
        })));
    }
    const sprint2Seeded = await db.execute("SELECT value FROM settings WHERE key='academy_sprint2_seeded'");
    if (!sprint2Seeded.rows[0]) {
        await db.batch([
            ...INITIAL_COURSES.map(c => ({
                sql: 'UPDATE academy_courses SET access_type=?, price=?, original_price=?, passing_percentage=? WHERE id=? AND slug=?',
                args: [c.access_type || 'FREE', Number(c.price || 0), c.original_price ?? null, Number(c.passing_percentage || 70), c.id, c.slug]
            })),
            { sql: "INSERT OR IGNORE INTO settings (key, value) VALUES ('academy_sprint2_seeded', '1')", args: [] }
        ]);
    }
    const questionCount = await db.execute('SELECT COUNT(*) AS n FROM academy_questions');
    if (Number(questionCount.rows[0]?.n || 0) === 0) {
        await db.batch(INITIAL_QUESTIONS.map(q => ({
            sql: 'INSERT OR IGNORE INTO academy_questions (id, question_text, category, difficulty, answer_structure, improvement_tips, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            args: [q.id, q.question_text, q.category, q.difficulty, q.answer_structure, q.improvement_tips, q.status || 'Published']
        })));
    }
    const lessonCount = await db.execute('SELECT COUNT(*) AS n FROM academy_lessons');
    if (Number(lessonCount.rows[0]?.n || 0) === 0) {
        await db.batch(INITIAL_LESSONS.map(l => ({
            sql: 'INSERT OR IGNORE INTO academy_lessons (id, course_id, lesson_order, is_mandatory, is_free_preview, title, summary, content_body) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            args: [l.id, l.course_id, l.lesson_order, l.is_mandatory, l.is_free_preview, l.title, l.summary, l.content_body]
        })));
    }
    const aqCount = await db.execute('SELECT COUNT(*) AS n FROM academy_assessment_questions');
    if (Number(aqCount.rows[0]?.n || 0) === 0) {
        await db.batch(INITIAL_ASSESSMENT_QUESTIONS.map((aq, idx) => ({
            sql: 'INSERT OR IGNORE INTO academy_assessment_questions (id, course_id, question_order, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, marks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            args: [idx + 1, aq.course_id, aq.question_order, aq.question_text, aq.option_a, aq.option_b, aq.option_c, aq.option_d, aq.correct_option, aq.explanation, aq.marks || 1]
        })));
    }
    await db.execute(
        "INSERT OR IGNORE INTO offer_coupons (code, discount_amount, is_active, expires_at) VALUES ('NEWYEAR2027', 3001, 1, '2027-02-28T23:59:59Z')"
    );
    return true;
}

db.ready = initialize().catch(error => {
    db.available = false;
    console.error('Database initialization failed; writes are disabled.', error.code || 'DATABASE_ERROR');
    return false;
});
db.query = async (sql, args = []) => {
    await db.ready;
    if (!db.available) throw unavailableError();
    return db.execute(sql, args);
};
module.exports = db;
