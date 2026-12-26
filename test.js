const assert = require("node:assert/strict"),
  { randomBytes } = require("node:crypto");
Object.assign(process.env, {
  NODE_ENV: "production",
  ADMIN_PASSWORD: randomBytes(22).toString("hex"),
  BREVO_API_KEY: "mock",
  BREVO_SENDER_EMAIL: "sender@example.org",
  PAYSTACK_SECRET: "",
});
let clock = Date.parse("2027-01-02T10:00:00Z");
Date.now = () => clock;
// Local-only substitutes for the remote storage, checkout and mail APIs.
const blob = require("@vercel/blob"),
  records = new Map();
require.cache[require.resolve("@vercel/blob")].exports = {
  ...blob,
  head: async (k) => {
    let item = records.get(k);
    if (!item) throw new blob.BlobNotFoundError();
    return { etag: item.etag };
  },
  get: async (k) => ({ stream: records.get(k).data }),
  put: async (k, data, opt) => {
    assert.equal(opt.ifMatch, records.get(k)?.etag);
    records.set(k, { data, etag: randomBytes(12).toString("hex") });
  },
};
let failTo,
  sent,
  payments = new Map(),
  real = fetch;
global.fetch = async (url, opts) => {
  if (url === "https://api.brevo.com/v3/smtp/email") {
    sent = JSON.parse(opts.body);
    return { ok: sent.to[0].email !== failTo };
  }
  if (url.startsWith("https://api.paystack.co/transaction/")) {
    let transaction;
    if (opts.body) {
      let m = JSON.parse(opts.body);
      payments.set(m.reference, m);
      transaction = { authorization_url: "https://checkout.paystack.com/test" };
    } else transaction = payments.get(url.split("/").pop());
    return { json: async () => ({ status: true, data: transaction }) };
  }
  assert(url.startsWith("http://127.0.0.1:"));
  return real(url, opts);
};
const server = require("http")
  .createServer(require("./api/index"))
  .listen(0, "127.0.0.1", () => run().finally(() => server.close()));
