"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  Plane,
  Hotel,
  Plus,
  Search,
  CalendarDays,
  UsersRound,
  Ticket,
} from "lucide-react";
import { db } from "../lib/supabase";
import {
  Field,
  Modal,
  message,
  money,
  type Person,
  type Access,
} from "./sales-ui";
import { pages } from "../lib/pages";
type Product = {
  id: string;
  kind: "flight" | "package";
  name: string;
  destination: string;
  starts: string;
  price: number;
  currency: string;
  seats: number;
  hotel: string;
  days: number | null;
  origin: string;
  airline: string;
};
type Offer = {
  id: string;
  product_id: string;
  customer_id: string;
  people: number;
  status: string;
  created_at: string;
};
const statuses: Record<string, string> = {
  offered: "Taklif berildi",
  followup: "Muzokarada",
  won: "Qabul qilindi",
  lost: "Rad etildi",
};
export function Catalog({
  view,
  access,
  people,
}: {
  view: string;
  access: Access;
  people: Person[];
}) {
  const flight = view === "Aviachiptalar",
    tracking = view === "Takliflar";
  const [products, setProducts] = useState<Product[]>([]),
    [offers, setOffers] = useState<Offer[]>([]);
  const [query, setQuery] = useState(""),
    [match, setMatch] = useState(""),
    [filter, setFilter] = useState(""),
    [version, setVersion] = useState(0);
  const [mode, setMode] = useState(""),
    [chosen, setChosen] = useState<Product | null>(null),
    [person, setPerson] = useState(""),
    [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([
      pages<Product>((a, b) =>
        db!
          .from("products")
          .select("*")
          .eq("business_id", access.business_id)
          .order("starts")
          .order("id")
          .range(a, b),
      ),
      pages<Offer>((a, b) =>
        db!
          .from("offers")
          .select("*,customers!inner(business_id)")
          .eq("customers.business_id", access.business_id)
          .order("created_at", { ascending: false })
          .order("id")
          .range(a, b),
      ),
    ])
      .then(([p, o]) => {
        if (live) {
          setProducts(p);
          setOffers(o);
          setLoaded(true);
        }
      })
      .catch((err) => {
        if (live) setError(message(err));
      });
    return () => {
      live = false;
    };
  }, [access.business_id, version]);
  const target = people.find((p) => p.id === match);
  const entries = products.filter(
    (p) =>
      p.kind === (flight ? "flight" : "package") &&
      [p.name, p.destination, p.origin, p.hotel, p.airline]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!target ||
        (p.seats >= target.travelers &&
          (!target.desired_date || p.starts.slice(0, 10) === target.desired_date.slice(0, 10)) &&
          (target.budget == null ||
            (target.currency === p.currency &&
              p.price * target.travelers <= target.budget)))),
  );
  const tracked = offers.filter(
    (o) =>
      (!filter || o.status === filter) && (!match || o.customer_id === match),
  );
  function open(p: Product | null) {
    setError("");
    setNotice("");
    setChosen(p);
    setMode(p ? "offer" : "new");
    setPerson(match || people[0]?.id || "");
    setQty(target?.travelers || 1);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget),
      v = (k: string) => String(f.get(k) || "").trim();
    try {
      if (mode === "offer" && chosen)
        await db!
          .from("offers")
          .insert({ customer_id: person, product_id: chosen.id, people: qty })
          .throwOnError();
      else
        await db!
          .from("products")
          .insert({
            business_id: access.business_id,
            kind: flight ? "flight" : "package",
            name: v("name"),
            destination: v("destination"),
            starts: v("starts"),
            price: v("price"),
            currency: v("currency"),
            seats: Number(v("seats")),
            hotel: v("hotel"),
            days: flight ? null : Number(v("days")),
            origin: v("origin"),
            airline: v("airline"),
          })
          .throwOnError();
      setNotice(
        mode === "offer"
          ? "Taklif mijozga biriktirildi. Holatini Takliflar bo‘limida kuzating."
          : "Katalogga qo‘shildi.",
      );
      setMode("");
      setVersion((n) => n + 1);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  async function track(o: Offer, status: string) {
    setBusy(true);
    setError("");
    try {
      await db!
        .from("offers")
        .update({ status })
        .eq("id", o.id)
        .eq("status", o.status)
        .select("id")
        .single()
        .throwOnError();
      setNotice("Taklif holati yangilandi.");
    } catch (err) {
      setError(message(err));
    } finally {
      setVersion((n) => n + 1);
      setBusy(false);
    }
  }
  return (
    <section className="sales-area">
      <div className="commandbar">
        {tracking ? (
          <label>
            Taklif holati
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Barcha holatlar</option>
              {Object.entries(statuses).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="find">
            <Search size={17} />
            <input
              aria-label="Katalogdan qidirish"
              placeholder="Yo‘nalish yoki nom bo‘yicha qidiring"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <label>
          {tracking ? "Mijoz" : "Mijozga mos variantlar"}
          <select value={match} onChange={(e) => setMatch(e.target.value)}>
            <option value="">Barchasi</option>
            {people.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {!tracking && (access.role === "admin" || access.can_catalog) && (
          <button onClick={() => open(null)}>
            <Plus size={16} />
            {flight ? "Aviachipta qo‘shish" : "Turpaket qo‘shish"}
          </button>
        )}
      </div>
      {target && !tracking && (
        <p>
          {target.name} · {target.travelers} kishi
          {target.desired_date ? " · " + target.desired_date : ""}
          {target.budget != null
            ? " · " + money(target.budget, target.currency) + " gacha"
            : ""}
        </p>
      )}
      {error && !mode && (
        <p role="alert">
          {error}{" "}
          <button className="quiet" onClick={() => setVersion((n) => n + 1)}>
            Yangilash
          </button>
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <div className="catalog-grid">
        {tracking
          ? tracked.map((o) => {
              const p = products.find((x) => x.id === o.product_id);
              return (
                <article key={o.id}>
                  <span className="pill">{statuses[o.status]}</span>
                  <h2>{people.find((c) => c.id === o.customer_id)?.name}</h2>
                  <p>
                    {p?.name} · {p?.destination}
                  </p>
                  <p>
                    {o.people} kishi ·{" "}
                    {p && money(o.people * p.price, p.currency)}
                  </p>
                  <small>
                    Taklif sanasi ·{" "}
                    {new Date(o.created_at).toLocaleDateString("uz-UZ", {
                      timeZone: "Asia/Tashkent",
                    })}
                  </small>
                  <label>
                    Holat
                    <select
                      value={o.status}
                      disabled={busy}
                      onChange={(e) => track(o, e.target.value)}
                    >
                      {Object.entries(statuses).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                </article>
              );
            })
          : entries.map((p) => (
              <article className={flight ? "fare" : "package"} key={p.id}>
                <div className="cardtop">
                  <span className="iconbox">
                    {flight ? <Plane /> : <Hotel />}
                  </span>
                  <time dateTime={p.starts.slice(0, 10)}>{p.starts.slice(0, 10).split("-").reverse().join(".")}</time>
                </div>
                <h2>{p.name}</h2>
                <p>
                  {p.origin ? p.origin + " → " : ""}
                  {p.destination}
                </p>
                <div className="facts">
                  <span>
                    {flight ? <Ticket /> : <Hotel />}
                    {flight ? p.airline : p.hotel}
                  </span>
                  {p.days && (
                    <span>
                      <CalendarDays />
                      {p.days} kun
                    </span>
                  )}
                  <span>
                    <UsersRound />
                    {p.seats} kishi
                  </span>
                </div>
                <div className="price">
                  <b>{money(p.price, p.currency)}</b> / kishi
                </div>
                <button disabled={!people.length} onClick={() => open(p)}>
                  Taklif yaratish
                </button>
              </article>
            ))}
      </div>
      {loaded && !(tracking ? tracked : entries).length && (
        <div className="panel empty">
          <Ticket />
          <h2>{tracking ? "Taklif topilmadi" : "Variant topilmadi"}</h2>
          <p>
            {tracking
              ? "Katalogdagi variantni mijozga biriktiring."
              : "Katalogni to‘ldiring yoki qidiruv shartlarini o‘zgartiring."}
          </p>
        </div>
      )}
      {mode && (
        <Modal
          title={
            mode === "offer"
              ? "Mijozga taklif"
              : flight
                ? "Yangi aviachipta"
                : "Yangi turpaket"
          }
          close={() => {
            if (!busy) setMode("");
          }}
        >
          <form onSubmit={save}>
            {mode === "offer" && chosen ? (
              <>
                <h3>{chosen.name}</h3>
                <label>
                  Mijoz
                  <select
                    value={person}
                    onChange={(e) => {
                      setPerson(e.target.value);
                      setQty(
                        people.find((p) => p.id === e.target.value)
                          ?.travelers || 1,
                      );
                    }}
                  >
                    {people.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Kishilar soni
                  <input
                    required
                    type="number"
                    min={1}
                    max={chosen.seats}
                    value={qty || ""}
                    onChange={(e) => setQty(Number(e.target.value))}
                  />
                </label>
                <p>
                  Jami · <b>{money(chosen.price * qty, chosen.currency)}</b>
                </p>
              </>
            ) : (
              <>
                <Field
                  name="name"
                  label={flight ? "Reys nomi yoki raqami" : "Paket nomi"}
                  required
                />
                <div className="fieldgrid">
                  {flight && <Field name="origin" label="Qayerdan" required />}
                  <Field name="destination" label="Manzil" required />
                  <Field
                    name="starts"
                    label={flight ? "Uchish sanasi" : "Boshlanish sanasi"}
                    type="date"
                    required
                  />
                  {flight ? (
                    <Field name="airline" label="Aviakompaniya" required />
                  ) : (
                    <>
                      <Field name="hotel" label="Mehmonxona" required />
                      <Field
                        name="days"
                        label="Kunlar soni"
                        type="number"
                        min={1}
                        required
                      />
                    </>
                  )}
                  <Field
                    name="seats"
                    label="Necha kishilik"
                    type="number"
                    min={1}
                    required
                  />
                  <Field
                    name="price"
                    label="Bir kishilik narx"
                    type="number"
                    min={0.01}
                    step=".01"
                    required
                  />
                  <label>
                    Valyuta
                    <select name="currency">
                      <option>USD</option>
                      <option>UZS</option>
                    </select>
                  </label>
                </div>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy}>{busy ? "Saqlanmoqda…" : "Saqlash"}</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
