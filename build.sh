#!/bin/bash
# التجميع: ./build.sh <مجلد فيه node_modules>
set -e; cd "$(dirname "$0")"; N=${1:-.}/node_modules
b(){ NODE_PATH=$N $N/.bin/esbuild src/app.js --bundle --minify --target=es2020 --alias:backend=$1 --define:__EMU__=$2 --outfile=$3 --log-level=warning; }
b ./src/fb.js false app.js; [ -n "$EMU_OUT" ] && b ./src/fb.js true "$EMU_OUT"
b ./src/demo.js false /tmp/demo-app.js
python3 - <<'P'
import base64,re,hashlib
r=lambda p:open(p,encoding='utf8').read()
# رقم نسخة على كل ملف، عشان المتصفح مايخلطش صفحة جديدة بتنسيق قديم
raw=re.sub(r'\?v=[0-9a-f]+','',r('index.html'))
h=lambda f:hashlib.sha256(open(f,'rb').read()).hexdigest()[:10]
open('index.html','w',encoding='utf8').write(re.sub(r'"(style\.css|config\.js|app\.js)"',lambda m:f'"{m[1]}?v={h(m[1])}"',raw))
u=lambda p,m:f"data:{m};base64,"+base64.b64encode(open(p,'rb').read()).decode()
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:f'url({u(m[1],"font/woff2" if m[1].endswith("2") else "font/ttf")})',r('style.css'))
t=raw.replace('<link rel="stylesheet" href="style.css">',f'<style>{css}</style>')
t=re.sub(r'(src|href)="(img/[^"]+)"',lambda m:f'{m[1]}="{u(m[2],"image/png")}"',t)
t=t.replace('<script src="config.js"></script><script src="app.js"></script>','<script>'+r('/tmp/demo-app.js').replace('</script','<\\/script')+'</script>')
t=t.replace('<title>أسعار الخدمات | مجمع الإصلاح الطبي</title>','<title>أسعار الخدمات (نسخة تجربة)</title><meta name="claude:search" content="نسخة تجربة لنظام بحث سريع في أسعار خدمات مجمع طبي، بخدمات وأسعار وهمية. فيها بحث بالاسم أو الكود، وحساب إجمالي، وشاشة أدمن لزيادة الأسعار بنسبة مع مراجعة وتراجع. عربي من اليمين للشمال بألوان نبيتي.">')
open('demo.html','w',encoding='utf8').write(t)
P
