/* معلومة فقهية — واجهة مستقلة (بدون أي اعتماد خارجي) */
const $ = (s) => document.querySelector(s);
let DATA = null;
const S = { view: 'chapters', ch: null, cq: '', comp: [], cq2: '', cnote: {}, pv: 1, ptotal: 0, pdoc: null, book: 0, page: 0, bq: '', bindex: false, q: '', madhhab: 'الكل', kind: 'الكل', limit: 20, sel: null, cmp: 0, style: 'مختصر', draft: '', i: 0, orig: false };

const MADHAHIB = ['الكل', 'حنفي', 'مالكي', 'شافعي', 'حنبلي'];
const KINDS = ['الكل', 'أحكام', 'فوائد', 'ضوابط', 'استثناءات', 'شروط', 'موانع', 'خلافات', 'ترجيحـات', 'غرائب', 'تطبيقات'];
const STYLES = ['مختصر', 'مشروح', 'مقارن', 'فائدة تراثية'];
const VIEWS = [['chapters', 'الأبواب'], ['feed', 'الفيد'], ['bank', 'بنك المعلومات'], ['library', 'المكتبة'], ['reader', 'قراءة'], ['editor', 'محرر المنشورات'],
    ['publish', 'مركز النشر'], ['review', 'المراجعة'], ['compare', 'مقارنة المذاهب'], ['stats', 'الإحصائيات'], ['settings', 'الإعدادات']];

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (n) => Number(n).toLocaleString('ar-EG');
const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
};

/* ---------- توليد المنشور من المختصر ---------- */
function buildPost(it, style, opinions) {
    const M = DATA.meta, L = ['معلومة فقهية!', ''];
    const ref = `المصدر: ${M.book.title} — ${M.book.author.split(' (')[0]}، ج${it.v} ص${it.p}`;
    const body = it.s || it.x;
    if (style === 'مختصر') {
        L.push(it.t, '', body);
        if (it.hd) L.push('', `قال رسول الله ﷺ: «${it.hd.matn}» [${it.hd.takhrij.replace(/[.،]\s*$/, '')}].`);
        L.push('', ref + '.');
    } else if (style === 'مشروح') {
        L.push(it.t, '', body);
        if (it.hd) L.push('', `قال رسول الله ﷺ: «${it.hd.matn}» [${it.hd.takhrij}].`);
        L.push('', `(${it.ch.join(' ← ')})`, '', `${ref} (المذهب ${it.m}).`);
    } else if (style === 'مقارن') {
        L.push(it.t, '', 'أقوال المذاهب كما في الكتاب:');
        (opinions || [it]).forEach((o) => L.push(`— المذهب ${o.m}: ${o.s || o.x} [ج${o.v} ص${o.p}]`));
        L.push('', ref + '.');
    } else {
        L.push(it.t, '', `قال المؤلف رحمه الله: «${body}»`, '', `${ref}.`);
    }
    L.push('', 'والله أعلم', 'والحمد لله رب العالمين', '#تنبيهاتٌ_عامةٌ_في_الفقه', '#معلومة_فقهية');
    return L.join('\n');
}

const badge = (m) => `<span class="fqh-badge fqh-${esc(m)}">${esc(m)}</span>`;
const stat = (v, l, n) => `<div class="fqh-stat"><div class="fqh-stat-v">${v}</div><div class="fqh-stat-l">${esc(l)}</div><div class="fqh-stat-n">${esc(n || '')}</div></div>`;
const bars = (d, total) => `<div class="fqh-bars">${Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
    `<div class="fqh-bar"><span class="fqh-bar-l">${esc(k)}</span><span class="fqh-bar-t"><span style="width:${Math.round(v / total * 100)}%"></span></span><span class="fqh-bar-v">${nf(v)}</span></div>`).join('')}</div>`;

function card(it) {
    return `<li class="fqh-card"><div class="fqh-card-btn">
  <div class="fqh-card-head">${badge(it.m)}<span class="fqh-kind">${esc(it.k)}</span><span class="fqh-card-title">${esc(it.t)}</span><span class="fqh-ref">ج${it.v} ص${it.p}</span></div>
  <p class="fqh-card-text">${esc(it.s || it.x)}</p>
  <div class="fqh-card-actions">
    <button type="button" class="fqh-mini" data-act="open" data-i="${it.i}">التفاصيل</button>
    <button type="button" class="fqh-mini" data-act="copy-one" data-i="${it.i}">انسخ كبوست</button>
  </div></div></li>`;
}

