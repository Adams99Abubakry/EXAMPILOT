const express = require("express"),
  crypto = require("node:crypto"),
  { DatabaseSync, backup } = require("node:sqlite"),
  Excel = require("exceljs"),
  Zip = require("adm-zip"),
  sharp = require("sharp"),
  { demo, bank, subjects } = require("./seed");
const attempts = new Map();
function portalOf(x) {
  return x.personal
    ? "practice"
    : x.role === "reviewer"
      ? "admin"
      : x.role === "invigilator"
        ? "centre"
        : x.role;
}
function browserSession(req) {
  const header = req.headers["x-exam-portal"];
  const portal = ["admin", "centre", "student", "practice"].includes(header)
    ? header
    : "";
  const name = portal ? "ep_" + portal : "ep";
  const cookies = (req.headers.cookie || "").split(";").map((x) => x.trim());
  const read = (key) =>
    cookies
      .find((c) => c.startsWith(key + "="))
      ?.slice(key.length + 1)
      .match(/^(\d+)\.([a-f0-9]+)$/);
  const direct = read(name);
  return {
    portal,
    name,
    cookie: direct || (!header || portal ? read("ep") : null),
    legacy: !!portal && !direct,
  };
}
function examPin() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let pin;
  do {
    pin = Array.from(
      { length: 8 },
      () => alphabet[crypto.randomInt(alphabet.length)],
    ).join("");
  } while (!/[A-Z]/.test(pin) || !/[2-9]/.test(pin));
  return pin;
}
function makeApp(snapshot, hosted = false) {
  const app = express();
  const E = process.env,
    test = hosted || E.NODE_ENV !== "production",
    mockPay = !hosted && E.NODE_ENV === "test" && E.LOCAL_FAKE_PAYMENTS === "1",
    site = E.BASE_URL || "https://exam-pilot-ten.vercel.app",
    db = new DatabaseSync(hosted ? ":memory:" : E.DB || "exampilot.db"),
    day = 86400000,
    now = Date.now,
    token = () => crypto.randomBytes(24).toString("hex"),
    hash = (x) => crypto.createHash("sha256").update(x).digest("hex"),
    password = (x, s = token()) =>
      s + ":" + crypto.scryptSync(x, s, 32).toString("hex");
  function check(x, m = "Access denied") {
    if (!x) throw Error(m);
  }
  db.exec(
    "pragma journal_mode=WAL; create table if not exists data(id integer primary key,k text,v text);create index if not exists kind on data(k)",
  );
  const list = db.prepare("select id,v from data where k=?"),
    one = db.prepare("select id,v from data where k=? and id=?"),
    row = (r) => r && { ...JSON.parse(r.v), id: r.id },
    all = (k) => list.all(k).map(row),
    get = (k, id) => row(one.get(k, +id || 0)),
    save = (k, o) => {
      if (o.id)
        db.prepare("update data set v=? where k=? and id=?").run(
          JSON.stringify(o),
          k,
          o.id,
        );
      else
        o.id = db
          .prepare("insert into data(k,v) values(?,?)")
          .run(k, JSON.stringify(o)).lastInsertRowid;
      return o;
    };
  function atomic(fn) {
    db.exec("begin immediate");
    try {
      let r = fn();
      db.exec("commit");
      return r;
    } catch (e) {
      db.exec("rollback");
      throw e;
    }
  }
  const cfg = () => all("settings")[0],
    norm = (x) =>
      String(x || "")
        .trim()
        .toLowerCase(),
    find = (x) =>
      row(
        db
          .prepare(
            "select id,v from data where k='user' and json_extract(v,'$.login')=?",
          )
          .get(norm(x)),
      );
  db.exec(
    "create unique index if not exists logins on data(json_extract(v,'$.login')) where k='user'",
  );
  db.exec(
    "create index if not exists writing on data(json_extract(v,'$.cid'),json_extract(v,'$.deadline')) where k='run' and json_extract(v,'$.done') is null",
  );
  db.exec(
    "create index if not exists wallet on data(json_extract(v,'$.cid'),json_extract(v,'$.uid')) where k='pin'",
  );
  if (snapshot) {
    const ins = db.prepare("insert into data(id,k,v) values(?,?,?)");
    for (const r of snapshot.rows) ins.run(r.id, r.k, r.v);
  }
  if (cfg())
    check(cfg().test === test, "Use a separate database for each environment");
  check(
    test ||
      (E.ADMIN_EMAIL &&
        E.ADMIN_PASSWORD?.length >= 14 &&
        E.BASE_URL?.startsWith("https://") &&
        E.BREVO_API_KEY &&
        E.BREVO_SENDER_EMAIL &&
        E.UTME_END),
    "Configure production environment",
  );
  if (!cfg())
    atomic(() => {
      save("settings", {
        test,
        price: 700,
        end: E.UTME_END || "2027-06-30",
        english: 60,
        other: 40,
        minutes: 120,
      });
      save("user", {
        role: "admin",
        name: "Platform owner",
        login: norm(E.ADMIN_EMAIL || "admin@exampilot.app"),
        pw: password(E.ADMIN_PASSWORD || token()),
      });
      if (test) {
        if (hosted)
          check(E.ADMIN_PASSWORD?.length >= 14, "Owner credentials required");
        bank.forEach((q) =>
          save("q", {
            ...q,
            status: "Published",
            level: "Easy",
            year: "Sample",
          }),
        );
      }
    });
  const syllabus = require("./utme");
  if (!all("edition").some((e) => e.name === "ep-utme-1"))
    atomic(() => {
      for (const item of syllabus.items) save("q", { ...item });
      save("edition", { name: "ep-utme-1" });
    });
  const active = (c) => c?.status === "Approved" && !c.blocked,
    clean = ({ pw, pin, session, accessDigest, otp, photo, ...u }) => ({
      ...u,
      hasPin: !!pin,
      hasPhoto: !!photo,
    });
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      let j = crypto.randomInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  function paper(qs) {
    return qs.map((q) => {
      let a = shuffle([...q.a]);
      return { ...q, a, key: a.indexOf(q.a[0]) };
    });
  }
  function visible(p) {
    return p.map(({ key, why, ...q }) => q);
  }
  function grade(r) {
    let parts = {},
      weak = {},
      correct = 0;
    r.paper.forEach(({ s, topic, key }, i) => {
      let a = (parts[s] ??= { right: 0, total: 0 });
      a.total++;
      if (r.answers[i] === key) {
        a.right++;
        correct++;
      } else weak[topic] = (weak[topic] || 0) + 1;
    });
    let score = Math.round(
      Object.values(parts).reduce((v, p) => v + (100 * p.right) / p.total, 0),
    );
    return {
      ...r,
      weak,
      parts,
      score,
      max: Object.keys(parts).length * 100,
      correct,
    };
  }
  const runs = (field, id) =>
    db
      .prepare(
        "select id,v from data where k='run' and json_extract(v,'$." +
          field +
          "')=? order by id desc",
      )
      .all(id)
      .map(row);
  for (let f of ["uid", "cid"])
    db.exec(
      "create index if not exists " +
        f +
        " on data(json_extract(v,'$." +
        f +
        "')) where k='run'",
    );
  const full = (r) => ({ ...r, paper: get("paper", r.paperId).items });
  function finish(r) {
    r.done = Math.min(now(), r.deadline);
    let { weak, parts, score, max, correct } = grade(full(r));
    return save("run", Object.assign(r, { weak, parts, score, max, correct }));
  }
  function expire(r) {
    return !r.done && r.deadline <= now() ? finish(r) : r;
  }
  const summary = ({ paper, answers, flags, ...r }) => r;
  function build(u, b, c) {
    let conf = cfg(),
      practice = b.mode === "practice",
      centre = b.mode === "centre",
      batch;
    if (u.personal && b.mode === "corrections") {
      const prior = get("run", b.previous);
      check(
        prior && prior.uid === u.id && prior.done && !prior.cid,
        "Choose your own completed practice session.",
      );
      const missed = full(prior)
        .paper.filter((q, i) => q.key !== prior.answers[i])
        .map((q) => {
          const a = q.a.slice();
          a.unshift(a.splice(q.key, 1)[0]);
          return { ...q, a };
        });
      check(missed.length, "All answers were correct.");
      return atomic(() =>
        save("run", {
          uid: u.id,
          cid: null,
          mode: "Corrections",
          subjects: [...new Set(missed.map((q) => q.s))],
          paperId: save("paper", { items: paper(shuffle(missed)) }).id,
          count: missed.length,
          answers: {},
          flags: {},
          minutes: 0,
          seen: now(),
        }),
      );
    }
    if (u.personal) {
      check(
        !centre && ["practice", "home"].includes(b.mode) && u.until > now(),
        "Choose a practice activity.",
      );
      if (practice) {
        check(
          subjects.includes(b.subject) &&
            Number.isInteger(+b.count) &&
            +b.count >= 1 &&
            +b.count <= 100 &&
            Number.isInteger(+b.minutes) &&
            +b.minutes >= 0 &&
            +b.minutes <= 180,
          "Check the subject, length and timer.",
        );
        check(
          !b.year || /^(19|20)\d{2}$/.test(String(b.year)),
          "Invalid paper year",
        );
      } else {
        check(
          Array.isArray(b.electives) &&
            b.electives.length === 3 &&
            new Set(b.electives).size === 3 &&
            b.electives.every((s) => subjects.slice(1).includes(s)),
          "Choose three different electives.",
        );
        u = { ...u, subjects: [subjects[0], ...b.electives] };
      }
    } else if (centre) {
      batch = get("batch", u.examId);
      check(
        active(c) &&
          batch?.cid === c.id &&
          batch.studentIds.includes(u.id) &&
          batch.start <= now() &&
          now() < batch.end,
        "Your scheduled exam is not open",
      );
      check(
        !runs("uid", u.id).some((r) => r.batchId === batch.id),
        "Already taken",
      );
    } else if (!u.cid) {
      check(
        !practice && u.scheduledAt && now() >= u.scheduledAt && u.left > 0,
        "Contact a registered centre to book a mock.",
      );
    } else check(false, "Sign in with your scheduled code");
    let questions = all("q").filter((q) => q.status === "Published"),
      p = [];
    for (let [i, s] of (practice ? [b.subject] : u.subjects).entries()) {
      let n = practice ? +b.count : i ? conf.other : conf.english,
        groups = new Map();
      for (let q of questions.filter(
        (q) =>
          q.s === s &&
          (!practice ||
            ((!b.topic || b.topic === q.topic) &&
              (!b.year || String(q.year) === String(b.year)))),
      )) {
        let key = q.passage || q.id;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(q);
      }
      let concepts = new Set();
      let pool = shuffle([...groups.values()])
        .flat()
        .filter((q) => {
          let key = q.concept || (q.passage || "") + "|" + q.q;
          if (concepts.has(key)) return false;
          concepts.add(key);
          return true;
        });
      if (!practice && i === 0 && n === 60)
        pool = syllabus.english(pool, shuffle, batch, u.id);
      else if (!practice && !pool.some((q) => q.passage))
        pool = syllabus.elective(pool, n, shuffle);
      check(
        Number.isInteger(n) && n > 0 && n <= pool.length,
        s +
          " has " +
          pool.length +
          " matching questions. Choose a smaller set or contact support.",
      );
      p.push(...pool.slice(0, n));
    }
    let minutes = practice ? +b.minutes : conf.minutes;
    check(minutes >= 0 && minutes <= 600);
    return atomic(() =>
      save("run", {
        uid: u.id,
        cid: centre ? c.id : null,
        batchId: batch?.id,
        studyYear: practice ? b.year || "" : undefined,
        studyTopic: practice ? b.topic || "" : undefined,
        mode: u.personal
          ? practice
            ? "Subject practice"
            : "Personal mock"
          : centre
            ? "Centre mock"
            : practice
              ? "Practice"
              : u.cid
                ? "Home mock"
                : "UTME mock",
        subjects: practice ? [b.subject] : u.subjects,
        paperId: save("paper", { items: paper(p) }).id,
        count: p.length,
        answers: {},
        flags: {},
        minutes,
        seen: now(),
      }),
    );
  }

  const columns = [
    "JAMB registration number",
    "Surname",
    "First name",
    "Other names",
    "Gender",
    "Phone",
    "Subject 2",
    "Subject 3",
    "Subject 4",
    "Photo file name",
    "Email",
  ];
  const qcols = [
    "Subject",
    "Topic",
    "Difficulty",
    "Year",
    "Question",
    "Correct",
    "Wrong 1",
    "Wrong 2",
    "Wrong 3",
    "Explanation",
    "Passage",
    "Image file name",
  ];
  async function book(res, rows, name) {
    let w = new Excel.Workbook(),
      s = w.addWorksheet(name);
    rows.forEach((r) => s.addRow(r));
    s.columns.forEach((c) => (c.width = 24));
    s.getRow(1).font = { bold: true };
    if (rows.length === 1) {
      let choices = w.addWorksheet("Subjects");
      subjects.forEach((x) => choices.addRow([x]));
      for (let i = 2; i <= 101; i++)
        for (let j of name === "Students" ? [7, 8, 9] : [1])
          s.getCell(i, j).dataValidation = {
            type: "list",
            formulae: [
              "Subjects!$A$" + (j === 1 ? 1 : 2) + ":$A$" + subjects.length,
            ],
            showErrorMessage: true,
          };
    }
    res
      .attachment(name + ".xlsx")
      .send(Buffer.from(await w.xlsx.writeBuffer()));
  }
  const decode = (x) => Buffer.from(x.split(",")[1], "base64");
  async function picture(buf) {
    return (
      "data:image/webp;base64," +
      (
        await sharp(buf, { limitInputPixels: 16000000 })
          .resize({ width: 900, withoutEnlargement: true })
          .webp()
          .toBuffer()
      ).toString("base64")
    );
  }
  async function prepare(b, isQ) {
    let rows = [b.row],
      pics = new Map(),
      errors = [],
      data = [],
      seen = new Set();
    if (b.file) {
      let w = new Excel.Workbook();
      let bytes = decode(b.file);
      check(
        new Zip(bytes).getEntries().reduce((n, f) => n + f.header.size, 0) <
          30000000,
        "Workbook too large",
      );
      await w.xlsx.load(bytes);
      rows = [];
      w.worksheets[0].eachRow((r, i) => {
        if (i > 1 && r.actualCellCount)
          rows.push(
            Object.assign(
              Array.from(isQ ? qcols : columns, (_, j) =>
                r.getCell(j + 1).text.trim(),
              ),
              { num: i },
            ),
          );
      });
    }
    check(rows.length && rows.length <= 100, "Supply 1–100 rows");
    if (b.zip)
      for (let f of new Zip(decode(b.zip)).getEntries()) pics.set(f.name, f);
    for (let [i, r] of rows.entries())
      try {
        let img = b.image && decode(b.image),
          file = r[isQ ? 11 : 9];
        if (file) {
          let f = pics.get(file);
          check(
            f && f.header.size < 3000000,
            "Missing or oversized image " + file,
          );
          img = f.getData();
        }
        let photo = img ? await picture(img) : undefined;
        if (isQ) {
          let [s, topic, level, year, q, ...rest] = r,
            a = rest.slice(0, 4);
          check(
            subjects.includes(s) &&
              topic &&
              level &&
              q &&
              a.every(Boolean) &&
              a.length === 4 &&
              new Set(a).size === 4 &&
              r[9],
            "Check subject, topic, difficulty, question, four distinct answers and explanation",
          );
          data.push({
            s,
            topic,
            level,
            year,
            q,
            a,
            why: r[9],
            passage: r[10],
            photo,
            status: "Pending",
          });
        } else {
          let [reg, last, first, other, gender, phone, ...opts] = r,
            login = norm(reg),
            set = [subjects[0], ...opts.slice(0, 3)];
          let issues = [];
          const email = norm(r[10]);
          if (!emailOK(email)) issues.push("Invalid email address");

          if (!/^[a-z0-9-]{3,30}$/.test(login)) issues.push("Invalid ID");
          if (find(login) || seen.has(login)) issues.push("Duplicate ID");
          seen.add(login);
          if (!last || !first || !gender)
            issues.push("Missing surname, first name or gender");
          if (
            new Set(set).size !== 4 ||
            !set.every((x) => subjects.includes(x))
          )
            issues.push("Choose three different electives");
          check(!issues.length, issues.join(", "));
          data.push({
            login,
            name: [last, first, other].filter(Boolean).join(" "),
            gender,
            email,
            phone,
            subjects: set,
            photo,
            role: "student",
            batch: b.batch,
            consent: now(),
          });
        }
      } catch (e) {
        errors.push("Row " + (r.num || i + 2) + " — " + e.message);
      }
    return { data, errors };
  }
  const pending = new Map(snapshot?.pending || []);
  if (!hosted)
    setInterval(() => {
      for (let m of [attempts, pending])
        for (let [k, v] of m) if (v.until < now()) m.delete(k);
      db.prepare(
        "delete from data where k='guest' and json_extract(v,'$.until')<?",
      ).run(now());
    }, 60000).unref();
  const emailOK = (x) =>
    typeof x === "string" &&
    x.length <= 254 &&
    /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(x);
  function acceptInvitation(i) {
    const current = get("invite", i.id);
    check(current.pending === i.pending, "Code replaced");
    current.digest = current.pending;
    delete current.pending;
    current.sent = now();
    save("invite", current);
  }
  async function mail(to, subject, textContent, htmlContent) {
    check(
      emailOK(to) && E.BREVO_API_KEY && E.BREVO_SENDER_EMAIL,
      "Check Brevo settings and recipient address.",
    );
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": E.BREVO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: E.BREVO_SENDER_EMAIL, name: "Exam Pilot" },
        to: [{ email: to }],
        subject,
        textContent,
        htmlContent,
      }),
      signal: AbortSignal.timeout(10000),
    });
    check(
      response.ok,
      "Brevo could not accept the message. Check sender settings.",
    );
  }
  async function pay(path, body) {
    let r = await fetch("https://api.paystack.co/transaction/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + E.PAYSTACK_SECRET,
        "Content-Type": "application/json",
      },
      body: body && JSON.stringify(body),
    });
    let j = await r.json();
    check(j.status, j.message);
    return j.data;
  }
  function activate(id) {
    return atomic(() => {
      let p = get("pay", id);
      if (p.paid) return p;
      let u = get("user", p.uid);
      if (p.kind === "PIN")
        for (let i = 0; i < p.qty; i++) save("pin", { cid: u.id, order: id });
      else {
        if (p.kind === "Home") {
          check(!(u.until > now()), "Already subscribed. Contact support");
          u.left = 25;
          u.subscription = p.ref;
        }
        u.until =
          Math.max(u.until || 0, now()) + day * (p.kind === "Home" ? 30 : 365);
        save("user", u);
      }
      p.applied = true;
      p.paid = now();
      return save("pay", p);
    });
  }
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
    });
    next();
  });
  if (!hosted) {
    app.get(["/student", "/practice", "/centre", "/admin"], (req, res) =>
      res.sendFile(require("node:path").join(__dirname, "public/index.html")),
    );
    app.use(express.static("public"));
  }
  app.use(express.json({ limit: "24mb" }));
  app.use("/icons", express.static("node_modules/lucide-static/icons"));
  app.get("/health", (_, res) => res.json({ ok: !!cfg() }));
  const roomLists = new Map();
  app.locals.stationQueue = {
    async add(key, code) {
      for (const [k, v] of roomLists) if (v.until < now()) roomLists.delete(k);
      if (!roomLists.has(key))
        roomLists.set(key, { until: now() + 900000, codes: new Set() });
      roomLists.get(key).codes.add(code);
    },
    async codes(key) {
      return [...(roomLists.get(key)?.codes || [])];
    },
  };
  app.post("/api/:action", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const a = req.params.action,
      b = req.body || {},
      id = +b.id,
      send = (x) => res.json(x || {}),
      { portal, name: sessionName, cookie, legacy } = browserSession(req),
      u = cookie && get("user", cookie[1]);
    check(req.is("application/json"));
    // Use the platform-supplied client address on Vercel. Local servers trust only the socket.
    const rawIP = hosted
      ? String(req.headers["x-vercel-forwarded-for"] || "")
          .split(",")[0]
          .trim()
      : req.socket.remoteAddress;
    function networkOf(ip) {
      if (!ip) return "";
      if (ip.startsWith("::ffff:") && require("node:net").isIPv4(ip.slice(7)))
        return ip.slice(7);
      if (require("node:net").isIPv4(ip)) return ip;
      if (!require("node:net").isIPv6(ip)) return "";
      const [l, r] = new URL("http://[" + ip + "]/").hostname
        .slice(1, -1)
        .split("::");
      const left = l ? l.split(":") : [],
        right = r ? r.split(":") : [];
      return (
        [...left, ...Array(8 - left.length - right.length).fill("0"), ...right]
          .slice(0, 4)
          .join(":") + "::/64"
      );
    }
    const network = networkOf(rawIP);
    function stationCode(issue = false) {
      let key = req.headers.cookie?.match(
        /(?:^|; *)epstation=([a-f0-9]{48})(?:;|$)/,
      )?.[1];
      if (!key && issue) {
        key = token();
        res.cookie("epstation", key, {
          httpOnly: true,
          secure: hosted || !test,
          sameSite: "strict",
          maxAge: 180 * day,
          path: "/",
        });
      }
      return key
        ? hash("exam-station:" + key)
            .slice(0, 12)
            .toUpperCase()
        : "";
    }
    if (a === "stationCode")
      return send({ code: stationCode(true), networkDetected: !!network });
    if (a === "joinRoom") {
      const room = all("venue").find(
        (x) => x.setup && x.setup === b.setup && x.closeAt > now(),
      );
      check(
        room &&
          network &&
          room.network === network &&
          active(get("user", room.cid)),
        "Setup is closed or this device is outside the registered network.",
      );
      const code = stationCode(true);
      const approved = all("station").some(
        (x) => x.cid === room.cid && x.code === code && x.until > now(),
      );
      if (!approved) await app.locals.stationQueue.add(hash(room.setup), code);
      return send({ code, approved });
    }
    function login(x) {
      check(
        !portal || portal === portalOf(x),
        "Use the correct login for this account.",
      );
      let t = token();
      x.session = hash(t);
      x.expires = now() + day;
      if (hosted && x.role === "student" && x.cid) {
        res.locals.studentSession = {
          id: x.id,
          session: x.session,
          accessDigest: x.accessDigest,
          examId: x.examId,
          expires: x.expires,
          revision: x.revision,
        };
      }
      save("user", x);
      res.cookie(sessionName, x.id + "." + t, {
        httpOnly: true,
        secure: hosted || !test,
        sameSite: "lax",
        maxAge: day,
      });
      return send(clean(x));
    }
    const auth =
      u &&
      (!portal || portal === portalOf(u)) &&
      u.session === hash(cookie[2]) &&
      u.expires > now() &&
      !u.blocked;
    if (
      [
        "login",
        "signup",
        "verifyCentre",
        "reset",
        "guest",
        "applyPractice",
      ].includes(a)
    ) {
      let k =
          req.ip + a + (["login", "reset"].includes(a) ? norm(b.login) : ""),
        v = attempts.get(k) || { n: 0, until: now() + 600000 };
      if (v.until < now()) {
        v.n = 0;
        v.until = now() + 600000;
      }
      attempts.set(k, v);
      check(
        ++v.n <= (a === "guest" ? 400 : 20),
        "Too many attempts. Try again later.",
      );
    }
    if (a === "mailCheck") {
      check(auth && u.role === "admin");
      if (!E.BREVO_API_KEY)
        return send({
          status: "Add BREVO_API_KEY to Vercel Production and redeploy.",
        });
      const response = await fetch("https://api.brevo.com/v3/senders", {
        headers: { "api-key": E.BREVO_API_KEY, accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok)
        return send({
          status:
            "Brevo could not confirm the sender list. Check API access and IP restrictions in Brevo (HTTP " +
            response.status +
            ").",
        });
      let active = (await response.json()).senders.filter((x) => x.active);
      if (!E.BREVO_SENDER_EMAIL)
        return send({
          status: active.length
            ? "Brevo accepted the key. Add BREVO_SENDER_EMAIL in Production with a verified address, then redeploy."
            : "Brevo accepted the key. Verify a sender in Brevo, then add BREVO_SENDER_EMAIL in Production.",
        });
      return send({
        status: active.some((x) => norm(x.email) === norm(E.BREVO_SENDER_EMAIL))
          ? "Brevo confirmed the sender. Request a PIN to test delivery."
          : "The configured address was not found among active Brevo senders. Check BREVO_SENDER_EMAIL.",
      });
    }
    if (a === "info")
      return send({
        serverTime: now(),
        mailReady: !!(E.BREVO_API_KEY && E.BREVO_SENDER_EMAIL),
        subjects,
        columns,
        qcols,
        test: mockPay,
        gateway: !!E.PAYSTACK_SECRET || mockPay,
        user: auth && (!u.personal || u.until > now()) ? clean(u) : null,
        config: cfg(),
        centres: all("user")
          .filter((x) => x.role === "centre" && active(x))
          .map(({ name, state, address, lga, phone }) => ({
            name,
            state,
            address,
            lga,
            phone,
          })),
      });
    if (a === "guest" && hosted) {
      return send({
        secret: "demo",
        paper: visible(paper(demo)),
        minutes: 10,
        mode: "Free demo",
        answers: {},
        flags: {},
      });
    }
    if (a === "guestResult" && hosted) {
      return send(
        grade({
          mode: "Free demo",
          start: +b.start,
          done: now(),
          answers: b.answers,
          paper: demo.map((q, i) => ({
            ...q,
            a: b.paper[i].a,
            key: b.paper[i].a.indexOf(q.a[0]),
          })),
        }),
      );
    }
    if (a === "guest") {
      let p = paper(demo),
        secret = token(),
        g = save("guest", {
          paper: p,
          secret: hash(secret),
          until: now() + 3600000,
        });
      return send({
        id: g.id,
        secret,
        paper: visible(p),
        minutes: 10,
        mode: "Free demo",
        answers: {},
        flags: {},
      });
    }
    if (a === "guestResult") {
      let g = get("guest", id);
      check(
        g && g.secret === hash(b.secret) && g.until > now(),
        "Demo expired",
      );
      db.prepare("delete from data where id=?").run(id);
      return send(
        grade({
          paper: g.paper,
          answers: b.answers,
          mode: "Free demo",
          start: b.start,
          done: now(),
        }),
      );
    }

    if (a === "applyPractice") {
      const email = norm(b.email),
        name = String(b.name || "").trim(),
        phone = String(b.phone || "").trim();
      check(
        emailOK(email) &&
          name.length >= 3 &&
          name.length <= 100 &&
          !/[<>\r\n]/.test(name) &&
          /^[+0-9 ()-]{7,22}$/.test(phone) &&
          phone.replace(/\D/g, "").length >= 7,
        "Enter your full name, phone and a valid email.",
      );
      check(b.confirmed === true, "Confirm the simulated payment to continue.");
      const existing = all("user").find((x) => x.personal && x.email === email);
      check(
        !existing || existing.until <= now() || (auth && u.id === existing.id),
        "Your subscription is active. Sign in to renew.",
      );
      check(
        !all("subscription").some(
          (x) => x.email === email && x.status === "Pending",
        ),
        "A request for this email is awaiting approval.",
      );
      const record = save("subscription", {
        email,
        name,
        phone,
        uid: existing?.id,
        amount: 2000,
        simulated: true,
        status: "Pending",
        time: now(),
        ref: "SIM-" + crypto.randomBytes(6).toString("hex").toUpperCase(),
      });
      return send({ ref: record.ref });
    }
    if (a === "signup") {
      let { name, address, state, lga, contact, phone, email, pw } = b;
      check(
        [name, address, state, lga, contact, phone].every((x) => x?.trim()) &&
          emailOK(email) &&
          !find(email) &&
          pw.length >= 10 &&
          typeof pw === "string",
        "Complete all fields with a new email and a password of at least 10 characters",
      );
      const addressKey = norm(email);
      db.prepare(
        "delete from data where k='application' and json_extract(v,'$.until')<=?",
      ).run(now());
      const previous = all("application").find(
        (x) => x.details.login === addressKey,
      );
      check(
        !previous || now() - previous.created >= 60000,
        "Please wait one minute before requesting another code.",
      );
      check(
        !previous || previous.count < 5,
        "Too many codes requested. Wait ten minutes and try again.",
      );
      const challenge = token(),
        code = String(crypto.randomInt(100000, 1000000));
      save("application", {
        id: previous?.id,
        created: now(),
        count: (previous?.count || 0) + 1,
        until: now() + 600000,
        challenge: hash(challenge),
        digest: hash(challenge + ":" + code),
        details: {
          name,
          address,
          state,
          lga,
          contact,
          phone,
          login: addressKey,
          pw: password(pw),
        },
      });
      const deliver = () =>
        mail(
          addressKey,
          "Verify your ExamPilot centre email",
          "Your ExamPilot centre verification code: " +
            code +
            "\nIt expires in 10 minutes. Enter it in the registration window. Never share this code. If you did not register, ignore this email.",
          require("./email").verification(code),
        );
      if (hosted) res.locals.deliver = deliver;
      else await deliver();
      return send({ challenge });
    }
    if (a === "verifyCentre") {
      const request = all("application").find(
        (x) => x.challenge === hash(String(b.challenge)),
      );
      check(
        request && request.until > now(),
        "This verification request expired or was replaced. Request a new code.",
      );
      check(
        /^[0-9]{6}$/.test(String(b.code).trim()) &&
          request.digest === hash(b.challenge + ":" + String(b.code).trim()),
        "Incorrect verification code. Check your latest email.",
      );
      check(!find(request.details.login), "This email is already registered.");
      db.prepare("delete from data where id=? and k='application'").run(
        request.id,
      );
      save("log", {
        actor: request.details.login,
        action: "Centre email verified",
        time: now(),
      });
      return login({
        ...request.details,
        role: "centre",
        status: "Pending",
        verifiedAt: now(),
      });
    }
    if (a === "login" || a === "reset") {
      let x = find(b.login);
      if (a === "reset") {
        check(x?.pw && !x.personal, "Unknown staff email");
        if (!b.code) {
          let code = String(crypto.randomInt(100000, 1000000));
          x.otp = { key: hash(code), until: now() + 600000 };
          save("user", x);
          const deliver = () =>
            mail(
              x.login,
              "ExamPilot password reset",
              "Your password reset code is " +
                code +
                ". It expires in ten minutes. Do not share it.",
            );
          if (hosted) res.locals.deliver = deliver;
          else await deliver();
          return send();
        }
        check(
          x.otp?.until > now() &&
            x.otp.key === hash(b.code) &&
            b.pw.length >= 10,
          "Invalid code or short password",
        );
        delete x.otp;
        x.pw = password(b.pw);
        delete x.session;
        save("user", x);
        return send();
      }
      check(x && !x.blocked, "Invalid credentials or locked account");
      if (b.portal)
        check(
          b.portal === portalOf(x),
          "Use the correct login for this account.",
        );
      if (x.personal) {
        check(
          x.pw &&
            typeof b.pw === "string" &&
            password(b.pw, x.pw.split(":")[0]) === x.pw,
          "Invalid student ID or password.",
        );
        check(
          x.until > now(),
          "Subscription expired. Renew using your registered email.",
        );
        return login(x);
      }
      if (x.role === "student") {
        const code = String(b.pw || "")
          .trim()
          .toUpperCase();
        if (!x.cid) {
          // Honour previously issued bookings without allowing new self-bookings.
          const booking = x.otp;
          check(
            booking?.startAt &&
              booking.until > now() &&
              [booking.key, ...(booking.previous || [])].some(
                (k) => k === password(x.login + ":" + code, k.split(":")[0]),
              ),
            "Sign in with your centre registration number and PIN.",
          );
          check(
            now() >= booking.startAt,
            "Your existing booking has not opened yet.",
          );
          x.subjects = JSON.parse(booking.signature);
          x.scheduledAt = booking.startAt;
          x.left = 1;
          x.issued = now();
          delete x.otp;
        } else {
          const ticket = all("invite").find(
            (i) => i.uid === x.id && i.cid === x.cid && i.digest === hash(code),
          );
          check(
            ticket && active(get("user", x.cid)),
            "Invalid exam code or inactive centre",
          );
          x.examId = ticket.batchId;
          x.accessDigest = ticket.digest;
        }
        return login(x);
      }

      check(x.pw === password(b.pw, x.pw.split(":")[0]), "Invalid credentials");
      save("log", { actor: x.login, action: "Sign in", time: now() });
      return login(x);
    }
    check(auth, "Sign in again");
    if (a === "logout") {
      if (hosted && u.role === "student" && u.cid)
        res.locals.studentSession = { id: u.id, expires: 0 };
      delete u.session;
      save("user", u);
      res.clearCookie(legacy ? "ep" : sessionName);
      return send();
    }
    if (u.personal) {
      check(
        u.until > now(),
        "Practice subscription expired. Sign out and renew.",
      );
      if (a === "setPracticePassword") {
        check(
          u.temporary &&
            typeof b.pw === "string" &&
            b.pw.length >= 10 &&
            b.pw.length <= 128 &&
            password(b.pw, u.pw.split(":")[0]) !== u.pw,
          "Choose a different password of 10 to 128 characters.",
        );
        u.pw = password(b.pw);
        u.temporary = false;
        return login(u);
      }
      check(!u.temporary, "Set your own password first.");
      check(
        [
          "open",
          "begin",
          "sync",
          "dashboard",
          "result",
          "ticket",
          "photo",
        ].includes(a),
        "Unavailable for personal accounts.",
      );
    }
    if (u.cid && u.role === "student")
      check(
        u.accessDigest &&
          all("invite").some(
            (i) =>
              i.uid === u.id &&
              i.batchId === u.examId &&
              i.digest === u.accessDigest,
          ),
        "Please sign in with your latest code",
      );
    const admin = u.role === "admin",
      review = u.role === "reviewer",
      centre = u.role === "centre",
      staff = centre || u.role === "invigilator",
      student = u.role === "student",
      cid = centre ? u.id : u.cid,
      c = get("user", cid),
      own = (x) => x.cid === cid,
      target = get("user", id);
    const venue = cid && all("venue").find(own);
    const allowedNetwork = !!network && venue?.network === network;
    const stations = cid ? all("station").filter(own) : [];
    const approvedStation = stations.find(
      (x) => x.code === stationCode() && x.until > now(),
    );
    const hasSetup = venue?.setup && venue.closeAt > now();
    if (
      staff &&
      active(c) &&
      ["startSetup", "closeSetup", "pendingStations", "approveGroup"].includes(
        a,
      )
    ) {
      check(allowedNetwork, "Connect to the registered centre network.");
      if (a === "startSetup" || a === "closeSetup") {
        check(centre, "Only the manager can open or close setup.");
        if (a === "startSetup")
          check(!hasSetup, "Setup already open. Refresh the page.");
        venue.setup = a === "startSetup" ? token() : null;
        venue.closeAt = venue.setup ? now() + 900000 : 0;
        venue.processed = [];
        save("venue", venue);
        save("log", { actor: u.login, action: a, target: cid, time: now() });
        return send();
      }
      check(
        hasSetup && b.setup === venue.setup,
        "Setup ended. Refresh Exam room.",
      );
      const queued = (
        await app.locals.stationQueue.codes(hash(venue.setup))
      ).filter(
        (code) =>
          !venue.processed.includes(code) &&
          !stations.some((x) => x.code === code && x.until > now()),
      );
      if (a === "pendingStations") return send({ codes: queued });
      check(
        Array.isArray(b.codes) &&
          b.codes.length > 0 &&
          b.codes.length <= 350 &&
          new Set(b.codes).size === b.codes.length &&
          b.codes.every((k) => queued.includes(k)),
        "Select up to 350 current requests. Refresh if the list changed.",
      );
      atomic(() => {
        for (const code of b.codes) {
          save("station", {
            id: stations.find((x) => x.code === code)?.id,
            cid,
            code,
            label: "PC " + code.slice(-6),
            by: u.login,
            approved: now(),
            until: now() + 180 * day,
          });
        }
        venue.processed.push(...b.codes);
        save("venue", venue);
        save("log", {
          actor: u.login,
          action: "Approved " + b.codes.length + " computers",
          target: cid,
          time: now(),
        });
      });
      return send();
    }
    function roomCheck() {
      check(
        active(c) && allowedNetwork,
        "Exam room: connect to the registered centre network and ask the manager to check it.",
      );
      check(
        approvedStation,
        "Exam room: this browser needs approval by the centre.",
      );
    }
    if (
      staff &&
      active(c) &&
      ["registerNetwork", "approveStation", "revokeStation"].includes(a)
    ) {
      check(network, "Unable to detect the public network address.");
      if (a === "registerNetwork") {
        check(
          centre && b.confirm === network,
          "Only a centre manager can confirm the detected network. Reload and check the address.",
        );
        save("venue", { id: venue?.id, cid, network, updated: now() });
      } else if (a === "approveStation") {
        check(allowedNetwork, "Connect to the registered centre network.");
        const code = String(b.code || "")
            .replace(/[- ]/g, "")
            .toUpperCase(),
          label = String(b.label || "").trim();
        check(
          /^[0-9A-F]{12}$/.test(code) && label && label.length <= 60,
          "Enter the computer name and its 12-character code.",
        );
        const prior = stations.find((x) => x.code === code);
        check(
          !stations.some(
            (x) => x.label === label && x.code !== code && x.until > now(),
          ),
          "This station name is in use. Revoke the old browser or choose a different name.",
        );
        save("station", {
          id: prior?.id,
          cid,
          code,
          label,
          by: u.login,
          approved: now(),
          until: now() + 180 * day,
        });
      } else {
        const entry = stations.find((x) => x.id === id);
        check(entry);
        db.prepare("delete from data where id=? and k='station'").run(id);
      }
      save("log", { actor: u.login, action: a, target: cid, time: now() });
      return send();
    }
    if (student && u.cid && ["open", "sync", "begin"].includes(a)) roomCheck();
    if (!student && a !== "dashboard")
      save("log", {
        actor: u.login,
        action: a,
        target: id || null,
        time: now(),
        reason: b.reason,
      });
    if (a === "ticket")
      return send(
        save("ticket", {
          uid: u.id,
          name: u.name,
          message: b.message,
          time: now(),
        }),
      );
    if (a === "profile" && student && !u.cid) {
      check(typeof b.name === "string" && b.name.trim().length > 1);
      u.name = b.name.trim().slice(0, 80);
      save("user", u);
      return send(clean(u));
    }
    if (a === "dashboard") {
      let d = {
        user: clean(u),
        tickets: all("ticket").filter((x) => admin || x.uid === u.id),
        payments: all("pay").filter((x) => admin || x.uid === u.id),
      };
      if (admin)
        Object.assign(d, {
          subscriptions: all("subscription").reverse(),
          users: all("user").map(clean),
          results: all("run").map(expire).map(summary),
          pins: all("pin"),
          logs: all("log").reverse().slice(0, 200),
        });
      if (admin || review)
        d.questions = all("q").map(({ photo, ...q }) => ({
          ...q,
          hasPhoto: !!photo,
        }));
      if (staff && active(c))
        d.room = {
          network,
          registered: venue?.network,
          setup: allowedNetwork && hasSetup ? venue.setup : null,
          closeAt: venue?.closeAt,
          allowedNetwork: !!allowedNetwork,
          stations,
          code: stationCode(true),
        };
      if (student && u.cid)
        d.room = {
          network: !!allowedNetwork,
          approved: !!approvedStation,
          code: stationCode(true),
        };
      if (staff) d.centreActive = active(c);

      if (staff && active(c))
        Object.assign(d, {
          students: all("user")
            .filter((x) => own(x) && x.role === "student")
            .map(clean),
          batches: all("batch").filter(own),
          invites: all("invite")
            .filter(own)
            .map(({ uid, batchId, sent }) => ({ uid, batchId, sent })),
          results: runs("cid", cid).map(expire).map(summary),
          pins: centre ? all("pin").filter(own) : [],
        });
      if (student)
        Object.assign(d, {
          results: runs("uid", u.id).map(expire).map(summary),
          server: now(),
          batches: all("batch")
            .filter((x) => own(x) && x.id === u.examId)
            .map(({ id, start, end, name }) => ({ id, start, end, name })),
        });
      if (u.personal) {
        const counts = new Map(),
          seen = new Set();
        for (const q of all("q").filter((q) => q.status === "Published")) {
          const year = /^(19|20)\d{2}$/.test(String(q.year))
            ? String(q.year)
            : "";
          for (const y of year ? ["", year] : [""])
            for (const topic of ["", q.topic]) {
              const k = JSON.stringify([q.s, y, topic]),
                identity =
                  k + JSON.stringify(q.concept || [q.passage || "", q.q]);
              if (seen.has(identity)) continue;
              seen.add(identity);
              const item = counts.get(k) || {
                subject: q.s,
                year: y,
                topic,
                count: 0,
              };
              item.count++;
              counts.set(k, item);
            }
        }
        d.catalog = [...counts.values()];
        d.renewalPending = all("subscription").some(
          (r) => r.uid === u.id && r.status === "Pending",
        );
      }
      return send(d);
    }
    if (a === "diagram") {
      check(admin || review);
      return send({ photo: get("q", id)?.photo });
    }
    if (a === "buy") {
      check(
        E.PAYSTACK_SECRET || mockPay,
        "Paystack is not yet configured. No payment was taken.",
      );
      if (student)
        check(
          u.cid && emailOK(b.email),
          "Supply a receipt email for your registered student account.",
        );

      let kind = b.kind,
        qty = kind === "PIN" ? +b.qty : 1;
      check(
        (centre && (kind === "Centre" || (kind === "PIN" && active(c)))) ||
          (student && kind === "Home" && !(u.until > now())),
      );
      check(Number.isInteger(qty) && qty > 0 && qty <= 1000);
      let amount = qty * { Centre: 15000, PIN: cfg().price, Home: 2000 }[kind],
        ref = token(),
        p = save("pay", { ref, amount, kind, qty, uid: u.id, time: now() });
      if (!mockPay)
        p.url = (
          await pay("initialize", {
            email: student ? b.email : u.login,
            amount: amount * 100,
            currency: "NGN",
            reference: ref,
            callback_url: new URL("/" + portalOf(u), site).href,
          })
        ).authorization_url;
      return send(p);
    }
    if (a === "verify") {
      let p = get("pay", id);
      check(p && (p.uid === u.id || admin));
      if (!mockPay) {
        check(E.PAYSTACK_SECRET, "Paystack is not yet configured.");
        let r = await pay("verify/" + p.ref);
        check(
          r.status === "success" &&
            r.reference === p.ref &&
            r.amount === p.amount * 100 &&
            r.currency === "NGN",
          "Payment not confirmed",
        );
      }
      return send(activate(id));
    }
    if (a === "account") {
      check(
        ((admin && b.role === "reviewer") ||
          (centre && active(c) && b.role === "invigilator")) &&
          !find(b.login) &&
          emailOK(b.login) &&
          b.pw.length >= 10,
        "Use a unique email and 10+ character password",
      );
      save("user", {
        name: b.name,
        login: norm(b.login),
        pw: password(b.pw),
        role: b.role,
        cid,
      });
      return send();
    }
    if (admin) {
      if (a === "practiceDecision") {
        const request = get("subscription", id);
        check(
          request && ["Approve", "Reject", "Resend"].includes(b.decision),
          "Invalid subscription request.",
        );
        const resend = b.decision === "Resend";
        check(
          request.status === (resend ? "Approved" : "Pending"),
          "This request has already been processed.",
        );
        if (b.decision === "Reject") {
          request.status = "Rejected";
          request.decided = now();
          save("subscription", request);
          return send();
        }
        let person = request.uid ? get("user", request.uid) : null;
        if (person)
          check(
            person.personal && person.email === request.email,
            "Account mismatch",
          );
        if (resend)
          check(
            person && person.currentOrder === id && person.until > now(),
            "Use the latest active subscription.",
          );
        const fresh = !person;
        if (fresh) {
          let login;
          do {
            login = "ep-" + crypto.randomBytes(6).toString("hex");
          } while (find(login));
          person = {
            role: "student",
            personal: true,
            login,
            name: request.name,
            email: request.email,
            phone: request.phone,
          };
        }
        if (!resend) {
          person.until = Math.max(now(), person.until || 0) + 30 * day;
          person.currentOrder = id;
          request.status = "Approved";
          request.decided = now();
          request.until = person.until;
        }
        let temporary;
        if (fresh || resend || person.temporary) {
          temporary = crypto.randomBytes(15).toString("base64url");
          person.pw = password(temporary);
          person.temporary = true;
          delete person.session;
          delete person.expires;
        }
        request.uid = save("user", person).id;
        save("subscription", request);
        const until =
          new Date(person.until).toLocaleString("en-GB", {
            timeZone: "Africa/Lagos",
          }) + " WAT";
        const deliver = async () => {
          try {
            await mail(
              person.email,
              "ExamPilot · Personal practice access",
              [
                "Dear " + person.name + ",",
                "Your personal practice subscription is active until " +
                  until +
                  ".",
                "Student ID: " + person.login,
                temporary
                  ? "Temporary password: " + temporary
                  : "Continue with your existing password.",
                site + "/practice",
                "Simulated payment. No money was collected.",
              ].join("\n"),
              require("./email").practice(person, temporary, until),
            );
          } catch {
            throw Error(
              "Brevo delivery unconfirmed. Access is approved. Use Reissue login under Subscriptions.",
            );
          }
        };
        if (hosted) res.locals.deliver = deliver;
        else await deliver();
        return send({ emailed: true });
      }
      if (a === "config") {
        let v = cfg();
        for (let k of ["price", "english", "other", "minutes"]) {
          check(+b[k] > 0 && Number.isInteger(+b[k]));
          v[k] = +b[k];
        }
        check(Date.parse(b.end));
        v.end = b.end;
        return send(save("settings", v));
      }
      if (a === "renew") {
        check(
          target?.role === "centre" && E.PAYSTACK_SECRET,
          "Set up Paystack to generate a renewal link.",
        );
        const ref = token();
        const p = save("pay", {
          uid: id,
          kind: "Centre",
          qty: 1,
          ref,
          time: now(),
          amount: 15000,
        });
        p.url = (
          await pay("initialize", {
            email: target.login,
            amount: 1500000,
            currency: "NGN",
            reference: ref,
            callback_url: new URL("/centre", site).href,
          })
        ).authorization_url;
        save("pay", p);
        return send({ url: p.url });
      }
      if (a === "status" || a === "resendApproval") {
        check(target?.role === "centre");
        if (a === "status") {
          check(["Approved", "Suspended"].includes(b.value));
          if (target.status === b.value) return send();
          target.status = b.value;
          save("user", target);
          if (b.value === "Suspended") return send();
        }
        check(target.status === "Approved");
        const deliver = async () => {
          try {
            await mail(
              target.login,
              "Congratulations! Your ExamPilot centre is approved",
              [
                "Dear " + target.contact + ",",
                "Congratulations! " +
                  target.name +
                  " has been approved on ExamPilot.",
                "Sign in with your registered email and password at " +
                  site +
                  "/#centre",
                "Register students once under Students. Save a schedule to automatically email each selected student their exam time and private PIN. Use Schedule again for future exams.",
                "Open Help in your dashboard for support.",
                "The ExamPilot team",
              ].join("\n\n"),
              require("./email").approval(target),
            );
          } catch {
            throw Error(
              "Brevo delivery unconfirmed. The centre is approved. Use Resend approval email in Centres to retry.",
            );
          }
        };
        if (hosted) res.locals.deliver = deliver;
        else await deliver();
        return send({ emailed: true });
      }
      if (a === "reply") {
        let t = get("ticket", id);
        t.reply = b.reply;
        return send(save("ticket", t));
      }
    }
    if (a === "publish") {
      let q = get("q", id);
      check(
        (admin || review) && q.author !== u.id,
        "A different reviewer must publish",
      );
      check(["Published", "Rejected"].includes(b.value));
      q.status = b.value;
      q.reviewer = u.id;
      return send(save("q", q));
    }
    if (a === "template" || a === "preview" || a === "confirm") {
      check(admin || (centre && active(c)));
      if (a === "template")
        return book(
          res,
          [admin ? qcols : columns],
          admin ? "Questions" : "Students",
        );
      if (a === "preview") {
        check(admin || b.consent, "Confirm consent first");
        let { data, errors } = await prepare(b, admin),
          key = token();
        if (!errors.length)
          pending.set(key, { data, uid: u.id, until: now() + 600000 });
        return send({
          key,
          errors,
          items: data.map(
            (x) =>
              x.q ||
              x.login + " · " + x.name + " · " + x.subjects.slice(1).join(", "),
          ),
        });
      }
      let p = pending.get(b.key);
      check(p?.uid === u.id && p.until > now(), "Preview expired");
      atomic(() =>
        p.data.forEach((x) =>
          save(
            admin ? "q" : "user",
            admin ? { ...x, author: u.id } : { ...x, cid },
          ),
        ),
      );
      pending.delete(b.key);
      return send();
    }
    if (a === "photo") {
      check(
        target && (target.id === u.id || (staff && active(c) && own(target))),
      );
      return send({ photo: target.photo });
    }
    if (staff && active(c)) {
      if (a === "roster") {
        check(centre);
        const people = all("user").filter(
          (x) => own(x) && x.role === "student",
        );
        return res
          .attachment("Registered-students.pdf")
          .send(await require("./roster")(c, people));
      }
      function prepareInvite(session, target, existing) {
        const id = target.id;
        const invite = existing.find(
          (i) => i.uid === id && i.batchId === session.id,
        ) || { cid, uid: id, batchId: session.id };
        let pin;
        do {
          pin = examPin();
        } while (
          existing.some(
            (i) => i.digest === hash(pin) || i.pending === hash(pin),
          )
        );
        const wat = (t) =>
          new Date(t).toLocaleString("en-GB", { timeZone: "Africa/Lagos" });
        const start = wat(session.start) + " WAT",
          end = wat(session.end);

        const deliver = () =>
          mail(
            target.email,
            "Exam Pilot · " + start,
            [
              "Dear " + target.name + ",",
              c.name + " has scheduled your exam: " + session.name + ".",
              "Attend your CBT centre. Only approved browsers on the centre network can open the exam.",
              "JAMB: " + target.login,
              "Code: " + pin,
              "Keep this PIN until your scheduled exam. It stays valid while you wait and allows one attempt during the exam window.",
              "Start: " + start,
              "Close: " + end + " WAT",
              target.subjects.join(", "),
              site,
            ].join("\n"),
            require("./email")(
              pin,
              target.subjects,
              start,
              end,
              target.login,
              session.name,
              c.name,
              target.name,
            ),
          );
        // Reserve the code before handing it to Brevo. Retain the last accepted code if delivery fails.
        invite.pending = hash(pin);
        const saved = save("invite", invite);
        target.invited = true;
        save("user", target);

        existing.push(saved);
        return { saved, deliver };
      }
      async function dispatch(session, ids, automatic) {
        const existing = all("invite");
        const jobs = ids.map((uid) =>
          prepareInvite(session, get("user", uid), existing),
        );
        const deliver = async () => {
          for (let offset = 0; offset < jobs.length; offset += 10) {
            const group = jobs.slice(offset, offset + 10);
            const results = await Promise.allSettled(
              group.map((job) => job.deliver()),
            );
            const accepted = group
              .filter((_, i) => results[i].status === "fulfilled")
              .map((job) => job.saved);
            if (accepted.length) {
              if (hosted) await res.locals.confirmInvites(accepted);
              else accepted.forEach(acceptInvitation);
            }
            if (!automatic && results[0].status === "rejected")
              throw results[0].reason;
          }
        };
        if (hosted) res.locals.deliver = deliver;
        else await deliver();
      }
      if (a === "batch") {
        check(centre);
        const { name, start, end, studentIds } = b;
        check(
          typeof name === "string" &&
            name.trim() &&
            name.length <= 90 &&
            Number.isSafeInteger(start) &&
            start > now() &&
            Number.isSafeInteger(end) &&
            end > start &&
            end - start <= day,
          "Choose a future start and a closing time within 24 hours",
        );
        check(
          Array.isArray(studentIds) &&
            studentIds.length &&
            studentIds.length <= 350 &&
            new Set(studentIds).size === studentIds.length,
          "Choose 1 to 350 students",
        );
        const members = new Set(
          all("user")
            .filter(
              (x) =>
                own(x) &&
                x.role === "student" &&
                !x.blocked &&
                emailOK(x.email),
            )
            .map((x) => x.id),
        );
        check(
          studentIds.every((i) => members.has(i)),
          "Check each registration and email",
        );
        const overlap = all("batch").filter(
          (x) => own(x) && x.studentIds && x.start < end && start < x.end,
        );
        check(
          !overlap.some((x) =>
            x.studentIds.some((i) => studentIds.includes(i)),
          ),
          "A selected student already has an exam at this time",
        );
        for (const t of [
          start,
          ...overlap.map((x) => Math.max(start, x.start)),
        ])
          check(
            overlap.reduce(
              (n, x) =>
                n + (x.start <= t && t < x.end ? x.studentIds.length : 0),
              studentIds.length,
            ) <= 350,
            "Centre capacity is 350",
          );

        const session = save("batch", {
          cid,
          name: name.trim(),
          start,
          end,
          studentIds,
        });
        await dispatch(session, studentIds, true);
        return send(session);
      }
      if (a === "emailPin") {
        const session = get("batch", +b.batchId);
        check(
          centre &&
            session &&
            own(session) &&
            session.studentIds?.includes(id) &&
            target &&
            own(target) &&
            !target.blocked &&
            emailOK(target.email) &&
            session.end > now(),
          "Check the schedule and student registration",
        );
        await dispatch(session, [id], false);
        return send({ sent: true });
      }
      if (a === "excel")
        return book(
          res,
          [
            ["ID", "Student", "Batch", "Score", "Maximum", "Submitted"],
            ...runs("cid", cid)
              .map(expire)
              .filter((r) => r.done && (!b.batch || r.batchId === +b.batch))
              .map((r) => {
                let x = get("user", r.uid);
                return [
                  x.login,
                  x.name,
                  get("batch", r.batchId).name,
                  r.score,
                  r.max,
                  new Date(r.done).toISOString(),
                ];
              }),
          ],
          "Results",
        );
      if (a === "control") {
        check(target?.role === "student" && own(target));
        if (b.op === "Time") {
          let r = runs("uid", id)
            .map(expire)
            .find((x) => !x.done && own(x) && x.start);
          check(
            r && b.reason?.trim() && +b.minutes > 0 && +b.minutes <= 120,
            "A running exam, reason and 1–120 minutes are required",
          );
          r.deadline += b.minutes * 60000;
          save("run", r);
        }
        if (["Reset", "Lock", "PIN", "Edit"].includes(b.op)) {
          delete target.session;
          target.revision = token();
        }
        if (["Lock", "Unlock"].includes(b.op)) target.blocked = b.op === "Lock";
        if (b.op === "Edit") {
          check(
            centre &&
              /^[a-z0-9-]{3,30}$/.test(norm(b.login)) &&
              (!find(b.login) || find(b.login).id === id),
            "Invalid or duplicate number",
          );
          if (target.login !== norm(b.login) || target.email !== norm(b.email))
            for (const i of all("invite").filter((i) => i.uid === id))
              db.prepare("delete from data where id=?").run(i.id);
          target.login = norm(b.login);
          check(emailOK(b.email), "Invalid student email");
          target.email = norm(b.email);
          target.batch = b.batch;
        }
        check(b.op !== "PIN", "Use Schedules");
        save("user", target);
        return send();
      }
    }
    if (student) {
      check(
        ["open", "begin", "sync", "result"].includes(a),
        "Unknown exam operation",
      );
      if (a === "open") {
        if (u.personal)
          check(
            !b.mode || ["practice", "home", "corrections"].includes(b.mode),
          );
        check(
          (u.personal && b.mode === "corrections") ||
            ["practice", "home", "centre", undefined].includes(b.mode),
        );
        let r = runs("uid", u.id)
          .map(expire)
          .find((x) => !x.done);
        if (r && !r.start && r.cid && get("batch", r.batchId).end <= now()) {
          db.prepare("delete from data where id in (?,?)").run(r.id, r.paperId);
          r = null;
        }
        if (r && u.personal && b.mode)
          check(false, "Resume your unfinished session first.");
        if (!r) {
          check(b.mode, "No unfinished exam");
          r = build(u, b, c);
        }
        if (r.cid)
          check(active(c) && r.batchId === u.examId, "Centre access suspended");
        return send({ ...r, paper: visible(full(r).paper) });
      }
      let r = get("run", id);
      check(
        r?.uid === u.id &&
          (a === "result" || !r.cid || (active(c) && r.batchId === u.examId)),
      );
      if (a === "result") {
        check(expire(r).done);
        return send(full(r));
      }
      if (a === "begin" && !r.start)
        atomic(() => {
          if (r.cid) {
            let batch = get("batch", r.batchId);
            check(
              active(c) &&
                batch.start <= now() &&
                batch.end > now() &&
                batch.id === u.examId &&
                batch.studentIds.includes(u.id),
              "Session closed",
            );
            check(
              db
                .prepare(
                  "select count(*) n from data where k='run' and json_extract(v,'$.cid')=? and json_extract(v,'$.deadline')>? and json_extract(v,'$.done') is null",
                )
                .get(cid, now()).n < 350,
              "Centre at capacity",
            );
          } else if (!u.personal) {
            check(
              u.left > 0 && (u.cid ? u.until > now() : u.scheduledAt <= now()),
              "Subscription expired or no remaining sessions.",
            );
            u.left--;
            save("user", u);
          }
          r.start = now();
          r.deadline = r.minutes ? now() + r.minutes * 60000 : 8640000000000000;
          if (u.personal) r.deadline = Math.min(r.deadline, u.until);
          if (r.cid)
            r.deadline = Math.min(r.deadline, get("batch", r.batchId).end);
          save("run", r);
        });
      check(r.start);
      if (!r.done && r.deadline > now() && a === "sync") {
        check(
          b.answers &&
            typeof b.answers === "object" &&
            Object.entries(b.answers).every(
              ([i, v]) =>
                Number.isInteger(+i) &&
                +i >= 0 &&
                +i < r.count &&
                [0, 1, 2, 3].includes(v),
            ),
          "Invalid answer",
        );
        r.answers = b.answers;
        r.flags = b.flags;
        r.seen = now();
        save("run", r);
      }
      if (!r.done && (r.deadline <= now() || (a === "sync" && b.finish)))
        finish(r);
      return send(
        r.done
          ? full(r)
          : { start: r.start, deadline: r.deadline, server: now() },
      );
    }
    check(false);
  });
  app.use((e, req, res, next) => res.status(400).json({ error: e.message }));
  if (!test)
    setInterval(
      () =>
        backup(
          db,
          require("node:path").dirname(E.DB || "exampilot.db") +
            "/backup-" +
            new Date().getDay() +
            ".db",
        ).catch(console.error),
      day,
    );
  return { app, db, pending };
}
module.exports = makeApp;
makeApp.browserSession = browserSession;
if (require.main === module)
  makeApp().app.listen(process.env.PORT || 3000, () =>
    console.log("Exam Pilot ready"),
  ).keepAliveTimeout = 65000;
