# ExamPilot

[Open ExamPilot](https://exam-pilot-ten.vercel.app) · [CBT centre login](https://exam-pilot-ten.vercel.app/centre)

ExamPilot is an independent UTME mock exam platform. Centres verify their email, wait for administrator approval, register students once and schedule repeat sittings. Saving a schedule triggers individual Brevo emails. Students use their JAMB number and an eight-character PIN to access the scheduled paper.

## Development

Use Node.js 24 and run `npm ci` followed by `npm test`. The integration tests substitute local storage and email services. Run `node load-test.js` separately for the local 350-student simulation.

For local development, set NODE_ENV=test, ADMIN_EMAIL, ADMIN_PASSWORD, BREVO_API_KEY and BREVO_SENDER_EMAIL in the shell and run `npm start`. Use a separate test database via DB and controlled recipient addresses. The development server sends real mail when supplied real credentials. Never expose the test server publicly.

## Vercel

Use the repository root, Other framework preset and Node.js 24. The routing configuration is in vercel.json. Connect a private Vercel Blob store with BLOB_READ_WRITE_TOKEN. Set ADMIN_PASSWORD before first startup (at least 14 characters), optionally ADMIN_EMAIL, BREVO_API_KEY and BREVO_SENDER_EMAIL. Verify the sender in Brevo. Redeploy after changing settings. Existing accounts use stored passwords. Use the password reset flow to change them.

Keep secrets, local databases, owner guides and student records outside source control. Review the sample question bank before formal use. No live payments are collected.

## Entrances and access

- / is the portal directory. /student accepts a JAMB number and centre PIN. /practice accepts a personal ID and password. Staff use /centre or /admin.
- For supervised exams the manager registers the public network while at the venue in Exam room. Choose Start room setup and open the private 15-minute link on the exam browsers via lab management software or manually. Review pending codes, select recognised computers, choose Approve selected and close setup. For one computer, use Show computer code on /student and enter it on the dashboard. Normal browser storage must be enabled. Approvals use an HttpOnly browser cookie for up to 180 days. Revoke retired browsers. Network changes replace the previous address.
- On Vercel, checks use the platform client IP header (IPv4 address or IPv6 /64). Locally they use the direct socket. Do not place the standalone server behind a shared proxy without configuring trusted client addressing. Network and cookie checks supplement physical supervision and do not attest location or hardware.
- Personal practice is available from any network. A simulated ₦2,000 payment requires approval in Admin → Subscriptions. Each approval adds 30 days. Initial credentials are delivered by Brevo and require a password change. Reissue login replaces a lost password. Use the same email to renew.
- The year filter lists published questions carrying four-digit years. Only add authorised, checked historical material. The built-in practice items have no historical examination year.
