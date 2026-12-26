const site = "https://exam-pilot-ten.vercel.app";
function escapeText(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
module.exports = function pinEmail(
  code,
  subjects,
  scheduled,
  cutoff,
  registration,
  batch,
  centre,
  student,
) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Your ExamPilot exam code</title>
<style>@media only screen and (max-width:500px){
.outer{padding:12px 6px!important}.inner{padding:26px 18px!important}
.brand{font-size:21px!important;padding-left:15px!important}
.logo{width:30px!important;height:auto!important}.code{font-size:28px!important;letter-spacing:4px!important}
h1{font-size:28px!important}}</style></head>
<body style="margin:0;background:#f2f1ea;color:#183a31;font-family:Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Exam starts: ${escapeText(scheduled)}. Save this email.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f2f1ea">
<tr><td align="center" class="outer" style="padding:32px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fffdf8" style="max-width:560px;border:1px solid #dedcd1;border-radius:16px;overflow:hidden">
<tr><td bgcolor="#062f27" style="border-bottom:3px solid #d8b673">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td class="brand" style="white-space:nowrap;padding:18px 0 18px 32px;color:#fff9e8;font: bold 29px Georgia,serif;letter-spacing:-1px">
<img class="logo" src="${site}/crest.png" width="42" height="45" alt="" style="vertical-align:middle;margin-right:9px">ExamPilot</td>

</tr></table></td></tr>
<tr><td align="center" class="inner" style="padding:36px 42px 28px">
<div style="font: bold 11px Arial,sans-serif;letter-spacing:2px;color:#896326">UTME MOCK EXAMINATION</div>
<h1 style="font:normal 34px/1.2 Georgia,serif;letter-spacing:-1px;color:#0b3d31;margin:12px 0">Dear ${escapeText(student)},</h1>
<p style="font:15px/23px Arial,sans-serif;color:#53655e;margin:0 0 22px"><strong>${escapeText(centre)}</strong> has scheduled your exam, <strong>${escapeText(batch)}</strong>.<br><br>JAMB registration number: <strong>${escapeText(registration)}</strong><br>Exam starts:<br><strong style="color:#083f30">${escapeText(scheduled)}</strong>.</p>
<p style="font:bold 11px Arial,sans-serif;letter-spacing:1.8px;color:#896326">YOUR EXAM PIN</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td bgcolor="#eaf2eb" align="center" style="border:1px solid #ceded3;border-radius:12px;padding:21px 0">
<div class="code" dir="ltr" style="font:bold 36px/1.2 'Courier New',monospace;color:#083f30;letter-spacing:7px;white-space:nowrap;padding-left:6px">${escapeText(code)}</div>
<div style="margin-top:9px;font:14px/20px Arial,sans-serif;color:#375d50">Exam closes ${escapeText(cutoff)} (WAT)</div>
</td></tr></table>
<p style="font:bold 11px Arial,sans-serif;letter-spacing:1.8px;color:#896326;margin:27px 0 9px">YOUR SUBJECTS</p>
<div style="font:17px/26px Georgia,serif;color:#173e32">${subjects.map(escapeText).join(" &nbsp;·&nbsp; ")}</div>
<p style="margin:24px 0 8px"><a href="${site}/student" style="display:inline-block;padding:14px 24px;background:#0c493c;border-radius:8px;color:white;font:bold 15px Arial,sans-serif;text-decoration:none">Go to exam sign-in</a></p>
<p style="font:14px/21px Arial,sans-serif;color:#53655e"><strong>Attend your CBT centre.</strong> Start and resume this exam only on an approved computer connected to the centre network. Save this PIN until your exam. It stays valid while you wait, even if your exam is weeks away. Sign in with your JAMB number and PIN, then select Start exam at the scheduled time. You can resume the same attempt until your timer ends or the exam closes.</p>
<div style="border-top:1px solid #e3dfd1;margin:24px 0 18px"></div>
<p style="font:13px/21px Arial,sans-serif;color:#596a61;margin:0"><strong>Keep your PIN private.</strong> It is assigned to your student account only. For corrections, contact your CBT centre.</p>
</td></tr></table>
<p style="font:12px/18px Arial,sans-serif;color:#606f67;margin:18px 0 0"><a href="${site}" style="color:#145442;font-weight:bold;text-decoration:none">ExamPilot</a> &nbsp;·&nbsp; Independent practice platform<br>Not affiliated with JAMB</p>
</td></tr></table></body></html>`;
};
module.exports.verification = (code) =>
  `<!doctype html><html lang="en"><body style="margin:0;background:#f2f1ea;padding:24px 8px;font:16px/1.6 Arial,sans-serif;color:#354c43"><div style="max-width:520px;margin:auto;background:#fffdf8;border-radius:15px;overflow:hidden"><div style="background:#062f27;color:#fff9e8;font:bold 28px Georgia,serif;padding:20px 24px;border-bottom:3px solid #d8b673"><img src="${site}/crest.png" width="42" alt="" style="vertical-align:middle;margin-right:10px">ExamPilot</div><div style="padding:30px 22px;text-align:center"><strong style="letter-spacing:2px;color:#88632a;font-size:11px">CBT CENTRE REGISTRATION</strong><h1 style="font:normal 30px Georgia,serif;color:#083f30">Verify your email</h1>Enter this code in your registration window within 10 minutes.<p style="padding:15px 0;background:#eaf2eb;color:#083f30;font:bold 28px monospace;letter-spacing:4px;border-radius:10px">${escapeText(code)}</p>Once verified, your application goes to the administrator for approval.<p style="font-size:13px;color:#53655e">Keep this code private. If you didn’t start a centre registration, ignore this email.</p></div></div></body></html>`;

module.exports.approval = function (centre) {
  const name = escapeText(centre.name),
    contact = escapeText(centre.contact);
  return `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f2f1ea;padding:24px 8px;font:16px/1.6 Arial,sans-serif;color:#364f46">
<div style="display:none;max-height:0;overflow:hidden">Your centre is approved. You can now register students and schedule mock exams.</div>
<div style="max-width:560px;margin:auto;background:#fffdf8;border-radius:16px;overflow:hidden">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#062f27" style="border-bottom:3px solid #d8b673"><tr>
<td style="padding:20px 0 20px 20px;color:#fff9e8;font:bold 24px Georgia,serif;white-space:nowrap"><img src="${site}/crest.png" width="36" alt="" style="vertical-align:middle;margin-right:7px">ExamPilot</td>
</tr></table>
<div style="padding:30px 24px">
<strong style="letter-spacing:2px;color:#88632a;font-size:11px">CENTRE APPROVED</strong>
<h1 style="font:normal 32px Georgia,serif;color:#083f30;margin:12px 0 20px">Congratulations, ${name}!</h1>
<p>Dear ${contact},</p>
<p>Welcome to ExamPilot. Our administrator has approved <strong>${name}</strong>. You can now sign in with your registered email and password to organise your first UTME mock exam.</p>
<div style="background:#eaf2eb;border-radius:12px;padding:18px 20px">
<strong style="color:#073e31">Your first exam</strong><p>Open Exam room at the centre. Register the network and approve the exam browsers before students arrive.</p>
<p>1. Open <strong>Students</strong> and register each student once, individually or by Excel. Confirm their JAMB number, email and four subjects.</p>
<p>2. Open <strong>Schedules</strong>, select your students and choose the exam times in West Africa Time.</p>
3. Select <strong>Save and email students</strong>. Each selected student automatically receives their schedule and private exam PIN.</div>
<p style="margin:28px 0"><a href="${site}/centre" style="background:#0c493c;color:white;border-radius:8px;padding:14px 20px;display:inline-block;text-decoration:none;font-weight:bold">Sign in to your centre</a></p>
<p>For future exams, choose <strong>Schedule again</strong> to reuse your student list. You can follow each sitting in Live monitor and download scores from Results.</p>
<p>Need help? Open <strong>Help</strong> in your dashboard to contact our team.</p>
Warm regards,<br><strong>The ExamPilot team</strong>
</div></div></body></html>`;
};
module.exports.practice = (person, password, until) =>
  `<!doctype html><html lang="en"><body style="background:#f2f1ea;padding:18px 8px;font:16px/1.5 Arial;color:#294c41"><div style="max-width:540px;margin:auto;background:#fffdf8;border-radius:15px;overflow:hidden"><div style="background:#062f27;color:#fff9e8;font:bold 26px Georgia;padding:22px;border-bottom:3px solid #d8b673"><img src="${site}/crest.png" width="38" alt="" style="vertical-align:middle;margin-right:10px">ExamPilot</div><div style="padding:26px"><strong style="color:#896326;letter-spacing:2px;font-size:12px">PERSONAL PRACTICE</strong><h1 style="font:30px Georgia">Welcome, ${escapeText(person.name)}</h1><p>Your practice account is active until <strong>${escapeText(until)}</strong>. Sign in for topic drills, timed mocks and answer reviews.</p><div style="background:#eaf2eb;padding:18px;border-radius:10px">Student ID<br><strong>${escapeText(person.login)}</strong><br>${password ? 'Temporary password<br><strong style="font: bold 17px monospace;overflow-wrap:anywhere">' + escapeText(password) + "</strong>" : "Continue with your current password."}</div><p>${password ? "Choose a private password at first sign-in. Never share these details." : ""} You do not need an exam PIN.</p><a href="${site}/practice" style="display:inline-block;background:#073d30;color:white;padding:14px 20px;border-radius:8px;text-decoration:none">Open personal practice</a><p style="font-size:13px">₦2,000 monthly plan · Simulated payment. No money was collected.</p></div></div></body></html>`;
