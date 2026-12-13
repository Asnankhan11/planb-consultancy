'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const bcrypt = require('bcryptjs');
const directory = fs.mkdtempSync(path.join(os.tmpdir(),'planb-backend-test-'));
for (const key of ['APPLICATION_ID_SECRET','VERCEL','LIBSQL_URL','TURSO_DATABASE_URL','LIBSQL_AUTH_TOKEN','TURSO_AUTH_TOKEN','GOOGLE_APPS_SCRIPT_SECRET','GMAIL_USER','GMAIL_PASS','SMTP_USER','SMTP_PASS']) delete process.env[key];
Object.assign(process.env,{ NODE_ENV:'test', DATABASE_PATH:path.join(directory,'test.sqlite'), JWT_SECRET:'test-only-secret-with-more-than-thirty-two-characters', ADMIN_USERNAME:'test-admin', ADMIN_PASSWORD_HASH:bcrypt.hashSync('test-password-123',4) });
const app = require('../server');
const db = require('../database');
const helpers = require('../lib/intake');
let server,base,cookie;
const pdf=Buffer.from('%PDF-1.4\nSynthetic test document.\n%%EOF');
async function request(route,options={}){const response=await fetch(base+route,options);const content=await response.text();let body;try{body=JSON.parse(content);}catch{body=content;}return{response,body};}
function form(fields={},file=pdf,name='test.pdf'){
    const body=new FormData();for(const [key,value]of Object.entries({name:'Synthetic Applicant',mobile:'9999999999',city:'Akola',email:'',application_id:'client-selected-id',...fields}))body.append(key,value);
    body.append('resume',new Blob([file],{type:'application/pdf'}),name);return body;
}
const json=(body,authorized=false)=>({method:'POST',headers:{'Content-Type':'application/json',...(authorized?{Cookie:cookie}:{})},body:JSON.stringify(body)});
test.before(async()=>{await db.ready;assert.equal(db.available,true);server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));base='http://127.0.0.1:'+server.address().port;});
test.after(async()=>{await new Promise(resolve=>server.close(resolve));await db.close();fs.rmSync(directory,{recursive:true,force:true});});

