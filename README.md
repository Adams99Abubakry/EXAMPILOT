# ExamPilot

[Open ExamPilot](https://exam-pilot-ten.vercel.app) · [CBT centre login](https://exam-pilot-ten.vercel.app/#centre)

ExamPilot is an independent UTME mock exam platform. Centres verify their email, wait for administrator approval, register students once and schedule repeat sittings. Saving a schedule triggers individual Brevo emails. Students use their JAMB number and an eight-character PIN to access the scheduled paper.

## Development

Use Node.js 24 and run `npm ci` followed by `npm test`. The integration tests substitute local storage and email services. Run `node load-test.js` separately for the local 350-student simulation.

For local development, set NODE_ENV=test, ADMIN_EMAIL, ADMIN_PASSWORD, BREVO_API_KEY and BREVO_SENDER_EMAIL in the shell and run `npm start`. Use a separate test database via DB and controlled recipient addresses. The development server sends real mail when supplied real credentials. Never expose the test server publicly.

## Vercel

Use the repository root, Other framework preset and Node.js 24. The routing configuration is in vercel.json. Connect a private Vercel Blob store with BLOB_READ_WRITE_TOKEN. Set ADMIN_PASSWORD before first startup (at least 14 characters), optionally ADMIN_EMAIL, BREVO_API_KEY and BREVO_SENDER_EMAIL. Verify the sender in Brevo. Redeploy after changing settings. Existing accounts use stored passwords. Use the password reset flow to change them.

Keep secrets, local databases, owner guides and student records outside source control. Review the sample question bank before formal use. Payments are disabled in the current pilot.
