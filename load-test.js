const assert = require("node:assert/strict"),
  Excel = require("exceljs"),
  { spawn } = require("node:child_process"),
  port = 32000 + Math.floor(Math.random() * 1000);
const fs = require("node:fs"),
  dir = fs.mkdtempSync(require("node:os").tmpdir() + "/pilot-load-"),
  mailfile = dir + "/mail";
fs.writeFileSync(
  dir + "/mailer.cjs",
  `global.fetch=async (url,o)=>{require("fs").writeFileSync(${JSON.stringify(mailfile)},JSON.parse(o.body).textContent);return {ok:true}}`,
);
let child = spawn(process.execPath, ["-r", dir + "/mailer.cjs", "server.js"], {
  env: {
    ...process.env,
    BREVO_API_KEY: "mock",
    BREVO_SENDER_EMAIL: "sender@example.org",
    NODE_ENV: "test",
    DB:
      require("node:fs").mkdtempSync(require("node:os").tmpdir() + "/pilot-") +
      "/test.db",
    PORT: port,
    ADMIN_EMAIL: "",
    ADMIN_PASSWORD: "TestOwner!42",
    LOCAL_FAKE_PAYMENTS: "1",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
function client() {
  const jar = new Map();
  return async (a, b = {}, bad = false) => {
    let r = await fetch("http://127.0.0.1:" + port + "/api/" + a, {
      method: "POST",
      headers: {
        cookie: [...jar.values()].join("; "),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(b),
    });
    for (const line of r.headers.getSetCookie())
      jar.set(line.split("=")[0], line.split(";")[0]);
    let j = await r.json();
    assert.equal(r.ok, !bad, a + " " + j.error);
    return j;
  };
}
async function test() {
  let c = client(),
    other = client(),
    admin = client();
  async function register(call, details) {
    const { challenge } = await call("signup", details);
    const code = fs
      .readFileSync(mailfile, "utf8")
      .match(/code: ([0-9]{6})\b/)[1];
    return call("verifyCentre", { challenge, code });
  }
  const centre = await register(c, {
    name: "One",
    email: "one@example.org",
    address: "Main",
    lga: "Ikeja",
    state: "Lagos",
    contact: "One",
    phone: "123",
    pw: "StrongCentre123",
  });
  let info = await c("info");
  await admin("login", { login: "admin@exampilot.app", pw: "TestOwner!42" });
  await admin("status", { id: centre.id, value: "Approved" });
  await c("verify", { id: (await c("buy", { kind: "Centre" })).id });
  let second = await register(other, {
    name: "Two",
    email: "two@test.ng",
    pw: "TestTest123",
    contact: "John",
    phone: "123",
    address: "Main",
    state: "Oyo",
    lga: "City",
  });
  await admin("status", { id: second.id, value: "Approved" });
  let order = await other("buy", { kind: "Centre" });
  await other("verify", { id: order.id });
  assert.equal((await other("dashboard")).students.length, 0);
  let qty = 520,
    p = await c("buy", { kind: "PIN", qty });
  await c("verify", { id: p.id });
  await c("verify", { id: p.id });
  assert.equal((await c("dashboard")).pins.length, 520);
  async function preview(start, count, owner = c) {
    let w = new Excel.Workbook(),
      s = w.addWorksheet("Students");
    s.addRow(info.columns);
    for (let i = 0; i < count; i++)
      s.addRow([
        "UTME" + (start + i),
        "One",
        "Student",
        "",
        "F",
        "",
        ...info.subjects.slice(1, 4),
        "",
        "user" + (start + i) + "@example.org",
      ]);
    return owner("preview", {
      file: "," + (await w.xlsx.writeBuffer()).toString("base64"),
      batch: "A",
      consent: true,
    });
  }
  for (let i = 0; i < qty; i += 100) {
    let r = await preview(i, Math.min(qty - i, 100));
    assert.deepEqual(r.errors, []);
    await c("confirm", { key: r.key });
  }
  await other(
    "control",
    { id: (await c("dashboard")).students[0].id, op: "Lock" },
    true,
  );
  let dup = await preview(349, 2);
  assert.match(dup.errors[0], /Row 2/);
  await c("confirm", { key: dup.key }, true);
  let xs = (await c("dashboard")).students;
  assert.equal(xs.length, 520);

  const extra = await preview(9000, 20, other);
  assert.deepEqual(extra.errors, []);
  await other("confirm", { key: extra.key });
  const ys = (await other("dashboard")).students;
  assert.equal(ys.length, 20);
  assert.equal((await c("dashboard")).students.length, qty);
  const startTime = Date.now() + 2000;
  await other(
    "batch",
    {
      name: "Forbidden",
      start: startTime,
      end: startTime + 3600000,
      studentIds: [xs[0].id],
    },
    true,
  );
  const secondBatch = await other("batch", {
    name: "B",
    start: startTime,
    end: startTime + 3600000,
    studentIds: ys.map((x) => x.id),
  });
  const batch = await c("batch", {
    name: "A",
    start: startTime,
    end: Date.now() + 86400000,
    studentIds: xs.map((x) => x.id),
  });
  async function issue(id) {
    await c("emailPin", { id, batchId: batch.id });
    return fs.readFileSync(mailfile, "utf8").match(/Code: ([A-Z0-9]{8})/)[1];
  }
  let users = [];
  for (const x of xs)
    users.push({ call: client(), login: x.login, pw: await issue(x.id) });
  for (const x of ys) {
    await other("emailPin", { id: x.id, batchId: secondBatch.id });
    users.push({
      call: client(),
      login: x.login,
      pw: fs.readFileSync(mailfile, "utf8").match(/Code: ([A-Z0-9]{8})/)[1],
    });
  }
  const first = users[0],
    newPin = { pin: await issue(xs[0].id) };
  await new Promise((resolve) =>
    setTimeout(resolve, Math.max(0, batch.start - Date.now() + 1)),
  );
  await first.call("login", first, true);
  first.pw = newPin.pin;
  await first.call("login", { login: users[1].login, pw: first.pw }, true);
  console.log("Access, import, payment and PIN tests passed");
  async function wave(label, fn) {
    let t = Date.now(),
      times = await Promise.all(
        users.map(async (u) => {
          let z = Date.now();
          await fn(u);
          return Date.now() - z;
        }),
      );
    console.log(
      label,
      Date.now() - t,
      "ms total, p95",
      times.sort((a, b) => a - b)[Math.floor(users.length * 0.95)],
      "ms",
    );
  }
  await wave("540 logins", (u) => u.call("login", u));
  const sets = new Set();
  await wave("540 papers", async (u) => {
    let r = await u.call("open", { mode: "centre" });
    assert.equal(r.paper.length, 180);
    assert(!("key" in r.paper[0]));
    sets.add(
      r.paper
        .map((q) => q.id)
        .sort((a, b) => a - b)
        .join(","),
    );
    u.id = r.id;
  });
  assert.equal(sets.size, users.length);
  console.log("540 distinct sets ignoring order");
  await wave("540 starts", (u) => u.call("begin", { id: u.id }));
  for (let i = 0; i < 3; i++)
    await wave("540 saves", (u) =>
      u.call("sync", { id: u.id, answers: { 0: 1, 1: i }, flags: {} }),
    );
  let r = await first.call("open");
  assert.equal(r.answers[1], 2);
  await wave("540 submissions", async (u) => {
    let r = await u.call("sync", { id: u.id, answers: { 0: 1 }, finish: true });
    assert.equal(r.max, 400);
    assert(r.done);
  });
  assert.equal((await c("dashboard")).results.length, 520);
  assert.equal((await other("dashboard")).results.length, 20);
  await first.call("open", { mode: "centre" }, true);
  await first.call("login", first);
  console.log("PASS");
}
child.stdout.once("data", () => test().finally(() => child.kill()));