test('private source files, database and configuration never become public static files',async()=>{
    for(const route of ['/server.js','/database.js','/.env','/planb.sqlite','/package.json','/google-apps-script-code.gs','/lib/database-adapter.js','/data/site-facts.json','/.git/config']){
        const {response,body}=await request(route);assert.equal(response.status,404,route);assert.doesNotMatch(String(body),/supersecretplanbkey|CREATE TABLE|GOOGLE_APPS_SCRIPT_SECRET/,route);
    }
    const {response}=await request('/');assert.equal(response.status,200);assert.equal(response.headers.has('ratelimit'),false,'static navigation must not consume the API quota');
    assert.equal((await request('/this-page-does-not-exist')).response.status,404);
    assert.equal((await request('/this-page-does-not-exist.html',{redirect:'manual'})).response.status,404);
});
test('canonical open jobs match their source IDs and reject closed/pending applications',async()=>{
    const {body}=await request('/api/jobs');assert.ok(body.length>0);assert.ok(body.every(job=>job.status==='Open'));assert.ok(!body.some(job=>[2,3,4,5,10,12,17,18,19,21,22,23,24,25,28,29,30,31,32].includes(job.id)));
    const actual=(await db.query('SELECT id FROM jobs ORDER BY id')).rows.map(row=>row.id);const expected=require('../jobs.json').map(job=>job.id).sort((a,b)=>a-b);assert.deepEqual(actual,expected);
    for(const id of [2,3,5,10,24,25,28,32])assert.equal((await request('/api/applications',{method:'POST',body:form({job_id:String(id)})})).response.status,409);
    assert.equal((await request('/api/applications',{method:'POST',body:form({job_id:'999999'})})).response.status,404);
});
test('admin actions require a real configured account and use an HttpOnly session',async()=>{
    assert.equal((await request('/api/admin/test-email')).response.status,401);
    assert.equal((await request('/api/indexnow/submit',json({urls:['https://planbcareers.in/']}))).response.status,401);
    assert.equal((await request('/api/admin/login',json({username:'admin',password:'admin123'}))).response.status,401);
    const login=await request('/api/admin/login',json({username:'test-admin',password:'test-password-123'}));assert.equal(login.response.status,200);assert.equal(login.body.token,undefined);
    const header=login.response.headers.get('set-cookie');assert.match(header,/HttpOnly/i);assert.match(header,/SameSite=Strict/i);cookie=header.split(';')[0];
    assert.equal((await request('/api/admin/session',{headers:{Cookie:cookie}})).body.authenticated,true);
    const diagnostic=await request('/api/admin/test-email',{headers:{Cookie:cookie}});assert.equal(diagnostic.body.configured,false);assert.match(diagnostic.body.message,/No email was sent/);
    assert.equal((await request('/api/jobs',json({title:'Silent drift'},true))).response.status,409);
    assert.equal((await request('/api/admin/team',{...json({name:'Test',designation:'Test'},true),headers:{'Content-Type':'application/json',Cookie:cookie,Origin:'https://untrusted.example'}})).response.status,403);
});
test('application save is durable, retries bind to the whole payload and private resumes are never leaked',async()=>{
    const original=await request('/api/applications',{method:'POST',body:form()});assert.equal(original.response.status,201);assert.match(original.body.applicationId,/^PB-[A-F0-9]{32}$/);assert.equal(original.body.resumeUrl,undefined);assert.equal(original.body.resume_url,undefined);assert.equal(original.body.notifications.admin,'not_configured');
    const retry=await request('/api/applications',{method:'POST',body:form()});assert.equal(retry.body.applicationId,original.body.applicationId);assert.equal(retry.body.duplicate,true);assert.equal(retry.body.notifications.admin,'not_repeated');
    const collision=await request('/api/applications',{method:'POST',body:form({name:'Different Synthetic Applicant',mobile:'8888888888'})});assert.equal(collision.response.status,201);assert.notEqual(collision.body.applicationId,original.body.applicationId);
    assert.equal((await db.query('SELECT COUNT(*) AS n FROM applications')).rows[0].n,2);
    const resumeRoute='/api/admin/applications/'+original.body.applicationId+'/resume';assert.equal((await request(resumeRoute)).response.status,401);
    const resume=await request(resumeRoute,{headers:{Cookie:cookie}});assert.equal(resume.response.status,200);assert.equal(resume.body,pdf.toString());assert.match(resume.response.headers.get('content-disposition'),/attachment/);
    const file=(await db.query('SELECT id FROM stored_files WHERE private=1 LIMIT 1')).rows[0];assert.equal((await request('/api/media/'+file.id)).response.status,404);
    const lookup=await request('/api/trust/verify-candidate?q=1');assert.equal(lookup.response.status,410);assert.doesNotMatch(JSON.stringify(lookup.body),/Synthetic|9999999999/);
});
test('resume validation and request limits reject disguised or oversized files',async()=>{
    assert.equal((await request('/api/applications',{method:'POST',body:form({},Buffer.from('<script>bad</script>'),'test.pdf')})).response.status,400);
    assert.equal((await request('/api/applications',{method:'POST',body:form({},Buffer.alloc(5*1024*1024+1),'large.pdf')})).response.status,413);
    assert.equal((await request('/api/applications',{method:'POST',body:form({},pdf,'test.svg')})).response.status,400);
    assert.equal((await request('/api/applications',{method:'POST',body:form({},Buffer.from('504b03040000000000000000000000000000000000000000','hex'),'disguised.docx')})).response.status,400);
});
test('admission field aliases persist honestly and supply the same WhatsApp link contract',async()=>{
    const result=await request('/api/admission-enquiries',json({student_name:'Synthetic Student',mobile:'9999999999',whatsapp:'8888888888',interested_course:'Test Course'}));assert.equal(result.response.status,201);assert.equal(result.body.whatsappUrl,result.body.admin_whatsapp_link);
    const saved=(await db.query('SELECT whatsapp_number FROM admission_enquiries')).rows[0];assert.equal(saved.whatsapp_number,'8888888888');
});
test('media bytes are stored and served durably without local upload files',async()=>{
    const image=await require('sharp')({create:{width:2,height:2,channels:3,background:'#ffffff'}}).png().toBuffer();
    const body=new FormData();body.append('category','Office Photos');body.append('files',new Blob([image],{type:'image/png'}),'test.png');
    const result=await request('/api/admin/media',{method:'POST',headers:{Cookie:cookie},body});assert.equal(result.response.status,201);const file=result.body.files[0];
    const media=await fetch(base+file.url);assert.equal(media.status,200);assert.equal(media.headers.get('content-type'),'image/webp');assert.ok((await media.arrayBuffer()).byteLength>0);
    const removed=await request('/api/admin/media/'+file.id,{method:'DELETE',headers:{Cookie:cookie}});assert.equal(removed.response.status,200);assert.equal((await request(file.url)).response.status,404);
});
test('serverless without persistent storage fails closed rather than reporting a saved record',()=>{
    const childScript=`const app=require('./server');const server=app.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+server.address().port;const form=new FormData();for(const[k,v]of Object.entries({name:'Synthetic',mobile:'9999999999',city:'Akola'}))form.append(k,v);form.append('resume',new Blob(['%PDF-1.4 test']),'test.pdf');const application=await fetch(base+'/api/applications',{method:'POST',body:form});const admission=await fetch(base+'/api/admission-enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({student_name:'Synthetic',mobile:'9999999999',whatsapp:'8888888888'})});const login=await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});console.log(JSON.stringify({application:application.status,applicationBody:await application.json(),admission:admission.status,admissionBody:await admission.json(),login:login.status,mode:require('./database').mode}));server.close();});`;
    const result=spawnSync(process.execPath,['-e',childScript],{cwd:path.join(__dirname,'..'),env:{...process.env,NODE_ENV:'production',VERCEL:'1',JWT_SECRET:''},encoding:'utf8',timeout:20000});assert.equal(result.status,0,result.stderr);const output=JSON.parse(result.stdout.trim());assert.equal(output.mode,'unavailable');assert.equal(output.application,503);assert.equal(output.applicationBody.success,false);assert.equal(output.admission,503);assert.equal(output.admissionBody.success,false);assert.equal(output.admissionBody.fallback.requires_send,true);assert.match(output.admissionBody.whatsappUrl,/wa.me/);assert.equal(output.login,503);
});
test('libSQL adapter uses real remote transactions and rejects ephemeral file URLs',async()=>{
    const calls=[];const context={module:{exports:{}},process:{env:{VERCEL:'1',LIBSQL_URL:'libsql://synthetic.example',LIBSQL_AUTH_TOKEN:'test'}},require:name=>name==='@libsql/client'?{createClient:()=>({execute:async statement=>{calls.push(statement);return{rows:[{value:'stored'}],lastInsertRowid:7n,rowsAffected:1};},batch:async(statements,mode)=>calls.push({statements,mode}),close:()=>{}})}:require(name)};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/database-adapter.js'),'utf8'),context);const remote=context.module.exports.createDatabase();assert.equal(remote.mode,'libsql');assert.equal((await remote.execute('SELECT value')).rows[0].value,'stored');await remote.batch([{sql:'INSERT INTO records VALUES (?)',args:['synthetic']}]);assert.equal(calls[1].mode,'write');await remote.close();context.process.env.LIBSQL_URL='file:/tmp/ephemeral.db';assert.throws(()=>context.module.exports.createDatabase(),/remote/);
});
test('spreadsheet intake escapes formulas and rejects a colliding application fingerprint',()=>{
    const source=fs.readFileSync(path.join(__dirname,'../google-apps-script-code.gs'),'utf8');const existingId='PB-'+'A'.repeat(32);let writes=0;
    const existing=Array(19).fill('');existing[0]=existingId;existing[11]='private.pdf';existing[12]='https://drive.google.com/private-other-candidate';existing[18]='b'.repeat(64);
    const context={PropertiesService:{getScriptProperties:()=>({getProperty:key=>({API_SECRET:'test',SPREADSHEET_ID:'synthetic',DRIVE_FOLDER_ID:'synthetic'}[key]||'')})},ContentService:{MimeType:{JSON:'json'},createTextOutput:value=>({setMimeType:()=>value})},LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},SpreadsheetApp:{openById:()=>({getSheetByName:()=>({getLastRow:()=>2,getRange:(r,c,rs,cs)=>({getValues:()=>cs===1?[[existingId]]:[existing]}),appendRow:()=>{writes++;}})})}};
    vm.runInNewContext(source,context);assert.equal(context.safeCell_('  =HYPERLINK("bad")'),"'  =HYPERLINK(\"bad\")");assert.equal(context.safeCell_('+123'),"'+123");assert.equal(context.safeCell_('normal'),'normal');
    const result=JSON.parse(context.doPost({postData:{contents:JSON.stringify({secret:'test',applicationId:existingId,requestHash:'a'.repeat(64)})}}));assert.equal(result.success,false);assert.equal(result.resumeUrl,undefined);assert.equal(writes,0);
    assert.equal(helpers.safeCell('\t@SUM(1)'),"'\t@SUM(1)");
});

test('email status waits for transport acceptance and reports failures honestly',async()=>{
    let acceptAdmin, rejectApplicant, completed=false;
    const context={module:{exports:{}},Buffer,process:{env:{SMTP_USER:'synthetic@example.test',SMTP_PASS:'synthetic-password'}},console:{warn:()=>{}},require:name=>name==='nodemailer'?{createTransport:()=>({sendMail:message=>new Promise((resolve,reject)=>{if(message.to==='candidate@example.test')rejectApplicant=reject;else acceptAdmin=resolve;})})}:name==='./email-templates'?require('../lib/email-templates'):require(name)};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/intake.js'),'utf8'),context);
    const pending=context.module.exports.notifyApplication({name:'Synthetic',mobile:'9999999999',email:'candidate@example.test',city:'Akola',role:'Test'},null,'PB-TEST').then(value=>{completed=true;return value;});
    await Promise.resolve();assert.equal(completed,false);acceptAdmin({accepted:['admin@example.test']});rejectApplicant(new Error('simulated SMTP failure'));
    const result=await pending;assert.equal(result.admin,'sent');assert.equal(result.applicant,'failed');
});

