# RAVON OS · RAVON TRAVEL CRM

## Biznes maqsadi va chegaralar

3–5 kishilik jamoada har bir faol mijozning mas’uli, oxirgi aloqasi va navbatdagi qo‘ng‘irog‘i ko‘rinishi kerak. Ish kuni boshida menejer Dashboard’da muddati o‘tgan va yaqin vazifalarni ochadi. Qo‘ng‘iroqdan keyin natijani yozadi va keyingi aloqani belgilaydi. Administrator jamoa bo‘yicha nazorat qiladi.

Birinchi tashkilot RAVON TRAVEL. CRM barqarorlashgach Travel buyurtmalari, Umra guruhlari va moliya navbat bilan ulanadi. Keyingi bizneslar uchun alohida business_id ajratiladi. Mobil uchun Android va iOS bir Expo kod bazasidan ishlaydi. Vaqt mintaqasi uchun boshlang‘ich tanlov Asia/Tashkent, bazada vaqt timestamptz sifatida saqlanadi.

## Funksional talablar va qabul shartlari

| ID | Amal | Tekshiriladigan natija |
|---|---|---|
| F01 | Email va parol orqali kirish, sessiyani tiklash, chiqish | Kirgan a’zo Dashboard’ni ochadi. A’zoligi yo‘q Auth hisobi biznes yozuvlarini o‘qiy olmaydi. |
| F02 | Administrator xodimni email orqali taklif qiladi, vakolat beradi va bekor qiladi | Taklif ayni biznes va email bilan bog‘lanadi. Muddati tugagan yoki ishlatilgan havola qayta a’zolik yaratmaydi. O‘chirilgan vakolat keyingi so‘rovga tatbiq etiladi. |
| F03 | Ism, xalqaro telefon, mas’ul bilan mijoz yaratish | Ism bo‘sh bo‘lishi mumkin emas. Telefon bo‘shliq, qavs va chiziqdan tozalanadi. Bitta biznesda bir raqamga faqat bitta mijoz yaratiladi, bir vaqtdagi so‘rovlar ham tekshiriladi. |
| F04 | Telefon bo‘yicha qidirish va profil ochish | Formatlangan to‘liq raqam bilan izlash ruxsat etilgan mijozni topadi. Profil mas’ul, bosqich, aloqa tarixi va kelgusi vazifani ko‘rsatadi. |
| F05 | Administrator mas’ulni o‘zgartiradi | Yangi mas’ul shu biznesning faol a’zosi bo‘ladi. Avvalgi xodim profilga kirish huquqini yo‘qotadi. Yopilmagan vazifalar yangi mas’ulning ro‘yxatiga o‘tadi. |
| F06 | Savdo bosqichi va aloqa natijasini yozish | Yangi → Aloqada → Taklif → Yutildi yoki Yo‘qotildi. Qo‘ng‘iroq, uchrashuv yoki izoh muallif va vaqt bilan tarixda ko‘rinadi. Bosqich o‘zgarishi tarix bilan bir tranzaksiyada saqlanadi. |
| F07 | Qayta qo‘ng‘iroq belgilash, ko‘chirish va yakunlash | Profil, vazifa ro‘yxati va kalendarda bitta yozuv aks etadi. Ochiq vazifa muddati o‘tsa Dashboard’da sanaladi. Ko‘chirish eski eslatmani bekor qiladi. |
| F08 | Tizim ichida va Telegram orqali eslatish | Worker muddati kelgan ochiq vazifa uchun amaldagi mas’ulga bildirishnoma yaratadi. Bot ulanmagan bo‘lsa ham ichki eslatma yetadi. Bot xatosi ichki kanalni to‘xtatmaydi. |
| F09 | Dashboard | Admin biznes bo‘yicha, menejer o‘z mijozlari bo‘yicha hisoblar va yaqin vazifalarni ko‘radi. Bo‘sh ro‘yxat va yuklash xatosi alohida ko‘rsatiladi. |

## Ruxsat modeli

