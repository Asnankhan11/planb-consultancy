'use strict';
if (process.env.NODE_ENV !== 'test') require('dotenv').config({ quiet: true });
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const multer = require('multer');
const sharp = require('sharp');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./database');
const jobsModel = require('./lib/jobs-data');
const academyData = require('./lib/academy-data');
const academyAi = require('./lib/academy-ai');
const intake = require('./lib/intake');
const { text, phone, email, httpError } = intake;
const app = express();
const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const sourceJobs = () => require('./jobs.json');
const JWT_SECRET = process.env.JWT_SECRET || '';
const authConfigured = JWT_SECRET.length >= 32 && JWT_SECRET !== 'supersecretplanbkey2026';
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL), sameSite: 'strict', path: '/api', maxAge: 8 * 60 * 60 * 1000 };
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: intake.MAX_UPLOAD_BYTES, files: 1, fields: 24, fieldSize: 10000, parts: 26 } });
const inFlight = new Map();
const stableRetrySecret = [process.env.APPLICATION_ID_SECRET, JWT_SECRET, process.env.GOOGLE_APPS_SCRIPT_SECRET].find(value => typeof value === 'string' && value.length > 0);
const retrySecret = stableRetrySecret || crypto.randomBytes(32).toString('hex');

app.disable('x-powered-by');
if (process.env.VERCEL) app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Robots-Tag', 'noindex, nofollow');
    if (Number(req.headers['content-length']) > 8 * 1024 * 1024) return res.status(413).json({ success: false, error: 'Request is too large. Upload one file, no larger than 5 MB.' });
    next();
});
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 500, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please try again later.' } }));
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
const intakeLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many submissions. Please try again later or contact the team.' } });
const academyEnrollLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many enrolment requests. Please try again later.' } });
const aiInterviewLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many AI interview requests. Please pause briefly and try again.' } });
const offerFunnelLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many offer requests. Please try again shortly.' } });
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many login attempts. Please try again later.' } });
async function requireStorage() { await db.ready; if (!db.available) throw httpError(503, 'Persistent storage is unavailable. Please contact the team directly.', 'STORAGE_UNAVAILABLE'); }
const rows = async (sql, args) => (await db.query(sql, args)).rows;
const first = async (sql, args) => (await rows(sql, args))[0];
async function publicRows(sql, args) { await db.ready; return db.available ? rows(sql, args) : []; }
function positiveId(value) { if (!/^\d+$/.test(String(value)) || Number(value) < 1 || !Number.isSafeInteger(Number(value))) throw httpError(400, 'A valid record ID is required.'); return Number(value); }
function required(value, label, max = 200) { const result = text(value, max); if (!result) throw httpError(400, `${label} is required.`); return result; }
function safeUrl(value) { const result = text(value, 1000); if (!result) return ''; if (/^\/(?!\/)[a-zA-Z0-9_./%-]+$/.test(result)) return result; try { if (new URL(result).protocol === 'https:') return result; } catch {} throw httpError(400, 'Use a secure HTTPS link or a local media URL.'); }
function enumValue(value, allowed, fallback) { const result = text(value, 80) || fallback; if (!allowed.includes(result)) throw httpError(400, 'Invalid status.'); return result; }
function sameOrigin(req, res, next) {
    if (req.headers.origin && req.headers.origin !== `${req.protocol}://${req.get('host')}` && req.headers.origin !== 'https://planbcareers.in') return next(httpError(403,'Request origin is not allowed.'));
    next();
}
const verifyToken = asyncRoute(async (req, res, next) => {
    if (!authConfigured) throw httpError(503, 'Administration is not configured.');
    const bearer = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1];
    const cookie = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('pb_admin='))?.slice(9);
    const token = bearer || cookie;
    if (!token) throw httpError(401, 'Sign in to continue.');
    let decoded;
    try { decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'], issuer: 'planbcareers', audience: 'planb-admin' }); } catch { throw httpError(401, 'Your session is invalid or expired.'); }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && cookie && !bearer && req.headers.origin) {
        const expected = `${req.protocol}://${req.get('host')}`;
        if (req.headers.origin !== expected && req.headers.origin !== 'https://planbcareers.in') throw httpError(403, 'Request origin is not allowed.');
    }
    const admin = await first('SELECT id FROM admins WHERE id=?', [decoded.id]);
    if (!admin) throw httpError(401, 'Your session is invalid or expired.');
    req.adminId = admin.id;
    next();
});
app.post('/api/admin/login', sameOrigin, loginLimit, asyncRoute(async (req, res) => {
    if (!authConfigured) throw httpError(503, 'Administration is not configured.');
    const username = text(req.body.username, 100), password = text(req.body.password, 200);
    const admin = await first('SELECT id,password FROM admins WHERE username=?', [username]);
    if (!admin || !await bcrypt.compare(password, admin.password)) throw httpError(401, 'Invalid credentials.');
    const token = jwt.sign({ id: admin.id }, JWT_SECRET, { expiresIn: '8h', issuer: 'planbcareers', audience: 'planb-admin', algorithm: 'HS256' });
    res.cookie('pb_admin', token, cookieOptions).json({ success: true, message: 'Signed in.' });
}));
app.get('/api/admin/session', verifyToken, (req, res) => res.json({ authenticated: true }));
app.post('/api/admin/logout', sameOrigin, (req, res) => res.clearCookie('pb_admin', { ...cookieOptions, maxAge: undefined }).json({ success: true }));
app.get('/api/health', asyncRoute(async (req, res) => {
    await db.ready;
    const isProduction = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
    const intakeAvailable = (db.available || intake.gasConfigured()) && (!isProduction || Boolean(stableRetrySecret));
    res.json({
        status: 'ok',
        storageAvailable: db.available,
        databaseMode: db.mode,
        gasConfigured: intake.gasConfigured(),
        applicationIntakeAvailable: intakeAvailable,
        adminAuthConfigured: authConfigured,
        candidateAuthConfigured,
        academyStorageReady: Boolean(db.available && candidateAuthConfigured),
        aiProvider: academyAi.activeProviderInfo()
    });
}));
app.get('/api/jobs', (req, res) => res.json(sourceJobs().filter(job => jobsModel.isOpenJob(job)).map(jobsModel.normalizeJob)));
app.get('/api/categories', (req, res) => res.json(jobsModel.INDUSTRIES.map((item, i) => ({ ...item, icon: 'briefcase', display_order: i }))));
// Canonical vacancy publication is a reviewed jobs.json change followed by the static build.
for (const method of ['post', 'put', 'delete']) app[method](method === 'post' ? '/api/jobs' : '/api/jobs/:id', verifyToken, (req, res) => res.status(409).json({ error: 'Publish vacancy changes through jobs.json and the site build so the API and indexed pages stay consistent.', code: 'SOURCE_PUBLICATION_REQUIRED' }));
app.get('/api/stats', (req, res) => res.json({ jobsAvailable: sourceJobs().filter(job => jobsModel.isOpenJob(job)).length, applicationsReceived: null, candidates_placed: null, companies_hiring: null }));
app.get('/api/analytics', verifyToken, asyncRoute(async (req, res) => res.json({ traffic: await rows('SELECT * FROM traffic ORDER BY date DESC LIMIT 7'), appStats: await rows('SELECT status,COUNT(*) AS count FROM applications GROUP BY status') })));
app.get('/api/paid-services', (req, res) => res.json([]));
const publicSettingKeys = ['contact_phone','contact_email','office_address','business_hours'];
app.get('/api/settings', asyncRoute(async (req, res) => { const settings = await publicRows(`SELECT key,value FROM settings WHERE key IN (${publicSettingKeys.map(() => '?').join(',')})`, publicSettingKeys); res.json(Object.fromEntries(settings.map(s => [s.key, s.value]))); }));
app.post('/api/settings', verifyToken, asyncRoute(async (req, res) => {
    if (!publicSettingKeys.includes(req.body.key)) throw httpError(400, 'This setting is not editable through the API.');
    await db.query('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [req.body.key,text(req.body.value,1000)]);
    res.json({ message: 'Setting updated.' });
}));
app.post('/api/admin/categories', verifyToken, (req, res) => res.status(409).json({ error: 'Categories are published with the vacancy source and site build.' }));
app.put('/api/admin/paid-services/:id', verifyToken, asyncRoute(async (req, res) => {
    const result = await db.query('UPDATE paid_services SET title=?,price_display=?,price_numeric=?,short_desc=?,features=?,status=? WHERE id=?', [required(req.body.title,'Title'),required(req.body.price_display,'Price'),Math.max(0,Number(req.body.price_numeric)||0),text(req.body.short_desc,1000),JSON.stringify((Array.isArray(req.body.features)?req.body.features:[]).slice(0,20).map(v=>text(v,300))),enumValue(req.body.status,['Active','Inactive'],'Active'),positiveId(req.params.id)]);
    if (!result.changes) throw httpError(404,'Service not found.'); res.json({message:'Service updated.'});
}));

app.post('/api/admission-enquiries', intakeLimit, asyncRoute(async (req, res) => {
    const fields = { student_name: required(req.body.student_name,'Student name'), mobile: phone(req.body.mobile), whatsapp_number: phone(req.body.whatsapp_number || req.body.whatsapp || req.body.mobile), email: email(req.body.email), qualification: text(req.body.qualification), interested_course: text(req.body.interested_course), preferred_college: text(req.body.preferred_college), preferred_city: text(req.body.preferred_city), admission_type: text(req.body.admission_type), additional_requirements: text(req.body.additional_requirements,2000) };
    if (!fields.mobile || !fields.whatsapp_number) throw httpError(400,'Enter a valid 10-digit Indian mobile and WhatsApp number.');
    const id = 'PA-' + crypto.randomBytes(16).toString('hex').toUpperCase();
    const whatsappUrl = intake.admissionWhatsApp(fields);
    await db.ready;
    if (db.available) {
        const keys = Object.keys(fields);
        await db.query(`INSERT INTO admission_enquiries (enquiry_id,${keys.join(',')}) VALUES (${keys.map(()=>'?').concat('?').join(',')})`, [id,...Object.values(fields)]);
    } else if (intake.gasConfigured() && process.env.GOOGLE_APPS_SCRIPT_VERSION === '2') {
        await intake.submitToGoogleAppsScript({ action:'admission',applicationId:id,...fields });
    } else {
        return res.status(503).json({ success:false,error:'Online admission enquiries are temporarily unavailable. Send the prepared WhatsApp message to contact our team.',whatsappUrl,admin_whatsapp_link:whatsappUrl,fallback:{type:'whatsapp',requires_send:true} });
    }
    // Fire-and-forget email notifications — do not block the response or fail the enquiry
    const notifications = await intake.notifyAdmission(fields, id).catch(() => ({ admin: 'failed', student: 'failed' }));
    res.status(201).json({ success:true,id,enquiryId:id,message:'Your enquiry has been recorded. Admission and eligibility are decided by the institution.',whatsappUrl,admin_whatsapp_link:whatsappUrl,notifications });
}));
app.post('/api/applications', intakeLimit, upload.single('resume'), asyncRoute(async (req, res) => {
    if ((process.env.VERCEL || process.env.NODE_ENV === 'production') && !stableRetrySecret) throw httpError(503,'Online applications are temporarily unavailable. Please contact the team.','STORAGE_CONFIGURATION');
    intake.validateResume(req.file);
    let job = null;
    if (req.body.job_id && req.body.job_id !== 'general') {
        const id = positiveId(req.body.job_id); job = sourceJobs().find(item => Number(item.id) === id);
        if (!job) throw httpError(404,'This vacancy was not found.');
        if (!jobsModel.isOpenJob(job)) throw httpError(409,'This vacancy is not accepting applications. Please choose an open role.');
    }
    const fields = {
        job_id: job?.id || null,
        name: required(req.body.name, 'Name'),
        mobile: phone(req.body.mobile || req.body.whatsapp),
        email: email(req.body.email),
        city: required(req.body.city, 'City'),
        state: text(req.body.state, 80) || 'Maharashtra',
        qualification: text(req.body.qualification, 120),
        experience: text(req.body.experience, 100) || 'Fresher',
        experienceYears: text(req.body.experienceYears || req.body.experience_years, 20) || '0',
        role: job ? `${job.title} — ${job.company}` : text(req.body.role, 200) || 'General career enquiry'
    };
    if (!fields.mobile) throw httpError(400, 'Enter a valid 10-digit Indian mobile number.');
    const identity = intake.applicationIdentity(fields, req.file, req.body.requestId || req.body.applicationId || req.body.application_id, retrySecret);
    const save = async () => {
        await db.ready;
        let duplicate = false;
        let gasResult = null;

        // Primary Google Apps Script submission when configured
        if (intake.gasConfigured()) {
            gasResult = await intake.submitToGoogleAppsScript({
                ...fields,
                whatsapp: fields.mobile,
                applicationId: identity.id,
                requestHash: identity.fingerprint,
                resumeBase64: req.file.buffer.toString('base64'),
                resumeFileName: req.file.originalname,
                resumeMimeType: req.file.mimetype
            });
            duplicate = Boolean(gasResult?.duplicate);
        }

        // Database persistence when db is available
        if (db.available) {
            const existing = await first('SELECT request_hash FROM applications WHERE application_id=?', [identity.id]);
            if (existing) {
                if (existing.request_hash !== identity.fingerprint) throw httpError(409, 'This retry could not be matched to your submission. Please start a new application.');
                duplicate = true;
            } else {
                const fileId = crypto.randomUUID();
                try {
                    await db.batch([
                        { sql: 'INSERT INTO stored_files (id,bytes,mime_type,filename,private) VALUES (?,?,?,?,1)', args: [fileId, req.file.buffer, req.file.mimetype, req.file.originalname] },
                        { sql: 'INSERT INTO applications (application_id,request_hash,job_id,name,mobile,email,city,qualification,experience,resume_url,resume_file_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)', args: [identity.id, identity.fingerprint, fields.job_id, fields.name, fields.mobile, fields.email, fields.city, fields.qualification, fields.experience, gasResult?.resumeUrl || `/api/admin/applications/${identity.id}/resume`, fileId] }
                    ]);
                } catch (error) {
                    const concurrent = await first('SELECT request_hash FROM applications WHERE application_id=?', [identity.id]);
                    if (!concurrent || concurrent.request_hash !== identity.fingerprint) throw error;
                    duplicate = true;
                }
            }
        } else if (!intake.gasConfigured()) {
            throw httpError(503, 'Online applications are temporarily unavailable. Please contact +91 94205 12501 for help.', 'STORAGE_UNAVAILABLE');
        }

        const notifications = duplicate ? { admin: 'not_repeated', applicant: 'not_repeated' } : await intake.notifyApplication(fields, req.file, identity.id);
        return {
            success: true,
            applicationId: identity.id,
            duplicate,
            resumeName: req.file.originalname,
            resumeUrl: gasResult?.resumeUrl || undefined,
            message: duplicate ? 'Your application was already recorded.' : 'Your application has been recorded. Receipt does not guarantee an interview or selection.',
            notifications
        };
    };
    let pending = inFlight.get(identity.id);
    if (!pending) { pending = save(); inFlight.set(identity.id,pending); }
    try { res.status(201).json(await pending); } finally { if (inFlight.get(identity.id) === pending) inFlight.delete(identity.id); }
}));
app.get('/api/applications', verifyToken, asyncRoute(async (req, res) => {
    const applications = await rows('SELECT * FROM applications ORDER BY id DESC');
    res.json(applications.map(({request_hash,resume_file_id,...item}) => { const job = sourceJobs().find(j=>Number(j.id)===item.job_id); return {...item,job_title:job?.title || 'General career enquiry',job_company:job?.company || ''}; }));
}));
app.get('/api/admin/applications/:id/resume', verifyToken, asyncRoute(async (req,res) => {
    const item = await first('SELECT f.* FROM stored_files f JOIN applications a ON a.resume_file_id=f.id WHERE a.application_id=? OR CAST(a.id AS TEXT)=?',[req.params.id,req.params.id]);
    if (!item) throw httpError(404,'Resume not found.');
    res.type(item.mime_type).attachment(item.filename).send(Buffer.from(item.bytes));
}));
app.put('/api/applications/:id/status', verifyToken, asyncRoute(async (req,res) => {
    const result = await db.query('UPDATE applications SET status=?,notes=? WHERE id=?',[enumValue(req.body.status,['Pending','Reviewed','Shortlisted','Interview Scheduled','Selected','Rejected','Placed'],'Pending'),text(req.body.notes,4000),positiveId(req.params.id)]);
    if (!result.changes) throw httpError(404,'Application not found.'); res.json({message:'Application updated.'});
}));
app.get('/api/admin/admission-enquiries', verifyToken, asyncRoute(async(req,res)=>res.json(await rows('SELECT * FROM admission_enquiries ORDER BY id DESC'))));
app.put('/api/admin/admission-enquiries/:id', verifyToken, asyncRoute(async(req,res)=>{
    const result=await db.query('UPDATE admission_enquiries SET status=?,notes=? WHERE id=?',[enumValue(req.body.status,['New','Contacted','Counselling','In Progress','Converted','Closed'],'New'),text(req.body.notes,4000),positiveId(req.params.id)]);
    if(!result.changes) throw httpError(404,'Enquiry not found.'); res.json({message:'Enquiry updated.'});
}));
app.delete('/api/admin/admission-enquiries/:id',verifyToken,asyncRoute(async(req,res)=>{const result=await db.query('DELETE FROM admission_enquiries WHERE id=?',[positiveId(req.params.id)]);if(!result.changes)throw httpError(404,'Enquiry not found.');res.json({message:'Enquiry deleted.'});}));
app.get('/api/admin/test-email',verifyToken,(req,res)=>res.json({configured:Boolean(intake.smtpConfig()),message:'Configuration check only. No email was sent.'}));
app.post('/api/indexnow/submit',verifyToken,asyncRoute(async(req,res)=>{
    const urls=req.body.urls;
    if(!Array.isArray(urls)||!urls.length||urls.length>100)throw httpError(400,'Supply between 1 and 100 public site URLs.');
    for(const value of urls){let u;try{u=new URL(value);}catch{throw httpError(400,'Invalid site URL.');}if(u.origin!=='https://planbcareers.in'||u.username||u.password||u.hash||u.pathname.startsWith('/api')||u.pathname.startsWith('/admin'))throw httpError(400,'Only public planbcareers.in URLs can be submitted.');}
    const key='7f2e1a498b3c419fa82b5e90d12e847c';
    const response=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host:'planbcareers.in',key,keyLocation:`https://planbcareers.in/${key}.txt`,urlList:urls}),signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw httpError(502,'IndexNow did not accept the submission.');res.json({success:true,submitted:urls.length,message:'Submitted. Search engines decide whether and when to index each URL.'});
}));