test('legacy pages redirect directly and only the approved resume template can be downloaded',async()=>{
    for(const [oldPath,newPath] of Object.entries({'apply-admission':'/admissions#enquiry','admissions-impact':'/admissions','jobs-impact':'/jobs','women-wfh-impact':'/women-wfh','students-earning-impact':'/jobs/freshers'})){
        for(const suffix of ['', '.html']){const result=await request('/'+oldPath+suffix,{redirect:'manual'});assert.equal(result.response.status,301);assert.equal(result.response.headers.get('location'),newPath);}
    }
    const connectHtml = await request('/connect.html', {redirect:'manual'});
    assert.equal(connectHtml.response.status, 301);
    assert.equal(connectHtml.response.headers.get('location'), '/connect');
    const connectPage = await request('/connect');
    assert.equal(connectPage.response.status, 200);
    assert.match(String(connectPage.body), /PLAN B CAREERS/);
    assert.match(String(connectPage.body), /Asnan Khan/);
    assert.match(String(connectPage.body), /Zeba Khan/);
    const template='/resources/Plan_B_Careers_ATS_Resume_Template_Branded.docx';
    if(fs.existsSync(path.join(__dirname,'..',template))) assert.equal((await request(template)).response.status,200);
    assert.equal((await request('/resources/private.docx')).response.status,404);
    assert.equal((await request('/resources/resume-guide')).response.status,200);
    assert.deepEqual((await request('/api/images/offer-letters')).body,[]);
    assert.equal((await request('/api/images/unknown-private-folder')).response.status,404);
});

test('migration revokes the historical administrator password without inventing a replacement',()=>{
    const childScript=`const sqlite=require('sqlite3');const bcrypt=require('bcryptjs');const connection=new sqlite.Database(process.env.DATABASE_PATH);connection.serialize(()=>{connection.run('CREATE TABLE admins (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT)');connection.run('INSERT INTO admins (id,username,password) VALUES (1,?,?)',['admin',bcrypt.hashSync('admin123',4)],error=>{if(error)throw error;connection.close(async()=>{const db=require('./database');await db.ready;const result=await db.query('SELECT COUNT(*) AS count FROM admins');console.log(JSON.stringify(result.rows[0]));await db.close();});});});`;
    const result=spawnSync(process.execPath,['-e',childScript],{cwd:path.join(__dirname,'..'),env:{...process.env,DATABASE_PATH:path.join(directory,'legacy.sqlite'),ADMIN_USERNAME:'admin',ADMIN_PASSWORD_HASH:bcrypt.hashSync('admin123',4)},encoding:'utf8',timeout:10000});assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout.trim()).count,0);
});

test('every Script intake path requires version 2 and probes the deployment before sending personal data',async()=>{
    const calls=[];
    const env={GOOGLE_APPS_SCRIPT_SECRET:'synthetic-only-test-secret',GOOGLE_APPS_SCRIPT_VERSION:''};
    let probeVersion=1,receiptVersion=2;
    const id='PB-'+'C'.repeat(32);
    const context={module:{exports:{}},Buffer,AbortSignal,process:{env},console:{error:()=>{}},require:name=>name==='./email-templates'?require('../lib/email-templates'):require(name),fetch:async(url,options)=>{
        calls.push({url,options});
        return {ok:true,json:async()=>options.method==='POST'?{success:true,version:receiptVersion,applicationId:id,resumeUrl:'https://drive.google.com/private-synthetic'}:{success:true,version:probeVersion}};
    }};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/intake.js'),'utf8'),context);
    const intake=context.module.exports;
    assert.equal(intake.gasConfigured(),false);
    await assert.rejects(intake.submitToGoogleAppsScript({applicationId:id,name:'Synthetic'}),error=>error.status===503);
    assert.equal(calls.length,0,'secret-only configuration must not contact the legacy Script');
    env.GOOGLE_APPS_SCRIPT_VERSION='2';assert.equal(intake.gasConfigured(),true);
    await assert.rejects(intake.submitToGoogleAppsScript({applicationId:id,name:'Synthetic'}),error=>error.code==='STORAGE_NOT_CONFIRMED');
    assert.equal(calls.length,1);assert.equal(calls[0].options.body,undefined,'version probe contains no candidate data');
    assert.equal(calls[0].options.method,undefined,'an old version is rejected before a POST');
    probeVersion=2;receiptVersion=1;calls.length=0;
    await assert.rejects(intake.submitToGoogleAppsScript({applicationId:id,name:'Synthetic'}),error=>error.code==='STORAGE_NOT_CONFIRMED');
    assert.equal(calls.length,2,'version 2 was checked before POST');
    receiptVersion=2;calls.length=0;
    const accepted=await intake.submitToGoogleAppsScript({applicationId:id,name:'Synthetic'});
    assert.equal(accepted.applicationId,id);assert.equal(accepted.version,2);
    assert.equal(calls[1].options.method,'POST');
});

test('production intake requires a stable retry secret even when durable storage is available',()=>{
    const childScript=`const databasePath=require.resolve('./database');require.cache[databasePath]={id:databasePath,filename:databasePath,loaded:true,exports:{ready:Promise.resolve(),available:true,mode:'synthetic',query:async()=>{throw new Error('No storage call is allowed in this configuration test');}}};const app=require('./server');const server=app.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+server.address().port;const health=await fetch(base+'/api/health');const result=await fetch(base+'/api/applications',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});console.log(JSON.stringify({health:await health.json(),status:result.status,body:await result.json()}));server.close();});`;
    const result=spawnSync(process.execPath,['-e',childScript],{cwd:path.join(__dirname,'..'),env:{...process.env,NODE_ENV:'production',VERCEL:'1',APPLICATION_ID_SECRET:'',JWT_SECRET:'',GOOGLE_APPS_SCRIPT_SECRET:''},encoding:'utf8',timeout:10000});assert.equal(result.status,0,result.stderr);const output=JSON.parse(result.stdout.trim());assert.equal(output.health.storageAvailable,true);assert.equal(output.health.applicationIntakeAvailable,false);assert.equal(output.status,503);assert.equal(output.body.success,false);assert.equal(output.body.code,'STORAGE_CONFIGURATION');
});

