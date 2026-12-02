"use client";
import { useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  Phone,
  UserRound,
  MapPin,
  Pencil,
  Trash2,
} from "lucide-react";
import { db } from "../lib/supabase";
import {
  Modal,
  Field,
  message,
  money,
  stages,
  type Person,
  type Access,
} from "./sales-ui";
export function Dashboard({
  people,
  access,
  userId,
  reload,
}: {
  people: Person[];
  access: Access;
  userId: string;
  reload: () => void;
}) {
  const [query, setQuery] = useState(""),
    [mode, setMode] = useState(""),
    [selected, setSelected] = useState<Person | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [page, setPage] = useState(0);
  const can = (right: "can_create" | "can_delete" | "can_edit") =>
    access.role === "admin" || access[right];
  function open(m: string, c: Person | null = null) {
    setSelected(c);
    setError("");
    setNotice("");
    setMode(m);
  }
  const text = query.toLocaleLowerCase().trim(),
    digits = text.replace(/[\s()-]/g, "");
  const rows = people.filter(
    (c) =>
      c.name.toLocaleLowerCase().includes(text) ||
      (digits && c.phone.includes(digits)),
  );
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 20) - 1));
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "delete" && selected)
        await db!
          .from("customers")
          .delete()
          .eq("id", selected.id)
          .select("id")
          .single()
          .throwOnError();
      else {
        const f = new FormData(e.currentTarget),
          v = (k: string) => String(f.get(k) || "").trim();
        const phone = v("phone").replace(/[\s()-]/g, "");
        if (!/^\+[1-9]\d{7,14}$/.test(phone))
          throw Error("Telefonni mamlakat kodi bilan kiriting.");
        const record = {
          name: v("name"),
          phone,
          email: v("email"),
          birth_date: v("birth_date") || null,
          city: v("city"),
          address: v("address"),
          telegram: v("telegram"),
          interest: v("interest"),
          travelers: Number(v("travelers")),
          desired_date: v("desired_date") || null,
          budget: v("budget") || null,
          currency: v("currency"),
          notes: v("notes"),
        };
        if (selected)
          await db!
            .from("customers")
            .update({ ...record, stage: v("stage") })
            .eq("id", selected.id)
            .select("id")
            .single()
            .throwOnError();
        else
          await db!
            .from("customers")
            .insert({
              ...record,
              business_id: access.business_id,
              manager_id: userId,
            })
            .throwOnError();
      }
      setNotice(mode === "delete" ? "Mijoz o‘chirildi." : "Mijoz saqlandi.");
      setMode("");
      reload();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="sales-area">
      <div className="commandbar">
        <label className="find">
          <Search size={18} />
          <input
            aria-label="Mijoz qidirish"
            placeholder="Ism yoki telefon orqali qidiring"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        {can("can_create") && (
          <button onClick={() => open("form")}>
            <Plus size={16} />
            Yangi mijoz
          </button>
        )}
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="panel directory">
        <div className="heading">
          <h2>Mijozlar ro‘yxati</h2>
          <span className="pill">{rows.length} mijoz</span>
        </div>
        {rows.slice(current * 20, current * 20 + 20).map((c) => (
          <button
            className="person-row"
            key={c.id}
            onClick={() => open("profile", c)}
          >
            <span className="avatar">{c.name.slice(0, 1).toUpperCase()}</span>
            <span>
              <b>{c.name}</b>
              <small>{c.phone}</small>
            </span>
            <span className="stage">{stages[c.stage]}</span>
          </button>
        ))}
        {!rows.length && (
          <p>
            {query
              ? "Mos mijoz topilmadi."
              : "Birinchi mijoz kartasini yarating."}
          </p>
        )}
        {rows.length > 20 && (
          <div className="actions">
            <button disabled={!current} onClick={() => setPage(current - 1)}>
              Oldingi
            </button>
            <span>
              {current + 1} / {Math.ceil(rows.length / 20)}
            </span>
            <button
              disabled={(current + 1) * 20 >= rows.length}
              onClick={() => setPage(current + 1)}
            >
              Keyingi
            </button>
          </div>
        )}
      </div>
      {mode && (
        <Modal
          title={
            mode === "profile"
              ? "Mijoz profili"
              : mode === "delete"
                ? "Mijozni o‘chirish"
                : selected
                  ? "Mijozni tahrirlash"
                  : "Yangi mijoz"
          }
          close={() => {
            if (!busy) setMode("");
          }}
        >
          {mode === "profile" && selected ? (
            <>
              <div className="profile-title">
                <UserRound />
                <h3>{selected.name}</h3>
                <span className="pill">{stages[selected.stage]}</span>
              </div>
              <a href={"tel:" + selected.phone}>
                <Phone size={16} />
                {selected.phone}
              </a>
              <dl>
                {Object.entries({
                  Email: selected.email,
                  Telegram: selected.telegram,
                  "Tug‘ilgan sana": selected.birth_date,
                  Shahar: selected.city,
                  Manzil: selected.address,
                  "Yo‘nalish": selected.interest,
                  Sayohatchilar: selected.travelers,
                  "Safar sanasi": selected.desired_date,
                  "Umumiy budjet":
                    selected.budget != null
                      ? money(selected.budget, selected.currency)
                      : null,
                  Izoh: selected.notes,
                }).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v || "—"}</dd>
                  </div>
                ))}
              </dl>
              <div className="actions">
                {can("can_edit") && (
                  <button onClick={() => open("form", selected)}>
                    <Pencil size={16} />
                    Tahrirlash
                  </button>
                )}
                {can("can_delete") && (
                  <button
                    className="danger"
                    onClick={() => open("delete", selected)}
                  >
                    <Trash2 size={16} />
                    O‘chirish
                  </button>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={save}>
              {mode === "delete" ? (
                <p>
                  <b>{selected?.name}</b> va unga tegishli safarlar, vazifalar,
                  eslatmalar va takliflar o‘chiriladi. Davom etasizmi?
                </p>
              ) : (
                <>
                  <h3>
                    <UserRound size={16} />
                    Shaxsiy ma’lumotlar
                  </h3>
                  <div className="fieldgrid">
                    <Field
                      name="name"
                      label="Ism va familiya"
                      value={selected?.name}
                      required
                    />
                    <Field
                      name="phone"
                      label="Telefon (+998…)"
                      value={selected?.phone}
                      type="tel"
                      required
                    />
                    <Field
                      name="email"
                      label="Email"
                      value={selected?.email}
                      type="email"
                    />
                    <Field
                      name="telegram"
                      label="Telegram"
                      value={selected?.telegram}
                    />
                    <Field
                      name="birth_date"
                      label="Tug‘ilgan sana"
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={selected?.birth_date}
                    />
                    <Field name="city" label="Shahar" value={selected?.city} />
                  </div>
                  <Field
                    name="address"
                    label="Manzil"
                    value={selected?.address}
                  />
                  <h3>
                    <MapPin size={16} />
                    Safar istaklari
                  </h3>
                  <div className="fieldgrid">
                    <Field
                      name="interest"
                      label="Qiziqqan yo‘nalishi"
                      value={selected?.interest}
                    />
                    <Field
                      name="desired_date"
                      label="Istalgan sana"
                      type="date"
                      value={selected?.desired_date}
                    />
                    <Field
                      name="travelers"
                      label="Sayohatchilar soni"
                      type="number"
                      min={1}
                      required
                      value={selected?.travelers ?? 1}
                    />
                    <Field
                      name="budget"
                      label="Umumiy budjet"
                      type="number"
                      min={0}
                      step=".01"
                      value={selected?.budget}
                    />
                    <label>
                      Valyuta
                      <select
                        name="currency"
                        defaultValue={selected?.currency ?? "USD"}
                      >
                        <option>USD</option>
                        <option>UZS</option>
                      </select>
                    </label>
                    {selected && (
                      <label>
                        Bosqich
                        <select name="stage" defaultValue={selected.stage}>
                          {Object.entries(stages).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  <label>
                    Izoh
                    <textarea name="notes" defaultValue={selected?.notes} />
                  </label>
                </>
              )}
              {error && <p role="alert">{error}</p>}
              <div className="actions">
                <button
                  disabled={busy}
                  className={mode === "delete" ? "danger" : ""}
                >
                  {busy
                    ? "Bajarilmoqda…"
                    : mode === "delete"
                      ? "Ha, o‘chirish"
                      : "Saqlash"}
                </button>
                <button
                  type="button"
                  className="quiet"
                  disabled={busy}
                  onClick={() => setMode("")}
                >
                  Bekor qilish
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}