app.get('/api/trust/verify-candidate',(req,res)=>res.status(410).json({error:'Public candidate lookup has been retired to protect applicant privacy. Contact our team for authorised verification.'}));
app.get('/api/trust/visitor',(req,res)=>res.json({available:false,visitorId:null,onlineVisitors:null,todayVisitors:null,pageViews:null,status:'Unavailable'}));
// Publish testimonials and activity only after an explicit provenance review of existing records.
app.get('/api/trust/activity',(req,res)=>res.json([]));
app.get('/api/trust/reviews',(req,res)=>res.json([]));
app.get('/api/trust/galleries/:category',(req,res)=>res.json([]));
app.get('/api/images/:folder',(req,res)=>{
    const knownFolders = ['office','founder','team','receipts','salary','logos','payment-proofs','certificates','offer-letters','reviews'];
    if (!knownFolders.includes(req.params.folder)) return res.status(404).json({error:'Gallery not found.'});
    // The reviewed publication manifest is the only source; never enumerate source folders.
    const manifestPath = path.join(__dirname, 'data', 'media-manifest.json');
    let manifest = [];
    if (fs.existsSync(manifestPath)) { try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch {} }
    const entries = Array.isArray(manifest) ? manifest : [];
    res.json(entries.filter(entry => entry && entry.approved === true && entry.folder === req.params.folder && /^\/(?:assets|images)\/[a-zA-Z0-9_./%-]+\.(?:webp|avif|png|jpe?g)$/.test(entry.url || '')).map(entry => entry.url));
});
async function storeMedia(file,category){
    await requireStorage(); if(!file?.buffer?.length)throw httpError(400,'Select one file no larger than 3 MB.');
    const extension=path.extname(file.originalname).toLowerCase();
    let bytes=file.buffer,mime,filename;
    const id=crypto.randomUUID();
    if(['.jpg','.jpeg','.png','.webp','.gif'].includes(extension)){
        try{bytes=await sharp(bytes,{limitInputPixels:25000000}).rotate().resize({width:1920,height:1920,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer();}catch{throw httpError(400,'The image could not be decoded. Use a valid JPG, PNG, GIF or WebP image.');}
        mime='image/webp';filename=id+'.webp';
    }else if(extension==='.pdf'&&bytes.subarray(0,5).toString()==='%PDF-'){mime='application/pdf';filename=id+'.pdf';}
    else if(extension==='.mp4'&&bytes.length>12&&bytes.subarray(4,8).toString()==='ftyp'){mime='video/mp4';filename=id+'.mp4';}
    else throw httpError(400,'Use a valid JPG, PNG, GIF, WebP, PDF or MP4 file.');
    const url='/api/media/'+id;
    await db.batch([{sql:'INSERT INTO stored_files (id,bytes,mime_type,filename,private) VALUES (?,?,?,?,0)',args:[id,bytes,mime,filename]},{sql:'INSERT INTO media (filename,original_name,category,mime_type,size,url,file_id) VALUES (?,?,?,?,?,?,?)',args:[filename,text(file.originalname,120),required(category,'Category',100),mime,bytes.length,url,id]}]);
    const record=await first('SELECT id FROM media WHERE file_id=?',[id]);return{id:record.id,url,name:text(file.originalname,120)};
}
app.post('/api/admin/media',verifyToken,upload.array('files',1),asyncRoute(async(req,res)=>{const result=await storeMedia(req.files?.[0],req.body.category);res.status(201).json({message:'File stored.',files:[result]});}));
app.post('/api/admin/galleries',verifyToken,upload.single('image'),asyncRoute(async(req,res)=>{const result=await storeMedia(req.file,req.body.category);res.status(201).json({...result,message:'Image stored.'});}));
app.get('/api/media/:id',asyncRoute(async(req,res)=>{
    if(!/^[a-f0-9-]{36}$/.test(req.params.id))throw httpError(404,'Media not found.');
    const item=await first('SELECT bytes,mime_type,filename FROM stored_files WHERE id=? AND private=0',[req.params.id]);if(!item)throw httpError(404,'Media not found.');
    res.set('Content-Security-Policy',"default-src 'none'; sandbox").type(item.mime_type);
    if(item.mime_type==='application/pdf')res.attachment(item.filename);res.send(Buffer.from(item.bytes));
}));
app.get('/api/admin/media',verifyToken,asyncRoute(async(req,res)=>res.json(await rows('SELECT * FROM media'+(req.query.category?' WHERE category=?':'')+' ORDER BY id DESC',req.query.category?[text(req.query.category,100)]:[]))));
app.delete('/api/admin/media/:id',verifyToken,asyncRoute(async(req,res)=>{
    const id=positiveId(req.params.id),item=await first('SELECT file_id FROM media WHERE id=?',[id]);if(!item)throw httpError(404,'Media not found.');
    await db.batch([{sql:'DELETE FROM media WHERE id=?',args:[id]},{sql:'DELETE FROM stored_files WHERE id=? AND private=0',args:[item.file_id]}]);res.json({message:'Media deleted.'});
}));
app.put('/api/admin/media/:id',verifyToken,asyncRoute(async(req,res)=>{const result=await db.query('UPDATE media SET original_name=?,category=? WHERE id=?',[required(req.body.original_name,'Name',120),required(req.body.category,'Category',100),positiveId(req.params.id)]);if(!result.changes)throw httpError(404,'Media not found.');res.json({message:'Media updated.'});}));
app.get('/api/public/team',asyncRoute(async(req,res)=>res.json(await publicRows("SELECT * FROM team_members WHERE status='Active' ORDER BY display_order,id DESC"))));
function teamFields(body){return[required(body.name,'Name'),required(body.designation,'Designation'),text(body.mobile,30),email(body.email),safeUrl(body.linkedin),safeUrl(body.instagram),text(body.bio,4000),safeUrl(body.photo_url),Number(body.display_order)||0,enumValue(body.status,['Active','Inactive'],'Active')];}
app.post('/api/admin/team',verifyToken,asyncRoute(async(req,res)=>{const result=await db.query('INSERT INTO team_members (name,designation,mobile,email,linkedin,instagram,bio,photo_url,display_order,status) VALUES (?,?,?,?,?,?,?,?,?,?)',teamFields(req.body));res.status(201).json({id:result.lastID,message:'Team member added.'});}));
app.put('/api/admin/team/:id',verifyToken,asyncRoute(async(req,res)=>{const result=await db.query('UPDATE team_members SET name=?,designation=?,mobile=?,email=?,linkedin=?,instagram=?,bio=?,photo_url=?,display_order=?,status=? WHERE id=?',[...teamFields(req.body),positiveId(req.params.id)]);if(!result.changes)throw httpError(404,'Team member not found.');res.json({message:'Team member updated.'});}));
app.delete('/api/admin/team/:id',verifyToken,asyncRoute(async(req,res)=>{const result=await db.query('DELETE FROM team_members WHERE id=?',[positiveId(req.params.id)]);if(!result.changes)throw httpError(404,'Team member not found.');res.json({message:'Team member deleted.'});}));
app.get('/api/public/success-stories',(req,res)=>res.json([]));
app.post('/api/admin/success-stories',verifyToken,(req,res)=>res.status(409).json({error:'Success-story publication requires documented candidate consent and an approved, redacted public record.'}));
app.delete('/api/admin/success-stories/:id',verifyToken,asyncRoute(async(req,res)=>{const result=await db.query('DELETE FROM success_stories WHERE id=?',[positiveId(req.params.id)]);if(!result.changes)throw httpError(404,'Success story not found.');res.json({message:'Success story deleted.'});}));

// Interview Academy public, candidate-session & admin routes (Sprint 1 + Sprint 2)
function academySlug(value) {
  const base = String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  return base || `course-${crypto.randomBytes(3).toString('hex')}`;
}
function affectedCount(result) {
  return Number(result?.changes ?? result?.rowsAffected ?? 0);
}
const academySigningSecret = retrySecret;
const candidateAuthConfigured = !(process.env.VERCEL || process.env.NODE_ENV === 'production') || Boolean(stableRetrySecret);
const candidateCookieOptions = { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 };

function setCandidateCookie(res, candidateEmail) {
  if (!candidateAuthConfigured) return null;
  const token = jwt.sign(
    { role: 'candidate', email: String(candidateEmail).toLowerCase() },
    academySigningSecret,
    { expiresIn: '7d', issuer: 'planbcareers', audience: 'planb-academy', algorithm: 'HS256' }
  );
  res.cookie('pb_academy', token, candidateCookieOptions);
  return token;
}

function readCandidateEmail(req) {
  if (!candidateAuthConfigured) return null;
  const headerToken = text(req.headers['x-academy-token'], 1000);
  const cookie = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('pb_academy='))?.slice(11);
  const token = headerToken || cookie;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, academySigningSecret, { algorithms: ['HS256'], issuer: 'planbcareers', audience: 'planb-academy' });
    return decoded?.role === 'candidate' && decoded?.email ? String(decoded.email).toLowerCase() : null;
  } catch {
    return null;
  }
}

function requireCandidateEmail(req) {
  const candidateEmail = readCandidateEmail(req);
  if (!candidateEmail) throw httpError(401, 'Enrol or resume your candidate session with your email and enrolment reference to continue.');
  return candidateEmail;
}

function isPremiumCourseUnlocked(course, enrollment) {
  if (!course) return false;
  if (String(course.access_type || 'FREE').toUpperCase() === 'FREE') return true;
  if (!enrollment) return false;
  return Number(enrollment.access_granted) === 1 && String(enrollment.payment_status) === 'Paid' && enrollment.status !== 'Revoked';
}

async function computeCourseProgress(enrollmentId, courseId) {
  const mandatoryRows = await rows('SELECT id FROM academy_lessons WHERE course_id=? AND is_mandatory=1', [courseId]);
  const completedRows = await rows('SELECT lesson_id FROM academy_lesson_progress WHERE enrollment_id=?', [enrollmentId]);
  const completedSet = new Set(completedRows.map(r => Number(r.lesson_id)));
  const mandatoryIds = mandatoryRows.map(r => Number(r.id));
  const mandatoryCompleted = mandatoryIds.filter(id => completedSet.has(id)).length;
  return {
    mandatoryTotal: mandatoryIds.length,
    mandatoryCompleted,
    allMandatoryCompleted: mandatoryIds.length > 0 && mandatoryCompleted >= mandatoryIds.length,
    completedLessonIds: [...completedSet]
  };
}

function formatVerificationUrl(certificateId) {
  return `https://planbcareers.in/verify-certificate?id=${encodeURIComponent(certificateId)}`;
}