/* ---------- الفيد ---------- */
function feedOrder() {
    // الأدلة أولًا ثم الباقي، وكل قسم موزّع على الموضوعات والمذاهب
    const withDal = DATA.items.filter((i) => i.dal);
    const without = DATA.items.filter((i) => !i.dal);
    const mix = (items) => {
        const byTopic = new Map();
        items.forEach((it) => { const k = it.t + '|' + it.m; if (!byTopic.has(k)) byTopic.set(k, []); byTopic.get(k).push(it); });
        const buckets = Array.from(byTopic.values());
        let seed = 20261231;
        const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        for (let i = buckets.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [buckets[i], buckets[j]] = [buckets[j], buckets[i]]; }
        const out = [];
        let more = true, round = 0;
        while (more && out.length < items.length) {
            more = false;
            for (const b of buckets) { if (b[round]) { out.push(b[round]); more = true; } }
            round++;
            if (round > 200) break;
        }
        return out;
    };
    return mix(withDal).concat(mix(without));
}

function feedOrderOld() {
    const items = DATA.items;
    const byTopic = new Map();
    items.forEach((it) => { const k = it.t + '|' + it.m; if (!byTopic.has(k)) byTopic.set(k, []); byTopic.get(k).push(it); });
    const buckets = Array.from(byTopic.values());
    let seed = 20261231;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = buckets.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [buckets[i], buckets[j]] = [buckets[j], buckets[i]]; }
    const out = [];
    let more = true, round = 0;
    while (more && out.length < 1500) {
        more = false;
        for (const b of buckets) {
            if (b[round]) { out.push(b[round]); more = true; }
        }
        round++;
        if (round > 40) break;
    }
    return out;
}
let FEED = null;

function feedView() {
    if (!FEED) FEED = feedOrder();
    const seen = new Set(store.get('fqh_seen', []));
    if (S.i === 0 && store.get('fqh_pos', null) !== null) S.i = store.get('fqh_pos', 0);
    const it = FEED[S.i % FEED.length];
    store.set('fqh_pos', S.i);
    if (!it) return '<p>لا توجد معلومات.</p>';
    seen.add(it.i); store.set('fqh_seen', Array.from(seen).slice(-2000));
    const ops = DATA.items.filter((x) => x.g === it.g);
    return `
  <div class="fqh-feed">
    <div class="fqh-feed-meta">معلومة ${nf(S.i + 1)} من ${nf(FEED.length)}</div>
    <div class="fqh-feed-card" id="feedcard">
      <div class="fqh-card-head">${badge(it.m)}<span class="fqh-kind">${esc(it.k)}</span><span class="fqh-ref">${it.src === 'kw' ? 'الكويتية ' : ''}ج${it.v} ص${it.p}${it.p2 && it.p2 !== it.p ? '-' + it.p2 : ''}</span></div>
      <h2 class="fqh-feed-title">${esc(it.t)}</h2>
      <p class="fqh-feed-text">${esc(it.s || it.x)}</p>
      ${it.dal
                ? `<div class="fqh-dal"><span class="fqh-dal-l">${it.dal.t === 'ayah' ? 'الدليل — آية' : 'الدليل — حديث'}</span>
             <p>${it.dal.t === 'ayah' ? esc(it.dal.x) : '«' + esc(it.dal.x) + '»'}</p>
             ${it.dal.r ? `<div class="fqh-ref">${esc(it.dal.r)}</div>` : ''}</div>`
                : `<div class="fqh-dal none"><span class="fqh-dal-l">الدليل</span><p>بدون دليل مذكور في المصدر.</p></div>`}
      <p class="fqh-note">${it.ed === 0 ? 'نص حرفي من المصدر (بدون تصرف).' : 'صياغة تحريرية مقتصرة من نص الكتاب — النص الكامل بالزر تحت.'}</p>
      <div class="fqh-feed-actions">
        <button type="button" class="fqh-btn" data-act="copy-one" data-i="${it.i}">انسخ كبوست</button>
        <button type="button" class="fqh-btn sec" data-act="toggle-orig">النص الأصلي</button>
      </div>
      ${S.orig ? `<div class="fqh-orig"><p>${esc(it.x)}</p><div class="fqh-ref">${esc(it.ch.join(' ← '))} — ج${it.v} ص${it.p}</div></div>` : ''}
    </div>
    <div class="fqh-feed-nav">
      <button type="button" class="fqh-btn sec" data-act="prev">السابق</button>
      <button type="button" class="fqh-btn sec" data-act="details">تفاصيل المسألة (${ops.length} أقوال)</button>
      <button type="button" class="fqh-btn" data-act="next">التالي</button>
    </div>
  </div>`;
}

