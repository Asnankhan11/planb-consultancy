'use strict';
/* Server-only seed data for Interview Academy lessons and MCQ assessment questions.
 * Never expose this file or raw answer keys in static browser assets. */

const INITIAL_LESSONS = [
  // Course 1: HR Interview Foundations (FREE)
  { id: 1, course_id: 1, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Structuring the 60-Second Self-Introduction', summary: 'Use the Present-Past-Future frame without repeating your entire resume.', content_body: 'Open with your current location and latest qualification, state one practical skill or project relevant to the job, and close with why you are ready for the advertised shift and work mode. Keep delivery calm and under 75 seconds.' },
  { id: 2, course_id: 1, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Handling Salary, Shifts & Availability Honestly', summary: 'Confirm fixed vs variable pay components and rotational shift readiness clearly.', content_body: 'Separate basic fixed salary from performance incentives before committing. State your real availability for day or rotational shifts and 5-day or 6-day schedules so you avoid early drop-off after joining.' },
  { id: 3, course_id: 1, lesson_order: 3, is_mandatory: 0, is_free_preview: 0, title: 'Asking Practical Questions to the HR Interviewer', summary: 'Questions that show maturity without sounding rehearsed.', content_body: 'Ask 1–2 concise questions at the end: training schedule during week one, performance metrics reviewed monthly, and whether laptop/headset guidelines apply from day one.' },

  // Course 2: Customer Support & Service Excellence (FREE)
  { id: 4, course_id: 2, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Empathy & Ownership Statements That Calm Callers', summary: 'Acknowledge the customer concern first before checking account details.', content_body: 'Replace defensive replies with clear ownership: "I understand how inconvenient that delay is—let me check your order status right away and give you the exact next step."' },
  { id: 5, course_id: 2, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Probing, FCR & Clean Escalation Notes', summary: 'Solve simple issues on first contact and document escalations accurately.', content_body: 'Confirm registered phone/order ID, ask targeted questions one at a time, and write factual CRM notes (issue, steps checked, promised SLA) when escalating to L2.' },
  { id: 6, course_id: 2, lesson_order: 3, is_mandatory: 1, is_free_preview: 0, title: 'De-escalating Abusive or Upset Customers', summary: 'Stay professional, lower pace, and follow policy boundaries safely.', content_body: 'Never raise your pitch or argue personally. Acknowledge frustration, focus strictly on policy-supported actions, and follow supervisor escalation thresholds when language turns abusive.' },

  // Course 3: Telecalling & Outbound Sales Pitching (PREMIUM)
  { id: 7, course_id: 3, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'First-10-Seconds Hook & Permission Check (Preview)', summary: 'Earn permission to speak clearly without rushing or sounding robotic.', content_body: 'Greet politely, state your name and purpose in plain words, and confirm it is a good time for a two-minute overview before pitching features.' },
  { id: 8, course_id: 3, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Discovery Questions & Need Matching Playbook', summary: 'Uncover customer timeline, budget comfort, and core problem before quoting.', content_body: 'Ask two open-ended qualifying questions first, listen without interrupting, paraphrase their exact priority, and link only 2 matching benefits—never list every feature blindly.' },
  { id: 9, course_id: 3, lesson_order: 3, is_mandatory: 1, is_free_preview: 0, title: 'Handling "Too Expensive" & Follow-up Discipline', summary: 'Respond transparently to price objections and schedule concrete callbacks.', content_body: 'Clarify what outcome or support is included, avoid false discounts or fake urgency, and agree on an exact callback date/time with concise CRM notes.' },

  // Course 4: Voice Process Readiness & Call Etiquette (PREMIUM)
  { id: 10, course_id: 4, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Pace, Clarity & Microphone Etiquette (Preview)', summary: 'Control speaking speed (~130–145 WPM) and minimise background noise.', content_body: 'Sit in a quiet space, keep your headset mic two fingers below your lips to avoid breathing pops, and pause briefly after key numbers so callers can note them accurately.' },
  { id: 11, course_id: 4, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Hold, Mute & Warm Transfer Standards', summary: 'Follow mandatory dead-air and permission protocols on every call.', content_body: 'Always ask permission before placing a caller on hold, keep hold windows under 45–60 seconds with periodic updates, and never mute instead of explaining a delay.' },
  { id: 12, course_id: 4, lesson_order: 3, is_mandatory: 1, is_free_preview: 0, title: 'Active Listening & Paraphrasing Checkpoints', summary: 'Confirm accuracy using phonetic checks and concise summaries.', content_body: 'Repeat dates, amounts, and booking IDs cleanly, use active listening cues ("Yes, I am listening"), and close with a confirmation of action items.' },

  // Course 5: Chat & Email Support Writing Lab (FREE)
  { id: 13, course_id: 5, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Written Tone, Spelling & Concise Chat Replies', summary: 'Write polite, scannable responses without SMS slang or wall-of-text paragraphs.', content_body: 'Avoid abbreviations like "u" or "plz", break instructions into 2–3 numbered steps, and acknowledge the question within the first opening line.' },
  { id: 14, course_id: 5, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Handling 2–3 Concurrent Chat Windows', summary: 'Manage response SLAs calmly using acknowledgment hold lines.', content_body: 'Send timely progress updates before timers breach, double-check you are replying in the correct customer tab, and proofread amounts/names before hitting Send.' },
  { id: 15, course_id: 5, lesson_order: 3, is_mandatory: 0, is_free_preview: 0, title: 'Structured Email Closings & Next-Step Clarity', summary: 'End every support email with expected timelines and support references.', content_body: 'Include the ticket reference, exact timeframe in working hours/days, and what action (if any) is needed from the customer.' },

  // Course 6: Spoken English Clarity for Job Interviews (PREMIUM)
  { id: 16, course_id: 6, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Short-Sentence Framing Without Overthinking Grammar (Preview)', summary: 'Replace complex sentences with clear Subject + Verb + Object phrasing.', content_body: 'Speaking clearly with 8–12 word sentences reduces hesitation far better than memorising difficult vocabulary you rarely use naturally.' },
  { id: 17, course_id: 6, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Eliminating Filler Words & Buying Thinking Time Politely', summary: 'Replace "actually/basically/um" with brief natural pauses.', content_body: 'When asked an unexpected question, say "That is a good question—let me share how I handled a similar situation," then begin directly with your example.' },
  { id: 18, course_id: 6, lesson_order: 3, is_mandatory: 1, is_free_preview: 0, title: 'Polite Workplace Phrases & Pronunciation Drills', summary: 'Upgrade direct Hindi-to-English translations into professional phrasing.', content_body: 'Use "Could you please confirm..." instead of "Tell me again," and practise problem consonant/vowel pairs slowly aloud before interviews.' },

  // Course 7: Freshers Interview Preparation Bootcamp (FREE)
  { id: 19, course_id: 7, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Turning College Projects & Volunteering into Proof', summary: 'Explain teamwork, deadlines, and tools using concrete STAR facts.', content_body: 'Describe the specific task you handled (data tracking in Excel, coordinating 50 participants, resolving issues) and what measurable outcome your effort delivered.' },
  { id: 20, course_id: 7, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Demonstrating Reliability, Device Setup & Shift Readiness', summary: 'Reassure hiring managers about WFH setup, internet stability, and attendance.', content_body: 'For remote roles, confirm your laptop configuration, quiet workspace, backup power/internet plan, and commitment to fixed training hours.' },
  { id: 21, course_id: 7, lesson_order: 3, is_mandatory: 0, is_free_preview: 0, title: 'Avoiding Common Fresher Interview Mistakes', summary: 'Stay truthful about notice/exam schedules and skip memorised clichés.', content_body: 'Disclose upcoming college exams upfront, arrive/join 10 minutes early, and answer truthfully if you do not know a technical term yet.' },

  // Course 8: ATS Resume & Workplace Readiness (FREE)
  { id: 22, course_id: 8, lesson_order: 1, is_mandatory: 1, is_free_preview: 1, title: 'Clean ATS Formatting & Keyword Alignment', summary: 'Use standard headings, single-column text, and accurate skill tags.', content_body: 'Avoid graphics, tables-within-tables, or photo clutter that break ATS parsers. Mirror genuine skills from the job card in plain bullet points.' },
  { id: 23, course_id: 8, lesson_order: 2, is_mandatory: 1, is_free_preview: 0, title: 'Document Hygiene for Verification & Onboarding', summary: 'Keep IDs, marksheets, experience letters, and salary slips ready accurately.', content_body: 'When applying to experienced roles, verify date alignment between your resume, experience letter, and salary slips—never alter or fabricate dates.' },
  { id: 24, course_id: 8, lesson_order: 3, is_mandatory: 0, is_free_preview: 0, title: 'Interview Etiquette & Professional Follow-Up', summary: 'Test audio/video beforehand and follow up politely without spamming.', content_body: 'Confirm interview timings via email/WhatsApp once, check audio/camera permissions 15 minutes prior, and send one concise thank-you/status check after the promised window.' }
];

const INITIAL_ASSESSMENT_QUESTIONS = [
  // Course 1: HR Interview Foundations
  {
    course_id: 1, question_order: 1, marks: 1,
    question_text: 'How long should your answer to "Tell me about yourself" ideally be in an HR screening round?',
    option_a: 'About 60 to 75 seconds covering present status, relevant skills/experience, and role interest',
    option_b: '4 to 5 minutes detailing every school subject and family background',
    option_c: 'Under 5 seconds giving only your full name and city',
    option_d: 'Read your entire resume word for word from top to bottom',
    correct_option: 'A',
    explanation: 'HR screeners evaluate clarity and relevance quickly. A 60–75 second Present-Past-Future summary hits key points concisely.'
  },
  {
    course_id: 1, question_order: 2, marks: 1,
    question_text: 'When an interviewer asks about salary expectations on a job listing with fixed + incentive pay, what should you clarify?',
    option_a: 'Ignore the fixed component and assume incentives are guaranteed monthly income',
    option_b: 'Confirm fixed take-home pay separately from variable performance incentives',
    option_c: 'Quote double the maximum listed package without checking role scope',
    option_d: 'Say salary does not matter at all, then reject the offer later',
    correct_option: 'B',
    explanation: 'Separating fixed pay from variable incentives prevents misunderstandings during offer acceptance.'
  },
  {
    course_id: 1, question_order: 3, marks: 1,
    question_text: 'If you cannot sustain night or rotational shifts due to college or family commitments, what is the best approach?',
    option_a: 'Say yes during the interview and request a shift change on day one',
    option_b: 'Hide your upcoming schedule conflicts until training ends',
    option_c: 'State your real shift availability honestly upfront before proceeding',
    option_d: 'Ask the HR interviewer to create a custom 2-hour schedule',
    correct_option: 'C',
    explanation: 'Honest shift disclosure protects both your onboarding success and employer scheduling reliability.'
  },
  {
    course_id: 1, question_order: 4, marks: 1,
    question_text: 'Which weakness answer is most effective and credible in an HR interview?',
    option_a: 'Saying "I have no weaknesses at all"',
    option_b: 'Saying "I always arrive late and miss deadlines"',
    option_c: 'Naming a real non-disqualifying area you are actively improving with concrete habits',
    option_d: 'Saying "I work too hard and care too much"',
    correct_option: 'C',
    explanation: 'Clichés sound rehearsed. Naming a real skill gap plus the checklist or habit you use to improve shows self-awareness.'
  },
  {
    course_id: 1, question_order: 5, marks: 1,
    question_text: 'What should you avoid asking right at the start of a first screening call?',
    option_a: 'Confirming key daily responsibilities of the role',
    option_b: 'Clarifying training timings and work mode',
    option_c: 'Demanding immediate paid leave approvals before answering interview questions',
    option_d: 'Asking what next step to expect in the hiring process',
    correct_option: 'C',
    explanation: 'Early rounds assess basic fit and role readiness; leave negotiations happen after role alignment or offer stage.'
  },

  // Course 2: Customer Support & Service Excellence
  {
    course_id: 2, question_order: 1, marks: 1,
    question_text: 'A caller is frustrated because their delivery was delayed twice. What is the best opening line?',
    option_a: 'Ask why they did not check the tracking app themselves',
    option_b: 'Acknowledge the frustration with an empathy statement and ask for their order ID to check right away',
    option_c: 'Place them on silent hold immediately for 3 minutes',
    option_d: 'Blame the courier partner and end the call',
    correct_option: 'B',
    explanation: 'Empathy + ownership ("I understand how frustrating that delay is—let me check your order now") calms emotions before troubleshooting.'
  },
  {
    course_id: 2, question_order: 2, marks: 1,
    question_text: 'What does First Contact Resolution (FCR) measure in customer support?',
    option_a: 'How fast an agent hangs up on callers',
    option_b: 'Resolving the customer issue completely in the first interaction without unnecessary repeat contacts',
    option_c: 'Transferring every ticket to Level 2 within 30 seconds',
    option_d: 'Sending automated promotional SMS messages after calls',
    correct_option: 'B',
    explanation: 'FCR measures resolving a query thoroughly during the initial call or chat so the customer does not need to follow up repeatedly.'
  },
  {
    course_id: 2, question_order: 3, marks: 1,
    question_text: 'When escalating a complex ticket to a senior team, what must your CRM notes include?',
    option_a: 'Only "Customer angry please fix"',
    option_b: 'Customer grievance, verification checks completed, system observations, and promised SLA window',
    option_c: 'Only the caller greeting without order details',
    option_d: 'Guessing a refund amount not supported by policy',
    correct_option: 'B',
    explanation: 'Factual escalation notes prevent the senior team from asking the customer to repeat everything.'
  },
  {
    course_id: 2, question_order: 4, marks: 1,
    question_text: 'How should you handle a customer using harsh or abusive language on a call?',
    option_a: 'Shout back louder so they respect your authority',
    option_b: 'Hang up immediately without any warning',
    option_c: 'Stay calm, set a polite boundary, focus on the resolution, or follow supervisor escalation policy if abuse continues',
    option_d: 'Promise unauthorised compensation to end the call quickly',
    correct_option: 'C',
    explanation: 'Professional composure and documented policy boundaries protect service quality and agent safety.'
  },
  {
    course_id: 2, question_order: 5, marks: 1,
    question_text: 'Before promising a refund or replacement timeline, an agent should always:',
    option_a: 'Make up a fast 2-hour promise so the customer gives a 5-star rating',
    option_b: 'Check verified policy eligibility and state the realistic working-day SLA',
    option_c: 'Ask the customer what timeline they prefer regardless of company rules',
    option_d: 'Avoid giving any information and ask them to call next week',
    correct_option: 'B',
    explanation: 'Accurate SLA promises prevent repeat escalation calls when timelines are missed.'
  },

  // Course 3: Telecalling & Outbound Sales Pitching (PREMIUM)
  {
    course_id: 3, question_order: 1, marks: 1,
    question_text: 'In the first 10 seconds of an outbound call, what builds trust fastest?',
    option_a: 'Speaking rapidly for 60 seconds without letting the prospect respond',
    option_b: 'Clear greeting, stating your name/purpose concisely, and asking permission for two minutes',
    option_c: 'Claiming the offer expires in 3 minutes even when it does not',
    option_d: 'Asking for card/OTP details before explaining the service',
    correct_option: 'B',
    explanation: 'Polite clarity and checking availability dramatically lower hang-up rates.'
  },
  {
    course_id: 3, question_order: 2, marks: 1,
    question_text: 'Why are discovery questions important before pitching product features?',
    option_a: 'They fill call duration when you have no script',
    option_b: 'They reveal the prospect’s actual needs, timeline, and budget so you pitch relevant value',
    option_c: 'They confuse the customer so they agree quickly',
    option_d: 'They allow skipping pricing explanations',
    correct_option: 'B',
    explanation: 'Matching two relevant benefits to a discovered need converts better than reading a generic feature list.'
  },
  {
    course_id: 3, question_order: 3, marks: 1,
    question_text: 'A prospect says, "It sounds expensive right now." What is the strongest professional response?',
    option_a: 'Argue that they cannot afford not to buy it',
    option_b: 'End the call immediately because price objections never convert',
    option_c: 'Acknowledge their budget view, clarify what value/support is included, and ask what fits their priority',
    option_d: 'Invent a fake discount without manager approval',
    correct_option: 'C',
    explanation: 'Empathy plus value clarification uncovers whether the concern is cashflow, timing, or misunderstood scope.'
  },
  {
    course_id: 3, question_order: 4, marks: 1,
    question_text: 'What makes a scheduled sales callback genuinely effective?',
    option_a: 'Saying "I will call you sometime next month"',
    option_b: 'Agreeing on a specific day/time slot and logging context notes in the CRM',
    option_c: 'Calling 5 times within 10 minutes without context',
    option_d: 'Resetting the call to start from scratch each time',
    correct_option: 'B',
    explanation: 'Specific callback windows and CRM context let you open smoothly where the conversation paused.'
  },
  {
    course_id: 3, question_order: 5, marks: 1,
    question_text: 'What should you NEVER do to force an outbound telecalling conversion?',
    option_a: 'Summarise clear next steps before ending',
    option_b: 'Listen actively to customer questions',
    option_c: 'Misrepresent fees, guarantees, or refund terms that do not match company policy',
    option_d: 'Send a concise recap message if requested',
    correct_option: 'C',
    explanation: 'Misleading claims cause immediate cancellations, complaints, and compliance failures.'
  },

  // Course 4: Voice Process Readiness & Call Etiquette (PREMIUM)
  {
    course_id: 4, question_order: 1, marks: 1,
    question_text: 'Where should a headset microphone sit for crisp voice process audio without breathing noise?',
    option_a: 'Pressed directly against your nose or upper lip',
    option_b: 'Roughly two fingers away below/beside the corner of your mouth',
    option_c: 'On top of your head away from your face',
    option_d: 'Resting on the desk beside your laptop fan',
    correct_option: 'B',
    explanation: 'Keeping the mic slightly offset below the mouth captures clear speech while avoiding plosives and breath bursts.'
  },
  {
    course_id: 4, question_order: 2, marks: 1,
    question_text: 'What is mandatory before placing an active customer on hold to check system records?',
    option_a: 'Wait silently for 90 seconds without speaking',
    option_b: 'Inform the customer why you need hold time, ask permission, and check back within ~45–60 seconds',
    option_c: 'Press mute and hope the line stays quiet',
    option_d: 'Disconnect and call back two hours later',
    correct_option: 'B',
    explanation: 'Unannounced silence ("dead air") or unpermitted holds violate standard voice QA rubrics.'
  },
  {
    course_id: 4, question_order: 3, marks: 1,
    question_text: 'How should you verify a spelling or alphanumeric reference ID over a voice call?',
    option_a: 'Read it quickly once and assume the caller wrote it down',
    option_b: 'Speak clearly at moderate pace using simple phonetic checks (e.g., "B as in Boy") and pause to confirm',
    option_c: 'Skip reading reference IDs on calls',
    option_d: 'Ask the caller to guess the last two digits',
    correct_option: 'B',
    explanation: 'Phonetic checks and brief pauses eliminate B/P/D/T and M/N confusion on noisy phone lines.'
  },
  {
    course_id: 4, question_order: 4, marks: 1,
    question_text: 'What is a "warm transfer" compared to a "cold transfer"?',
    option_a: 'Briefing the receiving specialist on customer details and issue before connecting the caller',
    option_b: 'Dropping the customer directly into another queue without context',
    option_c: 'Ending the call during lunch break',
    option_d: 'Asking the customer to redial the main helpline',
    correct_option: 'A',
    explanation: 'A warm transfer passes verified context to the next agent so the customer does not have to repeat everything.'
  },
  {
    course_id: 4, question_order: 5, marks: 1,
    question_text: 'Which habit best helps interviewers hear strong call control during a voice mock round?',
    option_a: 'Speaking at maximum speed to finish early',
    option_b: 'Moderate pace, smiling tone cues, letting the caller finish sentences, and clear closing recap',
    option_c: 'Interrupting the interviewer before they finish the prompt',
    option_d: 'Speaking in whispers to avoid mistakes',
    correct_option: 'B',
    explanation: 'Call QA scores tone warmth, active listening without interruption, and structured call closing.'
  },

  // Course 5: Chat & Email Support Writing Lab
  {
    course_id: 5, question_order: 1, marks: 1,
    question_text: 'Which style is best for live customer chat support responses?',
    option_a: 'Short SMS shorthand like "k wait chkng ur prblm"',
    option_b: 'Clear, polite complete sentences broken into short scannable lines with accurate spelling',
    option_c: 'A single 250-word unbroken paragraph',
    option_d: 'ALL CAPS sentences for faster reading',
    correct_option: 'B',
    explanation: 'Readable formatting, correct spelling, and neutral polite tone score highest in chat process assessments.'
  },
  {
    course_id: 5, question_order: 2, marks: 1,
    question_text: 'When handling 3 concurrent customer chats and checking a slower tool, what should you do?',
    option_a: 'Leave customers with zero message until all checks finish 4 minutes later',
    option_b: 'Send a brief status update thanking them for waiting within the chat SLA window',
    option_c: 'Close two windows so timers reset',
    option_d: 'Paste identical random links into every window',
    correct_option: 'B',
    explanation: 'Proactive hold/progress acknowledgments reassure waiting customers and prevent SLA timeouts.'
  },
  {
    course_id: 5, question_order: 3, marks: 1,
    question_text: 'Before clicking Send on an email response containing an amount or date, what check prevents costly errors?',
    option_a: 'Nothing—send immediately for speed',
    option_b: 'Verify customer name, ticket tab match, numerical accuracy, and timeline clarity',
    option_c: 'Delete the greeting line to save characters',
    option_d: 'Send a blank email first to test delivery',
    correct_option: 'B',
    explanation: 'Cross-checking the active tab and numeric figures prevents wrong-customer leaks and incorrect commitments.'
  },
  {
    course_id: 5, question_order: 4, marks: 1,
    question_text: 'What should a professional support email closing always include?',
    option_a: 'Clear summary of next steps, expected SLA timeframe, and how to reply if more help is needed',
    option_b: 'Personal phone number of the agent',
    option_c: 'Emojis instead of punctuation',
    option_d: 'Unverified guesses about internal bugs',
    correct_option: 'A',
    explanation: 'Actionable closings reduce unnecessary follow-up emails from customers wondering what happens next.'
  },
  {
    course_id: 5, question_order: 5, marks: 1,
    question_text: 'How do interviewers usually test Chat Process candidates?',
    option_a: 'Only checking running speed outdoors',
    option_b: 'Evaluating typing speed/accuracy, grammar clarity, and written scenario replies',
    option_c: 'Asking candidates to draw flowcharts on paper only',
    option_d: 'Testing video editing speed',
    correct_option: 'B',
    explanation: 'Chat rounds evaluate WPM, typo control, tone, and how clearly you write troubleshooting steps.'
  },

  // Course 6: Spoken English Clarity for Job Interviews (PREMIUM)
  {
    course_id: 6, question_order: 1, marks: 1,
    question_text: 'Which speaking habit improves interview English clarity most reliably?',
    option_a: 'Using complex rare words even if you mispronounce or misuse them',
    option_b: 'Using clear 8–12 word Subject + Verb + Object sentences at a steady pace',
    option_c: 'Translating idioms literally word-for-word from another language',
    option_d: 'Speaking faster so grammar pauses are hidden',
    correct_option: 'B',
    explanation: 'Simple, direct sentences keep meaning unmistakable and reduce nervous filler words.'
  },
  {
    course_id: 6, question_order: 2, marks: 1,
    question_text: 'What is a professional way to pause and organise thoughts when asked an unexpected interview question?',
    option_a: 'Repeat "actually basically umm" five times',
    option_b: 'Say "That is a good question—let me share a brief example," take a breath, and begin directly',
    option_c: 'Stay silent for 30 seconds without any cue',
    option_d: 'Switch topics completely without answering',
    correct_option: 'B',
    explanation: 'A calm framing phrase buys 2–3 seconds naturally while signalling attentiveness.'
  },
  {
    course_id: 6, question_order: 3, marks: 1,
    question_text: 'Which sentence sounds more professional in a customer-facing interview?',
    option_a: '"Give me your number fast"',
    option_b: '"Could you please confirm your registered mobile number so I can check that for you?"',
    option_c: '"You didn’t tell clearly before"',
    option_d: '"Wait one minute, don’t cut"',
    correct_option: 'B',
    explanation: 'Polite request framing ("Could you please confirm...") immediately communicates service readiness.'
  },
  {
    course_id: 6, question_order: 4, marks: 1,
    question_text: 'When practising spoken English at home before an interview, what gives faster feedback?',
    option_a: 'Only reading silently without speaking out loud',
    option_b: 'Recording 60-second answers aloud, listening back for pace/filler words, and simplifying sentences',
    option_c: 'Memorising 10-page essays silently',
    option_d: 'Avoiding practice until the interview begins',
    correct_option: 'B',
    explanation: 'Hearing your own pace and repeated filler words highlights easy adjustments in minutes.'
  },
  {
    course_id: 6, question_order: 5, marks: 1,
    question_text: 'What should you do if an interviewer speaks too fast and you missed part of the question?',
    option_a: 'Guess a random answer hoping it fits',
    option_b: 'Politely ask, "Could you please repeat the last part of the question so I answer accurately?"',
    option_c: 'Say "Speak slowly" abruptly',
    option_d: 'Pretend the internet disconnected',
    correct_option: 'B',
    explanation: 'Clarifying politely ensures an accurate answer and shows workplace communication maturity.'
  },

  // Course 7: Freshers Interview Preparation Bootcamp
  {
    course_id: 7, question_order: 1, marks: 1,
    question_text: 'When you have zero prior full-time work experience, what should you highlight as proof of capability?',
    option_a: 'Nothing—say "I have never done anything at all"',
    option_b: 'College projects, event coordination, part-time tasks, Excel/typing practice, and real examples using STAR',
    option_c: 'Invent a fake 2-year company tenure on your resume',
    option_d: 'Focus solely on hobbies like watching movies',
    correct_option: 'B',
    explanation: 'Employers hire freshers for reliability, trainability, and real examples from academics or practical tasks—never fake experience.'
  },
  {
    course_id: 7, question_order: 2, marks: 1,
    question_text: 'For Work-From-Home roles requiring a laptop, what should you confirm clearly during HR screening?',
    option_a: 'That you plan to work on a broken phone without Wi-Fi',
    option_b: 'Your actual laptop availability, quiet workspace, internet stability, and backup power arrangement',
    option_c: 'That equipment does not matter for WFH chat/voice jobs',
    option_d: 'Refuse to answer setup questions',
    correct_option: 'B',
    explanation: 'Verified device/internet readiness is a key fresher screening filter for WFH roles.'
  },
  {
    course_id: 7, question_order: 3, marks: 1,
    question_text: 'If you have upcoming university exam dates next month, when should you mention them?',
    option_a: 'Never disclose until the night before your exam',
    option_b: 'Mention confirmed dates honestly during HR scheduling discussions',
    option_c: 'Skip work without informing your team lead',
    option_d: 'Claim you already graduated if results are still pending',
    correct_option: 'B',
    explanation: 'Upfront transparency allows HR/operations to evaluate leave accommodation fairly.'
  },
  {
    course_id: 7, question_order: 4, marks: 1,
    question_text: 'What does the "R" stand for in the STAR interview answer method?',
    option_a: 'Result — the measurable outcome or learning from your action',
    option_b: 'Repeat — repeating your introduction',
    option_c: 'Salary Rate',
    option_d: 'Reference Contact',
    correct_option: 'A',
    explanation: 'STAR stands for Situation, Task, Action, and Result.'
  },
  {
    course_id: 7, question_order: 5, marks: 1,
    question_text: 'How should a fresher respond if asked a job-specific question they do not yet know?',
    option_a: 'Make up fake technical facts confidently',
    option_b: 'State honestly that you have not worked on that exact tool yet, share a related skill, and explain how quickly you learn',
    option_c: 'Stay completely silent until they move on',
    option_d: 'Ask to skip the interview',
    correct_option: 'B',
    explanation: 'Honesty plus structured trainability builds far more trust than bluffing.'
  },

  // Course 8: ATS Resume & Workplace Readiness
  {
    course_id: 8, question_order: 1, marks: 1,
    question_text: 'Why should an ATS-friendly resume avoid complex multi-column graphics, rating bars, and decorative icons?',
    option_a: 'They use too much black ink only',
    option_b: 'Automated parsing systems can misread or drop text trapped inside graphics or complex layouts',
    option_c: 'HR teams prefer blank white pages with no text',
    option_d: 'PDF files cannot contain headings',
    correct_option: 'B',
    explanation: 'Clean single-column headings and standard bullet points parse cleanly in applicant tracking software.'
  },
  {
    course_id: 8, question_order: 2, marks: 1,
    question_text: 'When applying to a job requiring an experience letter and salary slips, what must you ensure?',
    option_a: 'Alter dates on a PDF so experience looks longer',
    option_b: 'Ensure resume employment dates and role details accurately match your genuine documents',
    option_c: 'Submit someone else’s payslip as a sample',
    option_d: 'Leave contact details blank',
    correct_option: 'B',
    explanation: 'Document discrepancies cause background-verification rejections; accuracy protects your candidacy.'
  },
  {
    course_id: 8, question_order: 3, marks: 1,
    question_text: 'Which file format and naming practice works best when sending a resume?',
    option_a: 'Untitled_final_v7_edit2.jpg screenshot',
    option_b: 'Clean text-selectable PDF or DOCX named with your full name and role (e.g., Rohan-Patil-Support-Resume.pdf)',
    option_c: 'Password-locked ZIP archive without sharing the password',
    option_d: 'Voice note reading your resume',
    correct_option: 'B',
    explanation: 'Clean filenames and selectable text make recruiter screening and search effortless.'
  },
  {
    course_id: 8, question_order: 4, marks: 1,
    question_text: 'How should you tailor skills on your resume for a Telesales or Customer Support role?',
    option_a: 'Copy random coding languages you never studied',
    option_b: 'List honest, verifiable skills matching the job card—such as Hindi/English communication, CRM/Excel, or query handling',
    option_c: 'Write only one word: "Hardworking"',
    option_d: 'Include hobbies like gaming in place of skills',
    correct_option: 'B',
    explanation: 'Truthful keyword alignment helps both ATS filters and human recruiters spot role readiness quickly.'
  },
  {
    course_id: 8, question_order: 5, marks: 1,
    question_text: 'After completing an interview where HR said "We will update you in 3 working days," when should you follow up?',
    option_a: 'Call every 2 hours starting the same evening',
    option_b: 'Send one polite, concise follow-up message after the 3 working days have passed',
    option_c: 'Never reply to offer calls',
    option_d: 'Send angry messages after 24 hours',
    correct_option: 'B',
    explanation: 'Respecting stated timelines with a single polite check-in signals workplace maturity.'
  }
];

module.exports = {
  INITIAL_LESSONS,
  INITIAL_ASSESSMENT_QUESTIONS
};
