const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog"),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;"),
  icon = (n) => (n ? '<img class=icon alt="" src="/icons/' + n + '.svg">' : ""),
  btn = (l, f, c = "", i = "") =>
    `<button type=button class="${c}" onclick="${esc(f)}">${icon(i)}${l}</button>`,
  primary = (l, f, i) => btn(l, f, "primary", i),
  date = (t) =>
    t
      ? new Date(t).toLocaleString("en-GB", { timeZone: "Africa/Lagos" }) +
        " WAT"
      : "—",
  money = (x) => "₦" + x.toLocaleString(),
  card = (x) => "<section class=card>" + x + "</section>",
  row = (x) => "<div class=row>" + x + "</div>",
  between = (x) => "<div class=between>" + x + "</div>",
  field = (k, l, t = "text", v = "", extra = "required") =>
    t === "password"
      ? `<div class="secretField"><label for="secret-${k}">${l}</label><div class="secretWrap"><input id="secret-${k}" name="${k}" type="password" ${extra} ${extra === "required" ? 'minlength="10" autocomplete="new-password"' : ""}><button type="button" class="eyeToggle" aria-label="Show ${l === "Exam PIN" ? "exam PIN" : "password"}" onclick="toggleSecret(this)">${icon("eye")}</button></div></div>`
      : `<label>${l}<input name="${k}" type="${t}" value="${esc(v)}" ${extra}></label>`,
  select = (k, l, a, v) =>
    `<label>${l}<select name="${k}">${a.map((x) => "<option " + (x === v ? "selected" : "") + ">" + esc(x) + "</option>").join("")}</select></label>`,
  table = (heads, rows) =>
    rows.length
      ? "<div class=scroll><table><tr>" +
        heads
          .split("|")
          .map((x) => "<th>" + x + "</th>")
          .join("") +
        "</tr>" +
        rows
          .map(
            (r) =>
              "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
          )
          .join("") +
        "</table></div>"
      : "<p class=muted>No records yet.</p>";
let info,
  user,
  d,
  R,
  index = 0,
  timer,
  poll,
  tab = "",
  syncing = false,
  offset = 0,
  toaster,
  dirty = false,
  ending = false,
  guest = false;
