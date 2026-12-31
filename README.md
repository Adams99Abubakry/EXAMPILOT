# ExamPilot

[Open ExamPilot](https://exam-pilot-ten.vercel.app) · [CBT centre login](https://exam-pilot-ten.vercel.app/centre)

ExamPilot is an independent UTME mock exam platform. Centres verify their email, wait for administrator approval, register students once and schedule repeat sittings. Saving a schedule triggers individual Brevo emails. Students use their JAMB number and an eight-character PIN to access the scheduled paper.

## Development

Use Node.js 24 and run `npm ci` followed by `npm test`. The integration tests substitute local storage and email services. Run `node load-test.js` separately for the local 540-student simulation across two centres. Run `node test.js --wave` to exercise the hosted adapter with 540 simulated students and in-memory Blob storage.

For local development, set NODE_ENV=test, ADMIN_EMAIL, ADMIN_PASSWORD, BREVO_API_KEY and BREVO_SENDER_EMAIL in the shell and run `npm start`. Use a separate test database via DB and controlled recipient addresses. The development server sends real mail when supplied real credentials. Never expose the test server publicly.

## Vercel

Use the repository root, Other framework preset and Node.js 24. The routing configuration is in vercel.json. Connect a private Vercel Blob store with BLOB_READ_WRITE_TOKEN. Set ADMIN_PASSWORD before first startup (at least 14 characters), optionally ADMIN_EMAIL, BREVO_API_KEY and BREVO_SENDER_EMAIL. Verify the sender in Brevo. Redeploy after changing settings. Existing accounts use stored passwords. Use the password reset flow to change them.

Keep secrets, local databases, owner guides and student records outside source control. Review the sample question bank before formal use. No live payments are collected.

## Entrances and access

- / is the portal directory. /student accepts a JAMB number and centre PIN. /practice accepts a personal ID and password. Staff use /centre or /admin.
- Students sign in from any internet-connected device using their JAMB registration and the PIN for their scheduled exam. No network registration or device approval is required. The server checks the student, active centre, invitation, schedule and previous attempts. Students can sign in early and wait until the start time.
- A centre may schedule up to 1,000 overlapping seats. This is an application limit, not a hosting capacity guarantee. Use a staging load test with your actual hosting and email plans before a large sitting. Individual questions can repeat across candidates. The standard English paper uses a seat-specific vocabulary selection, and questions and choices are shuffled. A resumed attempt keeps its original paper.
- Personal practice is available from any network. A simulated ₦2,000 payment requires approval in Admin → Subscriptions. Each approval adds 30 days. Initial credentials are delivered by Brevo and require a password change. Reissue login replaces a lost password. Use the same email to renew.
- The year filter lists published questions carrying four-digit years. Only add authorised, checked historical material. The built-in practice items have no historical examination year.