| Harakat | Administrator | Xodim |
|---|---|---|
| Mijoz, aloqa va vazifalarni ko‘rish | Tashkilot bo‘yicha | O‘ziga biriktirilgan mijozlarda |
| Yangi mijoz | Ha | can_create yoqilganida |
| Aloqa yozish, vazifa va bosqichni o‘zgartirish | Ha | Keyingi sprintda administrator bergan tegishli vakolat bilan, faqat o‘z mijozida |
| Mas’ul tayinlash, taklif yuborish, ruxsatlarni tahrirlash | Ha | Yo‘q |
| Shaxsiy Telegram bog‘lanishi va eslatmalar | O‘z hisobida | O‘z hisobida |

Supabase Auth identifikatsiya qiladi. PostgreSQL grant va RLS siyosatlari har bir so‘rovni chegaralaydi. Administrator tayinlash birinchi marta SQL Editor’da bajariladi. Takliflar keyin serverda administrator a’zoligi tekshirilgach yuboriladi. Xodim ketganda ochiq mijozlarni boshqa mas’ulga o‘tkazish va kirishni bekor qilish bir operatsiyada bajarilishi kerak.

## Ma’lumotlar bazasi

| Jadval | Kalit va bog‘lanish | Vazifasi |
|---|---|---|
| businesses | id, yagona code | Tashkilot chegarasi |
| auth.users | Supabase boshqaradigan id | Login identifikatori |
| members | (business_id, user_id), role, can_create | A’zolik va mijoz yaratish vakolati |
| customers | id, (business_id, manager_id) → members, unique(business_id, phone) | Mas’ul bir biznesga tegishli bo‘lishini ta’minlaydi |
| activities | id, customer_id → customers, author_id → auth.users | Vaqt tamg‘ali aloqa izohi |
| tasks | id, customer_id → customers, due_at, completed_at | Vazifa mas’uli mijozdan olinadi, muddat bo‘yicha ochiq vazifalar indekslanadi |
| deliveries | (task_id, due_at, recipient_id, channel) | Bir muddat, qabul qiluvchi va kanal uchun yagona yetkazish yozuvi |

Keyingi migratsiyalarda taklif holati va muddati, faol a’zolik belgisi, alohida tahrirlash vakolatlari, aloqa turi hamda Telegram hisobi uchun himoyalangan bog‘lanish jadvali qo‘shiladi. Bot bog‘lash uchun qisqa muddatli bir martalik kod xizmat qiladi. Worker har daqiqada muddati kelgan ishlarni oladi. Parallel worker’lar yozuvni tranzaksiyada vaqtli band qiladi. Yuborishdan oldin vaqt, mas’ul va vazifa holati qayta tekshiriladi. 429 javobida retry_after, vaqtinchalik uzilishda ortib boruvchi kutish ishlatiladi. Telegram xabarni qabul qilgach javob yo‘qolsa, takroriy xabar ehtimoli bor. Bot xabarida mijoz telefoni o‘rniga avtorizatsiya talab qiluvchi profil havolasi beriladi.

## Ekranlar xaritasi

| Ekran | Kirish yo‘li | Asosiy ma’lumot va chiqish |
|---|---|---|
| Login | Ilova ochilishi | Email, parol → Dashboard |
| Dashboard | Login yoki bosh menyu | Mijozlar, ochiq va kechikkan ishlar → vazifa yoki profil |
| Mijozlar | Bosh menyu | Telefon qidiruvi, mas’ul filtri → profil yoki yangi mijoz |
| Yangi mijoz | Mijozlar | Ism, telefon, mas’ul → saqlash yoki dublikat xabari |
| Mijoz profili | Qidiruv, vazifa yoki savdo kartasi | Tarix, holat, mas’ul → aloqa yozish va qo‘ng‘iroq belgilash |
| Savdo jarayoni | Bosh menyu | Bosqichlar bo‘yicha kartalar → profil va holat o‘zgarishi |
| Vazifalar | Bosh menyu yoki Dashboard | Ochiq, kechikkan, bajarilgan → yakunlash yoki ko‘chirish |
| Kalendar | Bosh menyu | Kun va hafta bo‘yicha vazifalar → vazifa tafsiloti |
| Sozlamalar | Hisob menyusi | Admin uchun a’zolar va ruxsatlar, har bir foydalanuvchi uchun Telegram ulash |
| Eslatmalar | Dashboard bildirishnomalari | O‘qilmagan eslatmalar → mijoz profili |