async function issueVerifiedCertificate(enrollment, course, attempt, progress) {
  if (!enrollment || !course || !attempt) return { issued: false, certificate: null, reason: 'Enrolment and graded attempt are required.' };
  if (!isPremiumCourseUnlocked(course, enrollment)) {
    return { issued: false, certificate: null, reason: 'Verified payment or authorised enrolment is required before issuing a certificate for this premium course.' };
  }
  if (!progress.allMandatoryCompleted) {
    return { issued: false, certificate: null, reason: `Complete all mandatory lessons (${progress.mandatoryCompleted}/${progress.mandatoryTotal}) before certificate issuance.` };
  }
  const threshold = Number(course.passing_percentage || 70);
  if (Number(attempt.score_percentage) < threshold || Number(attempt.passed) !== 1) {
    return { issued: false, certificate: null, reason: `Score ${attempt.score_percentage}% is below the required ${threshold}% passing score.` };
  }
  const existing = await first(
    'SELECT * FROM academy_certificates WHERE enrollment_id=? OR (LOWER(candidate_email)=LOWER(?) AND course_id=?)',
    [enrollment.id, enrollment.candidate_email, course.id]
  );
  if (existing) {
    return {
      issued: false,
      alreadyIssued: true,
      certificate: { ...existing, verification_url: formatVerificationUrl(existing.certificate_id) },
      reason: 'Certificate already issued for this candidate and course.'
    };
  }
  const certificateId = `PBC-${new Date().getUTCFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  await db.query(
    'INSERT INTO academy_certificates (certificate_id, enrollment_id, course_id, attempt_id, candidate_name, candidate_email, course_title, score_percentage, passing_percentage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [certificateId, enrollment.id, course.id, attempt.id, enrollment.candidate_name, enrollment.candidate_email.toLowerCase(), course.title, Number(attempt.score_percentage), threshold]
  );
  const created = await first('SELECT * FROM academy_certificates WHERE certificate_id=?', [certificateId]);
  return {
    issued: true,
    alreadyIssued: false,
    certificate: { ...created, verification_url: formatVerificationUrl(certificateId) },
    reason: 'Certificate issued.'
  };
}

function parseCourseAdminPayload(body) {
  const title = required(body.title, 'Course title', 160);
  const category = enumValue(body.category, academyData.COURSE_CATEGORIES, academyData.COURSE_CATEGORIES[0]);
  const description = required(body.description, 'Course description', 1000);
  const level = enumValue(body.level, academyData.COURSE_LEVELS, 'Beginner');
  const duration = required(body.duration, 'Course duration', 80);
  const thumbnail_key = enumValue(body.thumbnail_key, ['hr', 'support', 'sales', 'voice', 'chat', 'english', 'freshers', 'resume'], 'hr');
  const access_type = enumValue(body.access_type ? String(body.access_type).toUpperCase() : 'FREE', ['FREE', 'PREMIUM'], 'FREE');
  const rawPrice = Number(body.price ?? 0);
  if (!Number.isFinite(rawPrice) || rawPrice < 0 || rawPrice > 100000) throw httpError(400, 'Enter a valid non-negative course price.');
  if (access_type === 'PREMIUM' && rawPrice <= 0) throw httpError(400, 'Premium courses must have a price greater than 0.');
  const price = access_type === 'FREE' ? 0 : Math.round(rawPrice * 100) / 100;
  let original_price = null;
  if (body.original_price !== undefined && body.original_price !== null && String(body.original_price).trim() !== '') {
    const op = Number(body.original_price);
    if (!Number.isFinite(op) || op < 0 || op > 100000) throw httpError(400, 'Enter a valid optional original price.');
    original_price = op > 0 ? Math.round(op * 100) / 100 : null;
  }
  const rawPassing = body.passing_percentage !== undefined && String(body.passing_percentage).trim() !== '' ? Number(body.passing_percentage) : 70;
  if (!Number.isInteger(rawPassing) || rawPassing < 1 || rawPassing > 100) throw httpError(400, 'Passing percentage must be a whole number from 1 to 100.');
  const status = enumValue(body.status, ['Published', 'Draft', 'Archived'], 'Published');
  return { title, category, description, level, duration, thumbnail_key, access_type, price, original_price, passing_percentage: rawPassing, status };
}

app.get('/api/academy/courses', asyncRoute(async (req, res) => {
  const filters = { category: text(req.query.category, 80), level: text(req.query.level, 40), access_type: text(req.query.access_type, 20), q: text(req.query.q, 120) };
  await db.ready;
  if (db.available) {
    const dbCourses = await rows(`
      SELECT c.id, c.slug, c.title, c.category, c.description, c.level, c.duration, c.thumbnail_key,
             c.access_type, c.price, c.original_price, c.passing_percentage, c.status, c.created_at,
             (SELECT COUNT(*) FROM academy_lessons l WHERE l.course_id = c.id) AS lesson_count,
             (SELECT COUNT(*) FROM academy_lessons l WHERE l.course_id = c.id AND l.is_mandatory = 1) AS mandatory_lesson_count,
             (SELECT COUNT(*) FROM academy_assessment_questions q WHERE q.course_id = c.id) AS assessment_question_count
      FROM academy_courses c WHERE c.status='Published' ORDER BY c.id ASC
    `);
    return res.json({ source: 'database', courses: academyData.filterCourses(dbCourses, filters) });
  }
  return res.json({ source: 'fallback', courses: academyData.filterCourses(academyData.INITIAL_COURSES, filters) });
}));

app.get('/api/academy/questions', asyncRoute(async (req, res) => {
  const filters = { category: text(req.query.category, 80), difficulty: text(req.query.difficulty, 40), q: text(req.query.q, 120) };
  await db.ready;
  if (db.available) {
    const dbQuestions = await rows("SELECT id, question_text, category, difficulty, answer_structure, improvement_tips, status, created_at FROM academy_questions WHERE status='Published' ORDER BY id ASC");
    return res.json({ source: 'database', questions: academyData.filterQuestions(dbQuestions, filters) });
  }
  return res.json({ source: 'fallback', questions: academyData.filterQuestions(academyData.INITIAL_QUESTIONS, filters) });
}));

app.get('/api/academy/session', asyncRoute(async (req, res) => {
  const candidateEmail = readCandidateEmail(req);
  if (!candidateEmail) return res.json({ authenticated: false, candidateEmail: null, enrollments: [], lessonProgress: [], attempts: [], certificates: [] });
  await db.ready;
  if (!db.available) return res.json({ authenticated: false, candidateEmail: null, enrollments: [], lessonProgress: [], attempts: [], certificates: [] });
  const enrollments = await rows(`
    SELECT e.id, e.enrollment_ref, e.course_id, e.candidate_name, e.payment_status, e.access_granted, e.status, e.created_at,
           c.title AS course_title, c.access_type, c.price, c.passing_percentage
    FROM academy_enrollments e
    JOIN academy_courses c ON c.id = e.course_id
    WHERE LOWER(e.candidate_email)=LOWER(?) ORDER BY e.id DESC
  `, [candidateEmail]);
  const enrollmentIds = enrollments.map(e => Number(e.id));
  const lessonProgress = enrollmentIds.length
    ? await rows(`SELECT enrollment_id, lesson_id, completed_at FROM academy_lesson_progress WHERE enrollment_id IN (${enrollmentIds.map(() => '?').join(',')})`, enrollmentIds)
    : [];
  const attempts = enrollmentIds.length
    ? await rows(`SELECT id, attempt_ref, enrollment_id, course_id, score_marks, total_marks, score_percentage, passing_percentage, passed, submitted_at FROM academy_assessment_attempts WHERE enrollment_id IN (${enrollmentIds.map(() => '?').join(',')}) ORDER BY id DESC`, enrollmentIds)
    : [];
  const certificates = await rows('SELECT certificate_id, course_id, candidate_name, course_title, score_percentage, passing_percentage, issued_at, revoked FROM academy_certificates WHERE LOWER(candidate_email)=LOWER(?) ORDER BY id DESC', [candidateEmail]);
  res.json({
    authenticated: true,
    candidateEmail,
    enrollments,
    lessonProgress,
    attempts,
    certificates: certificates.map(c => ({ ...c, verification_url: formatVerificationUrl(c.certificate_id) }))
  });
}));

app.post('/api/academy/session/resume', academyEnrollLimit, asyncRoute(async (req, res) => {
  if (!candidateAuthConfigured) throw httpError(503, 'Candidate session signing is not configured.', 'STORAGE_CONFIGURATION');
  const candidate_email = email(req.body.candidate_email);
  if (!candidate_email) throw httpError(400, 'Enter a valid email address.');
  const enrollment_ref = required(req.body.enrollment_ref, 'Enrolment reference', 64).toUpperCase();
  await requireStorage();
  const enrollment = await first(
    'SELECT id, enrollment_ref, candidate_name, candidate_email, course_id FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND UPPER(enrollment_ref)=?',
    [candidate_email, enrollment_ref]
  );
  if (!enrollment) throw httpError(401, 'Email address and enrolment reference did not match an existing record.');
  const token = setCandidateCookie(res, enrollment.candidate_email);
  res.json({ success: true, candidateEmail: enrollment.candidate_email, candidateName: enrollment.candidate_name, token });
}));

app.post('/api/academy/session/logout', (req, res) => {
  res.clearCookie('pb_academy', { ...candidateCookieOptions, maxAge: undefined }).json({ success: true });
});

app.post('/api/academy/enrollments', academyEnrollLimit, asyncRoute(async (req, res) => {
  const candidate_name = required(req.body.candidate_name, 'Full name', 120);
  const candidate_email = email(req.body.candidate_email);
  if (!candidate_email) throw httpError(400, 'Enter a valid email address.');
  const candidate_mobile = phone(req.body.candidate_mobile);
  if (!candidate_mobile) throw httpError(400, 'Enter a valid 10-digit Indian mobile number.');
  const course_id = positiveId(req.body.course_id);
  await requireStorage();
  const course = await first("SELECT id, title, access_type, price, passing_percentage, status FROM academy_courses WHERE id=? AND status='Published'", [course_id]);
  if (!course) throw httpError(404, 'Selected course is not available.');
  const normalizedEmail = candidate_email.toLowerCase();
  const existing = await first('SELECT enrollment_ref FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [normalizedEmail, course_id]);
  if (existing) throw httpError(409, 'This email is already enrolled in the selected course.');
  const priorForEmail = await first('SELECT id FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) LIMIT 1', [normalizedEmail]);
  const isPremium = String(course.access_type || 'FREE').toUpperCase() === 'PREMIUM';
  const payment_status = isPremium ? 'Pending Payment' : 'Not Required';
  const access_granted = isPremium ? 0 : 1;
  const enrollmentStatus = isPremium ? 'Pending Payment' : 'Enrolled';
  const enrollmentRef = 'PBA-' + crypto.randomBytes(8).toString('hex').toUpperCase();
  let enrollmentId = 0;
  try {
    const result = await db.query(
      'INSERT INTO academy_enrollments (enrollment_ref, course_id, candidate_name, candidate_email, candidate_mobile, payment_status, access_granted, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [enrollmentRef, course_id, candidate_name, normalizedEmail, candidate_mobile, payment_status, access_granted, enrollmentStatus]
    );
    enrollmentId = Number(result?.lastInsertRowid ?? result?.lastID ?? 0);
    if (!enrollmentId) {
      const inserted = await first('SELECT id FROM academy_enrollments WHERE enrollment_ref=?', [enrollmentRef]);
      enrollmentId = Number(inserted?.id || 0);
    }
    if (isPremium && enrollmentId) {
      const paymentRef = 'PAY-' + crypto.randomBytes(6).toString('hex').toUpperCase();
      await db.query(
        'INSERT INTO academy_payments (enrollment_id, course_id, provider, amount, currency, payment_ref, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [enrollmentId, course_id, 'modular-manual', Number(course.price || 0), 'INR', paymentRef, 'Pending', 'Awaiting verified payment before granting premium access.']
      );
    }
  } catch (err) {
    if (String(err?.code || err?.message || '').includes('CONSTRAINT') || String(err?.message || '').includes('UNIQUE')) {
      throw httpError(409, 'This email is already enrolled in the selected course.');
    }
    throw err;
  }
  const activeEmail = readCandidateEmail(req);
  let sessionToken = null;
  const canBindSession = candidateAuthConfigured && (!priorForEmail || activeEmail === normalizedEmail);
  if (canBindSession) sessionToken = setCandidateCookie(res, normalizedEmail);
  res.status(201).json({
    success: true,
    enrollmentId,
    enrollmentRef,
    courseId: course.id,
    courseTitle: course.title,
    accessType: isPremium ? 'PREMIUM' : 'FREE',
    accessGranted: access_granted === 1,
    paymentRequired: isPremium,
    paymentStatus: payment_status,
    price: Number(course.price || 0),
    sessionActive: Boolean(canBindSession),
    ...(sessionToken ? { token: sessionToken } : {}),
    message: isPremium
      ? 'Enrolment recorded as Pending Payment. Premium lessons remain locked until payment is verified.'
      : 'Course enrolment recorded.'
  });
}));

app.post('/api/academy/payments/initiate', academyEnrollLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const course_id = positiveId(req.body.course_id);
  const provider = enumValue(req.body.provider, ['modular-manual', 'upi-verification', 'gateway-pending'], 'modular-manual');
  await requireStorage();
  const course = await first("SELECT id, title, access_type, price FROM academy_courses WHERE id=? AND status='Published'", [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  if (String(course.access_type || 'FREE').toUpperCase() !== 'PREMIUM') {
    throw httpError(400, 'Payment is not required for FREE courses.');
  }
  const enrollment = await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course_id]);
  if (!enrollment) throw httpError(404, 'Enrol in the course first before creating a payment reference.');
  if (Number(enrollment.access_granted) === 1 && enrollment.payment_status === 'Paid') {
    return res.json({ success: true, alreadyPaid: true, status: 'Verified', message: 'Your access to this premium course is already active.' });
  }
  const pending = await first("SELECT * FROM academy_payments WHERE enrollment_id=? AND status='Pending' ORDER BY id DESC LIMIT 1", [enrollment.id]);
  if (pending) {
    return res.status(200).json({
      success: true,
      paymentRef: pending.payment_ref,
      provider: pending.provider,
      amount: pending.amount,
      currency: pending.currency,
      status: pending.status,
      message: 'Modular payment reference created. No payment transaction has been processed automatically; contact Plan B Careers with your reference for verification.'
    });
  }
  const paymentRef = 'PAY-' + crypto.randomBytes(6).toString('hex').toUpperCase();
  await db.query(
    'INSERT INTO academy_payments (enrollment_id, course_id, provider, amount, currency, payment_ref, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [enrollment.id, course.id, provider, Number(course.price || 0), 'INR', paymentRef, 'Pending', 'Modular pending payment reference; requires server/admin verification.']
  );
  res.status(201).json({
    success: true,
    paymentRef,
    provider,
    amount: Number(course.price || 0),
    currency: 'INR',
    status: 'Pending',
    message: 'Modular payment reference recorded as Pending. Access stays locked until payment is verified.'
  });
}));

app.get('/api/academy/courses/:id/lessons', asyncRoute(async (req, res) => {
  const course_id = positiveId(req.params.id);
  await requireStorage();
  const course = await first("SELECT id, slug, title, category, description, level, duration, access_type, price, original_price, passing_percentage, status FROM academy_courses WHERE id=? AND status='Published'", [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const lessonRows = await rows('SELECT id, course_id, lesson_order, is_mandatory, is_free_preview, title, summary, content_body FROM academy_lessons WHERE course_id=? ORDER BY lesson_order ASC, id ASC', [course_id]);
  const candidateEmail = readCandidateEmail(req);
  const enrollment = candidateEmail
    ? await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course_id])
    : null;
  const courseUnlocked = isPremiumCourseUnlocked(course, enrollment);
  const progress = enrollment ? await computeCourseProgress(enrollment.id, course_id) : { mandatoryTotal: lessonRows.filter(l => Number(l.is_mandatory) === 1).length, mandatoryCompleted: 0, allMandatoryCompleted: false, completedLessonIds: [] };
  const completedSet = new Set(progress.completedLessonIds);
  const lessons = lessonRows.map(lesson => {
    const canRead = courseUnlocked || Number(lesson.is_free_preview) === 1;
    return {
      id: lesson.id,
      course_id: lesson.course_id,
      lesson_order: lesson.lesson_order,
      is_mandatory: Number(lesson.is_mandatory) === 1,
      is_free_preview: Number(lesson.is_free_preview) === 1,
      title: lesson.title,
      summary: lesson.summary,
      locked: !canRead,
      completed: completedSet.has(Number(lesson.id)),
      content_body: canRead ? lesson.content_body : null
    };
  });
  res.json({
    course,
    enrolled: Boolean(enrollment),
    accessGranted: courseUnlocked,
    paymentStatus: enrollment?.payment_status || (String(course.access_type) === 'PREMIUM' ? 'Payment Required' : 'Not Required'),
    progress,
    lessons
  });
}));

app.get('/api/academy/lessons/:id', asyncRoute(async (req, res) => {
  const lessonId = positiveId(req.params.id);
  await requireStorage();
  const lesson = await first('SELECT * FROM academy_lessons WHERE id=?', [lessonId]);
  if (!lesson) throw httpError(404, 'Lesson not found.');
  const course = await first("SELECT * FROM academy_courses WHERE id=? AND status='Published'", [lesson.course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const candidateEmail = readCandidateEmail(req);
  const enrollment = candidateEmail
    ? await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course.id])
    : null;
  const canRead = isPremiumCourseUnlocked(course, enrollment) || Number(lesson.is_free_preview) === 1;
  if (!canRead) throw httpError(403, 'Premium lesson access requires verified payment or authorised enrolment.');
  res.json({
    lesson: {
      id: lesson.id,
      course_id: lesson.course_id,
      lesson_order: lesson.lesson_order,
      is_mandatory: Number(lesson.is_mandatory) === 1,
      is_free_preview: Number(lesson.is_free_preview) === 1,
      title: lesson.title,
      summary: lesson.summary,
      content_body: lesson.content_body
    }
  });
}));

app.post('/api/academy/lessons/:id/complete', academyEnrollLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const lessonId = positiveId(req.params.id);
  await requireStorage();
  const lesson = await first('SELECT * FROM academy_lessons WHERE id=?', [lessonId]);
  if (!lesson) throw httpError(404, 'Lesson not found.');
  const course = await first("SELECT * FROM academy_courses WHERE id=? AND status='Published'", [lesson.course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const enrollment = await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course.id]);
  if (!enrollment) throw httpError(403, 'Enrol in this course before recording lesson completion.');
  if (!isPremiumCourseUnlocked(course, enrollment)) {
    throw httpError(403, 'Premium course payment must be verified before completing lessons.');
  }
  await db.query('INSERT OR IGNORE INTO academy_lesson_progress (enrollment_id, lesson_id) VALUES (?, ?)', [enrollment.id, lessonId]);
  const progress = await computeCourseProgress(enrollment.id, course.id);
  res.json({ success: true, lessonId, ...progress });
}));

app.get('/api/academy/courses/:id/assessment', asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const course_id = positiveId(req.params.id);
  await requireStorage();
  const course = await first("SELECT id, title, access_type, passing_percentage, status FROM academy_courses WHERE id=? AND status='Published'", [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const enrollment = await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course_id]);
  if (!enrollment) throw httpError(403, 'Enrol in this course to access the final assessment.');
  if (!isPremiumCourseUnlocked(course, enrollment)) {
    throw httpError(403, 'Premium course access requires verified payment before attempting the assessment.');
  }
  // Security Rule C: NEVER return correct_option or explanation in public/pre-submission question API responses.
  const questions = await rows(
    'SELECT id, course_id, question_order, question_text, option_a, option_b, option_c, option_d, marks FROM academy_assessment_questions WHERE course_id=? ORDER BY question_order ASC, id ASC',
    [course_id]
  );
  const totalMarks = questions.reduce((sum, q) => sum + Number(q.marks || 1), 0);
  const progress = await computeCourseProgress(enrollment.id, course_id);
  const attempts = await rows(
    'SELECT id, attempt_ref, score_marks, total_marks, score_percentage, passing_percentage, passed, submitted_at FROM academy_assessment_attempts WHERE enrollment_id=? AND course_id=? ORDER BY id DESC',
    [enrollment.id, course_id]
  );
  const cert = await first('SELECT certificate_id, candidate_name, course_title, score_percentage, passing_percentage, issued_at, revoked FROM academy_certificates WHERE enrollment_id=?', [enrollment.id]);
  res.json({
    courseId: course.id,
    courseTitle: course.title,
    passingPercentage: Number(course.passing_percentage || 70),
    totalMarks,
    questions,
    progress,
    attempts,
    certificate: cert ? { ...cert, verification_url: formatVerificationUrl(cert.certificate_id) } : null
  });
}));

app.post('/api/academy/courses/:id/assessment/submit', academyEnrollLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const course_id = positiveId(req.params.id);
  await requireStorage();
  const course = await first("SELECT id, title, access_type, passing_percentage, status FROM academy_courses WHERE id=? AND status='Published'", [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const enrollment = await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course_id]);
  if (!enrollment) throw httpError(403, 'Enrol in this course before submitting an assessment.');
  if (!isPremiumCourseUnlocked(course, enrollment)) {
    throw httpError(403, 'Premium course payment verification is required before taking the assessment.');
  }
  const dbQuestions = await rows(
    'SELECT * FROM academy_assessment_questions WHERE course_id=? ORDER BY question_order ASC, id ASC',
    [course_id]
  );
  if (!dbQuestions.length) throw httpError(400, 'No assessment questions are configured for this course yet.');

  const rawAnswers = req.body.answers;
  const answerMap = new Map();
  if (Array.isArray(rawAnswers)) {
    for (const item of rawAnswers) {
      const qId = Number(item?.questionId ?? item?.question_id);
      const opt = String(item?.option ?? item?.selectedOption ?? '').toUpperCase();
      if (Number.isInteger(qId) && ['A', 'B', 'C', 'D'].includes(opt)) answerMap.set(qId, opt);
    }
  } else if (rawAnswers && typeof rawAnswers === 'object') {
    for (const [k, v] of Object.entries(rawAnswers)) {
      const qId = Number(k);
      const opt = String(v || '').toUpperCase();
      if (Number.isInteger(qId) && ['A', 'B', 'C', 'D'].includes(opt)) answerMap.set(qId, opt);
    }
  } else {
    throw httpError(400, 'Submit your selected MCQ answers.');
  }

  let scoreMarks = 0;
  let totalMarks = 0;
  const review = dbQuestions.map(q => {
    const marks = Number(q.marks || 1);
    totalMarks += marks;
    const selectedOption = answerMap.get(Number(q.id)) || null;
    const correctOption = String(q.correct_option).toUpperCase();
    const isCorrect = selectedOption === correctOption;
    if (isCorrect) scoreMarks += marks;
    return {
      questionId: q.id,
      questionText: q.question_text,
      selectedOption,
      correctOption,
      isCorrect,
      marksEarned: isCorrect ? marks : 0,
      maxMarks: marks,
      explanation: q.explanation
    };
  });

  const passingPercentage = Number(course.passing_percentage || 70);
  const scorePercentage = totalMarks > 0 ? Math.round((scoreMarks / totalMarks) * 10000) / 100 : 0;
  const passed = scorePercentage >= passingPercentage;
  const attemptRef = 'ATT-' + crypto.randomBytes(6).toString('hex').toUpperCase();
  const insertRes = await db.query(
    'INSERT INTO academy_assessment_attempts (attempt_ref, enrollment_id, course_id, score_marks, total_marks, score_percentage, passing_percentage, passed, answers_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [attemptRef, enrollment.id, course.id, scoreMarks, totalMarks, scorePercentage, passingPercentage, passed ? 1 : 0, JSON.stringify(Object.fromEntries(answerMap))]
  );
  const attemptId = Number(insertRes?.lastInsertRowid ?? insertRes?.lastID ?? 0);
  const attemptRow = attemptId
    ? await first('SELECT * FROM academy_assessment_attempts WHERE id=?', [attemptId])
    : await first('SELECT * FROM academy_assessment_attempts WHERE attempt_ref=?', [attemptRef]);
  const progress = await computeCourseProgress(enrollment.id, course.id);
  const certOutcome = await issueVerifiedCertificate(enrollment, course, attemptRow, progress);

  res.status(201).json({
    success: true,
    attempt: {
      attemptRef,
      scoreMarks,
      totalMarks,
      scorePercentage,
      passingPercentage,
      passed
    },
    progress,
    certificate: certOutcome.certificate,
    certificateIssued: certOutcome.issued,
    certificateAlreadyIssued: Boolean(certOutcome.alreadyIssued),
    eligibilityMessage: certOutcome.reason,
    review
  });
}));

app.post('/api/academy/courses/:id/certificate', academyEnrollLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const course_id = positiveId(req.params.id);
  await requireStorage();
  const course = await first("SELECT * FROM academy_courses WHERE id=? AND status='Published'", [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const enrollment = await first('SELECT * FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) AND course_id=?', [candidateEmail, course_id]);
  if (!enrollment) throw httpError(403, 'Enrolment in this course is required for certificate issuance.');
  if (!isPremiumCourseUnlocked(course, enrollment)) {
    throw httpError(403, 'Verified payment or authorised enrolment is required for this premium course.');
  }
  const existingCert = await first('SELECT * FROM academy_certificates WHERE enrollment_id=? OR (LOWER(candidate_email)=LOWER(?) AND course_id=?)', [enrollment.id, enrollment.candidate_email, course.id]);
  if (existingCert) {
    return res.status(409).json({
      success: false,
      error: 'Certificate has already been issued for this candidate and course.',
      certificate: { ...existingCert, verification_url: formatVerificationUrl(existingCert.certificate_id) }
    });
  }
  const progress = await computeCourseProgress(enrollment.id, course_id);
  if (!progress.allMandatoryCompleted) {
    throw httpError(403, `Complete all mandatory lessons (${progress.mandatoryCompleted}/${progress.mandatoryTotal}) before requesting a certificate.`);
  }
  const passingAttempt = await first(
    'SELECT * FROM academy_assessment_attempts WHERE enrollment_id=? AND course_id=? AND passed=1 AND score_percentage>=? ORDER BY score_percentage DESC, id DESC LIMIT 1',
    [enrollment.id, course_id, Number(course.passing_percentage || 70)]
  );
  if (!passingAttempt) {
    throw httpError(403, `A passing assessment score of at least ${Number(course.passing_percentage || 70)}% is required before certificate issuance.`);
  }
  const outcome = await issueVerifiedCertificate(enrollment, course, passingAttempt, progress);
  if (!outcome.issued) throw httpError(409, outcome.reason);
  res.status(201).json({ success: true, certificate: outcome.certificate, message: 'Verified certificate issued.' });
}));

app.get('/api/academy/certificates/:certificateId', asyncRoute(async (req, res) => {
  const certificateId = text(req.params.certificateId, 64).toUpperCase();
  if (!/^PBC-[A-Z0-9-]{4,40}$/.test(certificateId)) throw httpError(400, 'Enter a valid certificate ID (e.g., PBC-2026-XXXXXXXX).');
  await requireStorage();
  const cert = await first(
    'SELECT certificate_id, course_id, candidate_name, course_title, score_percentage, passing_percentage, issued_at, revoked FROM academy_certificates WHERE UPPER(certificate_id)=?',
    [certificateId]
  );
  if (!cert) throw httpError(404, 'Certificate record was not found.');
  res.json({
    verified: Number(cert.revoked) !== 1,
    status: Number(cert.revoked) === 1 ? 'Revoked' : 'Valid',
    certificate: {
      certificateId: cert.certificate_id,
      candidateName: cert.candidate_name,
      courseTitle: cert.course_title,
      scorePercentage: cert.score_percentage,
      passingPercentage: cert.passing_percentage,
      completionDate: cert.issued_at,
      issuer: 'Plan B Careers',
      verificationUrl: formatVerificationUrl(cert.certificate_id)
    }
  });
}));

app.get('/api/admin/academy/courses', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const courses = await rows(`
    SELECT c.id, c.slug, c.title, c.category, c.description, c.level, c.duration, c.thumbnail_key,
           c.access_type, c.price, c.original_price, c.passing_percentage, c.status, c.created_at,
           (SELECT COUNT(*) FROM academy_lessons l WHERE l.course_id = c.id) AS lesson_count,
           (SELECT COUNT(*) FROM academy_lessons l WHERE l.course_id = c.id AND l.is_mandatory = 1) AS mandatory_lesson_count,
           (SELECT COUNT(*) FROM academy_assessment_questions q WHERE q.course_id = c.id) AS assessment_question_count
    FROM academy_courses c ORDER BY c.id DESC
  `);
  res.json({ courses });
}));

app.post('/api/admin/academy/courses', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const payload = parseCourseAdminPayload(req.body);
  let slug = academySlug(req.body.slug || payload.title);
  const existingSlug = await first('SELECT id FROM academy_courses WHERE slug=?', [slug]);
  if (existingSlug) slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  const result = await db.query(
    'INSERT INTO academy_courses (slug, title, category, description, level, duration, thumbnail_key, access_type, price, original_price, passing_percentage, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [slug, payload.title, payload.category, payload.description, payload.level, payload.duration, payload.thumbnail_key, payload.access_type, payload.price, payload.original_price, payload.passing_percentage, payload.status]
  );
  const insertedId = Number(result?.lastInsertRowid ?? result?.lastID ?? 0);
  const course = insertedId ? await first('SELECT * FROM academy_courses WHERE id=?', [insertedId]) : { id: insertedId, slug, ...payload };
  res.status(201).json({ success: true, id: course?.id || insertedId, course, message: 'Course created.' });
}));

app.put('/api/admin/academy/courses/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const payload = parseCourseAdminPayload(req.body);
  const result = await db.query(
    'UPDATE academy_courses SET title=?, category=?, description=?, level=?, duration=?, thumbnail_key=?, access_type=?, price=?, original_price=?, passing_percentage=?, status=? WHERE id=?',
    [payload.title, payload.category, payload.description, payload.level, payload.duration, payload.thumbnail_key, payload.access_type, payload.price, payload.original_price, payload.passing_percentage, payload.status, id]
  );
  if (!affectedCount(result)) throw httpError(404, 'Course not found.');
  const course = await first('SELECT * FROM academy_courses WHERE id=?', [id]);
  res.json({ success: true, course, message: 'Course updated.' });
}));

app.get('/api/admin/academy/courses/:id/lessons', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const course_id = positiveId(req.params.id);
  const lessons = await rows('SELECT * FROM academy_lessons WHERE course_id=? ORDER BY lesson_order ASC, id ASC', [course_id]);
  res.json({ lessons });
}));

app.post('/api/admin/academy/courses/:id/lessons', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const course_id = positiveId(req.params.id);
  const course = await first('SELECT id FROM academy_courses WHERE id=?', [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const title = required(req.body.title, 'Lesson title', 160);
  const summary = required(req.body.summary, 'Lesson summary', 400);
  const content_body = required(req.body.content_body, 'Lesson content', 8000);
  const lesson_order = Math.max(1, Number(req.body.lesson_order) || 1);
  const is_mandatory = req.body.is_mandatory === false || req.body.is_mandatory === '0' || req.body.is_mandatory === 0 ? 0 : 1;
  const is_free_preview = req.body.is_free_preview === true || req.body.is_free_preview === '1' || req.body.is_free_preview === 1 ? 1 : 0;
  const result = await db.query(
    'INSERT INTO academy_lessons (course_id, lesson_order, is_mandatory, is_free_preview, title, summary, content_body) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [course_id, lesson_order, is_mandatory, is_free_preview, title, summary, content_body]
  );
  const insertedId = Number(result?.lastInsertRowid ?? result?.lastID ?? 0);
  const lesson = insertedId ? await first('SELECT * FROM academy_lessons WHERE id=?', [insertedId]) : null;
  res.status(201).json({ success: true, id: insertedId, lesson, message: 'Lesson added.' });
}));

app.put('/api/admin/academy/lessons/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const title = required(req.body.title, 'Lesson title', 160);
  const summary = required(req.body.summary, 'Lesson summary', 400);
  const content_body = required(req.body.content_body, 'Lesson content', 8000);
  const lesson_order = Math.max(1, Number(req.body.lesson_order) || 1);
  const is_mandatory = req.body.is_mandatory === false || req.body.is_mandatory === '0' || req.body.is_mandatory === 0 ? 0 : 1;
  const is_free_preview = req.body.is_free_preview === true || req.body.is_free_preview === '1' || req.body.is_free_preview === 1 ? 1 : 0;
  const result = await db.query(
    'UPDATE academy_lessons SET lesson_order=?, is_mandatory=?, is_free_preview=?, title=?, summary=?, content_body=? WHERE id=?',
    [lesson_order, is_mandatory, is_free_preview, title, summary, content_body, id]
  );
  if (!affectedCount(result)) throw httpError(404, 'Lesson not found.');
  const lesson = await first('SELECT * FROM academy_lessons WHERE id=?', [id]);
  res.json({ success: true, lesson, message: 'Lesson updated.' });
}));

app.delete('/api/admin/academy/lessons/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const result = await db.query('DELETE FROM academy_lessons WHERE id=?', [id]);
  if (!affectedCount(result)) throw httpError(404, 'Lesson not found.');
  res.json({ success: true, message: 'Lesson deleted.' });
}));

app.get('/api/admin/academy/courses/:id/assessment-questions', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const course_id = positiveId(req.params.id);
  const questions = await rows('SELECT * FROM academy_assessment_questions WHERE course_id=? ORDER BY question_order ASC, id ASC', [course_id]);
  res.json({ questions });
}));

app.post('/api/admin/academy/courses/:id/assessment-questions', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const course_id = positiveId(req.params.id);
  const course = await first('SELECT id FROM academy_courses WHERE id=?', [course_id]);
  if (!course) throw httpError(404, 'Course not found.');
  const question_text = required(req.body.question_text, 'Question text', 500);
  const option_a = required(req.body.option_a, 'Option A', 300);
  const option_b = required(req.body.option_b, 'Option B', 300);
  const option_c = required(req.body.option_c, 'Option C', 300);
  const option_d = required(req.body.option_d, 'Option D', 300);
  const correct_option = enumValue(String(req.body.correct_option || 'A').toUpperCase(), ['A', 'B', 'C', 'D'], 'A');
  const explanation = required(req.body.explanation, 'Answer explanation', 1000);
  const marks = Math.max(1, Math.min(20, Number(req.body.marks) || 1));
  const question_order = Math.max(1, Number(req.body.question_order) || 1);
  const result = await db.query(
    'INSERT INTO academy_assessment_questions (course_id, question_order, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, marks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [course_id, question_order, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, marks]
  );
  const insertedId = Number(result?.lastInsertRowid ?? result?.lastID ?? 0);
  const question = insertedId ? await first('SELECT * FROM academy_assessment_questions WHERE id=?', [insertedId]) : null;
  res.status(201).json({ success: true, id: insertedId, question, message: 'Assessment MCQ added.' });
}));

app.put('/api/admin/academy/assessment-questions/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const question_text = required(req.body.question_text, 'Question text', 500);
  const option_a = required(req.body.option_a, 'Option A', 300);
  const option_b = required(req.body.option_b, 'Option B', 300);
  const option_c = required(req.body.option_c, 'Option C', 300);
  const option_d = required(req.body.option_d, 'Option D', 300);
  const correct_option = enumValue(String(req.body.correct_option || 'A').toUpperCase(), ['A', 'B', 'C', 'D'], 'A');
  const explanation = required(req.body.explanation, 'Answer explanation', 1000);
  const marks = Math.max(1, Math.min(20, Number(req.body.marks) || 1));
  const question_order = Math.max(1, Number(req.body.question_order) || 1);
  const result = await db.query(
    'UPDATE academy_assessment_questions SET question_order=?, question_text=?, option_a=?, option_b=?, option_c=?, option_d=?, correct_option=?, explanation=?, marks=? WHERE id=?',
    [question_order, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, marks, id]
  );
  if (!affectedCount(result)) throw httpError(404, 'Assessment question not found.');
  const question = await first('SELECT * FROM academy_assessment_questions WHERE id=?', [id]);
  res.json({ success: true, question, message: 'Assessment MCQ updated.' });
}));

app.delete('/api/admin/academy/assessment-questions/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const result = await db.query('DELETE FROM academy_assessment_questions WHERE id=?', [id]);
  if (!affectedCount(result)) throw httpError(404, 'Assessment question not found.');
  res.json({ success: true, message: 'Assessment MCQ deleted.' });
}));

app.get('/api/admin/academy/questions', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const questions = await rows('SELECT id, question_text, category, difficulty, answer_structure, improvement_tips, status, created_at FROM academy_questions ORDER BY id DESC');
  res.json({ questions });
}));

app.post('/api/admin/academy/questions', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const question_text = required(req.body.question_text, 'Question text', 500);
  const category = enumValue(req.body.category, academyData.QUESTION_CATEGORIES, academyData.QUESTION_CATEGORIES[0]);
  const difficulty = enumValue(req.body.difficulty, academyData.QUESTION_DIFFICULTIES, 'Beginner');
  const answer_structure = required(req.body.answer_structure, 'Suggested answer structure', 1500);
  const improvement_tips = required(req.body.improvement_tips, 'Improvement tips', 1000);
  const status = enumValue(req.body.status, ['Published', 'Draft'], 'Published');
  const result = await db.query(
    'INSERT INTO academy_questions (question_text, category, difficulty, answer_structure, improvement_tips, status) VALUES (?, ?, ?, ?, ?, ?)',
    [question_text, category, difficulty, answer_structure, improvement_tips, status]
  );
  const insertedId = Number(result?.lastInsertRowid ?? result?.lastID ?? 0);
  const question = insertedId ? await first('SELECT id, question_text, category, difficulty, answer_structure, improvement_tips, status, created_at FROM academy_questions WHERE id=?', [insertedId]) : { id: insertedId, question_text, category, difficulty, answer_structure, improvement_tips, status };
  res.status(201).json({ success: true, id: question?.id || insertedId, question, message: 'Question added.' });
}));

app.put('/api/admin/academy/questions/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const question_text = required(req.body.question_text, 'Question text', 500);
  const category = enumValue(req.body.category, academyData.QUESTION_CATEGORIES, academyData.QUESTION_CATEGORIES[0]);
  const difficulty = enumValue(req.body.difficulty, academyData.QUESTION_DIFFICULTIES, 'Beginner');
  const answer_structure = required(req.body.answer_structure, 'Suggested answer structure', 1500);
  const improvement_tips = required(req.body.improvement_tips, 'Improvement tips', 1000);
  const status = enumValue(req.body.status, ['Published', 'Draft'], 'Published');
  const result = await db.query(
    'UPDATE academy_questions SET question_text=?, category=?, difficulty=?, answer_structure=?, improvement_tips=?, status=? WHERE id=?',
    [question_text, category, difficulty, answer_structure, improvement_tips, status, id]
  );
  if (!affectedCount(result)) throw httpError(404, 'Question not found.');
  const question = await first('SELECT id, question_text, category, difficulty, answer_structure, improvement_tips, status, created_at FROM academy_questions WHERE id=?', [id]);
  res.json({ success: true, question, message: 'Question updated.' });
}));

app.delete('/api/admin/academy/questions/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const result = await db.query('DELETE FROM academy_questions WHERE id=?', [id]);
  if (!affectedCount(result)) throw httpError(404, 'Question not found.');
  res.json({ success: true, message: 'Question deleted.' });
}));

app.get('/api/admin/academy/enrollments', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const enrollments = await rows(`
    SELECT e.id, e.enrollment_ref, e.course_id, COALESCE(c.title, 'Course #' || e.course_id) AS course_title,
           COALESCE(c.access_type, 'FREE') AS course_access_type, COALESCE(c.price, 0) AS course_price,
           e.candidate_name, e.candidate_email, e.candidate_mobile,
           e.payment_status, e.access_granted, e.authorized_at, e.status, e.created_at
    FROM academy_enrollments e
    LEFT JOIN academy_courses c ON c.id = e.course_id
    ORDER BY e.id DESC LIMIT 200
  `);
  res.json({ enrollments });
}));

app.post('/api/admin/academy/enrollments/:id/authorize', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const action = enumValue(req.body.action, ['authorize', 'revoke'], 'authorize');
  const enrollment = await first('SELECT * FROM academy_enrollments WHERE id=?', [id]);
  if (!enrollment) throw httpError(404, 'Enrolment record not found.');
  const course = await first('SELECT * FROM academy_courses WHERE id=?', [enrollment.course_id]);
  if (action === 'revoke') {
    await db.query(
      "UPDATE academy_enrollments SET access_granted=0, payment_status='Pending Payment', status='Revoked' WHERE id=?",
      [id]
    );
    return res.json({ success: true, message: 'Course access revoked.' });
  }
  const paymentRef = required(req.body.payment_ref || ('ADM-' + crypto.randomBytes(4).toString('hex').toUpperCase()), 'Payment verification reference', 80);
  const notes = text(req.body.notes, 400) || 'Verified and authorised by Plan B Careers administrator.';
  const now = new Date().toISOString();
  await db.query(
    "UPDATE academy_enrollments SET payment_status='Paid', access_granted=1, authorized_by_admin_id=?, authorized_at=?, status='Enrolled' WHERE id=?",
    [req.adminId, now, id]
  );
  const existingPay = await first('SELECT id FROM academy_payments WHERE enrollment_id=? ORDER BY id DESC LIMIT 1', [id]);
  if (existingPay) {
    await db.query(
      "UPDATE academy_payments SET provider='admin-authorized', status='Verified', verified_by_admin_id=?, verified_at=?, notes=? WHERE id=?",
      [req.adminId, now, `${notes} (Ref: ${paymentRef})`, existingPay.id]
    );
  } else {
    await db.query(
      'INSERT INTO academy_payments (enrollment_id, course_id, provider, amount, currency, payment_ref, status, verified_by_admin_id, notes, verified_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, enrollment.course_id, 'admin-authorized', Number(course?.price || 0), 'INR', paymentRef, 'Verified', req.adminId, notes, now]
    );
  }
  const updated = await first('SELECT * FROM academy_enrollments WHERE id=?', [id]);
  res.json({ success: true, enrollment: updated, message: 'Payment verified and premium course access granted.' });
}));

app.get('/api/admin/academy/results', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const results = await rows(`
    SELECT a.id, a.attempt_ref, a.enrollment_id, a.course_id, a.score_marks, a.total_marks,
           a.score_percentage, a.passing_percentage, a.passed, a.submitted_at,
           e.candidate_name, e.candidate_email, e.enrollment_ref, c.title AS course_title
    FROM academy_assessment_attempts a
    JOIN academy_enrollments e ON e.id = a.enrollment_id
    LEFT JOIN academy_courses c ON c.id = a.course_id
    ORDER BY a.id DESC LIMIT 200
  `);
  res.json({ results });
}));

app.get('/api/admin/academy/certificates', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const certificates = await rows('SELECT * FROM academy_certificates ORDER BY id DESC LIMIT 200');
  res.json({
    certificates: certificates.map(c => ({ ...c, verification_url: formatVerificationUrl(c.certificate_id) }))
  });
}));

app.put('/api/admin/academy/certificates/:id/revoke', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const revoked = req.body.revoked === false || req.body.revoked === 0 ? 0 : 1;
  const result = await db.query('UPDATE academy_certificates SET revoked=? WHERE id=?', [revoked, id]);
  if (!affectedCount(result)) throw httpError(404, 'Certificate record not found.');
  res.json({ success: true, message: revoked ? 'Certificate revoked.' : 'Certificate reinstated.' });
}));

// Sprint 3: Multilingual Text + Voice AI Interview Endpoints (Protected + Rate Limited + Usage Tracked)
const DAILY_AI_TURN_LIMIT = Math.max(5, Math.min(200, Number(process.env.ACADEMY_DAILY_AI_LIMIT || 30)));
const AI_TRACKS = [
  'HR Interview Preparation',
  'Customer Support Interview',
  'Telecalling & Sales Interview'
];

function rejectRawMediaFields(body) {
  if (!body || typeof body !== 'object') return;
  for (const forbidden of ['audio_base64', 'video_base64', 'audio_blob', 'video_blob', 'raw_audio']) {
    if (body[forbidden] !== undefined) {
      throw httpError(400, 'Raw audio/video storage is disabled unless explicitly required and consented to. Submit reviewed transcript text only.');
    }
  }
}

async function getDailyAiUsage(candidateEmail) {
  const usageDate = new Date().toISOString().slice(0, 10);
  const row = await first(
    'SELECT COALESCE(SUM(turn_count), 0) AS used FROM academy_ai_usage WHERE LOWER(candidate_email)=LOWER(?) AND usage_date=?',
    [candidateEmail, usageDate]
  );
  const usedToday = Number(row?.used || 0);
  return {
    usageDate,
    usedToday,
    dailyLimit: DAILY_AI_TURN_LIMIT,
    remainingToday: Math.max(0, DAILY_AI_TURN_LIMIT - usedToday)
  };
}

app.get('/api/academy/ai-interview/config', (req, res) => {
  const provider = academyAi.activeProviderInfo();
  res.json({
    modes: [
      { code: 'TEXT', label: 'Text-based AI Interview' },
      { code: 'VOICE', label: 'Voice-based AI Interview (Speech + Editable Transcript + Text Fallback)' }
    ],
    languages: Object.values(academyAi.SUPPORTED_LANGUAGES),
    tracks: AI_TRACKS,
    provider: { kind: provider.kind, connected: provider.connected, label: provider.label },
    dailyTurnLimit: DAILY_AI_TURN_LIMIT,
    storesRawAudio: false
  });
});

app.get('/api/academy/ai-interview/sessions', asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  await requireStorage();
  const sessions = await rows(
    'SELECT session_ref, role_track, mode, language, english_coaching, total_questions, current_question_index, overall_score, status, provider_mode, created_at, completed_at FROM academy_ai_sessions WHERE LOWER(candidate_email)=LOWER(?) ORDER BY id DESC LIMIT 30',
    [candidateEmail]
  );
  const usage = await getDailyAiUsage(candidateEmail);
  res.json({ sessions, usage, provider: academyAi.activeProviderInfo() });
}));

app.post('/api/academy/ai-interview/sessions', aiInterviewLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  rejectRawMediaFields(req.body);
  const modeRaw = required(req.body.mode, 'Interaction mode', 20).toUpperCase();
  if (!['TEXT', 'VOICE'].includes(modeRaw)) throw httpError(400, 'Select an interaction mode: TEXT or VOICE.');
  const langRaw = required(req.body.language, 'Interview language', 10).toLowerCase();
  if (!academyAi.SUPPORTED_LANGUAGES[langRaw]) throw httpError(400, 'Supported languages are English (en), Hindi (hi), and Marathi (mr).');
  const role_track = enumValue(req.body.role_track, AI_TRACKS, AI_TRACKS[0]);
  const english_coaching = (langRaw === 'hi' || langRaw === 'mr') && (req.body.english_coaching === true || req.body.english_coaching === 'true' || req.body.english_coaching === '1' || req.body.english_coaching === 1) ? 1 : 0;
  const rawTotal = Number(req.body.total_questions || 3);
  const total_questions = Number.isInteger(rawTotal) ? Math.max(2, Math.min(5, rawTotal)) : 3;

  await requireStorage();
  const enrollment = await first('SELECT id, candidate_name FROM academy_enrollments WHERE LOWER(candidate_email)=LOWER(?) ORDER BY id DESC LIMIT 1', [candidateEmail]);
  if (!enrollment) throw httpError(403, 'Enrol in an Interview Academy course before starting an AI mock interview.');
  const usage = await getDailyAiUsage(candidateEmail);
  if (usage.usedToday >= usage.dailyLimit) {
    throw httpError(429, `Daily AI practice quota reached (${usage.dailyLimit} evaluated turns per day).`);
  }

  const provider = academyAi.activeProviderInfo();
  const sessionRef = 'AI-' + crypto.randomBytes(6).toString('hex').toUpperCase();
  const opening = academyAi.buildOpeningQuestion(role_track, langRaw);

  await db.query(
    'INSERT INTO academy_ai_sessions (session_ref, candidate_email, candidate_name, role_track, mode, language, english_coaching, total_questions, current_question_index, status, provider_mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [sessionRef, candidateEmail.toLowerCase(), enrollment.candidate_name, role_track, modeRaw, langRaw, english_coaching, total_questions, 1, 'Active', provider.kind]
  );
  const session = await first('SELECT * FROM academy_ai_sessions WHERE session_ref=?', [sessionRef]);
  res.status(201).json({
    success: true,
    session: {
      session_ref: session.session_ref,
      role_track: session.role_track,
      mode: session.mode,
      language: session.language,
      english_coaching: Boolean(session.english_coaching),
      total_questions: session.total_questions,
      current_question_index: session.current_question_index,
      status: session.status,
      provider_mode: session.provider_mode
    },
    currentQuestion: opening,
    provider,
    usage
  });
}));

app.get('/api/academy/ai-interview/sessions/:sessionRef', asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const sessionRef = required(req.params.sessionRef, 'Session reference', 40).toUpperCase();
  await requireStorage();
  const session = await first('SELECT * FROM academy_ai_sessions WHERE UPPER(session_ref)=?', [sessionRef]);
  if (!session) throw httpError(404, 'AI interview session not found.');
  if (String(session.candidate_email).toLowerCase() !== candidateEmail.toLowerCase()) {
    throw httpError(403, 'You are not authorised to view this interview session.');
  }
  const turns = await rows('SELECT * FROM academy_ai_turns WHERE session_id=? ORDER BY turn_number ASC', [session.id]);
  let report = null;
  try { report = session.report_json ? JSON.parse(session.report_json) : null; } catch {}
  res.json({ session, turns, report });
}));

app.post('/api/academy/ai-interview/sessions/:sessionRef/answer', aiInterviewLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  rejectRawMediaFields(req.body);
  const sessionRef = required(req.params.sessionRef, 'Session reference', 40).toUpperCase();
  const answerText = required(req.body.answer_text, 'Candidate answer transcript', 4000);
  if (answerText.length < 5) throw httpError(400, 'Please enter or record a complete response before submitting.');
  const responseMode = enumValue(req.body.response_mode, ['TEXT', 'VOICE', 'VOICE_TEXT_FALLBACK'], 'TEXT');

  await requireStorage();
  const session = await first('SELECT * FROM academy_ai_sessions WHERE UPPER(session_ref)=?', [sessionRef]);
  if (!session) throw httpError(404, 'AI interview session not found.');
  if (String(session.candidate_email).toLowerCase() !== candidateEmail.toLowerCase()) {
    throw httpError(403, 'You are not authorised to submit answers for this session.');
  }
  if (session.status !== 'Active') throw httpError(409, 'This interview session is already completed.');

  const usage = await getDailyAiUsage(candidateEmail);
  if (usage.usedToday >= usage.dailyLimit) {
    throw httpError(429, `Daily AI practice quota reached (${usage.dailyLimit} evaluated turns per day).`);
  }

  const prevTurns = await rows('SELECT * FROM academy_ai_turns WHERE session_id=? ORDER BY turn_number ASC', [session.id]);
  const turnNumber = prevTurns.length + 1;
  const questionText = prevTurns.length && prevTurns[prevTurns.length - 1].followup_question
    ? prevTurns[prevTurns.length - 1].followup_question
    : academyAi.buildOpeningQuestion(session.role_track, session.language).questionText;

  const evaluation = await academyAi.evaluateTurn({
    roleTrack: session.role_track,
    language: session.language,
    turnNumber,
    totalQuestions: Number(session.total_questions || 3),
    questionText,
    answerText,
    englishCoaching: Boolean(session.english_coaching)
  });

  await db.query(
    'INSERT INTO academy_ai_turns (session_id, turn_number, question_text, answer_text, response_mode, score, evaluation_json, followup_question) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [session.id, turnNumber, questionText, answerText, responseMode, evaluation.score, JSON.stringify(evaluation), evaluation.followupQuestion || null]
  );
  await db.query(
    'INSERT INTO academy_ai_usage (candidate_email, session_ref, provider, mode, language, turn_count, usage_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [candidateEmail.toLowerCase(), session.session_ref, evaluation.provider, session.mode, session.language, 1, usage.usageDate]
  );

  const allTurns = await rows('SELECT * FROM academy_ai_turns WHERE session_id=? ORDER BY turn_number ASC', [session.id]);
  const isFinished = turnNumber >= Number(session.total_questions || 3) || !evaluation.followupQuestion;
  let report = null;
  if (isFinished) {
    report = academyAi.generateFinalReport({ session, turns: allTurns });
    await db.query(
      "UPDATE academy_ai_sessions SET current_question_index=?, overall_score=?, status='Completed', report_json=?, provider_mode=?, completed_at=? WHERE id=?",
      [turnNumber, report.overallScore, JSON.stringify(report), evaluation.provider, new Date().toISOString(), session.id]
    );
  } else {
    await db.query(
      'UPDATE academy_ai_sessions SET current_question_index=?, provider_mode=? WHERE id=?',
      [turnNumber + 1, evaluation.provider, session.id]
    );
  }

  const nextUsage = await getDailyAiUsage(candidateEmail);
  res.status(201).json({
    success: true,
    turnNumber,
    questionText,
    originalTranscript: answerText,
    responseMode,
    evaluation,
    nextQuestion: isFinished ? null : {
      questionNumber: turnNumber + 1,
      questionText: evaluation.followupQuestion,
      language: session.language,
      speechLocale: academyAi.SUPPORTED_LANGUAGES[session.language].speechLocale
    },
    sessionStatus: isFinished ? 'Completed' : 'Active',
    report,
    usage: nextUsage
  });
}));

app.post('/api/academy/ai-interview/sessions/:sessionRef/finish', aiInterviewLimit, asyncRoute(async (req, res) => {
  const candidateEmail = requireCandidateEmail(req);
  const sessionRef = required(req.params.sessionRef, 'Session reference', 40).toUpperCase();
  await requireStorage();
  const session = await first('SELECT * FROM academy_ai_sessions WHERE UPPER(session_ref)=?', [sessionRef]);
  if (!session) throw httpError(404, 'AI interview session not found.');
  if (String(session.candidate_email).toLowerCase() !== candidateEmail.toLowerCase()) {
    throw httpError(403, 'You are not authorised to modify this session.');
  }
  const turns = await rows('SELECT * FROM academy_ai_turns WHERE session_id=? ORDER BY turn_number ASC', [session.id]);
  const report = academyAi.generateFinalReport({ session, turns });
  await db.query(
    "UPDATE academy_ai_sessions SET overall_score=?, status='Completed', report_json=?, completed_at=? WHERE id=?",
    [report.overallScore, JSON.stringify(report), session.completed_at || new Date().toISOString(), session.id]
  );
  res.json({ success: true, sessionStatus: 'Completed', report });
}));

app.get('/api/admin/academy/ai-sessions', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const sessions = await rows('SELECT id, session_ref, candidate_email, candidate_name, role_track, mode, language, english_coaching, total_questions, overall_score, status, provider_mode, created_at, completed_at FROM academy_ai_sessions ORDER BY id DESC LIMIT 100');
  const today = new Date().toISOString().slice(0, 10);
  const usageRow = await first('SELECT COALESCE(SUM(turn_count), 0) AS totalTurns FROM academy_ai_usage WHERE usage_date=?', [today]);
  res.json({
    sessions,
    todayUsageTurns: Number(usageRow?.totalTurns || 0),
    dailyLimitPerCandidate: DAILY_AI_TURN_LIMIT,
    provider: academyAi.activeProviderInfo()
  });
}));

// New Year Career Launch Offer 2027: Pricing, Coupons, Registration, Payments & CRM
const OFFER_REGULAR_PRICE = 10000;
const OFFER_INITIAL_PAYMENT = 3000;
const OFFER_PIPELINE_STAGES = [
  'New Registration', 'Payment Pending', 'Registered', 'Counselling',
  'Interview Preparation', 'Interview Alignment', 'Interview Scheduled',
  'Selected', 'Joined', 'Closed'
];
const OFFER_PAYMENT_STATUSES = ['Not Paid', 'Payment Pending', 'Verification Pending', 'Partially Paid', 'Fully Paid', 'Rejected', 'Refund Requested', 'Refund Under Review', 'Refund Approved', 'Refund Processed', 'Refunded'];
const OFFER_AGREEMENT_VERSION = 'NY2027-V1.0';
const OFFER_TERMS_VERSION = 'NY2027-TERMS-V1.0';
const OFFER_REFUND_VERSION = 'NY2027-REFUND-V1.0';

function calculateOfferRefund(amountReceived, daysElapsed, subsequentCompletedWeeks = 0) {
  const received = Math.max(0, Number(amountReceived || 0));
  const days = Math.max(0, Number(daysElapsed || 0));
  const extraWeeks = days > 7 ? Math.max(0, Math.floor(Number(subsequentCompletedWeeks || 0))) : 0;
  const rawDeduction = received > 0 ? (1000 + extraWeeks * 500) : 0;
  const deduction = Math.min(received, rawDeduction);
  const refundable = Math.max(0, received - deduction);
  return { amountReceived: received, daysElapsed: days, subsequentCompletedWeeks: extraWeeks, deduction, refundable };
}

async function validateOfferCoupon(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { valid: false, code: '', discountAmount: 0, finalPrice: OFFER_REGULAR_PRICE, initialPayment: OFFER_INITIAL_PAYMENT, remainingBalance: OFFER_REGULAR_PRICE - OFFER_INITIAL_PAYMENT };
  const coupon = await first('SELECT * FROM offer_coupons WHERE UPPER(code)=?', [code]);
  if (!coupon) throw httpError(404, 'Invalid coupon code.');
  if (Number(coupon.is_active) !== 1) throw httpError(400, 'This coupon code is currently inactive.');
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    throw httpError(400, 'This coupon code has expired.');
  }
  if (coupon.max_uses != null && Number(coupon.usage_count) >= Number(coupon.max_uses)) {
    throw httpError(400, 'This coupon usage limit has been reached.');
  }
  const discountAmount = Math.max(0, Math.min(OFFER_REGULAR_PRICE - OFFER_INITIAL_PAYMENT, Number(coupon.discount_amount || 0)));
  const finalPrice = OFFER_REGULAR_PRICE - discountAmount;
  const remainingBalance = Math.max(0, finalPrice - OFFER_INITIAL_PAYMENT);
  return { valid: true, couponId: coupon.id, code: coupon.code, regularPrice: OFFER_REGULAR_PRICE, discountAmount, finalPrice, initialPayment: OFFER_INITIAL_PAYMENT, remainingBalance };
}

function buildOfferWhatsAppUrl(reg) {
  const dueDate = reg.balance_due_date ? String(reg.balance_due_date).slice(0, 10) : 'Within 7 calendar days';
  const lines = [
    'Welcome to Plan B Careers!',
    '',
    'Your registration has been received.',
    `Registration ID: ${reg.registration_id}`,
    `Package: ₹${Number(reg.final_price).toLocaleString('en-IN')}`,
    `Amount Received: ₹${Number(reg.paid_amount > 0 ? reg.paid_amount : 0).toLocaleString('en-IN')}`,
    `Remaining Balance: ₹${Number(reg.remaining_balance).toLocaleString('en-IN')}`,
    `Balance Due Date: ${dueDate}`,
    `Coupon Code: ${reg.coupon_code || 'None'}`,
    'Agreement: https://planbcareers.in/terms-and-conditions/new-year-career-offer-2027',
    'Support: +91 94205 12501',
    '',
    'Our team will contact you regarding the next steps.'
  ];
  return `https://wa.me/919420512501?text=${encodeURIComponent(lines.join('\n'))}`;
}

