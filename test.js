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
    records.set(k, {
      data,
      time: clock,
      etag: randomBytes(12).toString("hex"),
    });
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
  .listen(0, "127.0.0.1", () =>
    (process.argv.includes("--wave") ? hostedWave() : run()).finally(() =>
      server.close(),
    ),
  );
function client(portal = "", jar = new Map()) {
  return async (a, b = {}, bad = false, ip = "192.0.2.17") => {
    let r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + a,
      {
        method: "POST",
        headers: {
          "x-exam-portal": portal,
          cookie: [...jar.values()].join("; "),
          "x-vercel-forwarded-for": ip,
          "content-type": "application/json",
        },
        body: JSON.stringify(b),
      },
    );
    if (a === "roster" && r.ok) return Buffer.from(await r.arrayBuffer());
    let j = await r.json();
    assert.equal(r.ok, !bad, a + " " + j.error);
    for (const line of r.headers.getSetCookie())
      jar.set(line.split("=")[0], line.split(";")[0]);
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

  const shared = new Map();
  const admin = client("admin", shared),
    c = client("centre", shared),
    s = client("student", shared),
    staff = client("centre"),
    guest = client();
  let g = await guest("guest");
  assert.equal(g.paper.length, 10);
  let gr = await guest("guestResult", { ...g, start: clock });
  assert.equal(gr.max, 100);
  await admin("login", {
    login: "admin@exampilot.app",
    pw: process.env.ADMIN_PASSWORD,
  });
  const learner = client("practice", shared),
    person = {
      name: "Amaka Test",
      phone: "08012345678",
      email: "amaka@example.org",
      confirmed: true,
    };
  await learner("applyPractice", { ...person, confirmed: false }, true);
  let request = await learner("applyPractice", person);
  await learner("applyPractice", person, true);
  await learner(
    "login",
    { login: person.email, pw: "nopass", portal: "practice" },
    true,
  );
  const sub = async (ref) =>
    (await admin("dashboard")).subscriptions.find((x) => x.ref === ref);
  const decision = async (ref, choice = "Approve") =>
    admin("practiceDecision", { id: (await sub(ref)).id, decision: choice });
  await learner(
    "practiceDecision",
    { id: (await sub(request.ref)).id, decision: "Approve" },
    true,
  );
  await decision(request.ref);
  const credentials = () => ({
    login: sent.textContent.match(/Student ID: (\S+)/)[1],
    pw: sent.textContent.match(/Temporary password: (\S+)/)[1],
    portal: "practice",
  });
  const first = credentials();
  assert.equal(sent.to[0].email, person.email);
  assert(sent.htmlContent.includes("/practice"));
  await admin(
    "practiceDecision",
    { id: (await sub(request.ref)).id, decision: "Approve" },
    true,
  );
  const another = await learner("applyPractice", {
    ...person,
    email: "tayo@example.org",
  });
  await decision(another.ref);
  const secondLogin = credentials();
  assert.notEqual(secondLogin.login, first.login);
  assert.notEqual(secondLogin.pw, first.pw);
  await learner("login", { ...first, portal: "student" }, true);
  await learner("login", first);
  await learner("dashboard", {}, true);
  const pw = "NewStudyPass555";
  const active = await learner("setPracticePassword", { pw });
  assert.equal(active.until, clock + 30 * 86400000);
  await learner("login", first, true);
  const dash = await learner("dashboard");
  assert(!dash.subscriptions && !dash.questions && dash.catalog.length);
  await learner("open", { mode: "centre" }, true);
  await learner(
    "open",
    {
      mode: "practice",
      subject: "Physics",
      count: 5,
      year: "2021",
      minutes: 3,
    },
    true,
  );
  let study = await learner("open", {
    mode: "practice",
    subject: "Physics",
    count: 5,
    minutes: 0,
  });
  assert.equal(study.paper.length, 5);
  await learner("begin", { id: study.id });
  await learner("sync", { id: study.id, answers: { 0: 1 }, flags: {} });
  assert.equal((await learner("open")).answers[0], 1);
  assert.equal(
    (await learner("sync", { id: study.id, answers: { 0: 1 }, finish: true }))
      .max,
    100,
  );
  let mock = await learner("open", {
    mode: "home",
    electives: ["Mathematics", "Physics", "Chemistry"],
  });
  assert.equal(mock.paper.length, 180);
  await learner("begin", { id: mock.id });
  assert.equal(
    (await learner("sync", { id: mock.id, answers: {}, finish: true })).max,
    400,
  );
  const corrections = await learner("open", {
    mode: "corrections",
    previous: mock.id,
  });
  assert.equal(corrections.paper.length, 180);
  assert(!corrections.paper.some((q) => "key" in q));
  await learner("begin", { id: corrections.id });
  await learner("sync", { id: corrections.id, answers: {}, finish: true });
  const beforeExpiry = clock;
  clock = active.until + 10;
  await learner("login", { ...first, pw }, true);
  const renewal = await learner("applyPractice", person);
  await admin("login", {
    login: "admin@exampilot.app",
    pw: process.env.ADMIN_PASSWORD,
  });
  await decision(renewal.ref);
  assert(!sent.textContent.includes("Temporary password"));
  await learner("login", { ...first, pw });
  assert.equal((await learner("dashboard")).results.length, 3);
  // Isolated fixtures exercise the year filter. These are never sent to the live service.
  const reviewer = client("admin");
  await admin("account", {
    name: "Reviewer",
    login: "reviewer@example.org",
    pw: "ReviewSample123",
    role: "reviewer",
  });
  await reviewer("login", {
    login: "reviewer@example.org",
    pw: "ReviewSample123",
  });
  for (const year of ["2021", "2022"]) {
    const example = await admin("preview", {
      row: [
        "Physics",
        "Test fixture",
        "Easy",
        year,
        "Year filter fixture " + year,
        "One",
        "Two",
        "Three",
        "Four",
        "Test only",
        "",
        "",
      ],
    });
    assert.deepEqual(example.errors, []);
    await admin("confirm", { key: example.key });
    const item = (await reviewer("dashboard")).questions.find(
      (x) => x.q === "Year filter fixture " + year,
    );
    await reviewer("publish", { id: item.id, value: "Published" });
  }
  const labels = (await learner("dashboard")).catalog.filter(
    (x) => x.year && x.subject === "Physics" && !x.topic,
  );
  assert.equal(labels.length, 2);
  const byYear = await learner("open", {
    mode: "practice",
    subject: "Physics",
    year: "2021",
    count: 1,
    minutes: 1,
  });
  assert.equal(byYear.paper[0].year, "2021");
  await learner("begin", { id: byYear.id });
  await learner("sync", { id: byYear.id, answers: {}, finish: true });
  clock = beforeExpiry;
  await admin("login", {
    login: "admin@exampilot.app",
    pw: process.env.ADMIN_PASSWORD,
  });
  console.log(
    "PASS: simulated payment, review, distinct accounts, password replacement, drills, mock, expiry and renewal",
  );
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
      sent.htmlContent.includes("/centre"),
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
    sent.htmlContent.includes(next) && sent.htmlContent.includes("UTME001"),
  );
  assert(sent.textContent.includes("JAMB: UTME001"));
  assert.equal(
    (await s("login", { login: "utme001", pw: pin })).login,
    "UTME001",
  );
  assert.equal(
    (await c("dashboard")).students.find((x) => x.id === id).login,
    "UTME001",
  );
  for (const [call, role] of [
    [admin, "admin"],
    [c, "centre"],
    [s, "student"],
    [learner, "student"],
    [staff, "invigilator"],
    [reviewer, "reviewer"],
  ]) {
    const restored = (await call("info")).user;
    assert.equal(restored?.role, role);
    assert.equal(!!restored.personal, call === learner);
    assert.equal((await call("dashboard")).user.id, restored.id);
  }
  const wrong = client(
    "student",
    new Map([
      [
        "ep_student",
        shared.get("ep_centre").replace("ep_centre=", "ep_student="),
      ],
    ]),
  );
  assert.equal((await wrong("info")).user, null);
  await wrong("dashboard", {}, true);
  await learner("logout");
  assert.equal((await learner("info")).user, null);
  assert.equal((await s("dashboard")).user.role, "student");
  assert.equal((await c("dashboard")).user.role, "centre");
  assert.equal((await admin("dashboard")).user.role, "admin");
  console.log(
    "PASS: portal sessions survive refresh, dashboard requests and independent logout",
  );
  await s("open", { mode: "centre" }, true);
  await s("open", { mode: "home" }, true);
  await s("buy", { kind: "PIN", qty: 1 }, true);
  assert.equal((await c("dashboard")).room, undefined);
  await c("registerNetwork", {}, true);
  await c("approveGroup", {}, true);
  clock = batch.start - 1;
  await s("open", { mode: "centre" }, true);
  clock = batch.start;
  let r = await s("open", { mode: "centre" });
  assert.equal(r.paper.length, 180);
  assert.equal(r.paper.filter((q) => q.passage).length, 25);
  assert.equal(r.paper.filter((q) => q.topic === "Cloze").length, 10);
  assert.equal(r.paper.filter((q) => q.s === "Use of English").length, 60);
  assert.equal(r.paper.filter((q) => q.topic === "Emphatic stress").length, 2);

  assert(!r.paper.some((q) => "key" in q));
  let start = await s("begin", { id: r.id }, false, "198.51.100.1");
  await s(
    "sync",
    { id: r.id, answers: { 0: 2 }, flags: {} },
    false,
    "203.0.113.3",
  );
  assert.equal((await s("open", {}, false, "192.0.2.9")).id, r.id);
  console.log(
    "PASS: scheduled exam starts, saves and resumes across networks without approval",
  );
  const screen = await staff("dashboard");
  assert.equal(screen.results[0].uid, id);
  assert(!screen.results[0].paper);
  await staff("control", { id, op: "Time", minutes: 5, reason: "Power loss" });
  await s("open", { resumeId: r.id + 1 }, true);
  let resumed = await s("open", { resumeId: r.id });
  assert.equal(resumed.server, clock);
  assert.equal(resumed.id, r.id);
  assert.equal(resumed.start, start.start);
  assert.deepEqual(resumed.paper, r.paper);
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

  await s("login", { login: "UTME001", pw: next });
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

