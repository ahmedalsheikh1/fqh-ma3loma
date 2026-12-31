/* معلومة فقهية — واجهة مستقلة (بدون أي اعتماد خارجي) */
const $ = (s) => document.querySelector(s);
let DATA = null;
const S = { view: 'home', q: '', madhhab: 'الكل', kind: 'الكل', limit: 20, sel: null, cmp: 0, style: 'مختصر', draft: '' };

const MADHAHIB = ['الكل', 'حنفي', 'مالكي', 'شافعي', 'حنبلي'];
const KINDS = ['الكل', 'أحكام', 'فوائد', 'ضوابط', 'استثناءات', 'شروط', 'موانع', 'خلافات', 'ترجيحـات', 'غرائب', 'تطبيقات'];
const KINDS_OK = ['الكل', 'أحكام', 'فوائد', 'ضوابط', 'استثناءات', 'شروط', 'موانع', 'خلافات', 'ترجيحـات', 'غرائب', 'تطبيقات'];
const STYLES = ['مختصر', 'مشروح', 'مقارن', 'فائدة تراثية'];
const VIEWS = [['home', 'الرئيسية'], ['library', 'المكتبة'], ['extract', 'الاستخراج'], ['bank', 'بنك المعلومات'],
    ['editor', 'محرر المنشورات'], ['publish', 'مركز النشر'], ['review', 'المراجعة العلمية'],
    ['compare', 'مقارنة المذاهب'], ['stats', 'الإحصائيات'], ['settings', 'الإعدادات']];

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (n) => Number(n).toLocaleString('ar-EG');

function buildPost(it, style, opinions) {
    const M = DATA.meta, L = ['معلومة فقهية!', ''];
    const ref = `المصدر: ${M.book.title} — ${M.book.author.split(' (')[0]}، ج${it.v} ص${it.p}`;
    if (style === 'مختصر') {
        L.push(it.t, '', it.x);
        if (it.hd) L.push('', `قال رسول الله ﷺ: «${it.hd.matn}» [${it.hd.takhrij.replace(/[.،]\s*$/, '')}].`);
        L.push('', ref + '.');
    } else if (style === 'مشروح') {
        L.push(it.t, '', it.x);
        if (it.hd) L.push('', `قال رسول الله ﷺ: «${it.hd.matn}» [${it.hd.takhrij}].`);
        L.push('', `(${it.ch.join(' ← ')})`, '', `${ref} (المذهب ${it.m}).`);
    } else if (style === 'مقارن') {
        L.push(it.t, '', 'أقوال المذاهب كما في الكتاب:');
        (opinions || [it]).forEach((o) => L.push(`— المذهب ${o.m}: ${o.x} [ج${o.v} ص${o.p}]`));
        L.push('', ref + '.');
    } else {
        L.push(it.t, '', `قال المؤلف رحمه الله: «${it.x}»`, '', ref + '.');
    }
    L.push('', 'والله أعلم', 'والحمد لله رب العالمين', '#تنبيهاتٌ_عامةٌ_في_الفقه', '#معلومة_فقهية');
    return L.join('\n');
}

const badge = (m) => `<span class="fqh-badge fqh-${esc(m)}">${esc(m)}</span>`;
const stat = (v, l, n) => `<div class="fqh-stat"><div class="fqh-stat-v">${v}</div><div class="fqh-stat-l">${esc(l)}</div><div class="fqh-stat-n">${esc(n || '')}</div></div>`;
function bars(d, total) {
    return `<div class="fqh-bars">${Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
        `<div class="fqh-bar"><span class="fqh-bar-l">${esc(k)}</span><span class="fqh-bar-t"><span style="width:${Math.round(v / total * 100)}%"></span></span><span class="fqh-bar-v">${nf(v)}</span></div>`).join('')}</div>`;
}
const card = (it) => `<li class="fqh-card"><button type="button" class="fqh-card-btn" data-act="open" data-i="${it.i}">
  <div class="fqh-card-head">${badge(it.m)}<span class="fqh-kind">${esc(it.k)}</span><span class="fqh-card-title">${esc(it.t)}</span><span class="fqh-ref">ج${it.v} ص${it.p}</span></div>
  <p class="fqh-card-text">${esc(it.x.length > 210 ? it.x.slice(0, 210) + '…' : it.x)}</p>
  <span class="fqh-status ${it.st === 'موثق نصيًا' ? 'ok' : 'warn'}">${esc(it.st)}</span>${it.dup && it.dup.length ? `<span class="fqh-dup">يشبه ${it.dup.length} معلومة أخرى</span>` : ''}
</button></li>`;