app.post('/api/offer-2027/coupons/validate', offerFunnelLimit, asyncRoute(async (req, res) => {
  const code = required(req.body.code, 'Coupon code', 40);
  await requireStorage();
  const result = await validateOfferCoupon(code);
  res.json(result);
}));

app.post('/api/offer-2027/registrations', offerFunnelLimit, asyncRoute(async (req, res) => {
  const b = req.body || {};
  const full_name = required(b.full_name, 'Full name', 120);
  const mobile = phone(b.mobile);
  if (!mobile) throw httpError(400, 'Enter a valid 10-digit Indian mobile number.');
  const whatsapp_number = phone(b.whatsapp_number || b.mobile);
  if (!whatsapp_number) throw httpError(400, 'Enter a valid 10-digit WhatsApp number.');
  const candidateEmail = email(b.email);
  if (!candidateEmail) throw httpError(400, 'Enter a valid email address.');
  const dob = required(b.dob, 'Date of birth', 20);
  const gender = text(b.gender, 30);
  const city = required(b.city, 'Current city', 80);
  const state = required(b.state, 'State', 80);
  const highest_qualification = required(b.highest_qualification, 'Highest qualification', 80);
  const graduation_status = required(b.graduation_status, 'Graduation status', 60);
  const experience_type = enumValue(b.experience_type, ['Fresher', 'Experienced'], 'Fresher');
  const total_experience = required(b.total_experience || '0 Years', 'Total work experience', 60);
  const previous_company = text(b.previous_company, 120);
  const preferred_job_type = enumValue(b.preferred_job_type, ['Part-Time', 'Full-Time'], 'Full-Time');
  const preferred_work_mode = enumValue(b.preferred_work_mode, ['Work From Home', 'Work From Office', 'Both'], 'Work From Home');
  const expected_salary = enumValue(b.expected_salary, ['Below ₹10,000', '₹10,000–₹15,000', '₹15,000–₹20,000', 'Negotiable'], '₹10,000–₹15,000');
  const preferred_shift = enumValue(b.preferred_shift, ['Day Shift', 'Night Shift', 'Rotational Shift', 'Flexible'], 'Day Shift');
  const laptop_available = enumValue(b.laptop_available, ['Yes', 'No'], 'Yes');
  const internet_available = enumValue(b.internet_available, ['Yes', 'No'], 'Yes');
  const isTrue = (v) => v === true || v === 'true' || v === 1 || v === '1';
  if (!isTrue(b.consent_terms) || !isTrue(b.consent_payment_schedule) || !isTrue(b.consent_refund_policy) || !isTrue(b.consent_disclaimer)) {
    throw httpError(400, 'All 4 mandatory agreement, payment schedule, refund policy, and disclaimer checkboxes must be accepted.');
  }

  await requireStorage();
  const dup = await first('SELECT registration_id FROM offer_registrations WHERE LOWER(email)=LOWER(?) OR mobile=?', [candidateEmail, mobile]);
  if (dup) throw httpError(409, `A registration with this email or mobile already exists (${dup.registration_id}).`);

  let pricing = { code: null, discountAmount: 0, finalPrice: OFFER_REGULAR_PRICE, initialPayment: OFFER_INITIAL_PAYMENT, remainingBalance: OFFER_REGULAR_PRICE - OFFER_INITIAL_PAYMENT };
  if (b.coupon_code && String(b.coupon_code).trim()) {
    pricing = await validateOfferCoupon(b.coupon_code);
  }

  const registration_id = 'PBNY-2027-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const acceptedAt = new Date().toISOString();
  const balanceDueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  await db.query(
    `INSERT INTO offer_registrations (
      registration_id, full_name, mobile, whatsapp_number, email, dob, gender, city, state,
      highest_qualification, graduation_status, experience_type, total_experience, previous_company,
      preferred_job_type, preferred_work_mode, expected_salary, preferred_shift, laptop_available, internet_available,
      regular_price, coupon_code, discount_amount, final_price, initial_payment_due, paid_amount, remaining_balance,
      payment_status, pipeline_status, consent_accepted,
      agreement_version, terms_version, refund_policy_version, agreement_accepted_at, balance_due_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'Not Paid', 'New Registration', 1, ?, ?, ?, ?, ?)`,
    [
      registration_id, full_name, mobile, whatsapp_number, candidateEmail.toLowerCase(), dob, gender, city, state,
      highest_qualification, graduation_status, experience_type, total_experience, previous_company,
      preferred_job_type, preferred_work_mode, expected_salary, preferred_shift, laptop_available, internet_available,
      OFFER_REGULAR_PRICE, pricing.code || null, pricing.discountAmount, pricing.finalPrice, pricing.initialPayment, pricing.finalPrice,
      OFFER_AGREEMENT_VERSION, OFFER_TERMS_VERSION, OFFER_REFUND_VERSION, acceptedAt, balanceDueDate
    ]
  );

  await db.query(
    `INSERT INTO offer_agreement_acceptances (
      registration_id, agreement_version, terms_version, refund_policy_version, accepted_at,
      package_price, initial_payment_amount, outstanding_balance, coupon_code, acceptance_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Accepted')`,
    [
      registration_id, OFFER_AGREEMENT_VERSION, OFFER_TERMS_VERSION, OFFER_REFUND_VERSION, acceptedAt,
      pricing.finalPrice, pricing.initialPayment, pricing.finalPrice, pricing.code || null
    ]
  );

  if (pricing.code) {
    await db.query('UPDATE offer_coupons SET usage_count = usage_count + 1, updated_at = CURRENT_TIMESTAMP WHERE UPPER(code)=?', [pricing.code]);
  }

  const registration = await first('SELECT * FROM offer_registrations WHERE registration_id=?', [registration_id]);
  res.status(201).json({
    success: true,
    registration_id,
    registration,
    whatsappUrl: buildOfferWhatsAppUrl(registration)
  });
}));

