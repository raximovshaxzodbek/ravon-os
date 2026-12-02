"use client";
import { useEffect, useState, type FormEvent } from "react";
import { UserPlus, ShieldCheck } from "lucide-react";
import { db } from "../lib/supabase";
import { Field, Modal, message, type Access } from "./sales-ui";
type Employee = Access & {
  user_id: string;
  display_name: string;
  login_email: string;
  active: boolean;
};
const rights = {
  can_create: "Mijoz yaratish",
  can_edit: "Mijozni tahrirlash",
  can_delete: "Mijozni o‘chirish",
  can_catalog: "Katalogni to‘ldirish",
} as const;
async function request(method: string, body?: unknown) {
  const { data } = await db!.auth.getSession();
  const res = await fetch("/api/staff", {
    method,
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + data.session?.access_token,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.message);
  return result;
}
export function Staff() {
  const [rows, setRows] = useState<Employee[]>([]),
    [edit, setEdit] = useState<Employee | null>(null),
    [open, setOpen] = useState(false);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let live = true;
    request("GET")
      .then((r) => {
        if (live) {
          setRows(r);
          setLoaded(true);
        }
      })
      .catch((e) => {
        if (live) setError(message(e));
      });
    return () => {
      live = false;
    };
  }, [revision]);
  function show(row: Employee | null) {
    setEdit(row);
    setOpen(true);
    setError("");
    setNotice("");
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await request(edit ? "PATCH" : "POST", {
        user_id: edit?.user_id,
        email: f.get("email"),
        password: f.get("password"),
        name: f.get("name"),
        active: f.has("active"),
        ...Object.fromEntries(Object.keys(rights).map((k) => [k, f.has(k)])),
      });
      setOpen(false);
      setNotice(result.message);
      setRevision((n) => n + 1);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="sales-area">
      <div className="commandbar">
        <h2>Jamoa a’zolari</h2>
        <button onClick={() => show(null)}>
          <UserPlus size={17} />
          Xodim qo‘shish
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {error && !open && <p role="alert">{error}</p>}
      <div className="catalog-grid">
        {rows.map((r) => (
          <article key={r.user_id}>
            <span className="pill">
              {r.active ? "Faol" : "Kirish yopilgan"}
            </span>
            <h2>{r.display_name || r.login_email}</h2>
            <p>{r.login_email}</p>
            <p>
              {Object.entries(rights)
                .filter(([k]) => r[k as keyof typeof rights])
                .map(([, v]) => v)
                .join(" · ") || "Mijozlarni ko‘rish va taklif berish"}
            </p>
            <button className="quiet" onClick={() => show(r)}>
              <ShieldCheck size={16} />
              Ruxsatlarni sozlash
            </button>
          </article>
        ))}
      </div>
      {loaded && !rows.length && (
        <p className="panel">Hali xodim qo‘shilmagan.</p>
      )}
      {open && (
        <Modal
          title={edit ? "Xodim ruxsatlari" : "Yangi xodim"}
          close={() => {
            if (!busy) setOpen(false);
          }}
        >
          <form onSubmit={save}>
            {edit ? (
              <>
                <h3>{edit.display_name || edit.login_email}</h3>
                <label className="tick">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={edit.active}
                  />
                  CRM’ga kirish faol
                </label>
              </>
            ) : (
              <>
                <Field label="Ism va familiya" name="name" required />
                <Field
                  label="Login (email)"
                  type="email"
                  name="email"
                  required
                />
                <label>
                  Parol (kamida 8 belgi)
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                  />
                </label>
              </>
            )}
            <h3>Ruxsatlar</h3>
            <p>
              Xodim o‘z mijozlarini ko‘radi, ularga tadbir va taklif biriktira
              oladi.
            </p>
            {Object.entries(rights).map(([k, v]) => (
              <label className="tick permission" key={k}>
                <input
                  type="checkbox"
                  name={k}
                  defaultChecked={edit ? edit[k as keyof typeof rights] : false}
                />
                {v}
              </label>
            ))}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy}>{busy ? "Saqlanmoqda…" : "Saqlash"}</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
