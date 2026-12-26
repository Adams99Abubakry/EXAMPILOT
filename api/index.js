const makeApp = require("../server");
const { get, put, head, list, BlobNotFoundError } = require("@vercel/blob");
const { gzipSync, gunzipSync } = require("node:zlib");
const { createHash } = require("node:crypto");
const root = "exams-v3/";
async function read(key) {
  let meta;
  try {
    meta = await head(root + key);
  } catch (e) {
    if (e instanceof BlobNotFoundError) return {};
    throw e;
  }
  let blob = await get(root + key, { access: "private", useCache: false });
  if (!blob) throw Error("Missing record");
  return {
    etag: meta.etag,
    value: JSON.parse(
      gunzipSync(Buffer.from(await new Response(blob.stream).arrayBuffer())),
    ),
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
    const uid = Number(req.headers.cookie?.match(/(?:^|; )ep=(\d+)\./)?.[1]);
    const acc = snapshot.rows.find((x) => x.id === uid && x.k === "user");
    let account = acc && JSON.parse(acc.v);
    // Student attempts live in their own versioned blobs. Load only centre
    // attempts for staff, using temporary row IDs to avoid overlap.
    const staff = account && ["centre", "invigilator"].includes(account.role);
    const session = req.headers.cookie?.match(
      /(?:^|; )ep=\d+\.([a-f0-9]+)/,
    )?.[1];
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
      for (let n = 0; n < students.length; n += 20)
        await Promise.all(students.slice(n, n + 20).map(loadStudent));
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
    store = makeApp(snapshot, true);
    const { app, db, pending } = store;
    // Separate, short-lived setup lists avoid concurrent writes to the school registry.
    app.locals.stationQueue = {
      async add(key, code) {
        const path = "station-requests/" + key + "/" + code;
        if (!(await read(path)).value) await write(path, { requested: true });
      },
      async codes(key) {
        const prefix = root + "station-requests/" + key + "/";
        const result = await list({ prefix, limit: 1000 });
        return result.blobs
          .map((b) => b.pathname.slice(prefix.length))
          .filter((s) => /^[A-F0-9]{12}$/.test(s));
      },
    };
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
                    rows: db.prepare("select * from data where id>0").all(),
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