app.get('/api/offer-2027/registrations/:registrationId', asyncRoute(async (req, res) => {
  const regId = required(req.params.registrationId, 'Registration ID', 40).toUpperCase();
  await requireStorage();
  const reg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [regId]);
  if (!reg) throw httpError(404, 'Registration not found.');
  const payments = await rows('SELECT receipt_id, amount, payment_type, gateway, utr_number, transaction_date, transaction_id, status, rejection_reason, created_at, verified_at FROM offer_payments WHERE UPPER(registration_id)=? ORDER BY id DESC', [regId]);
  const { admin_notes, ...publicReg } = reg;
  const bankConfig = await getOfferBankConfig();
  res.json({
    registration: publicReg,
    payments,
    bankDetails: bankConfig.configured ? {
      accountHolder: bankConfig.accountHolder,
      bankName: bankConfig.bankName,
      accountNumber: bankConfig.accountNumber,
      ifscCode: bankConfig.ifscCode,
      upiId: bankConfig.upiId,
      branch: bankConfig.branch
    } : null,
    bankConfigured: bankConfig.configured,
    whatsappUrl: reg.paid_amount > 0 ? buildOfferWhatsAppUrl(reg) : null
  });
}));

async function getOfferBankConfig() {
  const row = await first('SELECT * FROM offer_bank_config WHERE id = 1 AND is_active = 1');
  if (row && row.account_number && row.ifsc_code) {
    return {
      configured: true,
      source: 'database',
      accountHolder: row.account_holder,
      bankName: row.bank_name,
      accountNumber: row.account_number,
      ifscCode: row.ifsc_code,
      upiId: row.upi_id || '',
      branch: row.branch
    };
  }
  const accountNumber = process.env.OFFER_BANK_ACCOUNT_NUMBER || '';
  const ifscCode = process.env.OFFER_BANK_IFSC || '';
  if (accountNumber && ifscCode) {
    return {
      configured: true,
      source: 'env',
      accountHolder: process.env.OFFER_BANK_ACCOUNT_HOLDER || 'Plan B Careers',
      bankName: process.env.OFFER_BANK_NAME || 'Bank of Baroda',
      accountNumber,
      ifscCode,
      upiId: process.env.OFFER_BANK_UPI_ID || '',
      branch: process.env.OFFER_BANK_BRANCH || 'Akola'
    };
  }
  return { configured: false, source: 'none' };
}

