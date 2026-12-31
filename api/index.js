const makeApp = require("../server");
const { get, put, head, BlobNotFoundError } = require("@vercel/blob");
const { gzipSync, gunzipSync } = require("node:zlib");
const { createHash } = require("node:crypto");
const root = "exams-v3/";
// Keep only the current registry per warm instance. Always validate its version,
// and never hand shared mutable rows to an individual request.
let registryCache, questionCache;
async function read(key) {
  let meta;
  try {
    meta = await head(root + key);
  } catch (e) {
    if (e instanceof BlobNotFoundError) return {};
    throw e;
  }
  const load = async () => {
    const blob = await get(root + key, { access: "private", useCache: false });
    if (!blob) throw Error("Missing record");
    return JSON.parse(
      gunzipSync(Buffer.from(await new Response(blob.stream).arrayBuffer())),
    );
  };
  if (key !== "registry" || !meta.etag)
    return { etag: meta.etag, value: await load() };
  if (registryCache?.etag !== meta.etag) {
    const entry = { etag: meta.etag, loaded: load() };
    registryCache = entry;
    entry.loaded.catch(() => {
      if (registryCache === entry) registryCache = null;
    });
  }
  const data = await registryCache.loaded;
  return {
    etag: meta.etag,
    value: {
      rows: data.rows.map((row) => ({ ...row })),
      pending: structuredClone(data.pending),
    },
  };
}
function write(key, data, etag) {
  return put(root + key, gzipSync(JSON.stringify(data)), {
    access: "private",
    contentType: "application/octet-stream",
    addRandomSuffix: false,
    ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}),
  });
}

