# نشر Saudi Events Marketplace على Render

هذا المشروع تطبيق Next.js واحد يجمع واجهة الموقع ومسارات API في خدمة Render Web Service واحدة. لا تنشئ Static Site ولا خدمة API منفصلة.

## إعداد Blueprint

1. افتح Render Dashboard واختر New → Blueprint.
2. اربط المستودع `WWW-Alhnani-COM/Saudi-Events-Marketplace`.
3. اختر الفرع الذي يحتوي ملف `render.yaml`، ثم أنشئ Blueprint.
4. سيعرّف الملف خدمة Node Web Service واحدة باسم `saudi-events-marketplace` بخطة `free`.
5. أكمل متغيرات البيئة المطلوبة في Render، ثم نفّذ أول Deploy.

## أوامر البناء والتشغيل

- Build: `npm install && npm run build`
- Start: `npm start`
- Health check: `/`

**ملاحظة:** لا يحتوي المستودع حاليًا على `package-lock.json` أو ملف قفل npm آخر؛ لذلك يستخدم إعداد البناء `npm install` بدل `npm ci`. يوصى بإضافة lockfile لاحقًا لتثبيت نسخ الاعتماديات وإعادة إنتاج البناء بدقة.

## متغيرات البيئة

أضف القيم التالية في صفحة الخدمة على Render → Environment. المتغيرات العامة التالية تُقرأ أثناء بناء Next.js، لذلك بعد تعديلها اختر Save, rebuild, and deploy.

| المتغير | مصدر القيمة |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Console → Project settings → General → Web app |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | إعدادات تطبيق Firebase Web |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | إعدادات Realtime Database إن كانت مستخدمة |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | إعدادات مشروع Firebase |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | إعدادات تطبيق Firebase Web |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | إعدادات تطبيق Firebase Web |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | إعدادات تطبيق Firebase Web |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | إعدادات Analytics إن كانت مفعّلة |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | JSON لحساب خدمة Firebase Admin |

### حماية Firebase Admin

- أنشئ/استخدم حساب خدمة مخصصًا لمشروع Firebase الصحيح، وانسخ JSON كاملًا إلى قيمة `FIREBASE_SERVICE_ACCOUNT_JSON` في Render.
- لا تضع JSON في `render.yaml` أو GitHub أو أي متغير يبدأ بـ `NEXT_PUBLIC_`.
- لا ترسل المفتاح الخاص في المحادثات أو سجلات البناء.
- هذا المتغير مطلوب لمسار `POST /api/admin/staff` لإنشاء حسابات المشرفين. بقية استخدامات Firebase من المتصفح تعتمد على متغيرات `NEXT_PUBLIC_FIREBASE_*` وقواعد Firebase.

## Firebase قبل التشغيل

1. تأكد من تفعيل Email/Password في Firebase Authentication.
2. أنشئ مستند المدير الأول في `users/{uid}` بالقيم التي يشرحها [FIREBASE_SETUP.md](./FIREBASE_SETUP.md).
3. انشر قواعد Firestore والفهارس وStorage Rules المناسبة من ملفات المستودع قبل استقبال بيانات حقيقية.
4. اختبر تسجيل الدخول وصلاحيات القراءة والكتابة وتدفق إنشاء مشرف من الخدمة المنشورة.
5. أضف نطاق Render إلى Authorized domains في Firebase Authentication إذا لم يكن موجودًا.

## النشر التلقائي

ملف Blueprint يضبط `autoDeployTrigger: commit`؛ بعد ربط الخدمة بالفرع الصحيح، تؤدي الالتزامات الجديدة على ذلك الفرع إلى بدء نشر تلقائي. لا تدمج فرعًا أو Pull Request إلى `main` إلا بعد مراجعة التغييرات والموافقة عليها.

## حدود التنفيذ الحالية

إعداد Render ينقل تشغيل Next.js والـ API إلى Render، لكنه لا يرحّل وظائف التطبيق غير المكتملة إلى Firestore. وفق README وسجل التغييرات، بعض وحدات الإدارة والطلبات والاشتراكات والمحادثات والإشعارات والسلة والمفضلة ما زالت تجريبية أو محلية. راجع [README.md](./README.md) قبل اعتبار المنصة جاهزة للتشغيل التجاري.

## التحقق

بعد أول Deploy:
- تأكد أن حالة الخدمة Live.
- افتح الصفحة الرئيسية وصفحات الحساب والإدارة.
- اختبر تسجيل دخول Firebase.
- اختبر `POST /api/admin/staff` بحساب مدير مصرح به فقط.
- راجع Render build/runtime logs عند ظهور أي خطأ، ولا تنشر بيانات الخدمة السرية في البلاغات.