async function logOfferAudit(registrationId, paymentId, adminId, action, details) {
  await db.query(
    'INSERT INTO offer_audit_logs (registration_id, payment_id, admin_id, action, details) VALUES (?, ?, ?, ?, ?)',
    [registrationId || null, paymentId || null, adminId || null, action, details ? String(details).slice(0, 1000) : null]
  );
}

app.post('/api/offer-2027/payments/submit', offerFunnelLimit, upload.single('proof'), asyncRoute(async (req, res) => {
  const regId = required(req.body.registration_id, 'Registration ID', 40).toUpperCase();
  const utr = required(req.body.utr_number, 'UTR / Reference Number', 40).toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9-]{6,40}$/.test(utr)) throw httpError(400, 'Enter a valid UTR / transaction reference number (6-40 alphanumeric characters).');
  const amount = Number(req.body.amount || 0);
  if (!Number.isFinite(amount) || amount <= 0) throw httpError(400, 'Enter a valid positive payment amount.');
  const transactionDate = required(req.body.transaction_date, 'Transaction Date', 30);
  const paymentType = enumValue(req.body.payment_type, ['Initial', 'Installment'], 'Initial');

  await requireStorage();
  const reg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [regId]);
  if (!reg) throw httpError(404, 'Registration not found.');
  if (reg.payment_status === 'Fully Paid') throw httpError(409, 'This registration is already fully paid.');
  if (amount > Number(reg.remaining_balance || reg.final_price)) {
    throw httpError(400, `Payment amount cannot exceed remaining balance (₹${reg.remaining_balance}).`);
  }

  const dupUtr = await first("SELECT id, registration_id FROM offer_payments WHERE UPPER(utr_number)=? AND status != 'Rejected'", [utr]);
  if (dupUtr) throw httpError(409, `This UTR / reference number (${utr}) has already been submitted.`);

  let proofFileId = null;
  if (req.file) {
    const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
    if (!allowedMimes.has(req.file.mimetype)) throw httpError(400, 'Payment proof must be a PNG, JPG, WEBP, or PDF file.');
    proofFileId = 'prf_' + crypto.randomBytes(12).toString('hex');
    const safeName = `${regId}-${utr}.${req.file.mimetype === 'application/pdf' ? 'pdf' : req.file.mimetype.split('/')[1]}`;
    await db.query(
      'INSERT INTO stored_files (id, bytes, mime_type, filename, private) VALUES (?, ?, ?, ?, 1)',
      [proofFileId, req.file.buffer, req.file.mimetype, safeName]
    );
  }

  const receiptId = 'RCP-2027-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const payRes = await db.query(
    `INSERT INTO offer_payments (receipt_id, registration_id, amount, payment_type, gateway, utr_number, transaction_id, transaction_date, proof_file_id, status)
     VALUES (?, ?, ?, ?, 'bank-transfer', ?, ?, ?, ?, 'Verification Pending')`,
    [receiptId, regId, amount, paymentType, utr, utr, transactionDate, proofFileId]
  );
  await db.query(
    "UPDATE offer_registrations SET payment_status='Verification Pending', pipeline_status=CASE WHEN pipeline_status='New Registration' THEN 'Payment Pending' ELSE pipeline_status END WHERE UPPER(registration_id)=? AND payment_status IN ('Not Paid', 'Payment Pending')",
    [regId]
  );
  await logOfferAudit(regId, Number(payRes.lastInsertRowid || 0) || null, null, 'PAYMENT_SUBMITTED', `Amount: ₹${amount}, UTR: ${utr}`);

  res.status(201).json({
    success: true,
    receiptId,
    status: 'Verification Pending',
    utr_number: utr,
    amount,
    message: 'Payment proof submitted for manual verification. Your registration will be confirmed once verified against our bank account.'
  });
}));