test('interview academy public endpoints, deduplicated enrollments, and protected admin RBAC work properly',async()=>{
    const coursesRes=await request('/api/academy/courses');
    assert.equal(coursesRes.response.status,200);
    assert.equal(coursesRes.body.source,'database');
    assert.ok(coursesRes.body.courses.length>=8);
    const hrRes=await request('/api/academy/courses?category='+encodeURIComponent('HR Interview Preparation'));
    assert.equal(hrRes.response.status,200);
    assert.ok(hrRes.body.courses.length>=1 && hrRes.body.courses.every(c=>c.category==='HR Interview Preparation'));

    const qRes=await request('/api/academy/questions?category='+encodeURIComponent('HR Questions')+'&q=salary');
    assert.equal(qRes.response.status,200);
    assert.ok(qRes.body.questions.length>=1 && qRes.body.questions.every(q=>q.category==='HR Questions'));

    assert.equal((await request('/api/academy/enrollments',json({candidate_name:'Test',candidate_email:'bad-email',candidate_mobile:'9999999999',course_id:1}))).response.status,400);
    assert.equal((await request('/api/academy/enrollments',json({candidate_name:'Test',candidate_email:'candidate@example.com',candidate_mobile:'9999999999',course_id:999999}))).response.status,404);
    const enrollRes=await request('/api/academy/enrollments',json({candidate_name:'Aarav Joshi',candidate_email:'aarav.test@example.com',candidate_mobile:'9876543210',course_id:1}));
    assert.equal(enrollRes.response.status,201);
    assert.equal(enrollRes.body.success,true);
    assert.match(enrollRes.body.enrollmentRef,/^PBA-/);
    const dupEnrollRes=await request('/api/academy/enrollments',json({candidate_name:'Aarav Joshi',candidate_email:'aarav.test@example.com',candidate_mobile:'9876543210',course_id:1}));
    assert.equal(dupEnrollRes.response.status,409);

    for (const [method,route,body] of [
        ['GET','/api/admin/academy/courses'],
        ['POST','/api/admin/academy/courses',{title:'Unauth'}],
        ['GET','/api/admin/academy/questions'],
        ['POST','/api/admin/academy/questions',{question_text:'Unauth'}],
        ['GET','/api/admin/academy/enrollments']
    ]) {
        const res=await request(route,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
        assert.equal(res.response.status,401,`${method} ${route} must require authentication`);
    }

    if (!cookie) {
        const login=await request('/api/admin/login',json({username:'test-admin',password:'test-password-123'}));
        cookie=login.response.headers.get('set-cookie').split(';')[0];
    }

    const createCourse=await request('/api/admin/academy/courses',json({
        title:'Structured BPO Mock Sprint',
        category:'Customer Support Interview',
        description:'Practical customer escalation roleplay preparation.',
        level:'Beginner',
        duration:'2 Modules · 30 mins',
        thumbnail_key:'support',
        status:'Published'
    },true));
    assert.equal(createCourse.response.status,201);
    const createdCourseId=createCourse.body.id;
    assert.ok(createdCourseId>0);

    const updateCourse=await request(`/api/admin/academy/courses/${createdCourseId}`,{
        method:'PUT',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({
            title:'Structured BPO Mock Sprint Updated',
            category:'Customer Support Interview',
            description:'Updated course summary.',
            level:'Intermediate',
            duration:'3 Modules · 45 mins',
            thumbnail_key:'support',
            status:'Draft'
        })
    });
    assert.equal(updateCourse.response.status,200);
    assert.equal(updateCourse.body.course.status,'Draft');

    const createQ=await request('/api/admin/academy/questions',json({
        question_text:'How do you handle two concurrent support chats calmly?',
        category:'Customer Support',
        difficulty:'Intermediate',
        answer_structure:'1. Acknowledge 2. Triage priority 3. Respond clearly.',
        improvement_tips:'Avoid copy-pasting robotic greetings.',
        status:'Published'
    },true));
    assert.equal(createQ.response.status,201);
    const createdQId=createQ.body.id;
    const updateQ=await request(`/api/admin/academy/questions/${createdQId}`,{
        method:'PUT',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({
            question_text:'How do you prioritise two live support chats?',
            category:'Customer Support',
            difficulty:'Intermediate',
            answer_structure:'1. Quick ack 2. Resolve shorter query first.',
            improvement_tips:'Keep tone reassuring.',
            status:'Published'
        })
    });
    assert.equal(updateQ.response.status,200);
    const deleteQ=await request(`/api/admin/academy/questions/${createdQId}`,{method:'DELETE',headers:{Cookie:cookie}});
    assert.equal(deleteQ.response.status,200);

    const listEnroll=await request('/api/admin/academy/enrollments',{headers:{Cookie:cookie}});
    assert.equal(listEnroll.response.status,200);
    assert.ok(listEnroll.body.enrollments.some(item=>item.candidate_email==='aarav.test@example.com'));

    const academyPage=await request('/interview-preparation');
    assert.equal(academyPage.response.status,200);
    const dashPage=await request('/dashboard/interview-academy');
    assert.equal(dashPage.response.status,200);
    const adminAcademy=await request('/admin/interview-academy');
    assert.equal(adminAcademy.response.status,200);
});

test('interview academy fails closed (503) for writes when database storage is unavailable',()=>{
    const childScript=`const databasePath=require.resolve('./database');require.cache[databasePath]={id:databasePath,filename:databasePath,loaded:true,exports:{ready:Promise.resolve(false),available:false,mode:'unavailable',query:async()=>{const err=new Error('Unavailable');err.status=503;err.code='STORAGE_UNAVAILABLE';throw err;}}};const app=require('./server');const server=app.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+server.address().port;const courses=await fetch(base+'/api/academy/courses');const enroll=await fetch(base+'/api/academy/enrollments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({candidate_name:'Test',candidate_email:'a@b.com',candidate_mobile:'9999999999',course_id:1})});console.log(JSON.stringify({coursesStatus:courses.status,coursesBody:await courses.json(),enrollStatus:enroll.status,enrollBody:await enroll.json()}));server.close();});`;
    const result=spawnSync(process.execPath,['-e',childScript],{cwd:path.join(__dirname,'..'),env:{...process.env,NODE_ENV:'production',VERCEL:'1'},encoding:'utf8',timeout:10000});
    assert.equal(result.status,0,result.stderr);
    const output=JSON.parse(result.stdout.trim());
    assert.equal(output.coursesStatus,200);
    assert.equal(output.coursesBody.source,'fallback');
    assert.equal(output.coursesBody.courses.length,8);
    assert.equal(output.enrollStatus,503);
    assert.equal(output.enrollBody.code,'STORAGE_UNAVAILABLE');
});

test('sprint 2 free course flow: lessons, mandatory gate, MCQ grading without answer leak, certificate issuance & verification, and duplicate prevention',async()=>{
    const enrollRes=await request('/api/academy/enrollments',json({
        candidate_name:'Meera Kulkarni',
        candidate_email:'meera.cert@example.com',
        candidate_mobile:'9823001122',
        course_id:1
    }));
    assert.equal(enrollRes.response.status,201);
    assert.equal(enrollRes.body.accessType,'FREE');
    assert.equal(enrollRes.body.accessGranted,true);
    const candCookieHeader=enrollRes.response.headers.get('set-cookie');
    assert.match(candCookieHeader,/pb_academy=.*;.*HttpOnly/i);
    const candCookie=candCookieHeader.split(';')[0];

    const assessRes=await request('/api/academy/courses/1/assessment',{headers:{Cookie:candCookie}});
    assert.equal(assessRes.response.status,200);
    assert.equal(assessRes.body.passingPercentage,70);
    assert.equal(assessRes.body.questions.length,5);
    for (const q of assessRes.body.questions) {
        assert.equal(q.correct_option,undefined,'Pre-submission API must never expose correct_option');
        assert.equal(q.explanation,undefined,'Pre-submission API must never expose explanation');
    }

    const qIds=assessRes.body.questions.map(q=>q.id);
    // Failing submission (0%) must NOT issue a certificate
    const failAnswers=Object.fromEntries(qIds.map(id=>[id,'D']));
    const failSubmit=await request('/api/academy/courses/1/assessment/submit',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answers:failAnswers})
    });
    assert.equal(failSubmit.response.status,201);
    assert.equal(failSubmit.body.attempt.passed,false);
    assert.equal(failSubmit.body.certificateIssued,false);
    assert.equal(failSubmit.body.certificate,null);
    assert.equal((await request('/api/academy/courses/1/certificate',{method:'POST',headers:{Cookie:candCookie}})).response.status,403);

    // Passing score BEFORE mandatory lessons are complete must NOT issue certificate
    const passChoices=['A','B','C','C','C'];
    const passAnswers=Object.fromEntries(qIds.map((id,idx)=>[id,passChoices[idx]]));
    const passEarly=await request('/api/academy/courses/1/assessment/submit',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answers:passAnswers})
    });
    assert.equal(passEarly.response.status,201);
    assert.equal(passEarly.body.attempt.passed,true);
    assert.equal(passEarly.body.attempt.scorePercentage,100);
    assert.equal(passEarly.body.certificateIssued,false);
    assert.equal(passEarly.body.certificate,null);

    // Complete mandatory lesson 1 only -> still blocked (403)
    const l1=await request('/api/academy/lessons/1/complete',{method:'POST',headers:{Cookie:candCookie}});
    assert.equal(l1.response.status,200);
    assert.equal(l1.body.allMandatoryCompleted,false);
    assert.equal((await request('/api/academy/courses/1/certificate',{method:'POST',headers:{Cookie:candCookie}})).response.status,403);

    // Complete mandatory lesson 2 -> all mandatory complete -> certificate issued
    const l2=await request('/api/academy/lessons/2/complete',{method:'POST',headers:{Cookie:candCookie}});
    assert.equal(l2.response.status,200);
    assert.equal(l2.body.allMandatoryCompleted,true);

    const claimCert=await request('/api/academy/courses/1/certificate',{method:'POST',headers:{Cookie:candCookie}});
    assert.equal(claimCert.response.status,201);
    const certId=claimCert.body.certificate.certificate_id;
    assert.match(certId,/^PBC-\d{4}-[A-F0-9]+$/);
    assert.match(claimCert.body.certificate.verification_url,new RegExp(certId));

    // Duplicate certificate issuance must be rejected with 409
    const dupCert=await request('/api/academy/courses/1/certificate',{method:'POST',headers:{Cookie:candCookie}});
    assert.equal(dupCert.response.status,409);

    // Public verification lookup succeeds without exposing email/mobile
    const verifyApi=await request(`/api/academy/certificates/${certId}`);
    assert.equal(verifyApi.response.status,200);
    assert.equal(verifyApi.body.verified,true);
    assert.equal(verifyApi.body.certificate.candidateName,'Meera Kulkarni');
    assert.equal(verifyApi.body.certificate.scorePercentage,100);
    assert.equal(verifyApi.body.certificate.candidateEmail,undefined);
    assert.equal((await request('/verify-certificate')).response.status,200);
    assert.equal((await request(`/verify-certificate/${certId}`)).response.status,200);
});

