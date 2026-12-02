"use client";
import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { db } from "../lib/supabase";
import { Planner } from "./planner";

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!db);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!db) return;
    const {data} = db.auth.onAuthStateChange((_, next) => {
      setSession(next);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    const fields = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { error } = await db.auth.signInWithPassword({email: String(fields.get("email")).trim(), password: String(fields.get("password"))});
      if (error) setError("Kirish amalga oshmadi. Email, parol va ulanishni tekshiring.");
    } finally { setBusy(false); }
  }
  return <><header><div className="brand">RAVON <b>OS</b></div><span>RAVON TRAVEL</span>{session && <button className="quiet" onClick={async () => { const result = await db?.auth.signOut(); if(result?.error) setError("Chiqishda xatolik yuz berdi."); }}>Chiqish</button>}</header>
    {!ready ? <main>Yuklanmoqda…</main> : session ? <main>{error && <p role="alert">{error}</p>}<Planner key={session.user.id} userId={session.user.id}/></main> :
    <main className="login"><section className="login-cover"><span className="eyebrow">RAVON TRAVEL · CRM</span><h1>Safarlar va uchrashuvlar</h1><p>Qayta qo‘ng‘iroqlar, ofis uchrashuvlari va Umra guruhlari.</p></section>
    <form onSubmit={login}><h2>Tizimga kirish</h2><label>Email<input type="email" autoComplete="username" name="email" required/></label><label>Parol<input type="password" name="password" autoComplete="current-password" required/></label>
    {!db && <p role="status">Supabase ulanishi kutilmoqda. Administrator loyiha URL manzili va ochiq kalitni sozlagach, kirish ochiladi.</p>}{error && <p role="alert">{error}</p>}<button disabled={!db || busy}>{busy ? "Kirilmoqda…" : "Kirish"}</button></form></main>}</>;
}