app.get('/api/admin/offer-2027/bank-config', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const config = await getOfferBankConfig();
  res.json(config);
}));

app.put('/api/admin/offer-2027/bank-config', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const account_holder = required(req.body.account_holder || 'Plan B Careers', 'Account holder', 120);
  const bank_name = required(req.body.bank_name || 'Bank of Baroda', 'Bank name', 120);
  const account_number = required(req.body.account_number, 'Account number', 40).replace(/\s+/g, '');
  const ifsc_code = required(req.body.ifsc_code, 'IFSC code', 20).toUpperCase().replace(/\s+/g, '');
  const upi_id = text(req.body.upi_id, 100);
  const branch = required(req.body.branch || 'Akola', 'Branch', 100);
  await db.query(
    `INSERT INTO offer_bank_config (id, account_holder, bank_name, account_number, ifsc_code, upi_id, branch, is_active, updated_by_admin_id, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, 1, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET account_holder=excluded.account_holder, bank_name=excluded.bank_name, account_number=excluded.account_number, ifsc_code=excluded.ifsc_code, upi_id=excluded.upi_id, branch=excluded.branch, is_active=1, updated_by_admin_id=excluded.updated_by_admin_id, updated_at=CURRENT_TIMESTAMP`,
    [account_holder, bank_name, account_number, ifsc_code, upi_id, branch, req.adminId]
  );
  await logOfferAudit(null, null, req.adminId, 'BANK_CONFIG_UPDATED', `Updated ${bank_name} (${branch}) IFSC ${ifsc_code}`);
  res.json({ success: true, message: 'Bank configuration saved.' });
}));