function client() {
  let cookie = "";
  return async (a, b = {}, bad = false) => {
    let r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + a,
      {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify(b),
      },
    );
    if (a === "roster" && r.ok) return Buffer.from(await r.arrayBuffer());
    let j = await r.json();
    assert.equal(r.ok, !bad, a + " " + j.error);
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    return j;
  };
}
async function purchase(call, kind, qty = 1) {
  let p = await call("buy", { kind, qty, email: "student@example.org" });
  await call("verify", { id: p.id }, true);
  payments.get(p.ref).status = "success";
  await call("verify", { id: p.id });
  await call("verify", { id: p.id });
}
async function run() {
  const { subjects, bank } = require("./seed"),
    { items, english, elective } = require("./utme");
  const catalog = bank.concat(items).map((q, id) => ({ ...q, id }));
  for (const q of catalog)
    assert(
      q.a.length === 4 &&
        new Set(q.a).size === 4 &&
        q.why &&
        q.a.every(Boolean),
      q.q,
    );
  const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);
  for (const s of subjects.slice(1)) {
    const seen = new Set();
    const pool = catalog
      .filter((q) => q.s === s)
      .filter((q) => {
        const key = q.concept || q.q;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    const set = elective(pool, 40, shuffle);
    assert.equal(set.length, 40);
    assert.equal(
      new Set(set.map((q) => q.q.replace(/[0-9]+/g, "#"))).size,
      40,
      s,
    );
  }
  console.log(
    "Checked " +
      catalog.length +
      " items across " +
      subjects.length +
      " subjects",
  );

  const admin = client(),
    c = client(),
    s = client(),
    staff = client(),
    guest = client();
  let g = await guest("guest");
  assert.equal(g.paper.length, 10);
  let gr = await guest("guestResult", { ...g, start: clock });
  assert.equal(gr.max, 100);
  await admin("login", {
    login: "admin@exampilot.app",
    pw: process.env.ADMIN_PASSWORD,
  });
  const details = {
    name: "Test CBT",
    address: "Street",
    lga: "Ikeja",
    state: "Lagos",
    phone: "123",
    contact: "Test",
    email: "centre@example.org",
    pw: "LongPass123",
  };
  const firstRequest = await c("signup", details);
  const readCode = () => sent.textContent.match(/code: ([0-9]{6})\b/)[1];
  const old = readCode();
  assert(sent.htmlContent.includes(old) && sent.to[0].email === details.email);
  await c("login", { login: details.email, pw: details.pw }, true);
  assert(
    !(await admin("dashboard")).users.some((u) => u.login === details.email),
  );
  await c("signup", details, true);
  clock += 61000;
  let { challenge } = await c("signup", details);
  await c(
    "verifyCentre",
    { challenge: firstRequest.challenge, code: old },
    true,
  );
  await c("verifyCentre", { challenge, code: "00000000" }, true);
  clock += 601000;
  await c("verifyCentre", { challenge, code: readCode() }, true);
  ({ challenge } = await c("signup", details));
  let centre = await c("verifyCentre", { challenge, code: readCode() });
  assert.equal(centre.status, "Pending");
  await c("verifyCentre", { challenge, code: readCode() }, true);
  await c("preview", { consent: true }, true);
  assert(!(await c("dashboard")).students);
  await admin("status", { id: centre.id, value: "Approved" });
  assert.equal(sent.to[0].email, details.email);
  assert(
    sent.htmlContent.includes("Congratulations, " + details.name + "!") &&
      sent.htmlContent.includes("Dear " + details.contact + ",") &&
      sent.htmlContent.includes("/#centre"),
  );
  assert(!sent.htmlContent.includes(details.pw));
  sent = null;
  await admin("status", { id: centre.id, value: "Approved" });
  assert.equal(sent, null);
  await c("resendApproval", { id: centre.id }, true);
  await admin("resendApproval", { id: centre.id });
  assert.equal(sent.to[0].email, details.email);
  await c("account", {
    name: "Staff",
    login: "staff@example.org",
    role: "invigilator",
    pw: "Invigilator!123",
  });
  await staff("login", { login: "staff@example.org", pw: "Invigilator!123" });
  await staff("buy", { kind: "PIN", qty: 1 }, true);
  const batch = { name: "A", start: clock + 3600000, end: clock + 10800000 };

  let preview = await c("preview", {
    row: [
      "UTME001",
      "Bello",
      "Ada",
      "",
      "F",
      "",
      "Physics",
      "Chemistry",
      "Mathematics",
      "",
      "ada@example.org",
    ],
    batch: "A",
    consent: true,
  });
  assert.deepEqual(preview.errors, []);
  await c("confirm", { key: preview.key });
  let id = (await c("dashboard")).students[0].id;
  await c("control", { id, op: "PIN" }, true);

  const pdf = await c("roster");
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  const one = await c("batch", { ...batch, studentIds: [id] });
  const pin = sent.textContent.match(/Code: ([A-Z0-9]{8})/)[1];
  assert(
    sent.htmlContent.includes("Dear Bello Ada,") &&
      sent.htmlContent.includes(details.name),
  );
  assert(
    (await c("dashboard")).invites.some((i) => i.batchId === one.id && i.sent),
  );
  await c("batch", { ...batch, studentIds: [id] }, true);
  const week = 7 * 86400000;
  const two = await c("batch", {
    ...batch,
    start: batch.start + week,
    end: batch.end + week,
    studentIds: [id],
  });
  await staff("emailPin", { id, batchId: one.id }, true);

  const next = sent.textContent.match(/Code: ([A-Z0-9]{8})/)[1];

  assert.notEqual(pin, next);
  for (const value of [pin, next])
    assert.match(value, /^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{8}$/);
  assert.equal(sent.to[0].email, "ada@example.org");
  assert(
    sent.htmlContent.includes(next) && sent.htmlContent.includes("utme001"),
  );
  await s("login", { login: "utme001", pw: pin });
  await s("open", { mode: "centre" }, true);
  await s("open", { mode: "home" }, true);
  await s("buy", { kind: "PIN", qty: 1 }, true);
  clock = batch.start;
  let r = await s("open", { mode: "centre" });
  assert.equal(r.paper.length, 180);
  assert.equal(r.paper.filter((q) => q.passage).length, 25);
  assert.equal(r.paper.filter((q) => q.topic === "Cloze").length, 10);
  assert.equal(r.paper.filter((q) => q.s === "Use of English").length, 60);
  assert.equal(r.paper.filter((q) => q.topic === "Emphatic stress").length, 2);

  assert(!r.paper.some((q) => "key" in q));
  let start = await s("begin", { id: r.id });
  await s("sync", { id: r.id, answers: { 0: 2 }, flags: {} });
  const screen = await staff("dashboard");
  assert.equal(screen.results[0].uid, id);
  assert(!screen.results[0].paper);
  await staff("control", { id, op: "Time", minutes: 5, reason: "Power loss" });
  let resumed = await s("open");
  assert.equal(resumed.answers[0], 2);
  assert.equal(resumed.deadline, start.deadline + 300000);
  const end = await s("sync", {
    id: r.id,
    answers: { 0: 2 },
    flags: {},
    finish: true,
  });
  assert.equal(end.max, 400);
  assert((await c("dashboard")).results[0].done);
  await s("open", { mode: "centre" }, true);

  await s("login", { login: "utme001", pw: next });
  await s("open", { mode: "centre" }, true);
  clock += week;
  await c("login", { login: details.email, pw: details.pw });
  await s("login", { login: "utme001", pw: next });
  const second = await s("open", { mode: "centre" });
  assert.equal(second.batchId, two.id);
  await s("begin", { id: second.id });
  await s("sync", { id: second.id, answers: {}, flags: {}, finish: true });
  assert.equal((await c("dashboard")).results.length, 2);
  failTo = "retry@example.org";
  const other = await c("preview", {
    row: [
      "UTME002",
      "Doe",
      "Sam",
      "",
      "M",
      "",
      "Physics",
      "Chemistry",
      "Mathematics",
      "",
      failTo,
    ],
    batch: "A",
    consent: true,
  });
  await c("confirm", { key: other.key });
  const secondId = (await c("dashboard")).students.find(
    (x) => x.email === failTo,
  ).id;
  const group = await c("batch", {
    name: "Group",
    start: clock + week,
    end: clock + week + 7200000,
    studentIds: [id, secondId],
  });
  const accepted = async () =>
    (await c("dashboard")).invites
      .filter((i) => i.batchId === group.id && i.sent)
      .map((i) => i.uid);
  assert.deepEqual(await accepted(), [id]);
  failTo = null;
  await c("emailPin", { id: secondId, batchId: group.id });
  assert.equal(sent.to[0].email, "retry@example.org");
  assert.equal((await accepted()).length, 2);
  await c("control", { id, op: "Reset" });
  await s("dashboard", {}, true);
  let reset = await guest("reset", { login: details.email });
  assert(!reset.code);
  await guest("reset", {
    login: details.email,
    code: sent.textContent.match(/\d{6}/)[0],
    pw: "NewPassword!12",
  });
  await guest("login", { login: details.email, pw: "NewPassword!12" });
  console.log(
    "PASS: hosted adapter, approval, roster PDF, PIN delivery, batch timing, monitor, invigilator, extra time, resume, results, repeat schedules, reset. Blob, Brevo and Paystack mocked.",
  );
}