test('sprint 2 premium course access control, modular payment intent, and admin Free/Premium & curriculum management',async()=>{
    // Public lessons view on PREMIUM course #3 hides non-preview lesson bodies
    const anonLessons=await request('/api/academy/courses/3/lessons');
    assert.equal(anonLessons.response.status,200);
    assert.equal(anonLessons.body.accessGranted,false);
    const preview=anonLessons.body.lessons.find(l=>l.is_free_preview);
    const locked=anonLessons.body.lessons.find(l=>!l.is_free_preview);
    assert.ok(preview && !preview.locked && preview.content_body);
    assert.ok(locked && locked.locked && locked.content_body===null);

    // Direct fetch of locked lesson fails server-side with 403
    assert.equal((await request(`/api/academy/lessons/${locked.id}`)).response.status,403);

    // Enrolling in PREMIUM course keeps accessGranted=false until verified payment
    const premEnroll=await request('/api/academy/enrollments',json({
        candidate_name:'Rohan Deshmukh',
        candidate_email:'rohan.premium@example.com',
        candidate_mobile:'9890112233',
        course_id:3
    }));
    assert.equal(premEnroll.response.status,201);
    assert.equal(premEnroll.body.accessType,'PREMIUM');
    assert.equal(premEnroll.body.accessGranted,false);
    assert.equal(premEnroll.body.paymentRequired,true);
    assert.equal(premEnroll.body.paymentStatus,'Pending Payment');
    const premCookie=premEnroll.response.headers.get('set-cookie').split(';')[0];

    // Modular payment initiate creates Pending record, does NOT fake Paid status
    const payInit=await request('/api/academy/payments/initiate',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:premCookie},
        body:JSON.stringify({course_id:3,provider:'modular-manual'})
    });
    assert.ok([200,201].includes(payInit.response.status));
    assert.equal(payInit.body.status,'Pending');

    // Locked lesson, lesson completion, assessment, and certificate MUST remain 403 before payment verification
    assert.equal((await request(`/api/academy/lessons/${locked.id}`,{headers:{Cookie:premCookie}})).response.status,403);
    assert.equal((await request(`/api/academy/lessons/${locked.id}/complete`,{method:'POST',headers:{Cookie:premCookie}})).response.status,403);
    assert.equal((await request('/api/academy/courses/3/assessment',{headers:{Cookie:premCookie}})).response.status,403);
    assert.equal((await request('/api/academy/courses/3/certificate',{method:'POST',headers:{Cookie:premCookie}})).response.status,403);

    if (!cookie) {
        const login=await request('/api/admin/login',json({username:'test-admin',password:'test-password-123'}));
        cookie=login.response.headers.get('set-cookie').split(';')[0];
    }

    // Unauthenticated admin Sprint 2 routes must reject 401
    assert.equal((await request('/api/admin/academy/results')).response.status,401);
    assert.equal((await request('/api/admin/academy/certificates')).response.status,401);

    // Admin authorizes payment for candidate -> unlocks course 3
    const authRes=await request(`/api/admin/academy/enrollments/${premEnroll.body.enrollmentId}/authorize`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({action:'authorize',payment_ref:'UPI-TEST-9911'})
    });
    assert.equal(authRes.response.status,200);
    assert.equal(authRes.body.enrollment.access_granted,1);
    assert.equal(authRes.body.enrollment.payment_status,'Paid');

    const unlockedLesson=await request(`/api/academy/lessons/${locked.id}`,{headers:{Cookie:premCookie}});
    assert.equal(unlockedLesson.response.status,200);
    assert.ok(unlockedLesson.body.lesson.content_body.length>10);

    // Admin can configure course Free <-> Premium, price, passing %, lessons, MCQs, and view results/certs
    const adminResults=await request('/api/admin/academy/results',{headers:{Cookie:cookie}});
    assert.equal(adminResults.response.status,200);
    assert.ok(adminResults.body.results.length>=2);
    const adminCerts=await request('/api/admin/academy/certificates',{headers:{Cookie:cookie}});
    assert.equal(adminCerts.response.status,200);
    assert.ok(adminCerts.body.certificates.length>=1);

    // Admin switches Course 5 between FREE and PREMIUM and updates passing percentage to 80
    const switchPrem=await request('/api/admin/academy/courses/5',{
        method:'PUT',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({
            title:'Chat & Email Support Writing Lab',
            category:'Chat Process Training',
            description:'Updated premium lab.',
            level:'Beginner',
            duration:'3 Modules · 50 mins',
            thumbnail_key:'chat',
            access_type:'PREMIUM',
            price:299,
            original_price:599,
            passing_percentage:80,
            status:'Published'
        })
    });
    assert.equal(switchPrem.response.status,200);
    assert.equal(switchPrem.body.course.access_type,'PREMIUM');
    assert.equal(switchPrem.body.course.passing_percentage,80);

    // Switch back to FREE cleanly
    const switchFree=await request('/api/admin/academy/courses/5',{
        method:'PUT',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({
            title:'Chat & Email Support Writing Lab',
            category:'Chat Process Training',
            description:'Master concise written replies, tone control, accurate punctuation, and managing concurrent customer chat windows calmly.',
            level:'Beginner',
            duration:'3 Modules · 50 mins',
            thumbnail_key:'chat',
            access_type:'FREE',
            price:0,
            passing_percentage:70,
            status:'Published'
        })
    });
    assert.equal(switchFree.response.status,200);
    assert.equal(switchFree.body.course.access_type,'FREE');
    assert.equal(switchFree.body.course.price,0);
});

