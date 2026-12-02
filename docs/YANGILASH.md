# RAVON OS · Safarlar va eslatmalar

## Mavjud RAVON TRAVEL loyihasini yangilash

1. Yangi arxivni kompyuterda alohida papkaga oching. Avvalgi loyihadagi .env.local faylini yangi papkadagi package.json yoniga nusxalang. Avvalgi ilova terminalida Ctrl+C bosing.
2. Avval CRM jadvallarini yaratgan Supabase loyihangizda SQL Editor → yangi so‘rov oching. [Ikkinchi migratsiya](../supabase/migrations/202611300002_travel.sql) matnini to‘liq qo‘yib bir marta Run bosing. Mavjud mijozlar va administrator saqlanadi. Ilk o‘rnatishda avval README’dagi birinchi migratsiya va administrator qadamlarini bajaring.
3. Yangi papkani VS Code’da oching. Terminalda npm ci, keyin npm run dev bajaring. Local manzilida to‘liq email bilan kiring.

## Birinchi qayta qo‘ng‘iroq

Mijozlar bo‘limida sinov mijozini qo‘shing. Kun tartibi → Vaqt belgilash orqali mijozni tanlang. Safar hali aniqlanmaganida «Umumiy aloqa» mos keladi. Amalni «Qayta qo‘ng‘iroq» qiling, Toshkent vaqti bo‘yicha ikki daqiqa keyingi vaqtni kiriting. Sinov uchun «Belgilangan vaqtda»ni tanlang. Sahifa ochiq bo‘lganda mas’ul menejer tepasida eslatma chiqadi. Vaqt kelganini tekshirish har 10 soniyada, bazadan yangilash har daqiqada amalga oshadi. Soat belgisi vaqtni ko‘chiradi, tasdiq belgisi vazifani yakunlaydi.

## Umra va boshqa yo‘nalishlar

Safarlar → Safar qo‘shish orqali mavjud mijozga Umra, xorijiy tur yoki ichki tur kiriting. Bir mijoz bir nechta safarga ega bo‘lishi mumkin. Umra kartasida guruh, rahbar, pasport va viza tayyorgarligini belgilang. Kartadagi «Vaqt belgilash» orqali aynan shu safarga ofis uchrashuvi, guruh yig‘ilishi, hujjat topshirish, uchish yoki qaytishni bog‘lang. Parvoz uchun izohga reys raqamini yozish mumkin. Barcha vaqtlar Toshkent bo‘yicha kiritiladi va ko‘rsatiladi. Kalendar yo‘nalish va kun bo‘yicha ishlarni ko‘rsatadi.

## Brauzer yopiq paytda Telegram eslatmasi

1. BotFather orqali bot yarating. Har bir menejer bot bilan shaxsiy suhbat ochib /start yuboradi. Administrator Telegram Bot API getUpdates orqali shu shaxsiy suhbatning message.chat.id qiymatini oladi va egasini tekshiradi. Tokenni faqat server muhitida saqlang.
2. Supabase SQL Editor’da quyidagi namunalardagi ikkala qiymatni haqiqiy qiymatlarga almashtirib, menejerni o‘zining shaxsiy chatiga bog‘lang. Hisob UID qiymati Authentication → Users bo‘limida ko‘rinadi.

```sql
insert into public.telegram_chats(user_id,chat_id)
values ('MENEJER_UID'::uuid, 123456789)
on conflict (user_id) do update set chat_id=excluded.chat_id;
```

3. Uzluksiz ishlaydigan Node.js 22+ serverda shu loyiha uchun npm ci bajaring. Worker jarayoni muhitiga NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY va TELEGRAM_BOT_TOKEN kiriting. Oxirgi ikki qiymatni frontendga uzatmang. Worker’ni node scripts/telegram-worker.mjs buyrug‘i bilan supervisor ostida ishga tushiring. Worker har 15 soniyada navbatni tekshiradi. Vercel web ilovasi mustaqil ishlaydi.
4. Ikki daqiqalik sinovni qaytaring, brauzerni yoping va botdan shaxsiy xabar kelishini tekshiring. Xabarda amal va Toshkent vaqti bo‘ladi. Tarmoq xatolarida worker qayta urinadi. Telegram qabul qilgach javob uzilib qolgan holatda xabar takrorlanishi mumkin. Xabar kelmasa worker jarayoni, chat bog‘lanishi va deliveries jadvalidagi telegram holatini tekshiring.