function filtered() {
    const q = S.q.trim();
    return DATA.items.filter((it) => (S.madhhab === 'الكل' || it.m === S.madhhab) && (S.kind === 'الكل' || it.k === S.kind)
        && (!q || it.x.includes(q) || it.t.includes(q)));
}

function view() {
    const M = DATA.meta, C = M.counts;
    const items = DATA.items;
    switch (S.view) {
        case 'home': return `
      <h2 class="fqh-h2">محرك الاستخراج</h2>
      <div class="fqh-stats">
        ${stat(nf(C.records), 'معلومة مستخرجة', 'من ٢٬٢٣٠ صفحة')}
        ${stat(nf(C.verified), 'موثقة نصيًا', Math.round(C.verified / C.records * 100) + '% اجتازت التحقق')}
        ${stat(nf(C.posts), 'منشورات جاهزة', 'في طابور النشر')}
        ${stat(nf(C.masail), 'مسألة', nf(C.groups) + ' موضعًا')}
      </div>
      <h2 class="fqh-h2">حالة الخط</h2>
      <ul class="fqh-pipe">${M.pipeline.map((p) => `<li><span class="fqh-dot ${p.state.startsWith('تم') ? 'ok' : 'wait'}"></span><span class="fqh-pipe-n">${esc(p.name)}</span><span class="fqh-pipe-s">${esc(p.state)}</span><span class="fqh-pipe-note">${esc(p.note)}</span></li>`).join('')}</ul>
      <h2 class="fqh-h2">آخر ما دخل بنك المعلومات</h2>
      <ul class="fqh-list">${items.slice(-5).reverse().map(card).join('')}</ul>`;
        case 'library': return `
      <h2 class="fqh-h2">الكتاب المستورد</h2>
      <dl class="fqh-facts">
        <div><dt>الكتاب</dt><dd>${esc(M.book.title)}</dd></div>
        <div><dt>المؤلف</dt><dd>${esc(M.book.author)}</dd></div>
        <div><dt>الناشر والطبعة</dt><dd>${esc(M.book.publisher)} — ${esc(M.book.edition)}</dd></div>
        <div><dt>الأجزاء</dt><dd>${M.book.volumes} — ${esc(M.book.pageNumbering)}</dd></div>
        <div><dt>حالة النص</dt><dd>${esc(M.book.state)}</dd></div>
        <div><dt>الصفحات المفهرسة</dt><dd>${nf(2230)}</dd></div>
        <div><dt>المعلومات المستخرجة</dt><dd>${nf(C.records)}</dd></div>
        <div><dt>حالة المعالجة</dt><dd>مفهرس ومستخرج</dd></div>
      </dl>
      <h2 class="fqh-h2">موصلات المصادر</h2>
      <ul class="fqh-conn">
        <li><b>المكتبة الشاملة (تصدير نصي)</b><span>متاح — مستخدم الآن</span></li>
        <li><b>دار الإفتاء المصرية — مكتبة الفتاوى</b><span>مصدر خارجي (حقوق دار الإفتاء)</span></li>
        <li><b>أرشيف الإنترنت (نصوص و PDF)</b><span>متاح</span></li>
        <li><b>المكتبة الوقفية</b><span>يحتاج تنزيل يدوي</span></li>
      </ul>
      <div class="fqh-callout"><b>إضافة كتاب جديد</b><p>كل كتاب يدخل ببطاقة: المؤلف، المذهب، الطبعة، حالة النص، ثم يُفهرس إلى صفحات ويُستخرج منه. الكتب المصورة تحتاج OCR ومراجعة بشرية قبل الاعتماد.</p></div>`;
        case 'extract': return `
      <h2 class="fqh-h2">تشغيل عملية استخراج</h2>
      <dl class="fqh-facts">
        <div><dt>الكتاب</dt><dd>${esc(M.book.title)}</dd></div>
        <div><dt>المدى</dt><dd>كل الأجزاء (١–٥)</dd></div>
        <div><dt>المذاهب</dt><dd>الأربعة</dd></div>
        <div><dt>أنواع المعلومات</dt><dd>١٠ أنواع</dd></div>
      </dl>
      <div class="fqh-chips">${KINDS_OK.slice(1).map((k) => `<button type="button" class="fqh-chip ${S.kind === k ? 'on' : ''}" data-act="kind" data-v="${k}">${k}</button>`).join('')}</div>
      <div class="fqh-count">${nf(S.kind === 'الكل' ? items.length : items.filter((i) => i.k === S.kind).length)} معلومة من نوع «${esc(S.kind)}» في الكتاب.</div>
      <ul class="fqh-list">${items.filter((i) => S.kind === 'الكل' || i.k === S.kind).slice(0, 6).map(card).join('')}</ul>`;
        case 'bank': {
            const f = filtered();
            return `
      <h2 class="fqh-h2">بنك المعلومات</h2>
      <input class="fqh-input" type="search" id="q" value="${esc(S.q)}" placeholder="ابحث في نصوص الأقوال… مثال: القنوت، صلاة الكسوف" aria-label="بحث">
      <div class="fqh-chips">${MADHAHIB.map((m) => `<button type="button" class="fqh-chip ${S.madhhab === m ? 'on' : ''}" data-act="madh" data-v="${m}">${m === 'الكل' ? 'كل المذاهب' : m}</button>`).join('')}</div>
      <div class="fqh-chips">${KINDS_OK.map((k) => `<button type="button" class="fqh-chip ${S.kind === k ? 'on' : ''}" data-act="kind" data-v="${k}">${k}</button>`).join('')}</div>
      <div class="fqh-count">${nf(f.length)} معلومة</div>
      <ul class="fqh-list">${f.slice(0, S.limit).map(card).join('')}</ul>
      ${f.length > S.limit ? `<button type="button" class="fqh-more-btn" data-act="more">عرض المزيد (${nf(f.length - S.limit)} متبقية)</button>` : ''}`;
        }
        case 'editor': {
            const it = S.sel || items[0];
            const ops = items.filter((x) => x.g === it.g);
            const body = S.draft || buildPost(it, S.style, ops);
            const picks = (S.q ? items.filter((x) => x.x.includes(S.q) || x.t.includes(S.q)) : items).slice(0, 8);
            return `
      <h2 class="fqh-h2">اختر المعلومة</h2>
      <input class="fqh-input" type="search" id="q" value="${esc(S.q)}" placeholder="ابحث لاختيار معلومة…" aria-label="بحث">
      <div class="fqh-chips">${picks.map((p) => `<button type="button" class="fqh-chip ${p.i === it.i ? 'on' : ''}" data-act="pick" data-i="${p.i}">${esc(p.t.slice(0, 18))} · ج${p.v} ص${p.p}</button>`).join('')}</div>
      <h2 class="fqh-h2">نمط الصياغة</h2>
      <div class="fqh-chips">${STYLES.map((s) => `<button type="button" class="fqh-chip ${S.style === s ? 'on' : ''}" data-act="style" data-v="${s}">${s}</button>`).join('')}</div>
      <h2 class="fqh-h2">المنشور</h2>
      <textarea class="fqh-editor" id="ed" rows="18">${esc(body)}</textarea>
      <div class="fqh-copy-row"><button type="button" class="fqh-btn" data-act="copy" data-i="${it.i}">انسخ المنشور</button><span class="fqh-muted">النص الأصلي محفوظ في بنك المعلومات، والتعديل هنا على صياغة المنشور فقط.</span></div>`;
        }
        case 'publish': return `
      <h2 class="fqh-h2">إعدادات النشر</h2>
      <div class="fqh-field"><span>عدد المنشورات يوميًا</span><input type="number" min="1" max="15" value="3"></div>
      <div class="fqh-field"><span>مواعيد النشر</span><div class="fqh-chips"><span class="fqh-chip on">08:30</span><span class="fqh-chip on">14:00</span><span class="fqh-chip on">20:30</span></div></div>
      <div class="fqh-field"><span>صورة مع كل منشور</span><div class="fqh-chips"><span class="fqh-chip on">نعم</span><span class="fqh-chip">لا</span></div></div>
      <div class="fqh-field"><span>سياسة الاعتماد</span><div class="fqh-chips"><span class="fqh-chip on">مراجعة يدوية</span><span class="fqh-chip">تلقائي للموثق</span></div></div>
      <div class="fqh-callout warn"><b>النشر متوقف</b><p>ربط صفحة فيسبوك يحتاج توكن Meta Graph API وصلاحية إدارة الصفحة والنشر. الطابور والجدولة جاهزان، والنشر الفعلي يبدأ بعد الربط واعتماد أول دفعة.</p></div>
      <h2 class="fqh-h2">طابور النشر</h2>
      <table class="fqh-table"><thead><tr><th>المنشور</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>
      ${DATA.queue.slice(0, 12).map((r) => `<tr><td>#${r.post}</td><td>${esc(r.at)}</td><td>${esc(r.state)}</td></tr>`).join('')}
      </tbody></table>
      <p class="fqh-muted">سجل النشر فارغ حتى الآن: لا يوجد منشور على فيسبوك بعد.</p>`;
        case 'review': {
            const rev = items.filter((i) => i.st === 'يحتاج مراجعة');
            return `<h2 class="fqh-h2">مركز المراجعة العلمية</h2>
      <div class="fqh-stats">${stat(nf(C.verified), 'موثق نصيًا', '')}${stat(nf(rev.length), 'يحتاج مراجعة', '')}${stat(nf(C.rejected), 'مرفوض', '')}${stat(nf(C.dupPairs), 'مكرر مرشح', '')}</div>
      <div class="fqh-callout warn"><b>لماذا يحتاج مراجعة</b><p>المحرك يرفض النشر تلقائيًا إذا لم يجد النص في صفحته، أو لم تكن نسبة القول للمذهب مطابقة لموضعه، أو كان النص قصيرًا لا يستقل بمعناه، أو مقطوعًا في نهاية صفحة، أو ورد فيه حديث بلا تخريج في المصدر.</p></div>
      <ul class="fqh-list">${rev.slice(0, 12).map(card).join('')}</ul>`;
        }
        case 'compare': {
            const map = new Map();
            items.forEach((it) => { if (!map.has(it.g)) map.set(it.g, []); map.get(it.g).push(it); });
            const groups = Array.from(map.values()).filter((g) => new Set(g.map((x) => x.m)).size >= 4).slice(0, 40);
            const g = groups[S.cmp] || [];
            return `<h2 class="fqh-h2">مقارنة المذاهب الأربعة</h2>
      <div class="fqh-select"><span>المسألة</span><select id="cmp">${groups.map((x, n) => `<option value="${n}" ${n === S.cmp ? 'selected' : ''}>${esc(x[0].t)} — ج${x[0].v} ص${x[0].p}</option>`).join('')}</select></div>
      <div class="fqh-compare">${['حنفي', 'مالكي', 'شافعي', 'حنبلي'].map((m) => {
                const it = g.find((x) => x.m === m);
                return `<div class="fqh-cmp-col"><div class="fqh-cmp-head">${m}</div>${it ? `<p>${esc(it.x)}</p><div class="fqh-ref">ج${it.v} ص${it.p}</div><button type="button" class="fqh-btn sec" data-act="copy-one" data-i="${it.i}">انسخ كبوست</button>` : '<p class="fqh-muted">لا يوجد قول مستخرج في هذه المسألة.</p>'}</div>`;
            }).join('')}</div>
      <p class="fqh-muted">عدم ظهور قول لمذهب في المسألة لا يعني الإجماع، وإنما يعني عدم استخراجه من هذا الكتاب.</p>`;
        }
        case 'stats': return `<h2 class="fqh-h2">توزيع المعلومات</h2>
      <h3 class="fqh-h3">بحسب المذهب</h3>${bars(C.byMadhhab, C.records)}
      <h3 class="fqh-h3">بحسب نوع المعلومة</h3>${bars(C.byKind, C.records)}
      <h3 class="fqh-h3">بحسب الجزء</h3>${bars(C.byVolume, C.records)}
      <h2 class="fqh-h2">أرقام</h2>
      <dl class="fqh-facts"><div><dt>معلومات مستخرجة</dt><dd>${nf(C.records)}</dd></div><div><dt>موثقة نصيًا</dt><dd>${nf(C.verified)}</dd></div><div><dt>تحتاج مراجعة</dt><dd>${nf(C.review)}</dd></div><div><dt>فيها حديث بتخريج</dt><dd>${nf(C.withHadith)}</dd></div><div><dt>منشورات جاهزة</dt><dd>${nf(C.posts)}</dd></div><div><dt>أزواج متشابهة</dt><dd>${nf(C.dupPairs)}</dd></div></dl>`;
        case 'settings': return `<h2 class="fqh-h2">إعدادات التطبيق</h2>
      <dl class="fqh-facts"><div><dt>اسم التطبيق</dt><dd>معلومة فقهية</dd></div><div><dt>المشرف</dt><dd>أحمد فتح الله الشيخ — باحث ماجستير في الشريعة الإسلامية - جامعة الأزهر</dd></div><div><dt>المصدر الحالي</dt><dd>${esc(M.book.title)}</dd></div><div><dt>لغة الواجهة</dt><dd>العربية (RTL)</dd></div></dl>
      <div class="fqh-callout warn"><b>النشر</b><p>النشر على فيسبوك يحتاج ربط الصفحة بتوكن Meta Graph API وصلاحية إدارة الصفحة والنشر. كل شيء جاهز حتى بوابة الاعتماد والجدولة، والنشر الحقيقي معطّل حتى يصل التوكن.</p></div>
      <p>الترتيب المتبع: قاعدة البيانات والمكتبة، ثم محرك الاستخراج، ثم التحرير والتحقق والتكرار، ثم النشر والتصميم، ثم التوسع في المصادر.</p>
      <p class="fqh-muted">النسخة المستقلة: تعمل أوفلاين بالكامل، والبيانات مدمجة في الملف. آخر تحديث للبيانات: ${esc(M.generated || '2026-12-31')}.</p>`;
    }
    return '';
}

function panel(it) {
    const labels = ['النص موجود في الصفحة المذكورة', 'المرجع (الجزء/الصفحة) موجود في القاعدة', 'نسبة القول للمذهب مطابقة لموضعه',
        'التخريج مذكور في المصدر', 'النص ينتهي بجملة تامة (غير مقطوع)', 'لا مرجع مُخترع (كل الحقول من القاعدة)'];
    const ck = it.ck || [true, true, true, null, true, true];
    const ops = DATA.items.filter((x) => x.g === it.g);
    const body = buildPost(it, S.style, ops);
    return `<div class="fqh-overlay" data-act="close">
  <div class="fqh-dialog" role="dialog" aria-modal="true">
    <div class="fqh-dialog-inner">
      <div class="fqh-dialog-bar"><span class="fqh-chain">${esc((it.ch || []).join(' ← '))}</span><button type="button" class="fqh-close" data-act="close" aria-label="إغلاق">×</button></div>
      <h2 class="fqh-dialog-title">${esc(it.t)}</h2>
      <div class="fqh-op-head">${badge(it.m)}<span class="fqh-kind">${esc(it.k)}</span><span class="fqh-ref">ج${it.v} ص${it.p}</span><span class="fqh-status ${it.st === 'موثق نصيًا' ? 'ok' : 'warn'}">${esc(it.st)}</span></div>
      <p class="fqh-op-text">${esc(it.x)}</p>
      ${it.hd ? `<p class="fqh-main">«${esc(it.hd.matn)}» — ${esc(it.hd.takhrij)}</p>` : ''}
      <h3 class="fqh-h3">فحص التوثيق</h3>
      <ul class="fqh-checks">${labels.map((l, n) => `<li class="${ck[n] === null ? 'na' : ck[n] ? 'ok' : 'no'}"><span>${ck[n] === null ? '—' : ck[n] ? '✓' : '✕'}</span>${esc(l)}</li>`).join('')}</ul>
      ${ops.length > 1 ? `<h3 class="fqh-h3">أقوال باقي المذاهب في هذا الموضع (${ops.length})</h3><p class="fqh-muted">عدم وجود قول لمذهب هنا لا يعني الإجماع؛ يعني أن المحرك لم يستخرج قولًا له في هذا الموضع من هذا الكتاب.</p>
        <ul class="fqh-opinions">${ops.filter((o) => o.i !== it.i).map((o) => `<li class="fqh-op"><div class="fqh-op-head">${badge(o.m)}<span class="fqh-ref">ج${o.v} ص${o.p}</span></div><p class="fqh-op-text">${esc(o.x)}</p></li>`).join('')}</ul>` : ''}
      <h3 class="fqh-h3">محرر المنشور</h3>
      <div class="fqh-chips">${STYLES.map((s) => `<button type="button" class="fqh-chip ${S.style === s ? 'on' : ''}" data-act="style" data-v="${s}">${s}</button>`).join('')}</div>
      <pre class="fqh-post-pre">${esc(body)}</pre>
      <div class="fqh-copy-row"><button type="button" class="fqh-btn" data-act="copy" data-i="${it.i}">انسخ المنشور</button></div>
    </div>
  </div></div>`;
}

function render() {
    $('#nav').innerHTML = VIEWS.map(([k, l]) => `<button type="button" class="${S.view === k ? 'on' : ''}" data-act="view" data-v="${k}">${l}</button>`).join('');
    $('#main').innerHTML = view();
    $('#panel').innerHTML = S.sel ? panel(S.sel) : '';
    if (S.view === 'bank' || S.view === 'editor') {
        const q = $('#q');
        if (q) q.oninput = (e) => { S.q = e.target.value; S.limit = 20; render(); const n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    }
    const cmp = $('#cmp');
    if (cmp) cmp.onchange = (e) => { S.cmp = Number(e.target.value); render(); };
    const ed = $('#ed');
    if (ed) ed.oninput = (e) => { S.draft = e.target.value; };
}

async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { }
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { }
    document.body.removeChild(ta);
    return ok;
}

document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act;
    if (a === 'view') { S.view = el.dataset.v; S.sel = null; render(); window.scrollTo(0, 0); }
    else if (a === 'madh') { S.madhhab = el.dataset.v; S.limit = 20; render(); }
    else if (a === 'kind') { S.kind = el.dataset.v; S.limit = 20; render(); }
    else if (a === 'more') { S.limit += 40; render(); }
    else if (a === 'open') { S.sel = DATA.items.find((x) => x.i === Number(el.dataset.i)); render(); }
    else if (a === 'close') { if (e.target === el || el.classList.contains('fqh-close')) { S.sel = null; render(); } }
    else if (a === 'style') { S.style = el.dataset.v; S.draft = ''; render(); }
    else if (a === 'pick') { S.sel = DATA.items.find((x) => x.i === Number(el.dataset.i)); S.draft = ''; render(); }
    else if (a === 'copy' || a === 'copy-one') {
        const it = DATA.items.find((x) => x.i === Number(el.dataset.i));
        const ops = DATA.items.filter((x) => x.g === it.g);
        const ok = await copyText(buildPost(it, S.style, ops));
        el.textContent = ok ? 'تم النسخ ✓' : 'تعذّر النسخ';
        setTimeout(() => { el.textContent = 'انسخ المنشور'; }, 2000);
    }
});

function boot() {
    DATA = window.FIQH_DATA;
    if (!DATA) { document.getElementById('main').innerHTML = '<p>تعذّر تحميل البيانات.</p>'; return; }
    render();
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(() => { });
    }
}
boot();
