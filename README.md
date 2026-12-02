<<<<<<< HEAD
# RAVON OS

Mijozlar, xodimlar, turpaketlar, aviachiptalar va takliflar uchun [savdo versiyasini o‘rnatish va tekshirish](docs/SAVDO.md).

Safar kartalari, Umra guruhlari, kun tartibi, kalendar va oldindan eslatish uchun [yangilash va Telegram worker yo‘riqnomasi](docs/YANGILASH.md) bilan boshlang.

RAVON TRAVEL uchun birinchi CRM kesimi. Web ilova Next.js, TypeScript, Tailwind CSS va Supabase JS asosida qurilgan. Kirgan xodim ruxsatiga mos Dashboard’ni ko‘radi. Mijoz yaratilganda joriy foydalanuvchi mas’ul bo‘ladi. Telefon bo‘yicha aniq qidiruv boshidagi + belgisi bilan ishlaydi. Dashboard oxirgi 20 mijoz, muddati eng yaqin 10 ochiq vazifa va umumiy hisoblarni ko‘rsatadi.

## Birinchi ishga tushirish

1. [Supabase Dashboard](https://supabase.com/dashboard) orqali akkaunt va yangi loyiha yarating. Loyiha nomi sifatida `ravon-os`ni kiriting, parol menejerida baza parolini saqlang va loyiha ishga tushishini kuting.
2. SQL Editor’da [birinchi migratsiya](supabase/migrations/202611300001_crm.sql) faylining to‘liq matnini yangi, bo‘sh bazada bir marta bajaring.
3. Authentication bo‘limida ommaviy yangi ro‘yxatdan o‘tishni o‘chiring. Users → Add user → Create new user orqali o‘zingizning emailingiz va kuchli parolingiz bilan tasdiqlangan hisob yarating. Shu hisobning User UID qiymatini nusxalang.
4. Quyidagi SQL’da namunaviy matnni o‘sha UUID bilan almashtirib, SQL Editor’da bajaring. Bu birinchi administratorni tayinlaydi.

```sql
insert into public.members (business_id, user_id, role, can_create)
select id, 'ADMIN_USER_UID'::uuid, 'admin', true
from public.businesses where code = 'ravon-travel';
```

5. Project Connect yoki Settings → API Keys’dan Project URL va publishable key qiymatlarini oling. Node.js 22 yoki yangiroq versiya o‘rnatilgan kompyuterda loyiha papkasidan ishga tushiring.

```bash
cp .env.example .env.local
```

`.env.local` faylida `NEXT_PUBLIC_SUPABASE_URL` va `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` qiymatlarini to‘ldiring. Bu ikkisi brauzer uchun ochiq qiymatlar. Baza paroli, service role va Telegram tokeni server sirlaridir.

```bash
npm ci
npm run dev
```

6. Brauzerda [lokal ilovani](http://localhost:3000) oching. Administrator sifatida kiring. Bitta sinov mijozini yarating, bo‘shliqli telefon orqali qidiring va sahifani yangilang. Mijoz saqlanishi va hisobi bittaga oshishi kerak. Ikkinchi marta ayni raqam bilan yaratish dublikat xabarini chiqaradi. Chiqish tugmasi login formasiga qaytaradi.

Xodimlar uchun shu bosqichda alohida Auth user yaratiladi va yuqoridagi tayinlash SQL’ida rol `employee` qilinadi. `can_create` yangi mijoz qo‘shish huquqini beradi. Taklif havolasi va ruxsatlar interfeysi keyingi sprintga rejalashtirilgan.

## GitHub va Vercel

GitHub CLI o‘z hisobingizga ulangan kompyuterda quyidagi buyruqlarni loyiha ildizida bajaring. Arxivdan boshlaganda avval `git init -b main` bajaring. Commit mavjud bo‘lsa, add va commit qadamlarini o‘tkazib yuboring.

```bash
gh auth login
git add .
git commit -m "RAVON TRAVEL CRM poydevori"
gh repo create ravon-os --private --source=. --remote=origin --push
```

Vercel’da yangi GitHub reposini import qiling, Next.js presetini tanlang, ikki ochiq muhit qiymatini kiriting va deploy qiling. Supabase Auth sozlamalarida Site URL sifatida HTTPS domenni kiriting. Mahalliy sifat tekshiruvi uchun `npm run build` va `npm run typecheck` mavjud.

## Loyiha tarkibi

- `app/` — login, Dashboard, mijoz yaratish va qidirish.
- `lib/` — brauzer uchun Supabase klienti.
- `supabase/migrations/` — jadvallar, cheklovlar va qator darajasidagi ruxsatlar.
- [Texnik topshiriq, ekranlar xaritasi va sprint rejasi](docs/SRS.md) — joriy kesim va keyingi ishlarning qabul mezonlari.
=======
# ravon-os
>>>>>>> 196f9c90261e69c2dda0e5d307a440cc57e12e0f
