# استوديو مدار — إنتاج الفيديو الذكي

استوديو مدار هو تطبيق ويب عربي باتجاه RTL لإدارة مشاريع الفيديو الطويلة حتى 90 دقيقة. يجمع التطبيق بين كتابة السيناريو، تقسيم المشاهد، إعداد اللقطات والنصوص الظاهرة، ترتيب المسارات، المعاينة، التصدير بجودة HD، وحفظ أصول المشروع للمستخدمين المسجلين.

## المزايا الحالية

تتضمن الواجهة مساحة عمل إيزومترية حديثة بخلفية شبكية خفيفة، لوحة للمشروع الحالي، معاينة سينمائية للمشهد، خطاً زمنياً متعدد المسارات للمشاهد والتعليق الصوتي والموسيقى، وقائمة أدوات عربية واضحة. كما تتضمن تدفقاً لتوليد مخطط سيناريو من وصف المستخدم، وتوليد صور ثابتة من الأوصاف، وإعدادات تصدير 720p و1080p و4K مع مراحل تجهيز مرئية.

يستخدم الخادم إجراءات tRPC محمية بالمصادقة لحفظ المشاريع والمشاهد وإعدادات التصدير. وتوجد نماذج قاعدة البيانات الخاصة بالمستخدمين والمشاريع والمشاهد والأصول ووظائف التصدير في `drizzle/schema.ts`. تُحفظ ملفات الوسائط عبر طبقة التخزين الآمنة، بينما تحفظ قاعدة البيانات المفاتيح والبيانات الوصفية فقط.

## التشغيل المحلي

يتطلب المشروع Node.js 22 أو أحدث وpnpm. قاعدة التشغيل المستهدفة حالياً PostgreSQL على Neon. بعد تنزيل المستودع، شغّل الأوامر التالية:

```bash
pnpm install
pnpm dev
```

للفحص والبناء والاختبارات:

```bash
pnpm check
pnpm test
pnpm build
```

تُحقن متغيرات البيئة الخاصة بالمصادقة وقاعدة البيانات وخدمات الذكاء الاصطناعي من بيئة المشروع. لا تضع مفاتيح سرية داخل ملفات المصدر أو المستودع.

## قاعدة البيانات

يبدأ مخطط PostgreSQL من `drizzle/schema.ts` ويستخدم Drizzle ORM مع مشغل `postgres`. إعداد Drizzle Kit في `drizzle.config.ts` مضبوط على PostgreSQL ويكتب الترحيلات الجديدة في `drizzle/pg-migrations`. بعد أي تعديل على الجداول، ولّد ترحيل Drizzle ثم راجع ملف SQL قبل تطبيقه على قاعدة البيانات:

```bash
pnpm drizzle-kit generate
```

تتضمن الجداول الأساسية `video_projects` و`video_scenes` و`project_assets` و`export_jobs`، إضافة إلى جدول `users` المدمج مع تسجيل الدخول.


## Neon PostgreSQL (تجهيز آمن — غير مفعّل للتطبيق بعد)

تم إنشاء مشروع Neon مستقل باسم `pro-video-studio` وقاعدة بيانات `pro_video_studio` على PostgreSQL 17. يحتوي هذا المستودع على مخطط PostgreSQL المقابل في `drizzle/neon/schema.ts` ونسخة SQL في `drizzle/neon/0001_initial.sql`. الجداول الستة والفهارس الأساسية طُبقت على Neon وتم التحقق من وجودها.

**حالة ترحيل Neon:** طبقة Drizzle في `server/db.ts` وعامل FFmpeg في `server/renderWorker.ts` تم تحويلهما في فرع الترحيل إلى PostgreSQL، كما أصبح `drizzle/schema.ts` هو المخطط المعتمد. لا تزال عملية التفعيل تتطلب اكتمال تحديث ملف القفل والتحقق الآلي، ثم إضافة `DATABASE_URL` إلى Vercel وGitHub Actions. لا تُنقل بيانات MySQL القديمة تلقائياً؛ قاعدة Neon مستقلة ولا تحتوي إلا على المخطط والجداول الفارغة حتى تنفيذ ترحيل بيانات منفصل.

## رفع المشروع إلى GitHub

أنشئ مستودعاً فارغاً في GitHub، ثم نفّذ من جذر المشروع:

```bash
git init
git add .
git commit -m "feat: initialize Arabic AI video studio"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

استبدل عنوان `origin` بعنوان مستودعك الحقيقي. تأكد من عدم رفع ملفات `.env` أو أي مفاتيح وصول.

## عامل تصدير الفيديو الفعلي

أضيف عامل خلفي مستقل يعتمد على FFmpeg لمعالجة صف `export_jobs` بعيداً عن طلبات Vercel القصيرة. يشغّل العامل عبر:

```bash
pnpm run worker:render
```

توجد صورة حاوية مستقلة في `Dockerfile.worker` تتضمن FFmpeg وخط Noto العربي. يحتاج العامل إلى متغيرات البيئة التالية، وتُضبط كأسرار في منصة الاستضافة ولا تُحفظ في Git:

- `DATABASE_URL`: رابط اتصال PostgreSQL على Neon (استخدم pooled endpoint للتطبيق، ورابط direct للترحيلات).
- `BUILT_IN_FORGE_API_URL` و`BUILT_IN_FORGE_API_KEY`: الوصول إلى تخزين الوسائط ورفع ملفات التصدير.
- `RENDER_POLL_INTERVAL_MS` اختياري، والفاصل الافتراضي 5000ms.

يحوّل العامل المشاهد المحفوظة إلى مقاطع فيديو، ويستخدم صورة المشهد أو صورة مرفوعة مرتبطة به إن توفرت، وإلا ينشئ بطاقة بصرية بعنوان المشهد ونصه. ويضيف المقاطع الصوتية المحفوظة في الخط الزمني عندما يكون لها ملف مرتبط، ثم يرفع الناتج إلى التخزين ويحدّث حالة مهمة التصدير ورابط الملف. يدعم MP4 وMOV وWebM ودقات 720p و1080p و4K.

**حدود النسخة الأولى:** لا تنشئ هذه الخدمة تعليقاً صوتياً أو موسيقى من الصفر، ولا تطبق بعد كل مؤثرات الانتقال أو تحرير مقاطع الفيديو المرفوعة كمسارات فيديو. يجب أن تكون الملفات الصوتية مرتبطة فعلياً بالمقاطع حتى تدخل في التصدير. كما يجب تشغيل العامل كخدمة Background Worker مستقلة مع متغيرات البيئة الصحيحة؛ لا يكفي نشر واجهة Vercel وحدها لتشغيله.

## بديل عامل التصدير دون Render

يمكن تشغيل عامل FFmpeg عبر GitHub Actions بدلاً من خدمة Render الدائمة. يراجع سير العمل قائمة مهام التصدير كل 10 دقائق، ويعالج المهام الموجودة ثم ينهي التشغيل. كما يمكن تشغيله يدوياً من تبويب Actions. هذا البديل لا يحتاج إلى خادم دائم.

بعد دمج هذا التغيير في الفرع الافتراضي `main`، أضف الأسرار التالية من:
`Settings → Secrets and variables → Actions → New repository secret`

- `DATABASE_URL`: رابط اتصال PostgreSQL على Neon (استخدم pooled endpoint للتطبيق، ورابط direct للترحيلات).
- `BUILT_IN_FORGE_API_URL`: عنوان Forge Storage.
- `BUILT_IN_FORGE_API_KEY`: مفتاح Forge Storage.

لا تضع قيم الأسرار في ملفات المشروع أو رسائل GitHub أو المحادثة. بعد حفظ الأسرار، فعّل سير العمل `Render queued exports` من تبويب Actions. الجدولة التلقائية تبدأ بعد وجود ملف workflow في الفرع الافتراضي.

**قيود هذا البديل:** يتطلب اتصالاً عاماً من GitHub runner إلى قاعدة البيانات ومخزن الملفات، ويعالج التصديرات على دفعات عند تشغيل سير العمل؛ لذلك قد تنتظر المهمة حتى 10 دقائق قبل أن تبدأ. يمكن لكل تشغيل أن يستمر حتى 350 دقيقة، لكن هذا لا يجعله مناسباً تلقائياً للأحمال الكثيفة أو الفيديوهات الطويلة جداً. استخدام standard runners في المستودعات العامة مجاني وفق سياسة GitHub الحالية، مع ضرورة احترام حدود الاستخدام والسياسات. لا يتم نقل أي أسرار إلى GitHub قبل أن تضيفها أنت في إعدادات المستودع.

## ملاحظات الإنتاج

التطبيق الحالي يجهز تجربة الاستوديو وطبقات البيانات والتكاملات الذكية اللازمة. أما إنتاج ملف فيديو فعلي مدته 90 دقيقة فيتطلب خدمة ترميز/رندر خارجية أو عامل معالجة مخصصاً، لأن المتصفح وحده لا ينفذ عملية رندر طويلة وموثوقة. تدفق التصدير في الواجهة يعرض مراحل العملية وحالتها، ويمكن ربطه لاحقاً بخدمة رندر فعلية عبر إجراء خلفي أو طابور مهام.

## البنية

| المسار | الغرض |
| --- | --- |
| `client/src/pages/Home.tsx` | واجهة الاستوديو والمعاينة والخط الزمني |
| `client/src/index.css` | الهوية البصرية RTL والأنماط الإيزومترية |
| `server/routers.ts` | إجراءات المشاريع والتوليد والتصدير |
| `server/db.ts` | استعلامات قاعدة البيانات |
| `drizzle/schema.ts` | نماذج البيانات |
| `todo.md` | سجل المتطلبات والتنفيذ |

## الترخيص

أضف الترخيص المناسب لمستودعك قبل النشر العام.

## English overview

Madar Studio is an Arabic RTL web workspace for managing long-form video projects up to 90 minutes. It includes a multi-track scene timeline, cinematic preview, AI-assisted script planning, image generation, secure media storage, HD export settings, and authenticated project persistence.

### Quick start

```bash
pnpm install
pnpm dev
pnpm check
pnpm test
pnpm build
```

The full-stack template uses React, Tailwind CSS, Express, tRPC, Drizzle, Manus OAuth, built-in LLM and image services, and S3-compatible storage. Keep secrets in the managed environment and never commit `.env` files. Create a GitHub repository, add the remote, and push the `main` branch as described in the Arabic setup section above.

### Production note

The current product shell exposes the export workflow and persists export jobs. A real 90-minute render should be connected to a dedicated encoding service or background worker rather than performed inside a browser request.