app.get('/api/admin/offer-2027/proofs/:fileId', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const fileId = required(req.params.fileId, 'File ID', 64);
  const file = await first('SELECT bytes, mime_type, filename FROM stored_files WHERE id=?', [fileId]);
  if (!file) throw httpError(404, 'Proof file not found.');
  res.setHeader('Content-Type', file.mime_type || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `inline; filename="${String(file.filename || 'proof').replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
  res.send(Buffer.from(file.bytes));
}));

app.post('/api/admin/offer-2027/payments/:id/verify', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const payRow = await first('SELECT * FROM offer_payments WHERE id=?', [id]);
  if (!payRow) throw httpError(404, 'Payment record not found.');
  const action = enumValue(req.body.action, ['verify', 'reject'], 'verify');
  const now = new Date().toISOString();

  if (action === 'reject') {
    const reason = required(req.body.rejection_reason, 'Rejection reason', 300);
    await db.query(
      "UPDATE offer_payments SET status='Rejected', rejection_reason=?, verified_by_admin_id=?, verified_at=? WHERE id=?",
      [reason, req.adminId, now, id]
    );
    await logOfferAudit(payRow.registration_id, id, req.adminId, 'PAYMENT_REJECTED', `UTR ${payRow.utr_number || payRow.transaction_id}: ${reason}`);
    const reg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [payRow.registration_id.toUpperCase()]);
    return res.json({ success: true, status: 'Rejected', registration: reg });
  }

  if (payRow.status === 'Verified') {
    const existingReg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [payRow.registration_id.toUpperCase()]);
    return res.json({ success: true, duplicate: true, registration: existingReg, whatsappUrl: buildOfferWhatsAppUrl(existingReg) });
  }

  await db.query(
    "UPDATE offer_payments SET status='Verified', verified_by_admin_id=?, verified_at=? WHERE id=?",
    [req.adminId, now, id]
  );
  const reg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [payRow.registration_id.toUpperCase()]);
  const sumRow = await first("SELECT COALESCE(SUM(amount), 0) AS total_paid FROM offer_payments WHERE UPPER(registration_id)=? AND status='Verified' AND payment_type != 'Refund'", [payRow.registration_id.toUpperCase()]);
  const verifiedPaid = Number(sumRow?.total_paid || 0);
  const newRem = Math.max(0, Number(reg.final_price) - verifiedPaid);
  const newStatus = newRem <= 0 ? 'Fully Paid' : 'Partially Paid';
  const nextStage = ['New Registration', 'Payment Pending'].includes(reg.pipeline_status) ? 'Registered' : reg.pipeline_status;
  await db.query(
    'UPDATE offer_registrations SET paid_amount=?, remaining_balance=?, payment_status=?, pipeline_status=? WHERE id=?',
    [verifiedPaid, newRem, newStatus, nextStage, reg.id]
  );
  await logOfferAudit(payRow.registration_id, id, req.adminId, 'PAYMENT_VERIFIED', `Verified ₹${payRow.amount} (UTR: ${payRow.utr_number || payRow.transaction_id})`);
  const updated = await first('SELECT * FROM offer_registrations WHERE id=?', [reg.id]);
  res.json({ success: true, status: 'Verified', registration: updated, whatsappUrl: buildOfferWhatsAppUrl(updated) });
}));

app.get('/api/admin/offer-2027/registrations', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const clauses = [];
  const args = [];
  if (req.query.q) {
    const q = `%${text(req.query.q, 80)}%`;
    clauses.push('(LOWER(full_name) LIKE LOWER(?) OR mobile LIKE ? OR UPPER(registration_id) LIKE UPPER(?))');
    args.push(q, q, q);
  }
  if (req.query.payment_status) { clauses.push('payment_status=?'); args.push(text(req.query.payment_status, 40)); }
  if (req.query.job_type) { clauses.push('preferred_job_type=?'); args.push(text(req.query.job_type, 40)); }
  if (req.query.city) { clauses.push('LOWER(city) LIKE LOWER(?)'); args.push(`%${text(req.query.city, 60)}%`); }
  if (req.query.pipeline_status) { clauses.push('pipeline_status=?'); args.push(text(req.query.pipeline_status, 60)); }
  const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
  const registrations = await rows(`SELECT * FROM offer_registrations ${where} ORDER BY id DESC LIMIT 300`, args);
  const payments = await rows('SELECT * FROM offer_payments ORDER BY id DESC LIMIT 500');
  const auditLogs = await rows('SELECT * FROM offer_audit_logs ORDER BY id DESC LIMIT 200');
  res.json({ registrations, payments, auditLogs, pipelineStages: OFFER_PIPELINE_STAGES, paymentStatuses: OFFER_PAYMENT_STATUSES });
}));

app.put('/api/admin/offer-2027/registrations/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const pipeline_status = enumValue(req.body.pipeline_status, OFFER_PIPELINE_STAGES, 'New Registration');
  const admin_notes = text(req.body.admin_notes, 2000);
  const result = await db.query('UPDATE offer_registrations SET pipeline_status=?, admin_notes=? WHERE id=?', [pipeline_status, admin_notes, id]);
  if (!affectedCount(result)) throw httpError(404, 'Registration not found.');
  res.json({ success: true, message: 'Registration updated.' });
}));

app.post('/api/admin/offer-2027/payments', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const regId = required(req.body.registration_id, 'Registration ID', 40).toUpperCase();
  const reg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [regId]);
  if (!reg) throw httpError(404, 'Registration not found.');
  const payment_type = enumValue(req.body.payment_type, ['Initial', 'Installment', 'Refund'], 'Initial');
  const amount = Number(req.body.amount || 0);
  if (!Number.isFinite(amount) || amount <= 0) throw httpError(400, 'Enter a valid positive amount.');
  const transaction_id = required(req.body.transaction_id, 'Transaction reference', 100);
  const notes = text(req.body.notes, 400);
  const receiptId = 'RCP-2027-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const now = new Date().toISOString();

  if (payment_type === 'Refund') {
    await db.query(
      "INSERT INTO offer_payments (receipt_id, registration_id, amount, payment_type, gateway, transaction_id, status, notes, verified_by_admin_id, verified_at) VALUES (?, ?, ?, 'Refund', 'admin-verified', ?, 'Refunded', ?, ?, ?)",
      [receiptId, regId, amount, transaction_id, notes, req.adminId, now]
    );
    await db.query("UPDATE offer_registrations SET payment_status='Refunded', pipeline_status='Closed' WHERE id=?", [reg.id]);
  } else {
    await db.query(
      "INSERT INTO offer_payments (receipt_id, registration_id, amount, payment_type, gateway, transaction_id, status, notes, verified_by_admin_id, verified_at) VALUES (?, ?, ?, ?, 'admin-verified', ?, 'Verified', ?, ?, ?)",
      [receiptId, regId, amount, payment_type, transaction_id, notes, req.adminId, now]
    );
    const newPaid = Number(reg.paid_amount || 0) + amount;
    const newRem = Math.max(0, Number(reg.final_price) - newPaid);
    const newStatus = newRem <= 0 ? 'Fully Paid' : 'Partially Paid';
    const nextStage = ['New Registration', 'Payment Pending'].includes(reg.pipeline_status) ? 'Registered' : reg.pipeline_status;
    await db.query(
      'UPDATE offer_registrations SET paid_amount=?, remaining_balance=?, payment_status=?, pipeline_status=? WHERE id=?',
      [newPaid, newRem, newStatus, nextStage, reg.id]
    );
  }
  const updated = await first('SELECT * FROM offer_registrations WHERE id=?', [reg.id]);
  res.status(201).json({ success: true, receiptId, registration: updated, message: 'Payment record saved.' });
}));

app.post('/api/admin/offer-2027/refunds', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const regId = required(req.body.registration_id, 'Registration ID', 40).toUpperCase();
  const reg = await first('SELECT * FROM offer_registrations WHERE UPPER(registration_id)=?', [regId]);
  if (!reg) throw httpError(404, 'Registration not found.');
  const refund_status = enumValue(req.body.refund_status, ['Refund Requested', 'Refund Under Review', 'Refund Approved', 'Refund Processed'], 'Refund Requested');
  const daysElapsed = Math.max(0, Number(req.body.days_elapsed ?? 0));
  const completedWeeks = Math.max(0, Math.floor(Number(req.body.subsequent_completed_weeks ?? 0)));
  const refund_notes = text(req.body.refund_notes, 1000);
  const calc = calculateOfferRefund(reg.paid_amount, daysElapsed, completedWeeks);
  await db.query(
    `UPDATE offer_registrations SET refund_status=?, refund_completed_weeks=?, refund_deduction_amount=?, refundable_amount=?, refund_notes=?, payment_status=? WHERE id=?`,
    [refund_status, calc.subsequentCompletedWeeks, calc.deduction, calc.refundable, refund_notes, refund_status, reg.id]
  );
  const updated = await first('SELECT * FROM offer_registrations WHERE id=?', [reg.id]);
  res.json({ success: true, calculation: calc, registration: updated });
}));

app.get('/api/admin/offer-2027/coupons', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  res.json({ coupons: await rows('SELECT * FROM offer_coupons ORDER BY id DESC') });
}));

app.post('/api/admin/offer-2027/coupons', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const code = required(req.body.code, 'Coupon code', 40).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!code) throw httpError(400, 'Invalid coupon code format.');
  const discount_amount = Math.max(1, Math.min(9000, Number(req.body.discount_amount || 3001)));
  const is_active = req.body.is_active === false || req.body.is_active === 0 || req.body.is_active === '0' ? 0 : 1;
  const expires_at = text(req.body.expires_at, 40) || null;
  await db.query('INSERT INTO offer_coupons (code, discount_amount, is_active, expires_at) VALUES (?, ?, ?, ?)', [code, discount_amount, is_active, expires_at]);
  res.status(201).json({ success: true, message: `Coupon ${code} created.` });
}));

app.put('/api/admin/offer-2027/coupons/:id', verifyToken, sameOrigin, asyncRoute(async (req, res) => {
  await requireStorage();
  const id = positiveId(req.params.id);
  const discount_amount = Math.max(1, Math.min(9000, Number(req.body.discount_amount || 3001)));
  const is_active = req.body.is_active === false || req.body.is_active === 0 || req.body.is_active === '0' ? 0 : 1;
  const expires_at = text(req.body.expires_at, 40) || null;
  const result = await db.query('UPDATE offer_coupons SET discount_amount=?, is_active=?, expires_at=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', [discount_amount, is_active, expires_at, id]);
  if (!affectedCount(result)) throw httpError(404, 'Coupon not found.');
  res.json({ success: true, message: 'Coupon updated.' });
}));

app.get('/api/admin/offer-2027/export.csv', verifyToken, asyncRoute(async (req, res) => {
  await requireStorage();
  const list = await rows('SELECT registration_id, full_name, mobile, whatsapp_number, email, city, state, highest_qualification, experience_type, preferred_job_type, preferred_work_mode, expected_salary, coupon_code, final_price, paid_amount, remaining_balance, payment_status, pipeline_status, created_at FROM offer_registrations ORDER BY id DESC');
  const csvCell = v => {
    const s = String(v == null ? '' : v);
    const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = ['Registration ID', 'Full Name', 'Mobile', 'WhatsApp', 'Email', 'City', 'State', 'Qualification', 'Experience', 'Job Type', 'Work Mode', 'Expected Salary', 'Coupon', 'Final Price', 'Paid', 'Remaining', 'Payment Status', 'Pipeline Stage', 'Created At'].map(csvCell).join(',');
  const body = list.map(r => [r.registration_id, r.full_name, r.mobile, r.whatsapp_number, r.email, r.city, r.state, r.highest_qualification, r.experience_type, r.preferred_job_type, r.preferred_work_mode, r.expected_salary, r.coupon_code || '', r.final_price, r.paid_amount, r.remaining_balance, r.payment_status, r.pipeline_status, r.created_at].map(csvCell).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="planb-new-year-2027-registrations.csv"');
  res.send(header + '\n' + body);
}));

// Only the public build is served in production. Development fallback also has a finite allowlist.
const distribution = path.join(__dirname, 'dist');
const publicRoot = fs.existsSync(path.join(distribution, 'index.html')) || process.env.VERCEL || process.env.NODE_ENV === 'production' ? distribution : __dirname;
const rootPages=new Set(['index','404','about','admissions','service-fees','jobs-vidarbha','admissions-impact','apply-admission','apply-job','business','connect','contact','dashboard','disclaimer','fast-track','interview-preparation','new-year-offer','job-details','jobs','jobs-impact','legal','privacy-policy','refund-policy','resources','students-earning-impact','success-stories','terms','trust','verify-candidate','verify-certificate','women-wfh','women-wfh-impact','job-consultancy-akola','jobs-in-akola','jobs-in-vidarbha','career-guidance-akola','recruitment-services-akola','admission-guidance-akola']);
const publicFiles=new Set(['resources/Plan_B_Careers_ATS_Resume_Template_Branded.docx','jobs.json','robots.txt','sitemap.xml','sitemap-jobs.xml','llms.txt','llms-full.txt','7f2e1a498b3c419fa82b5e90d12e847c.txt','googlef9c124eb9271294f.html','favicon.ico','icon.png','planbcareers-icon-512.png']);
app.use((req,res,next)=>{
    if(!['GET','HEAD'].includes(req.method)||req.path.startsWith('/api/'))return next();
    let requested;try{requested=decodeURIComponent(req.path);}catch{return next();}
    if(requested.includes('..')||requested.includes('\\')||requested.split('/').some(segment=>segment.startsWith('.')))return next();
    const legacyRedirects = {'/apply-admission':'/admissions#enquiry','/admissions-impact':'/admissions','/jobs-impact':'/jobs','/women-wfh-impact':'/women-wfh','/students-earning-impact':'/jobs/freshers'};
    const redirect = legacyRedirects[requested.replace(/\.html$/, '')];
    if (redirect) return res.redirect(301, redirect);
    if(/^\/job\/\d+(?:\.html)?$/.test(requested)){const id=Number(requested.match(/\d+/)[0]),job=sourceJobs().find(j=>Number(j.id)===id);if(job)return res.redirect(301,jobsModel.jobPath(job));}
    const certRouteMatch = /^\/verify-certificate\/([A-Za-z0-9-]+)$/.exec(requested);
    if(certRouteMatch){
        const certFile=path.join(publicRoot,'verify-certificate.html');
        if(fs.existsSync(certFile))return res.set('X-Robots-Tag','noindex, nofollow').sendFile(certFile);
        return res.redirect(302, `/verify-certificate?id=${encodeURIComponent(certRouteMatch[1].toUpperCase())}`);
    }
    if(requested.endsWith('.html')&&requested!=='/admin/index.html'&&requested!=='/googlef9c124eb9271294f.html') {
        if (!fs.existsSync(path.join(publicRoot, requested.slice(1)))) return next();
        return res.redirect(301,requested==='/index.html'?'/':requested.slice(0,-5));
    }
    let relative=requested==='/'?'index.html':requested.slice(1);
    if(relative==='admin'||relative==='admin/')relative='admin/index.html';
    else if(!path.extname(relative))relative+='.html';
    const rootName=relative.replace(/\.html$/,'');
    const allowed=publicFiles.has(relative)||(rootPages.has(rootName)&&relative.endsWith('.html'))||relative==='admin/index.html'||relative==='admin/interview-academy.html'||relative==='admin/new-year-offer.html'||/^(job|jobs|resources|dashboard|terms-and-conditions)\/[a-z0-9-]+\.html$/.test(relative)||/^(css|js)\/[a-zA-Z0-9_./-]+\.(css|js)$/.test(relative)||/^lib\/(?:jobs-data|academy-data|academy-components)\.js$/.test(relative)||/^(images|assets|fonts)\/[a-zA-Z0-9_ .%/-]+\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|mp4)$/i.test(relative);
    if(!(allowed || (publicRoot !== __dirname && /^[a-z0-9/-]+\.html$/.test(relative)))||/^assets\/images\/uploads\//.test(relative)||/^images\/(?:receipts|salary|payment-proofs|certificates|offer-letters|reviews)\//.test(relative))return next();
    const filename=path.join(publicRoot,relative);if(!fs.existsSync(filename)||!fs.statSync(filename).isFile())return next();
    if(relative.startsWith('admin/')||relative.startsWith('dashboard/')||relative==='verify-certificate.html')res.set('X-Robots-Tag','noindex, nofollow');res.sendFile(filename);
});
app.use((req,res)=>{if(req.path.startsWith('/api/'))return res.status(404).json({error:'Endpoint not found.'});const page=path.join(publicRoot,'404.html');res.status(404);if(fs.existsSync(page))return res.sendFile(page);res.type('text/plain').send('Page not found.');});
app.use((error,req,res,next)=>{
    if(res.headersSent)return next(error);
    let status=Number(error.status)||500,message=status<500 || error.expose === true?error.message:'This request could not be completed. Please try again or contact our team.';
    if(error instanceof multer.MulterError){status=error.code==='LIMIT_FILE_SIZE'?413:400;message=error.code==='LIMIT_FILE_SIZE'?'File must be no larger than 5 MB.':'Upload one file and check the form fields.';}
    if(error.code==='STORAGE_UNAVAILABLE'||error.code==='STORAGE_NOT_CONFIRMED'||error.code==='STORAGE_CONFIGURATION')message=error.message;
    if(status>=500)console.error('Request failed.',error.code||'REQUEST_ERROR');
    res.status(status).json({success:false,error:message,...(error.code&&String(error.code).startsWith('STORAGE_')?{code:error.code}:{})});
});
if(require.main===module&&!process.env.VERCEL)app.listen(process.env.PORT||3000,()=>console.log('Plan B Careers server ready.'));
module.exports=app;