async function hostedWave() {
  const actors = Array.from({ length: 540 }, (_, i) => ({
    i,
    call: client("student"),
    login: "load" + i,
    pw: "LOAD" + String(i).padStart(4, "0"),
  }));
  const seed = require("./server")(null, true);
  const rows = seed.db.prepare("select * from data").all();
  seed.db.close();
  const subjects = require("./seed").subjects.slice(0, 4);
  const insert = (id, k, o) => rows.push({ id, k, v: JSON.stringify(o) });
  for (const group of [0, 1]) {
    const cid = 5000 + group,
      batchId = 5100 + group,
      studentIds = [];
    insert(cid, "user", {
      login: "loadcentre" + group,
      role: "centre",
      status: "Approved",
    });
    for (const student of actors.slice(group ? 520 : 0, group ? 540 : 520)) {
      const uid = 6000 + student.i;
      studentIds.push(uid);
      insert(uid, "user", {
        role: "student",
        cid,
        login: student.login,
        subjects,
        invited: true,
      });
      insert(7000 + student.i, "invite", {
        cid,
        uid,
        batchId,
        digest: require("node:crypto")
          .createHash("sha256")
          .update(student.pw)
          .digest("hex"),
      });
    }
    insert(batchId, "batch", {
      cid,
      studentIds,
      start: clock - 1,
      end: clock + 7200000,
    });
  }
  records.set("exams-v3/registry", {
    data: require("node:zlib").gzipSync(JSON.stringify({ rows, pending: [] })),
    etag: "seed",
  });
  const wave = async (name, fn) => {
    const start = performance.now();
    await Promise.all(actors.map(fn));
    console.log(
      name,
      actors.length,
      Math.round(performance.now() - start),
      "ms",
    );
  };
  await wave("login", (a) =>
    a.call("login", { login: a.login, pw: a.pw, portal: "student" }),
  );
  await wave("dashboard", async (a) => {
    const d = await a.call("dashboard");
    assert.equal(d.user.id, 6000 + a.i);
    assert.equal(d.batches.length, 1);
    assert.equal(d.batches[0].id, a.i < 520 ? 5100 : 5101);
  });
  const papers = new Set();
  await wave("open", async (a) => {
    const r = await a.call("open", { mode: "centre" });
    a.id = r.id;
    assert.equal(r.uid, 6000 + a.i);
    assert.equal(r.paper.length, 180);
    papers.add(
      r.paper
        .map((q) => q.id)
        .sort()
        .join(","),
    );
  });
  assert.equal(papers.size, actors.length);
  await wave("begin", (a) => a.call("begin", { id: a.id }));
  await wave("save", (a) =>
    a.call("sync", { id: a.id, answers: { 0: a.i % 4 }, flags: {} }),
  );
  await wave("resume", async (a) => {
    const r = await a.call("open", { resumeId: a.id });
    assert.equal(r.uid, 6000 + a.i);
    assert.equal(r.answers[0], a.i % 4);
  });
  await wave("submit", async (a) => {
    const r = await a.call("sync", {
      id: a.id,
      answers: { 0: a.i % 4 },
      flags: {},
      finish: true,
    });
    assert(r.done);
    assert.equal(r.uid, 6000 + a.i);
  });
  console.log(
    "PASS: hosted adapter, simulated private storage, two centres, 540 distinct papers",
  );
}
