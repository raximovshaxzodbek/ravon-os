# Mijozlar, xodimlar va savdo katalogi

## Mavjud loyihaga o‘rnatish

1. Yangi arxivni alohida papkaga oching. Oldingi .env.local faylini yangi package.json yoniga nusxalang.
2. Avvalgi ikki migratsiya bajarilgan Supabase loyihasida SQL Editor orqali [202611300003_sales.sql](../supabase/migrations/202611300003_sales.sql) faylidagi kodni bir marta ishga tushiring. Eski mijoz kartalarida yangi maydonlar bo‘sh, sayohatchilar soni 1 bo‘ladi.
3. Xodim yaratish uchun Supabase Settings → API Keys bo‘limidagi server secret key yoki service_role kalitini .env.local ichida SUPABASE_SERVICE_ROLE_KEY qiymatiga yozing. Bu qiymat faqat Next.js serverida ishlatiladi. Vercel’da uni server environment variable sifatida sozlang. Parol va server kaliti maxfiy saqlanadi.
4. Oldingi lokal serverni Ctrl+C bilan to‘xtating. Yangi loyiha papkasida npm ci va npm run dev bajaring. Administrator email va paroli bilan kiring.

## Sinov tartibi

- **Xodimlar.** «Xodim qo‘shish» orqali ism, login uchun email va parol bering. Mijoz yaratish, tahrirlash, o‘chirish hamda katalogni to‘ldirish ruxsatlarini alohida belgilang. Keyin «Ruxsatlarni sozlash» orqali o‘zgartiring. Faol xodim o‘z mijozlari bilan ishlaydi va umumiy katalogdan taklif bera oladi. «CRM’ga kirish faol»ni o‘chirish baza so‘rovlarida biznes ma’lumotlariga kirishni yopadi.
- **Mijozlar.** Yangi mijozda ism va xalqaro telefon majburiy. Profilga email, Telegram, tug‘ilgan sana, shahar, manzil, istalgan yo‘nalish va sana, odam soni, umumiy budjet, valyuta va izoh kiriting. Mijozni bosib profilini oching. Tahrirlang va qayta ochib tekshiring. O‘chirish tasdiqlansa, mijoz bilan birga unga tegishli safarlar, tadbirlar, yetkazish yozuvlari va takliflar o‘chiriladi.
- **Turpaketlar va Aviachiptalar.** Narx har bir kishi uchun. Paketga mehmonxona, kunlar soni, boshlanish sanasi va guruh sig‘imi kiradi. Chiptaga aviakompaniya, reys, yo‘nalish, sana va o‘rin soni kiradi.
- **Mijozga mos taklif.** Mijozni tanlaganda katalog odam soni, istalgan sana va jami budjetni hisobga oladi. Budjet berilganida bir xil valyutadagi narxlar solishtiriladi. Yo‘nalishni qidiruvga kiriting. «Taklif yaratish» orqali miqdor va jami narxni ko‘rib saqlang. Taklif narxi odam soni × katalogdagi bir kishilik narx. Ushbu oqim savdo taklifini ro‘yxatga oladi. Joy band qilish alohida operatsiya hisoblanadi.
- **Takliflar.** Mijoz va holat filtrlaridan foydalaning. Sotuvchi natijani «Muzokarada», «Qabul qilindi» yoki «Rad etildi» qilib belgilaydi. Takliflar jamoa katalogidan olingan narxlar asosida saqlanadi.