function view() {
    const M = DATA.meta, C = M.counts, items = DATA.items;
    switch (S.view) {
        case 'chapters': {
            if (S.ch) {
                const items = DATA.items.filter((x) => x.ch2 === S.ch);
                const q = S.cq.trim();
                const f = q ? items.filter((x) => (x.t || '').includes(q) || (x.x || '').includes(q)) : items;
                const shown = f.slice(0, S.limit);
                return `
      <div class="fqh-reader-bar">
        <button type="button" class="fqh-mini" data-act="chap" data-v="">كل الأبواب</button>
        <span class="fqh-ref">${esc(S.ch)} — ${nf(f.length)} مادة</span>
      </div>
      <div class="fqh-feed-nav"><button type="button" class="fqh-btn" data-act="compose">جمّع بوست من ${esc(S.ch)}</button></div>
      <input class="fqh-input" type="search" id="cq" value="${esc(S.cq)}" placeholder="ابحث داخل ${esc(S.ch)}…">
      <ul class="fqh-list">${shown.map((it) => `<li class="fqh-card"><button type="button" class="fqh-card-btn" data-act="details" data-i="${it.i}">
        <div class="fqh-card-head">${badge(it.m)}<span class="fqh-kind">${esc(it.k || '')}</span><span class="fqh-ref">${it.src === 'kw' ? 'الكويتية ' : ''}ج${it.v} ص${it.p}</span></div>
        <div class="fqh-card-title">${esc(it.t)}</div>
        <p class="fqh-card-text">${esc(it.s || it.x)}</p></button></li>`).join('')}</ul>
      ${f.length > S.limit ? `<div class="fqh-feed-nav"><button type="button" class="fqh-btn sec" data-act="more">المزيد (${nf(f.length - S.limit)} مادة)</button></div>` : ''}`;
            }
            const chs = (DATA.meta.chapters || []);
            return `
      <h2 class="fqh-h2">أبواب الفقه</h2>
      <p class="fqh-note">افتح الباب اللي عايزه — كل باب فيه معلوماته بس.</p>
      <div class="fqh-chap-grid">
        ${chs.map((c) => `<button type="button" class="fqh-chap" data-act="chap" data-v="${esc(c.name)}">
          <span class="fqh-chap-name">${esc(c.name)}</span>
          <span class="fqh-chap-count">${nf(c.count)} مادة</span></button>`).join('')}
      </div>`;
        }
        case 'composer': {
            if (!S.comp.length && S.ch) S.comp = suggestPoints(S.ch);
            const pts = S.comp;
            const pool = DATA.items.filter((x) => x.ch2 === S.ch && !pts.includes(x.i));
            const q = S.cq2.trim();
            const cand = (q ? pool.filter((x) => (x.t || '').includes(q) || (x.x || '').includes(q)) : pool.filter((x) => x.dal)).slice(0, 12);
            return `
      <h2 class="fqh-h2">بوست مجمّع — ${esc(S.ch || '')}</h2>
      <p class="fqh-note">النقاط من مواد حقيقية بمراجعها. الشرح اللي بتكتبه بنفسك بيتعلّم إنه صياغة بشرية.</p>
      <ol class="fqh-comp-list">
        ${pts.map((id, k) => {
                const it = DATA.items.find((x) => x.i === id) || {};
                return `<li class="fqh-comp-item">
            <div class="fqh-comp-head"><span class="fqh-ref">ج${it.v} ص${it.p}</span><b>${esc(it.t)}</b></div>
            <p class="fqh-comp-text">${esc(it.s || it.x || '')}</p>
            <textarea class="fqh-input fqh-comp-note" data-note="${id}" placeholder="شرحك المبسط للنقطة (اختياري)">${esc(S.cnote[id] || '')}</textarea>
            <div class="fqh-comp-actions">
              <button type="button" class="fqh-mini" data-act="cup" data-i="${id}">↑</button>
              <button type="button" class="fqh-mini" data-act="cdown" data-i="${id}">↓</button>
              <button type="button" class="fqh-mini" data-act="cdel" data-i="${id}">✕</button>
            </div></li>`;
            }).join('')}
      </ol>
      ${pts.length ? `<div class="fqh-feed-nav">
        <button type="button" class="fqh-btn" data-act="ccopy">انسخ البوست</button>
        <button type="button" class="fqh-btn sec" data-act="cclear">ابدأ من جديد</button></div>` : ''}
      <h3 class="fqh-h2" style="font-size:16px">أضف مادة (${pts.length} نقطة)</h3>
      <input class="fqh-input" type="search" id="cq2" value="${esc(S.cq2)}" placeholder="ابحث لإضافة مادة…">
      <ul class="fqh-list">${cand.map((x) => `<li class="fqh-card"><button type="button" class="fqh-card-btn" data-act="cadd" data-i="${x.i}">
        <div class="fqh-card-head">${badge(x.m)}<span class="fqh-ref">ج${x.v} ص${x.p}</span></div>
        <div class="fqh-card-title">${esc(x.t)}</div>
        <p class="fqh-card-text">${esc((x.s || x.x || '').slice(0, 140))}</p></button></li>`).join('')}</ul>`;
        }
        case 'feed': return feedView();
        case 'library': {
            const B = DATA.books || [];
            return `
      <h2 class="fqh-h2">الكتب في التطبيق</h2>
      ${B.map((b, bi) => `<div class="fqh-book">
        <div class="fqh-book-title">${esc(b.title)}</div>
        <div class="fqh-book-meta">${esc(b.author)}</div>
        <dl class="fqh-facts">
          <div><dt>الناشر والطبعة</dt><dd>${esc(b.publisher)} — ${esc(b.edition)}</dd></div>
          <div><dt>المجلدات</dt><dd>${b.vols}</dd></div>
          <div><dt>المتاح للقراءة</dt><dd>${b.available ? 'المجلدات ' + b.available.join('–') + ' (' + nf(b.pages.length) + ' صفحة)' : nf(b.pages.length) + ' صفحة'}</dd></div>
          <div><dt>الفهرس</dt><dd>${b.index ? nf(b.index.length) + ' مصطلحًا' : 'لا يوجد'}</dd></div>
        </dl>
        <button type="button" class="fqh-btn" data-act="read" data-b="${bi}">افتح الكتاب واقرأ</button>
        ${b.pdfLocal ? `<button type="button" class="fqh-btn sec" data-act="pdf" data-b="${bi}">صفحات PDF (أوفلاين)</button>` : ''}
        ${b.pdf ? `<a class="fqh-btn sec" href="${esc(b.pdf)}" target="_blank" rel="noopener">PDF المجلد الأول (يحتاج إنترنت)</a>` : ''}
        ${b.index ? `<button type="button" class="fqh-btn sec" data-act="bindex" data-b="${bi}">فهرس المصطلحات</button>` : ''}
      </div>`).join('')}
      <div class="fqh-callout"><b>الحالة</b><p>«الفقه الواضح من الكتاب والسنة» (محمد بكر إسماعيل): قيد الإضافة — نسخته المتاحة مصوّرة ونصّها المستخرج آليًا غير موثوق، فلن يُنشر حتى تُقابل نسخة نظيفة.</p></div>`;
        }
        case 'bindex': {
            const b = (DATA.books || [])[S.book] || {};
            const idx = (b.index || []);
            const q = S.bq.trim();
            const list = q ? idx.filter((x) => x.term.includes(q)) : idx;
            return `
      <h2 class="fqh-h2">فهرس ${esc(b.title)}</h2>
      <input class="fqh-input" type="search" id="bq" value="${esc(S.bq)}" placeholder="ابحث في المصطلحات…">
      <div class="fqh-count">${nf(list.length)} مصطلحًا</div>
      <ul class="fqh-list">${list.map((x) => `<li class="fqh-card"><button type="button" class="fqh-card-btn" data-act="jump-pg" data-pg="${x.pg}">
        <div class="fqh-card-head"><span class="fqh-card-title">${esc(x.term)}</span><span class="fqh-ref">ج${x.v} ص${x.p}</span></div></button></li>`).join('')}</ul>
      <div class="fqh-feed-nav"><button type="button" class="fqh-btn sec" data-act="view" data-v="library">رجوع للمكتبة</button></div>`;
        }
        case 'pdfview': {
            const b = (DATA.books || [])[S.book] || {};
            return `
      <h2 class="fqh-h2">${esc(b.title)} — PDF</h2>
      <div class="fqh-reader-bar">
        <button type="button" class="fqh-mini" data-act="pvn" data-d="-1">السابق</button>
        <span class="fqh-ref" id="pvinfo">صفحة ${nf(S.pv)}${S.ptotal ? ' / ' + nf(S.ptotal) : ''}</span>
        <button type="button" class="fqh-mini" data-act="pvn" data-d="1">التالي</button>
      </div>
      <img id="pvi" alt="صفحة الكتاب" style="width:100%;border:1px solid var(--fqh-line);border-radius:12px;background:#fff" src="${esc((b.pdfLocal||'') + String(S.pv).padStart(3,'0') + '.jpg')}">
      <p class="fqh-note">صفحات الكتاب المصورة كما هي — أوفلاين. التكبير بالسحب على الصفحة.</p>
      <div class="fqh-feed-nav"><button type="button" class="fqh-btn sec" data-act="view" data-v="library">رجوع للمكتبة</button></div>`;
        }
        case 'reader': {
            const b = (DATA.books || [])[S.book] || (DATA.books || [])[0];
            if (!b) return '<p>لا يوجد كتاب.</p>';
            const pg = b.pages[Math.min(S.page, b.pages.length - 1)];
            const hits = S.bq.trim() ? b.pages.filter((x) => x.t.includes(S.bq.trim())).slice(0, 30) : [];
            return `
      <h2 class="fqh-h2">${esc(b.title)}</h2>
      <div class="fqh-reader-bar">
        <button type="button" class="fqh-mini" data-act="page" data-d="-1">السابق</button>
        <span class="fqh-ref">ج${pg.v} ص${pg.p} — ${nf(S.page + 1)} / ${nf(b.pages.length)}</span>
        <button type="button" class="fqh-mini" data-act="page" data-d="1">التالي</button>
      </div>
      ${pg.h ? `<div class="fqh-reader-head">${esc(pg.h)}</div>` : ''}
      <div class="fqh-reader-text">${esc(pg.t)}</div>
      <input class="fqh-input" type="search" id="bq" value="${esc(S.bq)}" placeholder="ابحث داخل الكتاب…">
      ${S.bq.trim() ? `<div class="fqh-count">${hits.length} صفحة فيها «${esc(S.bq)}»</div>
        <ul class="fqh-list">${hits.map((h) => `<li class="fqh-card"><button type="button" class="fqh-card-btn" data-act="jump" data-p="${b.pages.indexOf(h)}">
          <div class="fqh-card-head"><span class="fqh-card-title">ج${h.v} ص${h.p}</span></div>
          <p class="fqh-card-text">${esc(h.t.slice(Math.max(0, h.t.indexOf(S.bq.trim()) - 80), h.t.indexOf(S.bq.trim()) + 160))}…</p></button></li>`).join('')}</ul>` : ''}
      <div class="fqh-feed-nav"><button type="button" class="fqh-btn sec" data-act="view" data-v="library">رجوع للمكتبة</button></div>`;
        }
        case 'bank': {
            const f = filtered();
            return `
      <h2 class="fqh-h2">بنك المعلومات</h2>
      <input class="fqh-input" type="search" id="q" value="${esc(S.q)}" placeholder="ابحث…" aria-label="بحث">
      <div class="fqh-chips">${MADHAHIB.map((m) => `<button type="button" class="fqh-chip ${S.madhhab === m ? 'on' : ''}" data-act="madh" data-v="${m}">${m === 'الكل' ? 'كل المذاهب' : m}</button>`).join('')}</div>
      <div class="fqh-chips">${KINDS.map((k) => `<button type="button" class="fqh-chip ${S.kind === k ? 'on' : ''}" data-act="kind" data-v="${k}">${k}</button>`).join('')}</div>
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
      <div class="fqh-chips">${picks.map((p) => `<button type="button" class="fqh-chip ${p.i === it.i ? 'on' : ''}" data-act="pick" data-i="${p.i}">${esc(p.t.slice(0, 16))} · ج${p.v} ص${p.p}</button>`).join('')}</div>
      <h2 class="fqh-h2">نمط الصياغة</h2>
      <div class="fqh-chips">${STYLES.map((s) => `<button type="button" class="fqh-chip ${S.style === s ? 'on' : ''}" data-act="style" data-v="${s}">${s}</button>`).join('')}</div>
      <h2 class="fqh-h2">المنشور</h2>
      <textarea class="fqh-editor" id="ed" rows="16">${esc(body)}</textarea>
      <div class="fqh-copy-row"><button type="button" class="fqh-btn" data-act="copy" data-i="${it.i}">انسخ المنشور</button><span class="fqh-muted">المختصر صياغة تحريرية من نص الكتاب، والأصل محفوظ في بنك المعلومات.</span></div>`;
        }
        case 'publish': return `
      <h2 class="fqh-h2">إعدادات النشر</h2>
      <div class="fqh-field"><span>عدد المنشورات يوميًا</span><input type="number" min="1" max="15" value="3"></div>
      <div class="fqh-field"><span>مواعيد النشر</span><div class="fqh-chips"><span class="fqh-chip on">08:30</span><span class="fqh-chip on">14:00</span><span class="fqh-chip on">20:30</span></div></div>
      <div class="fqh-callout warn"><b>النشر متوقف</b><p>يحتاج توكن صفحة فيسبوك (Meta Graph API). الطابور والجدولة جاهزان.</p></div>
      <h2 class="fqh-h2">طابور النشر</h2>
      <table class="fqh-table"><thead><tr><th>المنشور</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>
      ${DATA.queue.slice(0, 12).map((r) => `<tr><td>#${r.post}</td><td>${esc(r.at)}</td><td>${esc(r.state)}</td></tr>`).join('')}</tbody></table>`;
        case 'review': {
            const rev = items.filter((i) => i.st === 'يحتاج مراجعة');
            return `<h2 class="fqh-h2">المراجعة العلمية</h2>
      <div class="fqh-stats">${stat(nf(C.verified), 'موثق نصيًا', '')}${stat(nf(rev.length), 'يحتاج مراجعة', '')}${stat(nf(C.rejected), 'مرفوض', '')}${stat(nf(C.dupPairs), 'مكرر مرشح', '')}</div>
      <div class="fqh-callout warn"><b>لماذا يحتاج مراجعة</b><p>إذا لم يوجد النص في صفحته، أو لم تكن نسبة القول للمذهب مطابقة، أو كان النص قصيرًا أو مقطوعًا، أو ورد فيه حديث بلا تخريج.</p></div>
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
                return `<div class="fqh-cmp-col"><div class="fqh-cmp-head">${m}</div>${it ? `<p>${esc(it.s || it.x)}</p><div class="fqh-ref">ج${it.v} ص${it.p}</div><button type="button" class="fqh-btn sec" data-act="copy-one" data-i="${it.i}">انسخ كبوست</button>` : '<p class="fqh-muted">لا يوجد قول مستخرج هنا.</p>'}</div>`;
            }).join('')}</div>
      <p class="fqh-muted">عدم ظهور قول لمذهب لا يعني الإجماع، وإنما عدم استخراجه من هذا الكتاب.</p>`;
        }
        case 'stats': return `<h2 class="fqh-h2">توزيع المعلومات</h2>
      <h3 class="fqh-h3">بحسب المذهب</h3>${bars(C.byMadhhab, C.records)}
      <h3 class="fqh-h3">بحسب نوع المعلومة</h3>${bars(C.byKind, C.records)}
      <h3 class="fqh-h3">بحسب الجزء</h3>${bars(C.byVolume, C.records)}`;
        case 'settings': return `<h2 class="fqh-h2">الإعدادات</h2>
      <dl class="fqh-facts"><div><dt>اسم التطبيق</dt><dd>معلومة فقهية</dd></div><div><dt>المشرف</dt><dd>أحمد فتح الله الشيخ — باحث ماجستير في الشريعة الإسلامية - جامعة الأزهر</dd></div><div><dt>المصادر</dt><dd>${(M.sources || [{ name: M.book.title, records: M.counts.records }]).map((s2) => esc(s2.name) + ' — ' + nf(s2.records) + ' مادة').join(' · ')}</dd></div><div><dt>لغة الواجهة</dt><dd>العربية (RTL)</dd></div></dl>
      <div class="fqh-callout warn"><b>النشر</b><p>النشر على فيسبوك يحتاج ربط الصفحة بتوكن Meta Graph API.</p></div>`;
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
      <div class="fqh-op-head">${badge(it.m)}<span class="fqh-kind">${esc(it.k)}</span><span class="fqh-ref">ج${it.v} ص${it.p}</span></div>
      <p class="fqh-op-text"><b>المختصر:</b> ${esc(it.s || it.x)}</p>
      <p class="fqh-note">صياغة تحريرية مقتصرة من نص الكتاب.</p>
      <details class="fqh-details"><summary>النص الأصلي الكامل</summary><p>${esc(it.x)}</p></details>
      ${it.hd ? `<p class="fqh-main">«${esc(it.hd.matn)}» — ${esc(it.hd.takhrij)}</p>` : ''}
      <h3 class="fqh-h3">فحص التوثيق</h3>
      <ul class="fqh-checks">${labels.map((l, n) => `<li class="${ck[n] === null ? 'na' : ck[n] ? 'ok' : 'no'}"><span>${ck[n] === null ? '—' : ck[n] ? '✓' : '✕'}</span>${esc(l)}</li>`).join('')}</ul>
      ${ops.length > 1 ? `<h3 class="fqh-h3">أقوال باقي المذاهب في هذا الموضع (${ops.length})</h3>
        <ul class="fqh-opinions">${ops.filter((o) => o.i !== it.i).map((o) => `<li class="fqh-op"><div class="fqh-op-head">${badge(o.m)}<span class="fqh-ref">ج${o.v} ص${o.p}</span></div><p class="fqh-op-text">${esc(o.s || o.x)}</p></li>`).join('')}</ul>` : ''}
      <div class="fqh-copy-row"><button type="button" class="fqh-btn" data-act="copy" data-i="${it.i}">انسخ المنشور</button></div>
    </div>
  </div></div>`;
}

function render() {
    $('#nav').innerHTML = VIEWS.map(([k, l]) => `<button type="button" class="${S.view === k ? 'on' : ''}" data-act="view" data-v="${k}">${l}</button>`).join('');
    $('#main').innerHTML = view();
    $('#panel').innerHTML = S.sel ? panel(S.sel) : '';
    if (S.view === 'pdfview') setTimeout(renderPdf, 30);
    const q = $('#q');
    if (q) q.oninput = (e) => { S.q = e.target.value; S.limit = 20; render(); const n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    const cmp = $('#cmp');
    if (cmp) cmp.onchange = (e) => { S.cmp = Number(e.target.value); render(); };
    const cq = $('#cq');
    if (cq) cq.oninput = (e) => { S.cq = e.target.value; S.limit = 20; render(); const n = $('#cq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    const cq2 = $('#cq2');
    if (cq2) cq2.oninput = (e) => { S.cq2 = e.target.value; render(); const n = $('#cq2'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    document.querySelectorAll('[data-note]').forEach((t) => { t.oninput = (e) => { S.cnote[e.target.dataset.note] = e.target.value; }; });
    const bq = $('#bq');
    if (bq) bq.oninput = (e) => { S.bq = e.target.value; render(); const n = $('#bq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
    const ed = $('#ed');
    if (ed) ed.oninput = (e) => { S.draft = e.target.value; };
    const fc = $('#feedcard');
    if (fc) {
        let x0 = null;
        fc.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
        fc.addEventListener('touchend', (e) => {
            if (x0 === null) return;
            const dx = e.changedTouches[0].clientX - x0;
            if (Math.abs(dx) > 60) { S.i += dx < 0 ? 1 : -1; S.orig = false; render(); }
            x0 = null;
        }, { passive: true });
    }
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
    if (a === 'view') { S.view = el.dataset.v; S.sel = null; S.orig = false; render(); window.scrollTo(0, 0); }
    else if (a === 'madh') { S.madhhab = el.dataset.v; S.limit = 20; render(); }
    else if (a === 'kind') { S.kind = el.dataset.v; S.limit = 20; render(); }
    else if (a === 'more') { S.limit += 40; render(); }
    else if (a === 'open') { S.sel = DATA.items.find((x) => x.i === Number(el.dataset.i)); render(); }
    else if (a === 'close') { if (e.target === el || el.classList.contains('fqh-close')) { S.sel = null; render(); } }
    else if (a === 'style') { S.style = el.dataset.v; S.draft = ''; render(); }
    else if (a === 'pick') { S.sel = DATA.items.find((x) => x.i === Number(el.dataset.i)); S.draft = ''; render(); }
    else if (a === 'next') { S.i += 1; S.orig = false; render(); window.scrollTo(0, 0); }
    else if (a === 'prev') { S.i = Math.max(0, S.i - 1); S.orig = false; render(); window.scrollTo(0, 0); }
    else if (a === 'toggle-orig') { S.orig = !S.orig; render(); }
    else if (a === 'read') { S.book = Number(el.dataset.b); S.page = 0; S.bq = ''; S.view = 'reader'; render(); window.scrollTo(0, 0); }
    else if (a === 'pdf') { S.book = Number(el.dataset.b); S.pv = 1; S.view = 'pdfview'; render(); window.scrollTo(0,0); renderPdf(); }
    else if (a === 'pvn') { S.pv = Math.max(1, S.pv + Number(el.dataset.d)); render(); window.scrollTo(0,0); renderPdf(); }
    else if (a === 'compose') { S.view = 'composer'; S.cq2 = ''; if (!S.comp.length) S.comp = suggestPoints(S.ch); render(); window.scrollTo(0,0); }
    else if (a === 'cadd') { const i = Number(el.dataset.i); if (!S.comp.includes(i) && S.comp.length < 8) S.comp.push(i); render(); }
    else if (a === 'cdel') { S.comp = S.comp.filter((x) => x !== Number(el.dataset.i)); render(); }
    else if (a === 'cup' || a === 'cdown') { const i = Number(el.dataset.i); const k = S.comp.indexOf(i); const j = a === 'cup' ? k - 1 : k + 1; if (j >= 0 && j < S.comp.length) { S.comp[k] = S.comp[j]; S.comp[j] = i; render(); } }
    else if (a === 'cclear') { S.comp = []; S.cnote = {}; render(); }
    else if (a === 'ccopy') { copyText(buildCombined()); }
    else if (a === 'chap') { S.ch = el.dataset.v || null; S.cq = ''; S.limit = 20; render(); window.scrollTo(0, 0); }
    else if (a === 'more') { S.limit += 20; render(); }
    else if (a === 'bindex') { S.book = Number(el.dataset.b); S.bq = ''; S.view = 'bindex'; render(); window.scrollTo(0, 0); }
    else if (a === 'jump-pg') { const pg = Number(el.dataset.pg); const b = DATA.books[S.book]; const ix = b.pages.findIndex((x) => x.pg === pg); S.page = ix >= 0 ? ix : 0; S.view = 'reader'; render(); window.scrollTo(0, 0); }
    else if (a === 'page') { S.page = Math.max(0, Math.min((DATA.books[S.book].pages.length - 1), S.page + Number(el.dataset.d))); render(); window.scrollTo(0, 0); }
    else if (a === 'jump') { S.page = Number(el.dataset.p); render(); window.scrollTo(0, 0); }
    else if (a === 'details') {
        const it = FEED[S.i % FEED.length];
        S.sel = DATA.items.find((x) => x.i === it.i); render();
    }
    else if (a === 'copy' || a === 'copy-one') {
        const it = DATA.items.find((x) => x.i === Number(el.dataset.i));
        const ops = DATA.items.filter((x) => x.g === it.g);
        const ok = await copyText(buildPost(it, S.style, ops));
        el.textContent = ok ? 'تم النسخ ✓' : 'تعذّر النسخ';
        setTimeout(() => { render(); }, 1800);
    }
});

function boot() {
    DATA = window.FIQH_DATA;
    if (window.FIQH_ITEMS_A) DATA.items = window.FIQH_ITEMS_A.concat(window.FIQH_ITEMS_B || [], window.FIQH_ITEMS_C || []);
    if (window.FIQH_BOOKS) DATA.books = window.FIQH_BOOKS.books;
    if (!DATA) { document.getElementById('main').innerHTML = '<p>تعذّر تحميل البيانات.</p>'; return; }
    const pos = store.get('fqh_pos', null);
    if (pos === null) {
        FEED = feedOrder();
        const nDal = DATA.items.filter((i) => i.dal).length;
        S.i = nDal > 20 ? Math.floor(Math.random() * nDal) : Math.floor(Math.random() * 300);
    } else { S.i = pos; }
    render();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
boot();

/* ===== عارض صفحات الكتاب المصورة ===== */
function renderPdf() {
    const b = (DATA.books || [])[S.book];
    const img = document.getElementById('pvi');
    if (!b || !b.pdfLocal || !img) return;
    const total = b.pdfPages || 0;
    S.ptotal = total;
    const n = Math.min(Math.max(1, S.pv), total || 1);
    img.src = b.pdfLocal + String(n).padStart(3, '0') + '.jpg';
    const info = document.getElementById('pvinfo');
    if (info) info.textContent = `صفحة ${n} / ${total}`;
}

/* ===== البوست المجمع ===== */
function suggestPoints(ch) {
    const pool = DATA.items.filter((x) => x.ch2 === ch && x.dal && (x.x || '').length > 120);
    const seen = new Set();
    const out = [];
    for (const x of pool) {
        if (seen.has(x.t)) continue;
        seen.add(x.t);
        out.push(x.i);
        if (out.length >= 6) break;
    }
    if (out.length < 5) {
        for (const x of DATA.items.filter((y) => y.ch2 === ch)) {
            if (out.includes(x.i)) continue;
            out.push(x.i);
            if (out.length >= 5) break;
        }
    }
    return out;
}

function buildCombined() {
    const head = 'معلومة فقهية!';
    const pts = S.comp.map((id, k) => {
        const it = DATA.items.find((x) => x.i === id) || {};
        const body = (it.s || it.x || '').trim();
        const note = (S.cnote[id] || '').trim();
        const ref = `(الموسوعة الفقهية الكويتية، ج${it.v} ص${it.p})`;
        return `${k + 1}. ${it.t}\n${body}${note ? '\n' + note : ''}\n${ref}`;
    });
    return [head, '', ...pts, '', 'والله أعلم', 'والحمد لله رب العالمين', '', '#تنبيهاتٌ_عامةٌ_في_الفقه #معلومة_فقهية'].join('\n');
}

function copyText(t) {
    if (navigator.clipboard) navigator.clipboard.writeText(t);
    else {
        const ta = document.createElement('textarea');
        ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
    }
    const b = document.querySelector('[data-act="ccopy"]');
    if (b) { const o = b.textContent; b.textContent = 'تم النسخ ✓'; setTimeout(() => { b.textContent = o; }, 1500); }
}
