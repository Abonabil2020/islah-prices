# أسعار خدمات مجمع الإصلاح الطبي

نظام بحث سريع في الأسعار للموظفين المسموح ليهم بس. **الأسعار مش موجودة هنا**، ومحفوظة في قاعدة Firebase مقفولة.

- الصفحة: https://abonabil2020.github.io/islah-prices/
- إضافة قسم جديد من ملف: تبويب «الأسعار» ← «إضافة من ملف». بيضيف بس، ومابيغيرش الموجود.
- قواعد القفل: `database.rules.json`. بعد أي تعديل تتنسخ يدوي في Firebase ← Realtime Database ← Rules ← Publish.
- البناء بعد تعديل `src/`: `npm install` ثم `npm run build` (بيطلع `app.js`).