test('sprint 3 protected AI interview supports English, Hindi, and Marathi in Text and Voice modes with English coaching, usage tracking, and zero raw audio',async()=>{
    const cfg=await request('/api/academy/ai-interview/config');
    assert.equal(cfg.response.status,200);
    assert.equal(cfg.body.storesRawAudio,false);
    assert.deepEqual(cfg.body.modes.map(m=>m.code),['TEXT','VOICE']);
    assert.deepEqual(cfg.body.languages.map(l=>l.code),['en','hi','mr']);
    assert.doesNotMatch(JSON.stringify(cfg.body),/sk-|AIza/);

    // Protected endpoints reject unauthenticated access
    assert.equal((await request('/api/academy/ai-interview/sessions')).response.status,401);
    assert.equal((await request('/api/academy/ai-interview/sessions',json({mode:'TEXT',language:'en'}))).response.status,401);
    assert.equal((await request('/api/admin/academy/ai-sessions')).response.status,401);

    const cand=await request('/api/academy/enrollments',json({
        candidate_name:'Siddharth Shinde',
        candidate_email:'siddharth.ai@example.com',
        candidate_mobile:'9811223344',
        course_id:1
    }));
    assert.equal(cand.response.status,201);
    const candCookie=cand.response.headers.get('set-cookie').split(';')[0];

    // Reject unsupported mode, unsupported language, and raw audio/video payloads
    assert.equal((await request('/api/academy/ai-interview/sessions',{method:'POST',headers:{'Content-Type':'application/json',Cookie:candCookie},body:JSON.stringify({mode:'VIDEO',language:'en'})})).response.status,400);
    assert.equal((await request('/api/academy/ai-interview/sessions',{method:'POST',headers:{'Content-Type':'application/json',Cookie:candCookie},body:JSON.stringify({mode:'TEXT',language:'fr'})})).response.status,400);
    assert.equal((await request('/api/academy/ai-interview/sessions',{method:'POST',headers:{'Content-Type':'application/json',Cookie:candCookie},body:JSON.stringify({mode:'VOICE',language:'en',audio_base64:'AAAA'})})).response.status,400);

    // 1. English + TEXT mode (2-turn flow)
    const enStart=await request('/api/academy/ai-interview/sessions',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({mode:'TEXT',language:'en',role_track:'HR Interview Preparation',total_questions:2})
    });
    assert.equal(enStart.response.status,201);
    assert.match(enStart.body.currentQuestion.questionText,/Tell me about yourself/);
    const enRef=enStart.body.session.session_ref;

    const enTurn1=await request(`/api/academy/ai-interview/sessions/${enRef}/answer`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answer_text:'I am a commerce graduate from Akola with customer support training and full-time shift readiness.',response_mode:'TEXT'})
    });
    assert.equal(enTurn1.response.status,201);
    assert.equal(enTurn1.body.evaluation.englishImprovement,null);
    assert.ok(enTurn1.body.nextQuestion && enTurn1.body.nextQuestion.questionText.length>10);

    const enTurn2=await request(`/api/academy/ai-interview/sessions/${enRef}/answer`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answer_text:'I stay calm during shift deadlines by tracking tasks cleanly and confirming expectations with my lead.',response_mode:'TEXT'})
    });
    assert.equal(enTurn2.response.status,201);
    assert.equal(enTurn2.body.sessionStatus,'Completed');
    assert.equal(enTurn2.body.report.language,'en');
    assert.match(enTurn2.body.report.heading,/Final Interview Performance Report/);

    // 2. Hindi + VOICE mode + English Improvement coaching
    const hiStart=await request('/api/academy/ai-interview/sessions',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({mode:'VOICE',language:'hi',role_track:'Customer Support Interview',total_questions:2,english_coaching:true})
    });
    assert.equal(hiStart.response.status,201);
    assert.equal(hiStart.body.currentQuestion.speechLocale,'hi-IN');
    assert.match(hiStart.body.currentQuestion.questionText,/कस्टमर सपोर्ट/);
    const hiRef=hiStart.body.session.session_ref;

    const hiAnswer='मैं ग्राहकों की समस्या ध्यान से सुनता हूँ और शांत रहकर समय पर समाधान देने की पूरी कोशिश करता हूँ।';
    const hiTurn1=await request(`/api/academy/ai-interview/sessions/${hiRef}/answer`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answer_text:hiAnswer,response_mode:'VOICE'})
    });
    assert.equal(hiTurn1.response.status,201);
    assert.equal(hiTurn1.body.evaluation.language,'hi');
    assert.equal(hiTurn1.body.evaluation.englishImprovement.originalTranscript,hiAnswer);
    assert.ok(hiTurn1.body.evaluation.englishImprovement.suggestedEnglishAnswer.length>20);
    assert.ok(hiTurn1.body.evaluation.englishImprovement.vocabularyImprovements.length>=2);
    assert.ok(hiTurn1.body.evaluation.englishImprovement.grammarImprovements.length>=1);
    assert.match(hiTurn1.body.nextQuestion.questionText,/सहानुभूति|वाक्य|ग्राहक/);

    const hiTurn2=await request(`/api/academy/ai-interview/sessions/${hiRef}/answer`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answer_text:'मैं पहले माफी माँगकर ऑर्डर आईडी चेक करूँगा और सही समय बताऊँगा।',response_mode:'VOICE'})
    });
    assert.equal(hiTurn2.response.status,201);
    assert.equal(hiTurn2.body.sessionStatus,'Completed');
    assert.match(hiTurn2.body.report.heading,/अंतिम इंटरव्यू प्रदर्शन रिपोर्ट/);
    assert.equal(hiTurn2.body.report.englishCoachingIncluded,true);

    // 3. Marathi + VOICE fallback mode + English Improvement coaching
    const mrStart=await request('/api/academy/ai-interview/sessions',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({mode:'VOICE',language:'mr',role_track:'Telecalling & Sales Interview',total_questions:2,english_coaching:true})
    });
    assert.equal(mrStart.response.status,201);
    assert.equal(mrStart.body.currentQuestion.speechLocale,'mr-IN');
    assert.match(mrStart.body.currentQuestion.questionText,/सेल्स कॉल/);
    const mrRef=mrStart.body.session.session_ref;

    const mrAnswer='मी नम्रपणे बोलतो आणि ग्राहकाची गरज समजून घेऊन मगच योग्य माहिती देतो.';
    const mrTurn1=await request(`/api/academy/ai-interview/sessions/${mrRef}/answer`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:candCookie},
        body:JSON.stringify({answer_text:mrAnswer,response_mode:'VOICE_TEXT_FALLBACK'})
    });
    assert.equal(mrTurn1.response.status,201);
    assert.equal(mrTurn1.body.evaluation.language,'mr');
    assert.equal(mrTurn1.body.evaluation.englishImprovement.originalTranscript,mrAnswer);
    assert.ok(mrTurn1.body.evaluation.englishImprovement.suggestedEnglishAnswer.length>20);
    assert.match(mrTurn1.body.nextQuestion.questionText,/ग्राहक/);

    const mrFinish=await request(`/api/academy/ai-interview/sessions/${mrRef}/finish`,{method:'POST',headers:{Cookie:candCookie}});
    assert.equal(mrFinish.response.status,200);
    assert.match(mrFinish.body.report.heading,/अंतिम मुलाखत कामगिरी अहवाल/);

    // Session ownership isolation check: second candidate cannot inspect first candidate's session
    const otherCand=await request('/api/academy/enrollments',json({
        candidate_name:'Other User',
        candidate_email:'other.ai@example.com',
        candidate_mobile:'9800001111',
        course_id:1
    }));
    const otherCookie=otherCand.response.headers.get('set-cookie').split(';')[0];
    assert.equal((await request(`/api/academy/ai-interview/sessions/${hiRef}`,{headers:{Cookie:otherCookie}})).response.status,403);

    // Usage tracking & Admin session audit
    const listMine=await request('/api/academy/ai-interview/sessions',{headers:{Cookie:candCookie}});
    assert.equal(listMine.response.status,200);
    assert.equal(listMine.body.sessions.length,3);
    assert.ok(listMine.body.usage.usedToday>=5);

    if (!cookie) {
        const login=await request('/api/admin/login',json({username:'test-admin',password:'test-password-123'}));
        cookie=login.response.headers.get('set-cookie').split(';')[0];
    }
    const adminAi=await request('/api/admin/academy/ai-sessions',{headers:{Cookie:cookie}});
    assert.equal(adminAi.response.status,200);
    assert.ok(adminAi.body.sessions.length>=3);
    assert.ok(adminAi.body.todayUsageTurns>=5);
});