function toast(t) {
  let el = $("aside");
  el.textContent = t;
  el.style.display = "block";
  clearTimeout(toaster);
  toaster = setTimeout(() => (el.style.display = "none"), 4500);
}
window.onunhandledrejection = (e) => {
  if (dlg.open) {
    $("#error").textContent = e.reason.message;
  } else toast(e.reason.message);
};
async function api(a, b = {}) {
  let r = await fetch("/api/" + a, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  if (r.headers.get("content-disposition")) {
    let link = document.createElement("a");
    link.href = URL.createObjectURL(await r.blob());
    link.download = r.headers.get("content-disposition").split('"')[1];
    link.click();
    return;
  }
  let j = await r.json();
  if (!r.ok) throw Error(j.error);
  return j;
}
function modal(title, html) {
  dlg.innerHTML =
    between("<h2>" + title + "</h2>" + btn("", "dlg.close()", "plain", "x")) +
    html +
    "<p class=error id=error></p>";
  dlg.showModal();
}
function form(title, body, fn, label = "Continue") {
  modal(
    title,
    "<form>" + body + "<button class=primary>" + label + "</button></form>",
  );
  $("dialog form").onsubmit = async (e) => {
    e.preventDefault();
    let f = e.target,
      button = f.querySelector(".primary");
    button.disabled = true;
    try {
      await fn(Object.fromEntries(new FormData(f)));
    } finally {
      button.disabled = false;
    }
  };
}
const plane = '<img width=44 src="/favicon.svg" alt="">',
  art = "";
let choice = ["Use of English", "", "", ""],
  address = "",
  stage = 1;
const logo = "<div class=brand>" + plane + "<span>ExamPilot</span></div>";
function header() {
  document.body.classList.remove("entry");
  $("header").innerHTML =
    "<nav>" +
    logo +
    "<div class=spacer></div>" +
    (user
      ? btn("Dashboard", "home()", "plain", "layout-dashboard") +
        btn("Sign out", "logout()")
      : btn("Back to entrance", "location.reload()")) +
    "</nav>";
}
function entrance(role = "student") {
  document.body.classList.add("entry");
  const staff = role !== "student";
  main.innerHTML = `<section class=cover>${logo}<div class=titleblock><div class=eyebrow>UTME practice platform</div><h1>UTME Mock<br><em>Examination</em></h1><div class=facts><span>${icon("book-open")} ${info.config.english + 3 * info.config.other} questions</span><i></i><span>${icon("clock-3")} ${info.config.minutes} minutes</span></div></div></section>
 <section class=panel><div class=topline>${btn(role === "admin" ? "Student login" : "Admin login", role === "admin" ? "entrance()" : "entrance('admin')", "plain", "shield-check")}</div>
 <div class=panelbody><div class=eyebrow>${role === "admin" ? "Platform team" : staff ? "Centre portal" : "Candidate portal"}</div>
 <h1>${role === "admin" ? "Administrator login" : staff ? "CBT centre login" : "Student login"}</h1>
 <p>${role === "admin" ? "Approve centres and manage the question bank." : staff ? "Sign in with your centre or invigilator account." : "Enter your JAMB registration number and the eight-character PIN emailed by your CBT centre."}</p>
 <form id=access>${field("login", staff ? "Email address" : "JAMB registration number", staff ? "email" : "text", "", "required autocomplete=username")}${field("pw", staff ? "Password" : "Exam PIN", "password", "", "required autocomplete=current-password")}<button class=primary>Sign in ${icon("arrow-right")}</button></form>
 <div role=alert class=error id=feedback></div>
 ${staff ? btn("Forgot password?", "resetPw()", "plain wide") + (role === "centre" ? btn("Register a centre", "signup()", "request wide") : "") + btn("Student login", "entrance()", "plain wide") : btn("CBT centre login", "entrance('centre')", "request wide", "monitor-check") + '<div class="between guestLinks">' + btn("Find a centre", "directory()", "plain", "map-pin") + "</div>"}
 </div><div class=foot>Independent practice platform · Not affiliated with JAMB</div></section>`;
  $("#access").onsubmit = async (e) => {
    e.preventDefault();
    let values = Object.fromEntries(new FormData(e.target));
    await busy(e.submitter, async () => {
      user = await api("login", values);
      await home();
    });
  };
}
function signin() {
  dlg.close();
  clearInterval(timer);
  R = null;
  entrance();
}
async function busy(el, fn) {
  if (el.disabled) return;
  let old = el.innerHTML;
  el.disabled = true;
  el.textContent = "Please wait…";
  if ($("#feedback")) $("#feedback").textContent = "";
  try {
    await fn();
  } catch (e) {
    if ($("#feedback")) $("#feedback").textContent = e.message;
    else toast(e.message);
  } finally {
    el.disabled = false;
    el.innerHTML = old;
  }
}
async function demoExam() {
  const g = await api("guest");
  header();
  start(g);
  scrollTo(0, 0);
}
async function checkMail() {
  const r = await api("mailCheck");
  modal("Brevo email settings", "<p>" + esc(r.status) + "</p>");
}
function directory() {
  modal(
    "Find a CBT centre",
    field("search", "Search by state, area or name", "search") +
      "<div id=locations></div>" +
      btn("Register a centre", "signup()", "soft"),
  );
  let s = $("[name=search]");
  s.oninput = () =>
    ($("#locations").innerHTML =
      info.centres
        .filter((c) =>
          Object.values(c)
            .join(" ")
            .toLowerCase()
            .includes(s.value.toLowerCase()),
        )
        .map((c) =>
          card(
            "<h3>" +
              esc(c.name) +
              "</h3>" +
              [c.address, c.lga, c.state, c.phone]
                .filter(Boolean)
                .map(esc)
                .join(" · "),
          ),
        )
        .join("") || "No matching centres.");
  s.oninput();
}
function resetPw() {
  form("Reset staff password", field("login", "Email", "email"), async (b) => {
    let r = await api("reset", b);
    form(
      "Enter one-time code",
      (r.code ? "Test code " + r.code : "Check your email.") +
        field("code", "Code") +
        field("pw", "New password · 10+ characters", "password"),
      async (x) => {
        await api("reset", { ...b, ...x });
        signin();
      },
    );
  });
}
function toggleSecret(button) {
  const input = button.previousElementSibling,
    reveal = input.type === "password";
  input.type = reveal ? "text" : "password";
  button.innerHTML = icon(reveal ? "eye-off" : "eye");
  button.setAttribute(
    "aria-label",
    (reveal ? "Hide" : "Show") + button.getAttribute("aria-label").slice(4),
  );
}
function signup() {
  form(
    "Register a CBT centre",
    ["name", "address", "state", "lga", "contact", "phone", "email", "pw"]
      .map((k, i) =>
        field(
          k,
          [
            "Centre name",
            "Address",
            "State",
            "LGA",
            "Contact person",
            "Phone",
            "Email",
            "Password · 10+ characters",
          ][i],
          i === 7 ? "password" : i === 6 ? "email" : "text",
        ),
      )
      .join("") +
      "<p>Verify your email first. An administrator will then review your centre before you can register students.</p>",
    async (b) => {
      let { challenge } = await api("signup", b);
      form(
        "Verify your email",
        "<p>Enter the six-digit code sent to <strong>" +
          esc(b.email) +
          "</strong>. It expires in 10 minutes.</p>" +
          field(
            "code",
            "Verification code",
            "text",
            "",
            "required maxlength=6 minlength=6 inputmode=numeric pattern=[0-9]{6} autocomplete=one-time-code spellcheck=false",
          ) +
          '<p role=status id="verifyStatus">Check spam if you don’t see the email.</p><button class="plain" type="button" id="resendCode">Resend code</button>',
        async ({ code }) => {
          user = await api("verifyCentre", { challenge, code });
          await home();
        },
        "Verify and create account",
      );
      const resend = $("#resendCode"),
        status = $("#verifyStatus");
      resend.onclick = async () => {
        resend.disabled = true;
        try {
          const result = await api("signup", b);
          challenge = result.challenge;
          status.textContent = "New code sent. Only the latest code will work.";
          $("dialog input").value = "";
        } catch (e) {
          status.textContent = e.message;
        } finally {
          resend.disabled = false;
        }
      };
      $("dialog input").focus();
    },
    "Send verification code",
  );
}
async function logout() {
  if (R && dirty) await sync();
  if (R && (dirty || syncing)) return toast("Wait for your answers to sync.");
  await api("logout");
  location.reload();
}
async function init() {
  info = await api("info");
  user = info.user;
  header();
  if (user) {
    let ref = new URLSearchParams(location.search).get("reference");
    if (ref) {
      await home("Payments");
      let p = d.payments.find((p) => p.ref === ref);
      history.replaceState(null, "", "/");
      if (p) await verify(p.id);
      return;
    }
    return home();
  }
  entrance(location.hash === "#centre" ? "centre" : "student");
}
function start(r) {
  clearInterval(timer);
  clearInterval(poll);
  dlg.close();
  R = r;
  guest = !!r.secret;
  index = 0;
  ending = false;
  dirty = false;
  offset = 0;
  if (guest) {
    R.start = Date.now();
    R.deadline = R.start + 600000;
  } else {
    let old = JSON.parse(
      localStorage.getItem("run-" + user.id + "-" + R.id) || "null",
    );
    if (old) {
      Object.assign(R, old);
      dirty = true;
      ending = old.finish;
    }
  }
  render();
  tick();
  timer = setInterval(tick, 1000);
}
function tick() {
  if (!R) return;
  let left = Math.ceil((R.deadline - Date.now() - offset) / 1000);
  if ($("#clock"))
    $("#clock").textContent = R.minutes
      ? duration(Math.max(0, left))
      : "Untimed";
  if (left <= 0 && !ending) {
    submitNow();
    return;
  }
  if (
    !guest &&
    !syncing &&
    (dirty || ending || Math.floor(Date.now() / 1000) % 10 === 0)
  )
    sync();
}
const duration = (n) =>
  [
    ...(n >= 3600 ? [Math.floor(n / 3600)] : []),
    Math.floor(n / 60) % 60,
    n % 60,
  ]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
function render() {
  let { paper, answers, flags } = R,
    q = paper[index],
    subs = [...new Set(paper.map((x) => x.s))],
    ids = paper.map((x, i) => (x.s === q.s ? i : -1)).filter((i) => i >= 0),
    n = ids.filter((i) => answers[i] != null).length;
  main.innerHTML =
    `<div class="hero between">${art}<div><h1>${esc(q.s)}</h1><p>${guest ? "UTME Demo" : esc(R.mode)} &nbsp; • &nbsp; ${paper.length} questions</p></div><div class=clock>${icon("timer")}<div><small>TIME LEFT</small><strong id=clock>--:--</strong></div></div></div>` +
    (subs.length > 1
      ? '<div class="row tabs">' +
        subs
          .map((s) =>
            btn(
              esc(s),
              "go(" + paper.findIndex((x) => x.s === s) + ")",
              s === q.s ? "primary" : "",
            ),
          )
          .join("") +
        "</div>"
      : "") +
    `
<div class=layout><div><section class="card exam">
<div class="strip between"><strong>Question ${ids.indexOf(index) + 1} <span class=muted>of ${ids.length}</span></strong>${row(btn(flags[index] ? "Marked" : "Mark", "flag()", flags[index] ? "marked" : "", "flag") + btn("Calculator", "calc()", "soft", "calculator"))}</div>
<div class=pad>${q.passage ? card(esc(q.passage).replaceAll("\n", "<br>")) : ""}${q.photo ? '<img class=photo src="' + esc(q.photo) + '" onclick="zoom()">' : ""}
${q.hint ? "<p class=prompt>" + esc(q.hint) + "</p>" : ""}<div class=question>${esc(q.q).replace("reluctant", "<u>reluctant</u>")}</div>
${q.a.map((x, i) => btn("<b>" + "ABCD"[i] + "</b>" + esc(x), "answer(" + i + ")", "option " + (answers[index] === i ? "selected" : ""))).join("")}</div>
<div class="bottom between"><button ${index ? "" : "disabled"} onclick="go(index-1)">${icon("arrow-left")}Previous</button><small id=connection></small>${index === paper.length - 1 ? primary("Finish", "confirmEnd()") : primary("Next " + icon("arrow-right"), "go(index+1)")}</div></section>
${guest ? between("<span class=muted>Want to take a full mock?</span>" + btn("Sign in to continue " + icon("arrow-right"), "signin()", "plain")) : btn("Report this question", "report()", "plain", "message-square-warning")}</div>
<div><section class=card>${between("<h3>Question navigator</h3>" + icon("layout-grid"))}<div class="between muted" style="font-size:13px;margin-top:20px"><b>Answered</b><b>${n} / ${ids.length}</b></div><div class=progress><div style="width:${(100 * n) / ids.length}%"></div></div><div class=grid>${ids.map((i, j) => btn(j + 1, "go(" + i + ")", i === index ? "current" : flags[i] ? "marked" : answers[i] != null ? "answered" : "")).join("")}</div>
<div class=legend>${["Current", "Answered", "Unanswered", "Marked"].map((l, i) => '<span><i style="background:' + ["#144c3d", "#9fe5ce", "#f7f9fc", "#ffdf95"][i] + '"></i>' + l + "</span>").join("")}</div>${btn("Submit exam", "confirmEnd()", "submit", "circle-check")}</section>
<section class="card shortcuts"><h3>${icon("keyboard")} &nbsp; Keyboard shortcuts</h3>${[
      "Select answer|A B C D",
      "Previous question|P",
      "Next question|N",
      "Submit exam|S",
    ]
      .map((v) => {
        let [l, k] = v.split("|");
        return (
          "<div class=keys>" +
          l +
          "<span>" +
          k
            .split(" ")
            .map((x) => "<kbd>" + x + "</kbd>")
            .join(" ") +
          "</span></div>"
        );
      })
      .join("")}</section></div></div>`;
  $("#clock").textContent = R.minutes
    ? duration(
        Math.max(0, Math.ceil((R.deadline - Date.now() - offset) / 1000)),
      )
    : "Untimed";
  statusText();
}
function zoom() {
  modal(
    "Diagram",
    '<img style="width:100%" src="' + R.paper[index].photo + '">',
  );
}
function statusText() {
  if ($("#connection"))
    $("#connection").textContent = guest
      ? ""
      : !navigator.onLine
        ? "Offline"
        : dirty || syncing
          ? "Saving…"
          : "Saved";
}
function go(i) {
  if (i >= 0 && i < R.paper.length) {
    index = i;
    render();
    window.scrollTo(0, 0);
  }
}
function answer(i) {
  if (ending) return;
  R.answers[index] = i;
  change();
}
function flag() {
  R.flags[index] = !R.flags[index];
  change();
}
function stash() {
  localStorage.setItem(
    "run-" + user.id + "-" + R.id,
    JSON.stringify({ answers: R.answers, flags: R.flags, finish: ending }),
  );
}
function change() {
  if (!guest) {
    dirty = true;
    stash();
    sync();
  }
  render();
}
function confirmEnd() {
  modal(
    "Submit exam?",
    `<p>You answered ${Object.keys(R.answers).length} of ${R.paper.length} questions. You cannot change answers after submission.</p>` +
      row(
        btn("Keep writing", "dlg.close()") +
          primary("Submit exam", "submitNow()"),
      ),
  );
}
async function submitNow() {
  dlg.close();
  ending = true;
  if (guest) {
    try {
      return result(await api("guestResult", R));
    } catch (e) {
      modal(
        "Demo interrupted",
        "Check your connection and retry." + btn("Retry", "submitNow()"),
      );
      return;
    }
  }
  stash();
  dirty = true;
  sync();
}
async function sync() {
  if (syncing || !R || guest) return;
  syncing = true;
  let r = R;
  dirty = false;
  try {
    let x = await api("sync", {
      id: r.id,
      answers: r.answers,
      flags: r.flags,
      finish: ending,
    });
    if (r !== R) return;
    if (x.done) {
      localStorage.removeItem("run-" + user.id + "-" + r.id);
      return result(x);
    }
    offset = x.server - Date.now();
    r.deadline = x.deadline;
    if (!dirty) localStorage.removeItem("run-" + user.id + "-" + r.id);
  } catch (e) {
    dirty = true;
    toast("Saved locally · " + e.message);
  } finally {
    syncing = false;
    statusText();
    if (ending && R && !dirty) setTimeout(sync, 0);
  }
}
window.onoffline = statusText;
window.ononline = () => sync();
window.onkeydown = (e) => {
  if (!R || dlg.open || e.ctrlKey || e.metaKey) return;
  let k = e.key.toUpperCase();
  if (["A", "B", "C", "D"].includes(k)) answer("ABCD".indexOf(k));
  if (k === "N") go(index + 1);
  if (k === "P") go(index - 1);
  if (k === "S") confirmEnd();
};
function calc() {
  modal(
    "Calculator",
    '<input readonly id=display value=0 style="text-align:right;font-size:24px;margin-bottom:12px"><div class=calc>' +
      [
        "C",
        "√",
        "%",
        "÷",
        7,
        8,
        9,
        "×",
        4,
        5,
        6,
        "−",
        1,
        2,
        3,
        "+",
        "⌫",
        0,
        ".",
        "=",
      ]
        .map((k) =>
          btn(k, "press(this.textContent)", k === "=" ? "primary" : ""),
        )
        .join("") +
      "</div>",
  );
  let a = 0,
    op = "",
    fresh = true,
    el = $("#display");
  window.press = (k) => {
    let x = +el.value;
    if (k === "C") return calc();
    if (k === "⌫") {
      el.value = el.value.slice(0, -1) || 0;
      return;
    }
    if (/[0-9.]/.test(k)) {
      if (fresh) el.value = "0";
      fresh = false;
      if (k === "." && el.value.includes(".")) return;
      el.value = (el.value === "0" && k !== "." ? "" : el.value) + k;
      return;
    }
    if (k === "√" || k === "%") el.value = k === "√" ? Math.sqrt(x) : x / 100;
    else {
      a = { "+": a + x, "−": a - x, "×": a * x, "÷": a / x }[op] ?? x;
      el.value = a;
      op = k;
    }
    fresh = true;
  };
}
function result(r) {
  clearInterval(timer);
  R = null;
  dlg.close();
  window.scrollTo(0, 0);
  main.innerHTML =
    between(
      "<h1>" +
        esc(r.mode) +
        " results</h1>" +
        row(
          user
            ? primary("Dashboard", "home()")
            : btn("Try again", "demoExam()") +
                primary("Find a centre", "directory()"),
        ),
    ) +
    card(
      "<h1>" +
        r.score +
        " / " +
        r.max +
        "</h1>" +
        r.correct +
        " correct out of " +
        r.paper.length +
        " · " +
        duration(Math.max(0, Math.floor((r.done - r.start) / 1000))) +
        " used" +
        table(
          "Subject|Correct|Score",
          Object.entries(r.parts).map(([s, p]) => [
            esc(s),
            p.right + "/" + p.total,
            Math.round((100 * p.right) / p.total) + "/100",
          ]),
        ) +
        "<p>Topics to revisit · " +
        (Object.keys(r.weak).map(esc).join(", ") || "None") +
        "</p>" +
        btn("Print / Save PDF", "print()"),
    ) +
    "<h2>Answer review</h2>" +
    r.paper
      .map((q, i) =>
        card(
          "<article><h3>" +
            (i + 1) +
            ". " +
            esc(q.q) +
            "</h3>" +
            (q.passage ? "<p>" + esc(q.passage) + "</p>" : "") +
            (q.photo ? '<img class=photo src="' + esc(q.photo) + '">' : "") +
            "<p>Your answer · " +
            esc(q.a[r.answers[i]] ?? "Skipped") +
            '</p><b style="color:#087b5b">Correct · ' +
            esc(q.a[q.key]) +
            "</b><p>" +
            esc(q.why) +
            "</p>" +
            (user
              ? btn("Report question", "report(" + q.id + ")", "plain")
              : "") +
            "</article>",
        ),
      )
      .join("");
}
let filter = "",
  limit = 30;
async function home(next = "", silent = false) {
  if (!silent && R && !guest && syncing)
    return toast("Please wait while answers save.");
  if (!silent && R && !guest && dirty) {
    await sync();
    if (dirty || syncing) return toast("Wait for your answers to sync.");
  }
  if (!silent) {
    clearInterval(timer);
    clearInterval(poll);
    R = null;
    dlg.close();
    header();
    window.scrollTo(0, 0);
  }
  let data = await api("dashboard");
  if (silent && (R || tab !== next || dlg.open)) return;
  d = data;
  user = d.user;
  let role = user.role,
    admin = role === "admin",
    owner = role === "centre",
    student = role === "student",
    tabs = admin
      ? [
          "Overview",
          "Centres",
          "Students",
          "Question bank",

          "Support",
          "Audit",
          "Settings",
        ]
      : role === "reviewer"
        ? ["Question bank"]
        : student
          ? ["My exams", "My results"]
          : d.students
            ? [
                "Students",
                ...(owner ? ["Schedules"] : []),
                "Live monitor",
                "Results",
                ...(owner ? ["Team"] : []),
              ]
            : owner
              ? ["Approval"]
              : [];
  tabs.push("Help");
  tab = tabs.includes(next) ? next : tabs[0];
  if (tab === "Live monitor" && !silent)
    poll = setInterval(() => {
      if (!dlg.open && document.activeElement?.tagName !== "INPUT")
        home("Live monitor", true);
    }, 10000);
  let intro =
    '<div class="hero between"><div><h1>' +
    esc(user.name) +
    "</h1><p>" +
    esc(user.login) +
    " · " +
    role +
    (owner ? " · " + esc(user.status) : "") +
    "</p></div>" +
    btn("System check", "systemCheck()", "", "monitor-check") +
    "</div>";
  let body = "";
  switch (tab) {
    case "Overview":
      body =
        "<div class=tiles>" +
        [
          ["Centres", d.users.filter((x) => x.role === "centre").length],
          ["Students", d.users.filter((x) => x.role === "student").length],
          [
            "Awaiting approval",
            d.users.filter((x) => x.status === "Pending").length,
          ],
          [
            "Published questions",
            d.questions.filter((x) => x.status === "Published").length,
          ],
        ]
          .map(([l, n]) => card(l + "<h1>" + n + "</h1>"))
          .join("") +
        "</div>" +
        card(
          "<h2>Pending centres</h2>" +
            centres(d.users.filter((x) => x.status === "Pending")),
        );
      break;
    case "Centres":
      body = card(centres(d.users));
      break;
    case "My exams": {
      let r = d.results.find((x) => !x.done);
      if (!user.cid) {
        body = card(
          "<h2>Existing booking</h2>" +
            (r || user.left
              ? primary(
                  r ? "Resume exam" : "Start exam",
                  'openExam({mode:"home"})',
                )
              : "See My results to review this exam."),
        );
        break;
      }

      const b = d.batches[0];
      if (!b) {
        body = card("Sign in with the exam code from your centre.");
        break;
      }
      const attempt = d.results.find((x) => x.batchId === b.id);
      let actionButton = attempt?.done
        ? primary("View results", "home('My results')")
        : d.server < b.start
          ? "<strong id=wait>Waiting for the scheduled start</strong>"
          : d.server >= b.end && !attempt?.start
            ? "This exam has closed."
            : primary(
                attempt ? "Resume exam" : "Start exam",
                'openExam({mode:"centre"})',
              );
      body = card(
        "<h2>" +
          esc(b.name) +
          "</h2><p>" +
          date(b.start) +
          " — " +
          date(b.end) +
          "</p><p>" +
          user.subjects.map(esc).join(" · ") +
          "</p>" +
          actionButton,
      );
      if (d.server < b.start) {
        const due = Date.now() + b.start - d.server;
        timer = setInterval(() => {
          const remaining = Math.ceil((due - Date.now()) / 1000);
          if (remaining <= 0) {
            clearInterval(timer);
            home();
          } else if ($("#wait"))
            $("#wait").textContent =
              "Opens in " +
              Math.floor(remaining / 3600) +
              "h " +
              (Math.floor(remaining / 60) % 60) +
              "m " +
              (remaining % 60) +
              "s";
        }, 1000);
      }
      break;
    }
    case "Approval":
      body = card(
        user.status === "Pending"
          ? "<h2>Awaiting admin approval</h2><p>Your application has been received. Once approved, you can register students and schedule exams.</p>" +
              btn("Check status", "home()")
          : "<h2>Account suspended</h2><p>Contact the administrator through Help.</p>",
      );
      break;
    case "Schedules":
      body = schedules();
      break;
    case "My results":
      body = card(
        "<h2>Progress</h2>" +
          table(
            "Date|Mode|Score|Progress|Review",
            d.results
              .filter((r) => r.done)
              .map((r) => [
                date(r.done),
                r.mode,
                r.score + " / " + r.max,
                '<div class=progress><div style="width:' +
                  (100 * r.score) / r.max +
                  '%"></div></div>',
                btn("Review", 'api("result",{id:' + r.id + "}).then(result)"),
              ]),
          ),
      );
      break;
    case "Students":
    case "Live monitor": {
      let people = admin
        ? d.users.filter((x) => x.role === "student")
        : d.students;
      body = card(
        between(
          "<h2>" +
            tab +
            " · " +
            people.length +
            "</h2>" +
            row(
              owner
                ? primary("Add student", "upload(false)") +
                    btn("Excel import", "upload(true)") +
                    btn("Download register PDF", 'api("roster")') +
                    btn("Schedule exam", "batch()") +
                    btn("Print slips", "slips()")
                : "",
            ),
        ) +
          field(
            "filter",
            "Filter by name, ID or batch",
            "search",
            filter,
            'oninput="filter=this.value;students()"',
          ) +
          "<div id=students></div>",
      );
      break;
    }
    case "Results": {
      let batches = d.batches;
      body = card(
        between(
          "<h2>Batch results</h2>" +
            row(
              btn("Download Excel", 'api("excel",{batch:$("#batch").value})') +
                btn("Print / Save PDF", "printResults()"),
            ),
        ) +
          '<select id=batch onchange="showResults()"><option value="">All batches</option>' +
          batches
            .map(
              (x) =>
                "<option value=" +
                x.id +
                ">" +
                esc(x.name) +
                " · " +
                date(x.start) +
                "</option>",
            )
            .join("") +
          "</select><div id=results></div>",
      );
      break;
    }
    case "PIN wallet":
      body = card(
        "<h2>" +
          d.pins.filter((x) => !x.uid).length +
          " unused · " +
          d.pins.length +
          " purchased</h2><p>Assign or replace PINs under Students. Season ends " +
          info.config.end +
          ".</p>" +
          primary(
            "Buy PINs · " + money(info.config.price) + " each",
            'buy("PIN")',
          ) +
          table(
            "Wallet ID|Assigned to",
            d.pins.map((x) => [
              x.id,
              esc(d.students.find((s) => s.id === x.uid)?.name || "Unused"),
            ]),
          ),
      );
      break;
    case "Payments":
      body = card(
        (owner || student ? subscription() : "") +
          (!info.gateway
            ? "<p>Paystack checkout is awaiting configuration. No money will be taken.</p>"
            : "") +
          (info.test ? "<p class=pill>Sandbox · No real money</p>" : "") +
          table(
            "Order|Account|Item|Amount|Status",
            d.payments
              .slice()
              .reverse()
              .map((p) => [
                p.id,
                esc(d.users?.find((x) => x.id === p.uid)?.name || user.name),
                p.qty + " × " + p.kind,
                money(p.amount),
                p.paid
                  ? btn("Receipt", "receipt(" + p.id + ")")
                  : btn("Verify payment", "verify(" + p.id + ")"),
              ]),
          ),
      );
      break;
    case "Question bank":
      body = card(
        between(
          "<h2>" +
            d.questions.length +
            " questions</h2>" +
            row(
              admin
                ? primary("Add question", "upload(false)") +
                    btn("Excel import", "upload(true)")
                : "",
            ),
        ) +
          field(
            "search",
            "Search by subject, topic, year, status or question",
            "search",
            "",
            'oninput="questions()"',
          ) +
          "<p>Sample and original practice questions are independent exercises. A year label alone does not verify an official past question.</p><div id=questions></div>",
      );
      break;
    case "Settings":
      body = card(
        row(
          primary("Exam settings", "settings()") +
            btn("Add reviewer", "account()") +
            btn("Check Brevo", "checkMail()", "plain", "mail"),
        ),
      );
      break;
    case "Team":
      body = card(primary("Add invigilator", "account()"));
      break;
    case "Audit":
      body = card(
        table(
          "Time|Account|Action|Record|Reason",
          d.logs.map((l) => [
            date(l.time),
            esc(l.actor),
            esc(l.action),
            l.target,
            esc(l.reason),
          ]),
        ),
      );
      break;
    case "Support":
    case "Help":
      body =
        card(
          between(
            "<h2>Support tickets</h2>" + primary("New ticket", "report(0)"),
          ) +
            table(
              "From|Message|Response",
              d.tickets.map((t) => [
                esc(t.name),
                esc(t.message),
                esc(t.reply) ||
                  (admin ? btn("Reply", "reply(" + t.id + ")") : "Pending"),
              ]),
            ),
        ) +
        card(
          "<h2>Quick guides</h2>" +
            row(
              btn("Taking a mock", 'guide("exam")') +
                btn("Managing students", 'guide("centre")'),
            ) +
            "<p>After a power cut, sign in and resume on the same device. Wait for Saved before changing devices. Contact your centre for a new exam code.</p>",
        );
      break;
  }
  main.innerHTML =
    intro +
    '<div class="row tabs">' +
    tabs
      .map((x) => btn(x, 'home("' + x + '")', x === tab ? "primary" : ""))
      .join("") +
    "</div>" +
    body;
  if ($("#students")) students();
  if ($("#results")) showResults();
  if ($("#questions")) questions();
  if (tab === "Live monitor")
    $(".tabs").insertAdjacentHTML(
      "afterend",
      card(
        between("Refreshes every 10 seconds") +
          table(
            "Batch|Opens|Closes",
            d.batches.map((x) => [esc(x.name), date(x.start), date(x.end)]),
          ),
      ),
    );
}
function guide(k) {
  modal(
    "Quick guide",
    k === "exam"
      ? "Use the JAMB number and code from your email. Wait until the scheduled time, select Start exam and submit before closing."
      : "After approval, register students individually or by Excel. Open Schedules, choose the students and times, then save to email everyone automatically. Use Schedule again for another sitting.",
  );
}
function subscription() {
  let s = user.role === "student";
  return (
    between(
      "<h2>" +
        (s ? "Home practice" : "Centre subscription") +
        "</h2>" +
        (!s || !(user.until > Date.now())
          ? primary(
              s ? "Subscribe · ₦2,000" : "Pay / renew · ₦15,000",
              'buy("' + (s ? "Home" : "Centre") + '")',
            )
          : ""),
    ) +
    "<p>" +
    (s
      ? "25 sessions per 30 days · " +
        (user.until > Date.now() ? user.left : 0) +
        " remaining"
      : "Annual access requires approval") +
    " · Expiry " +
    date(user.until) +
    "</p>"
  );
}
async function action(a, b) {
  let reply;
  try {
    reply = await api(a, b);
  } catch (e) {
    if (a === "status" || a === "resendApproval") await home(tab);
    throw e;
  }
  await home(tab);
  if (reply?.emailed) toast("Brevo accepted the centre approval email.");
}
async function renewCentre(id) {
  const p = await api("renew", { id });
  modal(
    "Centre renewal",
    "<p>Share this Paystack checkout link with the centre. Access renews after payment verification.</p>" +
      field(
        "payment",
        "Renewal link",
        "text",
        p.url,
        "readonly onclick=this.select()",
      ),
  );
}
function centres(list) {
  return table(
    "Centre|Contact|Status|Actions",
    list
      .filter((x) => x.role === "centre")
      .map((x) => [
        esc(x.name + " · " + x.address + ", " + x.lga + ", " + x.state),
        esc(x.login + " · " + x.phone),
        esc(x.status),

        row(
          (x.status === "Approved"
            ? btn(
                "Resend approval email",
                'if(confirm("Send another approval email?"))busy(this,()=>action("resendApproval",{id:' +
                  x.id +
                  "}))",
              )
            : primary(
                "Approve",
                'if(confirm("Approve this centre and email its contact?"))busy(this,()=>action("status",{id:' +
                  x.id +
                  ',value:"Approved"}))',
              )) +
            (x.status === "Suspended"
              ? ""
              : btn(
                  "Suspend",
                  'if(confirm("Suspend this centre?"))busy(this,()=>action("status",{id:' +
                    x.id +
                    ',value:"Suspended"}))',
                )),
        ),
      ]),
  );
}
function students() {
  let a = d.students || d.users.filter((x) => x.role === "student");
  $("#students").innerHTML = table(
    "Student|ID|Batch|Status|Actions",
    a
      .filter((x) =>
        [x.name, x.login, x.batch]
          .join(" ")
          .toLowerCase()
          .includes(filter.toLowerCase()),
      )
      .map((x) => {
        let r = d.results?.find(
          (r) =>
            r.uid === x.id &&
            r.batchId ===
              (d.batches || [])
                .filter(
                  (b) => b.studentIds?.includes(x.id) && b.start <= Date.now(),
                )
                .sort((a, b) => a.start - b.start)
                .at(-1)?.id,
        );
        return [
          esc(x.name),
          esc(x.login),
          esc(x.batch),
          x.blocked
            ? "Locked"
            : r?.done
              ? "Submitted"
              : r?.start
                ? Date.now() - r.seen > 30000
                  ? "Disconnected"
                  : "Writing"
                : "Not started",
          d.students
            ? row(
                btn("Slip", "slips(" + x.id + ")") +
                  (user.role === "centre"
                    ? btn("Schedule", "batch([" + x.id + "])") +
                      btn("Edit", "control(" + x.id + ',"Edit")')
                    : "") +
                  btn("Controls", "controls(" + x.id + ")"),
              )
            : x.cid
              ? "Centre #" + x.cid
              : "Prior booking",
        ];
      }),
  );
}
function controls(id) {
  let x = d.students.find((x) => x.id === id);
  modal(
    esc(x.name),
    row(
      ["Time", "Reset", x.blocked ? "Unlock" : "Lock"]
        .map((v) =>
          btn(
            v === "Time" ? "Add time" : v === "Reset" ? "Reset login" : v,
            "control(" + id + ',"' + v + '")',
          ),
        )
        .join(""),
    ),
  );
}
async function control(id, op) {
  let x = d.students.find((x) => x.id === id),
    run = (b) => action("control", { id, op, ...b });
  if (op === "Edit")
    return form(
      "Edit registration",
      field("login", "Registration number", "text", x.login) +
        field("batch", "Batch", "text", x.batch) +
        field("email", "Student email", "email", x.email || ""),
      run,
    );
  if (op === "Time")
    return form(
      "Add time",
      field("minutes", "Minutes", "number") + field("reason", "Written reason"),
      run,
    );
  await run({});
}
function slip(x, r) {
  return (
    '<article class="card slip"><h2>Exam Pilot · ' +
    esc(user.name) +
    "</h2><h3>" +
    esc(x.name) +
    " · " +
    esc(x.login) +
    "</h3>Batch " +
    esc(r ? d.batches.find((b) => b.id === r.batchId).name : x.batch) +
    "<p>" +
    x.subjects.map(esc).join(" · ") +
    "</p>" +
    (r
      ? "<h2>" +
        r.score +
        " / " +
        r.max +
        "</h2>" +
        Object.entries(r.parts)
          .map(([s, p]) => esc(s) + " " + p.right + "/" + p.total)
          .join(" · ") +
        "<p>" +
        date(r.done) +
        "</p>"
      : "") +
    "</article>"
  );
}
async function slips(id) {
  let html = "";
  for (let x of d.students.filter((x) => !id || x.id === id))
    html +=
      (x.hasPhoto
        ? '<img width=90 src="' +
          (await api("photo", { id: x.id })).photo +
          '">'
        : "") + slip(x);
  modal("Student slips", btn("Print / Save PDF", "print()") + html);
}
function matching() {
  return d.results.filter(
    (r) => r.done && (!$("#batch").value || r.batchId === +$("#batch").value),
  );
}
function showResults() {
  $("#results").innerHTML = table(
    "Student|Score|Date|Slip",
    matching().map((r) => [
      esc(d.students.find((x) => x.id === r.uid).name),
      r.score + "/" + r.max,
      date(r.done),
      btn("Print PDF", "printResults(" + r.id + ")"),
    ]),
  );
}
function printResults(id) {
  modal(
    "Results",
    btn("Print / Save PDF", "print()") +
      matching()
        .filter((r) => !id || r.id === id)
        .map((r) =>
          slip(
            d.students.find((x) => x.id === r.uid),
            r,
          ),
        )
        .join(""),
  );
}
function batch(ids = []) {
  const available = d.students.filter((x) => !x.blocked && x.email);
  if (!available.length)
    return toast("Register a student with an email address first.");
  form(
    "Schedule an exam",
    field("name", "Exam name", "text", "", "required maxlength=90") +
      field("start", "Start · West Africa Time", "datetime-local") +
      field("end", "Close · West Africa Time", "datetime-local") +
      "<p>Allow " +
      info.config.minutes +
      " minutes for a full paper. All papers submit at closing time.</p>" +
      field(
        "search",
        "Filter by name, JAMB number or group",
        "search",
        "",
        "oninput='filterRoster(this.value)'",
      ) +
      between(
        "<strong>Students</strong>" +
          btn("Select visible", "checkRoster(true)") +
          btn("Clear", "checkRoster(false)"),
      ) +
      "<div class=picklist>" +
      available
        .map(
          (x) =>
            '<label><input type=checkbox name=member value="' +
            x.id +
            '" ' +
            (ids.includes(x.id) ? "checked" : "") +
            ">" +
            esc(x.name + " · " + x.login + " · " + x.batch) +
            "</label>",
        )
        .join("") +
      "</div>",
    async (b) => {
      const studentIds = new FormData($("dialog form"))
        .getAll("member")
        .map(Number);
      const start = Date.parse(b.start + "+01:00"),
        end = Date.parse(b.end + "+01:00");
      if (
        end > start &&
        end - start < info.config.minutes * 60000 &&
        !confirm("This window shortens the exam. Continue?")
      )
        return;
      const session = await api("batch", {
        name: b.name,
        start,
        end,
        studentIds,
      });
      await home("Schedules");
      const count = d.invites.filter(
        (i) => i.batchId === session.id && i.sent,
      ).length;
      modal(
        "Schedule saved",
        "<p>Brevo accepted " +
          count +
          " of " +
          studentIds.length +
          " student emails.</p>" +
          (count < studentIds.length
            ? "<p>Use Retry unsent on this schedule to send the remaining emails.</p>"
            : "") +
          primary("Done", "dlg.close()"),
      );
    },
    "Save and email students",
  );
}
function filterRoster(value) {
  document
    .querySelectorAll(".picklist label")
    .forEach(
      (el) =>
        (el.style.display = el.textContent
          .toLowerCase()
          .includes(value.toLowerCase())
          ? "flex"
          : "none"),
    );
}
function checkRoster(on) {
  document.querySelectorAll(".picklist input").forEach((el) => {
    if (!on || el.parentNode.style.display !== "none") el.checked = on;
  });
}
function schedules() {
  const sessions = d.batches
    .filter((b) => b.studentIds)
    .sort((a, b) => b.id - a.id);
  return (
    card(
      between("<h2>Exam schedules</h2>" + primary("Schedule exam", "batch()")) +
        "<p>Saving a schedule immediately emails each selected student their exam time and private PIN. All times are in Nigeria (WAT).</p>",
    ) +
    sessions
      .map((b) => {
        const sent = new Set(
          d.invites
            .filter((i) => i.batchId === b.id && i.sent)
            .map((i) => i.uid),
        );
        const closed = b.end <= Date.now();
        const people = d.students.filter((x) => b.studentIds.includes(x.id));
        return card(
          between(
            "<h2>" +
              esc(b.name) +
              "</h2>" +
              row(
                btn(
                  "Schedule again",
                  "batch([" + b.studentIds.join(",") + "])",
                ) +
                  (!closed && sent.size < people.length
                    ? primary("Retry unsent", "sendCodes(" + b.id + ")")
                    : ""),
              ),
          ) +
            "<p>" +
            date(b.start) +
            " — " +
            date(b.end) +
            "</p><details><summary>" +
            sent.size +
            " of " +
            people.length +
            " emails accepted by Brevo · View students</summary>" +
            table(
              "Student|JAMB number|Email|Delivery|Action",
              people.map((x) => [
                esc(x.name),
                esc(x.login),
                esc(x.email),
                sent.has(x.id) ? "Accepted" : "Unsent",
                closed
                  ? "Closed"
                  : btn(
                      sent.has(x.id) ? "Send new code" : "Send code",
                      "sendCodes(" + b.id + "," + x.id + ")",
                    ),
              ]),
            ) +
            "</details>",
        );
      })
      .join("")
  );
}
let sending = false;
async function sendCodes(batchId, id) {
  if (sending) return;
  const b = d.batches.find((x) => x.id === batchId);
  const ids = id
    ? [id]
    : b.studentIds.filter(
        (uid) =>
          !d.invites.some(
            (i) => i.uid === uid && i.batchId === batchId && i.sent,
          ),
      );
  if (
    !confirm(
      "Email " +
        ids.length +
        " student(s) for " +
        b.name +
        " at " +
        date(b.start) +
        "? A new code replaces any previous code for this exam.",
    )
  )
    return;
  sending = true;
  let failed = 0;
  try {
    modal(
      "Sending exam codes",
      "<p>Keep this page open until sending finishes.</p><progress max=" +
        ids.length +
        " value=0></progress><p id=count></p>",
    );
    for (const uid of ids) {
      try {
        await api("emailPin", { batchId, id: uid });
      } catch {
        failed++;
      }
      if ($("progress"))
        $("#count").textContent =
          ++$("progress").value + " of " + ids.length + " processed";
    }
    await home("Schedules");
    modal(
      "Email summary",
      "<p>" +
        (ids.length - failed) +
        " accepted by Brevo. " +
        failed +
        " unconfirmed.</p>" +
        (failed
          ? "<p>Check registration details and retry unconfirmed messages.</p>"
          : ""),
    );
  } finally {
    sending = false;
  }
}
function questions() {
  let q = $("[name=search]").value.toLowerCase(),
    arr = d.questions
      .slice()
      .reverse()
      .filter((x) =>
        [x.s, x.q, x.topic, x.year, x.status]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
  $("#questions").innerHTML =
    table(
      "Subject|Question|Source / year|Status|Review",
      arr
        .slice(0, limit)
        .map((x) => [
          esc(x.s),
          esc(x.q),
          esc(x.year || "Unspecified"),
          esc(x.status),
          btn("View", "review(" + x.id + ")"),
        ]),
    ) + (arr.length > limit ? btn("More", "limit+=30;questions()") : "");
}
async function review(id) {
  let q = d.questions.find((x) => x.id === id);
  if (q.hasPhoto && !q.photo) q.photo = (await api("diagram", { id })).photo;
  modal(
    esc(q.s),
    esc([q.topic, q.year, q.level].join(" · ")) +
      "<p>" +
      esc(q.passage) +
      "</p><h3>" +
      esc(q.q) +
      "</h3>" +
      (q.photo ? '<img class=photo src="' + q.photo + '">' : "") +
      q.a.map(esc).join(" / ") +
      "<p>Correct · " +
      esc(q.a[0]) +
      "</p>" +
      esc(q.why) +
      (q.author === user.id
        ? " · Awaiting another reviewer"
        : row(
            ["Published", "Rejected"]
              .map((v) =>
                btn(
                  v === "Published" ? "Publish" : "Reject",
                  'action("publish",{id:' + id + ',value:"' + v + '"})',
                ),
              )
              .join(""),
          )),
  );
}
const read = (f) =>
  f?.size
    ? new Promise((resolve, reject) => {
        let reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(f);
      })
    : null;
function upload(bulk) {
  let q = user.role === "admin",
    cols = q ? info.qcols : info.columns;
  form(
    bulk ? "Import up to 100 rows" : q ? "New question" : "Register student",
    (bulk
      ? btn("Download Excel template", 'api("template")', "soft") +
        field(
          "file",
          "Completed workbook",
          "file",
          "",
          'accept=".xlsx" required',
        ) +
        field("zip", "Optional image ZIP", "file", "", 'accept=".zip"')
      : cols
          .slice(0, q ? -1 : 9)
          .map((l, i) =>
            q && i === 0
              ? select(i, l, info.subjects)
              : !q && i >= 6
                ? select(i, l, info.subjects.slice(1), info.subjects[i - 5])
                : field(
                    i,
                    l,
                    "text",
                    "",
                    (q ? [3, 10] : [3, 5]).includes(i) ? "" : "required",
                  ),
          )
          .join("") +
        (q ? "" : field("10", "Student email", "email")) +
        field(
          "image",
          q ? "Diagram (optional)" : "Photo (optional)",
          "file",
          "",
          'accept="image/*"',
        )) +
      (q
        ? ""
        : "<p>Use of English is included automatically.</p>" +
          field("batch", "Batch", "text", "A") +
          "<label><input type=checkbox name=consent required> I have consent for registration and exam records, including parental consent for students under 18.</label>"),
    async (b) => {
      let r = await api("preview", {
        row: cols.map((_, i) => b[i] || ""),
        batch: b.batch,
        consent: b.consent,
        file: await read(b.file),
        zip: await read(b.zip),
        image: await read(b.image),
      });
      modal(
        "Review import",
        r.errors.length
          ? "<p>Nothing saved. Correct these rows and retry.</p>" +
              r.errors.map(esc).join("<br>")
          : r.items.map(esc).join("<br>") +
              primary(
                "Confirm " + r.items.length + " records",
                'action("confirm",{key:"' + r.key + '"})',
              ),
      );
    },
    "Validate and preview",
  );
}
function account() {
  form(
    "New team member",
    field("name", "Name") +
      field("login", "Email", "email") +
      field("pw", "Password · 10+ characters", "password"),
    (b) =>
      action("account", {
        ...b,
        role: user.role === "admin" ? "reviewer" : "invigilator",
      }),
  );
}
function settings() {
  form(
    "Settings",
    Object.entries(info.config)
      .filter(([k]) => !["id", "test", "price", "end"].includes(k))
      .map(([k, v]) =>
        field(
          k,
          {
            end: "UTME end date",
            price: "PIN price (₦)",
            other: "Questions per elective",
            english: "English questions",
            minutes: "Mock minutes",
          }[k],
          k === "end" ? "date" : "number",
          v,
        ),
      )
      .join(""),
    async (b) => {
      info.config = await api("config", { ...info.config, ...b });
      home(tab);
    },
  );
}
function report(id) {
  let q = id ?? R?.paper[index].id;
  form(
    q ? "Report question #" + q : "New ticket",
    field("message", "Describe the problem"),
    async (b) => {
      await api("ticket", {
        message: (q ? "Question #" + q + " · " : "") + b.message,
      });
      dlg.close();
      toast("Ticket created");
      if (tab === "Help" && !R) home(tab);
    },
  );
}
function reply(id) {
  form("Reply", field("reply", "Response"), (b) =>
    action("reply", { ...b, id }),
  );
}
function buy(kind) {
  if (!info.gateway)
    return modal(
      "Payment setup pending",
      "Paystack checkout is not yet available. No payment has been taken.",
    );
  form(
    kind + " purchase",
    (kind === "PIN"
      ? field(
          "qty",
          "Number of PINs · " + money(info.config.price) + " each",
          "number",
          1,
          "min=1 max=1000 required",
        )
      : kind === "Home"
        ? field("email", "Receipt email", "email")
        : "") +
      "<p>" +
      (info.test
        ? "Test mode · No money will be charged."
        : "Pay securely through Paystack.") +
      "</p>",
    async (b) => {
      let p = await api("buy", { ...b, kind });
      if (p.url) location.href = p.url;
      else
        modal(
          "Test checkout",
          money(p.amount) +
            primary("Simulate successful payment", "verify(" + p.id + ")"),
        );
    },
    "Checkout",
  );
}
async function verify(id) {
  await api("verify", { id });
  await home("Payments");
  receipt(id);
}
function receipt(id) {
  let p = d.payments.find((x) => x.id === id);
  modal(
    "Exam Pilot receipt #" + id,
    (info.test ? "TEST PAYMENT" : "Paid") +
      "<h2>" +
      money(p.amount) +
      "</h2>" +
      p.qty +
      " × " +
      p.kind +
      " · " +
      date(p.paid) +
      "<p>" +
      p.ref +
      "</p>" +
      btn("Print receipt", "print()"),
  );
}
async function openExam(b) {
  let r = await api("open", b);
  await Promise.all(
    r.paper
      .filter((q) => q.photo)
      .map((q) => {
        let i = new Image();
        i.src = q.photo;
        return i.decode();
      }),
  );
  let t = await api("begin", { id: r.id });
  if (t.done) return result(t);
  start({ ...r, ...t });
  offset = t.server - Date.now();
}
async function systemCheck() {
  let t = Date.now();
  await api("info");
  localStorage.setItem("check", "ok");
  modal(
    "System check",
    "Connection · " +
      (Date.now() - t) +
      " ms<br>Local storage · " +
      (localStorage.getItem("check") === "ok" ? "Ready" : "Failed") +
      "<br>Screen · " +
      innerWidth +
      " × " +
      innerHeight +
      "<p>Check power and keyboard before starting.</p>" +
      field("keys", "Test typing"),
  );
}
init();