Birinchi kesimda Mijozlar va Yangi mijoz Dashboard ichidagi panellardir. Mobil versiyada pastki navigatsiya Dashboard, Mijozlar va Vazifalarni ochadi. Qolgan ekranlar menyudan ochiladi. Web va mobil bitta Supabase loyihasi hamda bir xil RLS siyosatlaridan foydalanadi.

## Sifat va ekspluatatsiya mezonlari

- Taklif etilgan pilot mezoni: 5 foydalanuvchi va 10 000 mijoz bilan to‘liq telefon qidiruvi hamda Dashboard so‘rovlarining 95 foizi 2 soniyagacha tugashi.
- Worker sog‘lom va tashqi xizmatlar mavjud bo‘lganda eslatmalarning 95 foizi belgilangan vaqtdan 2 daqiqagacha ichida yetkazilishi. Kechikish va yuborish xatolarini worker metrikalarida kuzatish.
- Pilotdan oldin boshqa biznes va boshqa menejer uchun bevosita API so‘rovlari bilan ruxsatlarni sinash. Ishlab chiqarish loglarida parol, telefon va bot tokenini saqlamaslik.
- Vercel web ilovani joylashtiradi. Worker uchun uzluksiz yoki kamida daqiqalik ishga tushishni ta’minlaydigan alohida runtime tanlanadi. Pilotdan oldin Supabase tarifidagi backup va tiklash imkoniyati tekshiriladi, sinov nusxasida tiklash bajariladi.
- Mobil shakllar kichik ekranda o‘qilishi, klaviatura bilan ishlashi, tarmoq uzilganda saqlash xatosini ko‘rsatishi va muvaffaqiyat faqat server tasdig‘idan keyin chiqishi kerak.

## Ishlab chiqish rejasi

| Navbat | Yetkaziladigan ish | Qabul nuqtasi |
|---|---|---|
| 1. Poydevor · hozirgi kod | Git, Next.js + TypeScript, Tailwind, migratsiya, Auth login, Dashboard, mijoz yaratish va qidirish | Supabase ulanganidan so‘ng admin kiradi, mijoz yaratadi, raqamdan topadi va chiqadi |
| 2. CRM boshqaruvi | shadcn/ui shakllari, xodim taklifi, individual vakolatlar, mas’ul, profil, aloqa tarixi, savdo jarayoni | Ikki menejer bilan tayinlash, ruxsatni bekor qilish va tarixni tekshirish |
| 3. Qayta aloqa | Vazifalar, kalendar, ichki bildirishnoma, worker, Telegram | Vaqtni ko‘chirish, mas’ulni almashtirish, bot uzilishi va qayta urinish sinovlari |
| 4. Mobil va pilot | React Native + Expo, Android/iOS login, profil, vazifa, eslatma havolasi, Vercel relizi | Ikkala platformada mijoz → aloqa → qayta qo‘ng‘iroq oqimi, 3–5 kishilik pilot |
| 5. Modullar | Dastlab Travel buyurtmasi va mijoz bog‘lanishi, keyin Umra guruhi va ishtirokchi, so‘ng moliyaviy to‘lov va qoldiq | Har modulning maydonlari va ruxsatlari egasi bilan tasdiqlanadi. Ikkinchi biznesdan avval tashkilotlar izolyatsiyasi sinovdan o‘tadi. |

Birinchi biznes natijasini qabul qilish uchun menejer yangi mijoz yaratadi, ertaga qo‘ng‘iroq belgilaydi, eslatma orqali profilni ochadi, natijani yozadi va navbatdagi qadamni belgilaydi. Bu to‘liq oqim 3-bosqichda tekshiriladi.