let blank;
module.exports = async (req, res) => {
  if (req.url.startsWith("/health")) return res.end("ok");
  let store;
  const end = res.end.bind(res);
  try {
    let action = req.url.split("?")[0].split("/").pop();
    let registry = await read("registry");
    if (!registry.value && !blank) {
      let fresh = makeApp(null, true);
      blank = {
        rows: fresh.db.prepare("select * from data").all(),
        pending: [],
      };
      fresh.db.close();
    }
    const snapshot = registry.value || structuredClone(blank);
    const { cookie } = makeApp.browserSession(req);
    const uid = Number(cookie?.[1]);
    const session = cookie?.[2];
    const acc = snapshot.rows.find((x) => x.id === uid && x.k === "user");
    let account = acc && JSON.parse(acc.v);
    // Student attempts live in their own versioned blobs. Load only centre
    // attempts for staff, using temporary row IDs to avoid overlap.
    const staff = account && ["centre", "invigilator"].includes(account.role);
    let overlays = [];
    if (
      staff &&
      session &&
      account.session === createHash("sha256").update(session).digest("hex") &&
      account.expires > Date.now() &&
      ["dashboard", "control", "excel"].includes(action)
    ) {
      const cid = account.role === "centre" ? uid : account.cid;
      const students = snapshot.rows
        .filter((r) => r.k === "user")
        .map((r) => ({ ...JSON.parse(r.v), id: r.id }))
        .filter(
          (x) => x.role === "student" && x.cid === cid && (x.pin || x.invited),
        );
      let next = -1;
      const loadStudent = async (x) => {
        const key = "student-" + x.id;
        const data = await read(key);
        if (!data.value) return;
        const originals = data.value.rows;
        const papers = new Map(
          originals.filter((r) => r.k === "paper").map((r) => [r.id, r]),
        );
        for (let row of originals.filter((r) => r.k === "run")) {
          const run = JSON.parse(row.v);
          if (run.cid !== cid || run.uid !== x.id) continue;
          const id = next--,
            paperId = next--;
          const paper = papers.get(run.paperId);
          snapshot.rows.push(
            { id: paperId, k: "paper", v: paper.v },
            { id, k: "run", v: JSON.stringify({ ...run, id, paperId }) },
          );
          overlays.push({ id, key, row, run, data });
        }
      };
      let pos = 0;
      await Promise.all(
        Array.from({ length: Math.min(20, students.length) }, async () => {
          while (pos < students.length) await loadStudent(students[pos++]);
        }),
      );
    }
    if (account?.role === "student" && account.cid && session) {
      const state = (await read("session-" + uid)).value;
      if (state && state.revision === account.revision) {
        account.session = state.session;
        account.examId = state.examId;
        account.accessDigest = state.accessDigest;
        account.expires = state.expires;
        acc.v = JSON.stringify(account);
      }
    }
    const split =
      account?.role === "student" &&
      ["open", "begin", "sync", "dashboard", "result", "profile"].includes(
        action,
      );
    let personal, key;
    if (split) {
      key = "student-" + uid;
      personal = await read(key);
      if (personal.value) {
        const { issued, profile, rows } = personal.value;
        if (
          issued === account.issued &&
          personal.value.subscription === account.subscription
        )
          account.left = profile.left;
        else if (profile.name) account.name = profile.name;
        acc.v = JSON.stringify(account);
        snapshot.rows.push(...rows);
      }
    }
    // A split request only persists the current student's attempt. Keep other
    // rosters and unused question banks out of this request's SQLite database.
    const currentBank = snapshot.rows.some(
      (row) => row.k === "edition" && JSON.parse(row.v).name === "ep-utme-1",
    );
    const deferred = [];
    if (currentBank && (action === "info" || action === "login")) {
      // No questions are needed to sign in. Retain the top row so new log IDs
      // remain above the registry's current high-water mark.
      const top = snapshot.rows.reduce((m, row) => Math.max(m, row.id), 0);
      snapshot.rows = snapshot.rows.filter((row) => {
        if (row.id === top || row.k !== "q") return true;
        deferred.push(row);
        return false;
      });
    }
    if (split && account.cid && currentBank) {
      if (action === "open") {
        if (!registry.etag || questionCache?.etag !== registry.etag) {
          questionCache = {
            etag: registry.etag,
            items: snapshot.rows
              .filter((r) => r.k === "q")
              .map((r) => ({ ...JSON.parse(r.v), id: r.id }))
              .filter((q) => q.status === "Published"),
          };
        }
        snapshot.examQuestions = questionCache.items;
      }
      snapshot.rows = snapshot.rows.filter((row) => {
        switch (row.k) {
          case "edition":
            return true;
          case "user":
            return row.id === uid || row.id === account.cid;
          case "batch":
            return JSON.parse(row.v).cid === account.cid;
          case "invite":
          case "ticket":
          case "pay":
            return JSON.parse(row.v).uid === uid;
          case "settings":
          case "run":
          case "paper":
            return true;
          default:
            return false;
        }
      });
    }
    store = makeApp(snapshot, true);
    const { app, db, pending } = store;
    if (split)
      db.exec("insert or ignore into data values(100000000,'boundary','{}')");
    for (let [k, v] of pending) if (v.until < Date.now()) pending.delete(k);
    const changes = () => db.prepare("select total_changes() n").get().n;
    const before = changes();
    await new Promise((resolve, reject) => {
      res.end = function (...args) {
        (async () => {
          if (
            res.statusCode < 400 &&
            (changes() !== before || pending.size !== snapshot.pending.length)
          ) {
            if (res.locals.studentSession) {
              const next = res.locals.studentSession;
              const key = "session-" + next.id;
              const old = await read(key);
              await write(key, next, old.etag);
            } else if (split) {
              const { name, subjects, left, issued } = JSON.parse(
                db.prepare("select v from data where id=?").get(uid).v,
              );
              const rows = db
                .prepare("select * from data where k in ('run','paper')")
                .all();
              await write(
                key,
                {
                  rows,
                  profile: { name, subjects, left },
                  issued,
                  subscription: account.subscription,
                },
                personal.etag,
              );
            } else {
              if (account?.role === "student" && account.cid) {
                account = JSON.parse(
                  db.prepare("select v from data where id=?").get(uid).v,
                );
                delete account.session;
                delete account.accessDigest;
                delete account.expires;
                db.prepare("update data set v=? where id=?").run(
                  JSON.stringify(account),
                  uid,
                );
              }
              const dirty = new Map();
              for (const entry of overlays) {
                const { id, row, key, run, data } = entry;
                const updated = JSON.parse(
                  db.prepare("select v from data where id=?").get(id).v,
                );
                if (
                  updated.done !== run.done ||
                  updated.deadline !== run.deadline
                ) {
                  row.v = JSON.stringify({
                    ...updated,
                    id: run.id,
                    paperId: run.paperId,
                  });
                  dirty.set(key, data);
                }
              }
              await Promise.all(
                [...dirty].map(([key, data]) =>
                  write(key, data.value, data.etag),
                ),
              );
              if (
                action !== "dashboard" ||
                pending.size !== snapshot.pending.length
              )
                await write(
                  "registry",
                  {
                    rows: db
                      .prepare("select * from data where id>0")
                      .all()
                      .concat(deferred),
                    pending: [...pending],
                  },
                  registry.etag,
                );
            }
          }
          res.locals.confirmInvites = async (invites) => {
            for (let attempt = 0; attempt < 3; attempt++) {
              const fresh = await read("registry");
              const accepted = new Map(invites.map((i) => [i.id, i.pending]));
              for (const row of fresh.value.rows) {
                if (row.k !== "invite" || !accepted.has(row.id)) continue;
                const current = JSON.parse(row.v);
                if (current.pending !== accepted.get(row.id)) continue;
                current.digest = current.pending;
                delete current.pending;
                current.sent = Date.now();
                row.v = JSON.stringify(current);
              }
              try {
                await write("registry", fresh.value, fresh.etag);
                return;
              } catch (error) {
                if (attempt === 2) throw error;
              }
            }
          };
          if (res.locals.deliver) await res.locals.deliver();
          end(...args);
          resolve();
        })().catch(reject);
        return res;
      };
      app(req, res);
    });
  } catch (err) {
    console.error("Exam storage", err.name);
    res.statusCode = 503;
    for (let h of [
      "content-length",
      "etag",
      "content-disposition",
      "set-cookie",
    ])
      res.removeHeader(h);
    res.setHeader("Content-Type", "application/json");
    end(
      JSON.stringify({
        error: err.message.startsWith("Brevo")
          ? err.message
          : "Storage busy. Please retry.",
      }),
    );
  } finally {
    store?.db.close();
  }
};