test('openai and gemini server integrations work securely with mocked responses and fall back cleanly on errors',async()=>{
    const originalFetch=global.fetch;
    const savedOpenai=process.env.OPENAI_API_KEY;
    const savedGemini=process.env.GEMINI_API_KEY;
    delete require.cache[require.resolve('../lib/academy-ai')];
    const ai=require('../lib/academy-ai');

    try {
        // 1. OpenAI mock verification
        delete process.env.GEMINI_API_KEY;
        process.env.OPENAI_API_KEY='synthetic-openai-only-for-test';
        let capturedHeaders=null;
        global.fetch=async(url,options)=>{
            capturedHeaders=options.headers;
            assert.match(String(url),/^https:\/\/api\.openai\.com\/v1\/chat\/completions$/);
            return {
                ok:true,
                json:async()=>({choices:[{message:{content:JSON.stringify({
                    score:88,
                    evaluationSummary:'स्पष्ट और सटीक उत्तर।',
                    strengths:['विनम्र संवाद'],
                    improvements:['एक और उदाहरण जोड़ें'],
                    followupQuestion:'आप ग्राहक की नाराज़गी शांत करने के बाद क्या कदम उठाएंगे?',
                    englishImprovement:{
                        suggestedEnglishAnswer:'I understand your concern and will verify your order status immediately.',
                        vocabularyImprovements:['acknowledge -> confirm receipt'],
                        grammarImprovements:['Use complete Subject + Verb + Object sentences.']
                    }
                })}}]})
            };
        };
        const openaiRes=await ai.evaluateTurn({roleTrack:'Customer Support Interview',language:'hi',turnNumber:1,totalQuestions:3,questionText:'Q1',answerText:'मैं ग्राहक की बात सुनूंगा।',englishCoaching:true});
        assert.equal(openaiRes.provider,'openai');
        assert.equal(openaiRes.score,88);
        assert.equal(capturedHeaders.Authorization,'Bearer synthetic-openai-only-for-test');
        assert.equal(openaiRes.englishImprovement.suggestedEnglishAnswer,'I understand your concern and will verify your order status immediately.');

        // 2. Gemini mock verification
        delete process.env.OPENAI_API_KEY;
        process.env.GEMINI_API_KEY='synthetic-gemini-only-for-test';
        let geminiUrl=null;
        global.fetch=async(url,options)=>{
            geminiUrl=String(url);
            capturedHeaders=options.headers;
            return {
                ok:true,
                json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({
                    score:84,
                    evaluationSummary:'सुस्पष्ट मराठी उत्तर.',
                    strengths:['सकारात्मक दृष्टिकोन'],
                    improvements:['वेळेची मर्यादा स्पष्ट करा'],
                    followupQuestion:null
                })}]}}]})
            };
        };
        const geminiRes=await ai.evaluateTurn({roleTrack:'HR Interview Preparation',language:'mr',turnNumber:2,totalQuestions:2,questionText:'Q2',answerText:'मी वेळेत काम पूर्ण करतो.',englishCoaching:false});
        assert.equal(geminiRes.provider,'gemini');
        assert.equal(geminiRes.score,84);
        assert.doesNotMatch(geminiUrl,/synthetic-gemini-only-for-test/,'API key must never be placed in URL');
        assert.equal(capturedHeaders['x-goog-api-key'],'synthetic-gemini-only-for-test');

        // 3. Upstream failure gracefully falls back to structured-rubric
        global.fetch=async()=>({ok:false,status:503});
        const fallbackRes=await ai.evaluateTurn({roleTrack:'HR Interview Preparation',language:'en',turnNumber:1,totalQuestions:3,questionText:'Q1',answerText:'I am ready to contribute.',englishCoaching:false});
        assert.equal(fallbackRes.provider,'structured-rubric');
        assert.ok(fallbackRes.score>=35);
    } finally {
        global.fetch=originalFetch;
        if (savedOpenai===undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY=savedOpenai;
        if (savedGemini===undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY=savedGemini;
    }
});

test('vercel serverless runtime behavior preserves routes, noindex headers, and idempotent batched database seeds',()=>{
    const childScript=`const databasePath=require.resolve('./database');require.cache[databasePath]={id:databasePath,filename:databasePath,loaded:true,exports:{ready:Promise.resolve(false),available:false,mode:'unavailable',query:async()=>{const err=new Error('Unavailable');err.status=503;err.code='STORAGE_UNAVAILABLE';throw err;}}};const app=require('./server');const server=app.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+server.address().port;const h=await fetch(base+'/api/health');const v=await fetch(base+'/verify-certificate/PBC-2026-TEST99',{redirect:'manual'});const d=await fetch(base+'/dashboard/interview-academy');console.log(JSON.stringify({health:await h.json(),verifyStatus:v.status,verifyRobots:v.headers.get('x-robots-tag'),dashStatus:d.status,dashRobots:d.headers.get('x-robots-tag')}));server.close();});`;
    const result=spawnSync(process.execPath,['-e',childScript],{cwd:path.join(__dirname,'..'),env:{...process.env,NODE_ENV:'production',VERCEL:'1',JWT_SECRET:'vercel-test-secret-with-more-than-32-chars',GOOGLE_APPS_SCRIPT_SECRET:'gas-secret'},encoding:'utf8',timeout:10000});
    assert.equal(result.status,0,result.stderr);
    const out=JSON.parse(result.stdout.trim());
    assert.equal(out.health.status,'ok');
    assert.equal(out.health.databaseMode,'unavailable');
    assert.equal(out.health.adminAuthConfigured,true);
    assert.equal(out.health.candidateAuthConfigured,true);
    assert.ok([200,302].includes(out.verifyStatus));
    assert.equal(out.dashStatus,200);
    assert.equal(out.dashRobots,'noindex, nofollow');
});

