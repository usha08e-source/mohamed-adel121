# رسالة إلكترونية خاصة (One-off Arabic E-Letter Gift Site)

موقع هدية لمرة واحدة باللغة العربية (`RTL`) يعرض رسالة خاصة في ثلاث مراحل سينمائية:

1. **الظرف**: صورة غلاف أبيض وأسود سينمائية خلف ظرف عنّابي مزخرف بالدانتيل وختم شمعي ذهبي، مع بطاقة بارزة تحمل «إلى {اسم المرسل إليه}» وتوقيع المرسل.
2. **الرسالة**: ورقة كريمية بنسيج ورقي خفيف وقلب مائي أعلى المنتصف، ونص الرسالة بخط **Aref Ruqaa**، والتاريخ بالأرقام الهندية العربية.
3. **الأغنية**: جهاز فونوغراف (Turntable) مع أسطوانة فينيل تدور عند التشغيل (عبر Howler بدون تشغيل تلقائي).

> **ملاحظة معمارية (Single-tenant):** الموقع مخصّص لنسخة واحدة فقط: صف واحد في جدول `public.letter`، حساب مدير واحد في Supabase Auth، ورابط واحد للمشاركة.

---

## المتطلبات

- Node.js 18.18+ (يُفضّل Node.js 20 LTS)
- npm
- مشروع Supabase (تم ربط الإعدادات الافتراضية في `.env.local` بسيرفر Supabase الذاتي من مجلد المشروع الشقيق `تقارير`: `http://31.220.93.65:9000`)

---

## التثبيت والتشغيل المحلي

```bash
npm install
```

انسخ `.env.example` إلى `.env.local` (تم إنشاؤه مسبقاً بقيم `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` من مشروع `تقارير`):

```env
NEXT_PUBLIC_SUPABASE_URL=http://31.220.93.65:9000
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# اختياري: للاتصال المباشر بـ PostgreSQL وتجاوز خطأ PostgREST PGRST002 في السيرفر الذاتي
DATABASE_URL=
```

> **مهم:** مفتاح `SUPABASE_SERVICE_ROLE_KEY` لم يكن محفوظاً في مجلد `تقارير`. أضفه يدوياً في `.env.local` وفي إعدادات Vercel ليتمكّن `/edit` من حفظ التعديلات ورفع الصور والأغاني. يُستخدم هذا المفتاح داخل Server Actions فقط ولا يصل إلى المتصفح أبداً.

---

## إعداد قاعدة البيانات (Supabase SQL Editor)

شغّل محتوى ملف [`supabase/schema.sql`](./supabase/schema.sql) أو الكود التالي في محرر SQL أو مباشرة عبر PostgreSQL:

```sql
create table public.letter (
  id int primary key default 1 check (id = 1),
  recipient_name text not null default 'حبيبتي',
  sender_name text not null default 'محمد',
  letter_text text not null,
  date_label text not null default '١.١.٢٠٢٧',
  cover_photo_url text,
  song_url text,
  song_title text,
  accent_color text not null default '#4A1220',
  updated_at timestamptz not null default now()
);

alter table public.letter enable row level security;

create policy "public can read the letter"
  on public.letter for select using (true);

create policy "only signed-in owner can update"
  on public.letter for update to authenticated using (true) with check (true);

insert into public.letter (id, letter_text) values (1,
'إلى حبيبتي،

في أول يوم من هذا العام لم أطلب شيئاً جديداً.
كل ما أريده أن يبقى هذا القلب على حاله،
وأن تكوني أول من يقرأ فرحي وآخر من يعرف تعبي.

كل عام وأنتِ البيت الذي أعود إليه،
والصوت الذي يجعل كل شيء أهون.');

create table if not exists public.letter_views (
  id bigint generated always as identity primary key,
  viewed_at timestamptz not null default now(),
  user_agent text
);

alter table public.letter_views enable row level security;

create policy "anyone can record a letter view"
  on public.letter_views for insert with check (true);

create policy "only signed-in owner can read views"
  on public.letter_views for select to authenticated using (true);

notify pgrst, 'reload schema';
```

### إعداد Storage و Auth في لوحة Supabase

1. أنشئ Storage bucket عاماً باسم `letter` (`public = true`) لأن الصفحة تعرض صورة الغلاف وتشغّل الأغنية مباشرة للزائر.
2. سياسات Storage على bucket `letter`:
   - `SELECT` متاح للجميع (`public`).
   - `INSERT` / `UPDATE` / `DELETE` لحساب `authenticated` فقط.
   (السياسات مضمّنة أيضاً في `supabase/schema.sql`).
3. أنشئ حساب المدير الوحيد من **Authentication → Users** (بريد إلكتروني + كلمة مرور)، وأوقف التسجيل العام من **Authentication → Providers → Email**.

### ملاحظة للسيرفر الذاتي (`31.220.93.65:9000`)

- إذا لاحظت أن PostgREST لا يرى الجداول الجديدة بعد تنفيذ SQL، نفّذ:
  ```sql
  notify pgrst, 'reload schema';
  ```
- في الإنتاج على Vercel (HTTPS)، إذا كان المتصفح يحجب تحميل الصوت/الصور من رابط `http://31.220.93.65:9000` (Mixed Content)، يُفضّل وضع HTTPS Reverse Proxy أمام السيرفر الذاتي وتحديث `NEXT_PUBLIC_SUPABASE_URL` إلى رابط `https://`.

---

## التشغيل والتحقق

```bash
npm run typecheck
npm run lint
npm run build
npm run dev
```

المسارات:
- `/` — تجربة الرسالة الكاملة (عام، `noindex`).
- `/login` — تسجيل الدخول بحساب المالك.
- `/edit` — لوحة التعديل مع معاينة حيّة بإطار هاتف `390×844` (محمية عبر `middleware.ts` وفحص جلسة على السيرفر).

---

## النشر على Vercel

1. ارفع المشروع إلى مستودع GitHub.
2. استورد المستودع في [Vercel](https://vercel.com).
3. أضف متغيرات البيئة الأربعة:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (اضبطه على الدومين النهائي بعد النشر)
4. اضغط **Deploy**.

---

## ملاحظات وقرارات بسيطة اتُّخذت

- أُضيف مسار `public/images/cover-default.svg` كصورة غلاف سينمائية افتراضية متوفرة محلياً بدون أي 404 قبل رفع صورة مخصصة من `/edit`.
- تم دمج عدّاد المشاهدات عبر جدول `public.letter_views` و Server Action محمية بـ `sessionStorage` لتسجيل الزيارة مرة واحدة لكل جلسة.
- تم تعطيل تتبع المشاهدات وتشغيل الصوت الفعلي داخل وضع المعاينة (`preview`) في `/edit`.
- عند تفعيل `prefers-reduced-motion` يتخطى الموقع أنيميشن الظرف ويعرض الرسالة مفتوحة مباشرة.