test('new year offer 2027 funnel: coupon validation, duplicate prevention, payment verification, and CRM integration',async()=>{
    const crypto=require('node:crypto');
    // 1. Valid coupon NEWYEAR2027 -> 6999 (3000 initial, 3999 remaining)
    const cOk=await request('/api/offer-2027/coupons/validate',json({code:'newyear2027'}));
    assert.equal(cOk.response.status,200);
    assert.equal(cOk.body.valid,true);
    assert.equal(cOk.body.finalPrice,6999);
    assert.equal(cOk.body.initialPayment,3000);
    assert.equal(cOk.body.remainingBalance,3999);

    // 2. Invalid coupon rejected
    const cBad=await request('/api/offer-2027/coupons/validate',json({code:'INVALID99'}));
    assert.equal(cBad.response.status,404);

    // 3. Consent required
    const noConsent=await request('/api/offer-2027/registrations',json({
        full_name:'Kiran Deshpande',mobile:'9876500112',whatsapp_number:'9876500112',email:'kiran.ny27@example.com',
        dob:'2000-05-10',city:'Akola',state:'Maharashtra',highest_qualification:'Graduate',graduation_status:'Completed',
        experience_type:'Fresher',total_experience:'0 Years',preferred_job_type:'Full-Time',preferred_work_mode:'Work From Home',
        expected_salary:'₹15,000–₹20,000',preferred_shift:'Day Shift',laptop_available:'Yes',internet_available:'Yes',
        coupon_code:'NEWYEAR2027',consent_terms:true,consent_payment_schedule:true,consent_refund_policy:false,consent_disclaimer:true
    }));
    assert.equal(noConsent.response.status,400);

    // 4. Valid registration with all 4 mandatory consents
    const regRes=await request('/api/offer-2027/registrations',json({
        full_name:'Kiran Deshpande',mobile:'9876500112',whatsapp_number:'9876500112',email:'kiran.ny27@example.com',
        dob:'2000-05-10',city:'Akola',state:'Maharashtra',highest_qualification:'Graduate',graduation_status:'Completed',
        experience_type:'Fresher',total_experience:'0 Years',preferred_job_type:'Full-Time',preferred_work_mode:'Work From Home',
        expected_salary:'₹15,000–₹20,000',preferred_shift:'Day Shift',laptop_available:'Yes',internet_available:'Yes',
        coupon_code:'NEWYEAR2027',consent_terms:true,consent_payment_schedule:true,consent_refund_policy:true,consent_disclaimer:true
    }));
    assert.equal(regRes.response.status,201);
    const regId=regRes.body.registration_id;
    assert.match(regId,/^PBNY-2027-/);
    assert.equal(regRes.body.registration.final_price,6999);
    assert.equal(regRes.body.registration.agreement_version,'NY2027-V1.0');
    assert.ok(regRes.body.registration.balance_due_date);
    assert.match(regRes.body.whatsappUrl,/wa\.me\/919420512501/);

    // 5. Duplicate registration prevented
    const dupReg=await request('/api/offer-2027/registrations',json({
        full_name:'Kiran Deshpande',mobile:'9876500112',whatsapp_number:'9876500112',email:'kiran.ny27@example.com',
        dob:'2000-05-10',city:'Akola',state:'Maharashtra',highest_qualification:'Graduate',graduation_status:'Completed',
        experience_type:'Fresher',total_experience:'0 Years',preferred_job_type:'Full-Time',preferred_work_mode:'Work From Home',
        expected_salary:'₹15,000–₹20,000',preferred_shift:'Day Shift',laptop_available:'Yes',internet_available:'Yes',
        coupon_code:'NEWYEAR2027',consent_terms:true,consent_payment_schedule:true,consent_refund_policy:true,consent_disclaimer:true
    }));
    assert.equal(dupReg.response.status,409);

    // 6. Direct bank transfer proof submission -> Verification Pending + duplicate UTR rejected
    const paySub=await request('/api/offer-2027/payments/submit',json({
        registration_id:regId,utr_number:'UTR4321987654',amount:3000,transaction_date:'2026-12-13',payment_type:'Initial'
    }));
    assert.equal(paySub.response.status,201);
    assert.equal(paySub.body.status,'Verification Pending');

    const dupUtr=await request('/api/offer-2027/payments/submit',json({
        registration_id:regId,utr_number:'UTR4321987654',amount:3000,transaction_date:'2026-12-13',payment_type:'Initial'
    }));
    assert.equal(dupUtr.response.status,409);

    // 7. Admin CRM view, manual verification (3000 paid -> 3999 remaining), and second installment -> Fully Paid
    if (!cookie) {
        const login=await request('/api/admin/login',json({username:'test-admin',password:'test-password-123'}));
        cookie=login.response.headers.get('set-cookie').split(';')[0];
    }
    const crmBefore=await request('/api/admin/offer-2027/registrations?q=Kiran&city=Akola',{headers:{Cookie:cookie}});
    const pendingPay=crmBefore.body.payments.find(p=>p.utr_number==='UTR4321987654');
    assert.ok(pendingPay);
    const verifyRes=await request(`/api/admin/offer-2027/payments/${pendingPay.id}/verify`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({action:'verify'})
    });
    assert.equal(verifyRes.response.status,200);
    assert.equal(verifyRes.body.registration.paid_amount,3000);
    assert.equal(verifyRes.body.registration.remaining_balance,3999);
    assert.equal(verifyRes.body.registration.payment_status,'Partially Paid');
    assert.equal(verifyRes.body.registration.pipeline_status,'Registered');
    assert.match(verifyRes.body.whatsappUrl,/wa\.me\/919420512501/);

    const crmList=await request('/api/admin/offer-2027/registrations?q=Kiran&city=Akola',{headers:{Cookie:cookie}});
    assert.equal(crmList.response.status,200);
    assert.equal(crmList.body.registrations.length,1);

    const csvRes=await request('/api/admin/offer-2027/export.csv',{headers:{Cookie:cookie}});
    assert.equal(csvRes.response.status,200);
    assert.match(String(csvRes.body),/PBNY-2027-/);

    // 8. Refund calculation examples (A: 3000 within 7 days -> 2000; B: 3000 after 3 subsequent weeks -> 500)
    const refA=await request('/api/admin/offer-2027/refunds',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({registration_id:regId,refund_status:'Refund Requested',days_elapsed:5,subsequent_completed_weeks:0,refund_notes:'Within 7 days'})
    });
    assert.equal(refA.response.status,200);
    assert.equal(refA.body.calculation.deduction,1000);
    assert.equal(refA.body.calculation.refundable,2000);

    const refB=await request('/api/admin/offer-2027/refunds',{
        method:'POST',
        headers:{'Content-Type':'application/json',Cookie:cookie},
        body:JSON.stringify({registration_id:regId,refund_status:'Refund Under Review',days_elapsed:28,subsequent_completed_weeks:3,refund_notes:'After 3 subsequent weeks'})
    });
    assert.equal(refB.response.status,200);
    assert.equal(refB.body.calculation.deduction,2500);
    assert.equal(refB.body.calculation.refundable,500);

    // 9. Public pages serve cleanly
    assert.equal((await request('/new-year-offer')).response.status,200);
    assert.equal((await request('/admin/new-year-offer')).response.status,200);
    assert.equal((await request('/terms-and-conditions/new-year-career-offer-2027')).response.status,200);
});
