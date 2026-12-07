// Zil sayfası: bugünün programı, program düzenleme, hızlı oluşturucu, günün akışı
'use strict';
(function () {
  let editing = null; // düzenlenen program kimliği
  let draft = null; // kaydedilmemiş programlar
  let dirty = false;

  // ---------- Hızlı oluşturucu (sihirbaz da kullanır) ----------
  App.genLessons = function (o) {
    const lessons = [];
    let t = toMin(o.start);
    for (let i = 1; i <= o.count; i++) {
      lessons.push({ start: fromMin(t), end: fromMin(t + o.len) });
      t += o.len;
      if (i < o.count) t += i === o.lunchAfter ? o.lunchLen : o.brk;
    }
    return lessons;
  };
  App.genForm = function (init, onChange) {
    const o = { start: '08:10', len: 40, brk: 10, count: 8, lunchAfter: 5, lunchLen: 40, ...init };
    const num = (k, min, max) => {
      const i = h('input', { type: 'number', min, max, value: o[k] });
      i.oninput = () => { o[k] = Math.max(min, Math.min(max, Number(i.value) || min)); onChange(o); };
      return i;
    };
    const start = h('input', { type: 'time', value: o.start });
    start.oninput = () => { if (start.value) { o.start = start.value; onChange(o); } };
    const el = h('div', { class: 'gen-grid' },
      field('İlk ders başlangıcı', start),
      field('Ders süresi (dk)', num('len', 10, 120)),
      field('Teneffüs (dk)', num('brk', 0, 60)),
      field('Ders sayısı', num('count', 1, 14)),
      field('Öğle arası kaçıncı dersten sonra', num('lunchAfter', 0, 14), '0 = öğle arası yok'),
      field('Öğle arası (dk)', num('lunchLen', 0, 120)));
    return { el, get: () => o };
  };
  App.lessonPreview = function (lessons) {
    return h('div', { class: 'timeline' }, lessons.map((l, i) => h('div', { class: 'tl-item' }, h('span', { class: 't', text: l.start }), h('span', { class: 'l', text: (i + 1) + '. ders' }), h('span', { class: 'muted', text: l.end }))));
  };

  function render(root) {
    const c = App.config;
    if (!draft) draft = JSON.parse(JSON.stringify(c.programs));
    if (!editing || !draft[editing]) editing = c.activeProgram;
    const s = App.state;
    root.append(pageWrap(
      pageHead('Zil', 'Ders saatleri ve hangi gün hangi programın çalacağı'),
      group('Bugün', [
        setRow({ icon: 'bell', title: s.day.schoolDay ? s.day.programName : 'Bugün ders yok', sub: s.day.schoolDay ? sourceText(s.day) : s.day.reason }),
        s.day.schoolDay ? h('div', { class: 'set-row stack' }, h('span', { class: 'sr-st', text: 'Sadece bugün için başka program seç:' }),
          segmented(Object.entries(c.programs).map(([id, p]) => [id, p.name]), s.day.programId, async (id) => { await save(api('POST', '/program/today', { program: id }), 'Bugün: ' + c.programs[id].name); }, 'block')) : null]),
      rulesGroups(),
      editorGroup(),
      timelineGroup()));
  }

  function sourceText(day) {
    const src = day.programSource;
    if (src === 'today') return 'Bugün için elle seçildi';
    if (src === 'range') return '"' + (day.programSourceLabel || day.programName) + '" tarih aralığından';
    if (src === 'weekday') return DAYS[serverNow().getDay()] + ' günleri için ayarlı program';
    return 'Varsayılan program';
  }

  // Haftanın günlerine ve tarih aralıklarına program atama (anında kaydedilir)
  function rulesGroups() {
    const c = App.config;
    const progs = Object.entries(c.programs);
    const dp = { ...(c.dayPrograms || {}) };
    const ranges = (c.rangePrograms || []).map((r) => ({ ...r }));
    let tm = null;
    const saveRules = (now) => {
      c.dayPrograms = { ...dp };
      c.rangePrograms = ranges.map((r) => ({ ...r }));
      clearTimeout(tm);
      const doIt = () => save(api('PUT', '/program-rules', { dayPrograms: dp, rangePrograms: ranges }), 'Kaydedildi');
      if (now) return doIt();
      tm = setTimeout(doIt, 600);
    };
    const days = [1, 2, 3, 4, 5, 6, 0].filter((n) => c.weekdays.includes(n));
    const dayRows = days.map((n) => selectRow(DAYS[n], null,
      [['', 'Varsayılan (' + c.programs[c.activeProgram].name + ')'], ...progs.map(([id, p]) => [id, p.name])], dp[n] || '',
      (v) => { if (v) dp[n] = v; else delete dp[n]; saveRules(true); }));
    const rangeBox = h('div');
    const drawRanges = () => {
      rangeBox.replaceChildren(group('Tarih aralığına göre', [
        ...ranges.map((r, i) => {
          const from = h('input', { type: 'date', value: r.from, 'aria-label': 'Başlangıç' });
          const to = h('input', { type: 'date', value: r.to, 'aria-label': 'Bitiş' });
          const sel = h('select', { 'aria-label': 'Program' }, progs.map(([id, p]) => h('option', { value: id, text: p.name, selected: r.program === id })));
          const name = h('input', { value: r.name || '', placeholder: 'Ad (örn. Sınav haftası)', 'aria-label': 'Ad' });
          from.onchange = () => { r.from = from.value; saveRules(true); };
          to.onchange = () => { r.to = to.value; saveRules(true); };
          sel.onchange = () => { r.program = sel.value; saveRules(true); };
          name.oninput = () => { r.name = name.value; saveRules(); };
          return h('div', { class: 'set-row stack' },
            h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, name), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sil', onclick: () => { ranges.splice(i, 1); drawRanges(); saveRules(true); } }, icon('trash', 'sm'))),
            h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, from), h('span', { class: 'muted', text: '→' }), h('div', { class: 'grow' }, to)),
            sel);
        }),
        setRow({ icon: 'plus', title: 'Tarih aralığı ekle', sub: 'Örn. sınav haftası boyunca "Sınav günü" programı', onClick: () => {
          const t = serverNow().toISOString().slice(0, 10);
          ranges.push({ from: t, to: t, program: (progs.find(([id]) => id !== c.activeProgram) || progs[0])[0], name: '' });
          drawRanges(); saveRules(true);
        } })], 'Öncelik: bugüne seçim › tarih aralığı › haftanın günü › varsayılan.'));
    };
    drawRanges();
    return [group('Haftanın günlerine göre', dayRows), rangeBox];
  }

  // Ders saatleri: tek istisna, kaydet çubuğuyla kaydedilir
  function editorGroup() {
    const c = App.config;
    const p = draft[editing];
    const box = h('div');
    const markDirty = () => { if (!dirty) { dirty = true; drawBar(); } };
    const bar = h('div');
    const drawBar = () => bar.replaceChildren(dirty ? saveBar(doSave, () => { draft = null; dirty = false; App.render(); }) : null);
    const doSave = async (extra) => {
      for (const x of Object.values(draft)) x.lessons.sort((a, b) => a.start.localeCompare(b.start));
      const r = await save(api('PUT', '/programs', { programs: draft, ...(extra && extra.activeProgram ? extra : {}) }));
      if (r.ok) { draft = null; dirty = false; await App.reloadConfig(); }
    };
    const name = h('input', { value: p.name });
    name.oninput = () => { p.name = name.value; markDirty(); };
    const off = h('input', { type: 'number', min: 0, max: 10, value: p.teacherBellOffset || 0, 'aria-label': 'Dakika' });
    off.oninput = () => { p.teacherBellOffset = Math.max(0, Math.min(10, Number(off.value) || 0)); markDirty(); };
    const rows = h('div', { class: 'set-pad list-rows' });
    const drawRows = () => {
      rows.innerHTML = '';
      p.lessons.forEach((l, i) => {
        if (i > 0) {
          const gap = toMin(l.start) - toMin(p.lessons[i - 1].end);
          rows.append(h('div', { class: 'lesson-gap', text: gap >= 30 ? gap + ' dk öğle arası' : gap > 0 ? gap + ' dk teneffüs' : gap < 0 ? '⚠ önceki dersle çakışıyor' : 'ara yok' }));
        }
        const st = h('input', { type: 'time', value: l.start, 'aria-label': (i + 1) + '. ders giriş' });
        const en = h('input', { type: 'time', value: l.end, 'aria-label': (i + 1) + '. ders çıkış' });
        st.onchange = () => { l.start = st.value; markDirty(); drawRows(); };
        en.onchange = () => { l.end = en.value; markDirty(); drawRows(); };
        rows.append(h('div', { class: 'lesson-row' }, h('span', { class: 'n', text: (i + 1) + '. ders' }), st, en,
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': (i + 1) + '. dersi sil', onclick: () => { p.lessons.splice(i, 1); markDirty(); drawRows(); } }, icon('trash', 'sm'))));
      });
      if (!p.lessons.length) rows.append(h('div', { class: 'muted', text: 'Ders yok. "Hızlı oluştur" ile saatleri tek seferde girin.' }));
    };
    drawRows();
    const isActive = editing === c.activeProgram;
    box.append(
      group('Programlar', [
        h('div', { class: 'set-row stack' }, segmented(Object.entries(draft).map(([id, x]) => [id, x.name + (id === c.activeProgram ? ' ★' : '')]), editing, (id) => { editing = id; App.render(); }, 'block')),
        inputRow('Program adı', null, name),
        setRow({ title: 'Öğretmen zili', sub: 'Dersten kaç dakika önce (0 = çalmaz)', control: off }),
        switchRow('Sessiz program', 'Zil çalmaz, sadece TV\'de geri sayım (sınav günleri için)', p.silent, (v) => { p.silent = v; markDirty(); }),
        isActive ? setRow({ title: 'Varsayılan program', value: 'Evet ★' }) : setRow({ icon: 'check', title: 'Varsayılan program yap', sub: 'Kural yoksa her gün bu program çalar', onClick: () => doSave({ activeProgram: editing }) }),
        setRow({ icon: 'plus', title: 'Yeni program', sub: 'Şu anki programın kopyası olarak', onClick: () => addProgram(markDirty) }),
        !isActive && Object.keys(draft).length > 1 ? setRow({ icon: 'trash', title: 'Bu programı sil', danger: true, onClick: async () => {
          if (!(await confirmBox({ title: p.name + ' silinsin mi?', text: 'Bu program kalıcı olarak silinir.', ok: 'Sil', danger: true }))) return;
          delete draft[editing]; editing = c.activeProgram; doSave();
        } }) : null]),
      group('Ders saatleri · ' + p.name, [rows,
        setRow({ icon: 'plus', title: 'Ders ekle', onClick: () => { const last = p.lessons[p.lessons.length - 1]; p.lessons.push(last ? { start: fromMin(toMin(last.end) + 10), end: fromMin(toMin(last.end) + 50) } : { start: '08:10', end: '08:50' }); markDirty(); drawRows(); } }),
        setRow({ icon: 'wand', title: 'Hızlı oluştur', sub: 'Ders süresi ve teneffüslerden saatleri hesaplar', onClick: () => genSheet(p, () => { markDirty(); drawRows(); }) })],
      'Ders saatlerindeki değişiklikler "Kaydet"e basınca geçerli olur.'),
      bar);
    drawBar();
    return box;
  }

  function addProgram(markDirty) {
    const name = h('input', { placeholder: 'Örn. Cuma programı' });
    let s;
    const ok = () => {
      const n = name.value.trim();
      if (!n) return name.focus();
      const id = 'p' + Date.now().toString(36);
      draft[id] = { name: n, teacherBellOffset: draft[editing].teacherBellOffset || 0, silent: false, lessons: JSON.parse(JSON.stringify(draft[editing].lessons)) };
      editing = id;
      dirty = true;
      s.close();
      App.render();
    };
    s = sheet({ title: 'Yeni program', size: 'sm', body: field('Program adı', name, 'Şu an açık olan programın saatleri kopyalanır.'), foot: [h('button', { class: 'btn', type: 'button', text: 'Vazgeç', onclick: () => s.close() }), h('button', { class: 'btn primary', type: 'button', text: 'Oluştur', onclick: ok })] });
  }

  function genSheet(p, done) {
    const prev = h('div');
    const form = App.genForm({ start: p.lessons[0] ? p.lessons[0].start : '08:10' }, (o) => { prev.replaceChildren(App.lessonPreview(App.genLessons(o))); });
    prev.append(App.lessonPreview(App.genLessons(form.get())));
    let s;
    s = sheet({
      title: 'Hızlı oluştur',
      body: [form.el, h('div', { class: 'section-title', text: 'Önizleme' }), prev],
      foot: [h('button', { class: 'btn', type: 'button', text: 'Vazgeç', onclick: () => s.close() }),
        h('button', { class: 'btn primary', type: 'button', text: 'Saatleri uygula', onclick: () => { p.lessons = App.genLessons(form.get()); s.close(); done(); } })]
    });
  }

  function timelineGroup() {
    const s = App.state;
    const d = serverNow();
    const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    const items = s.day.events.filter((e) => e.kind !== 'music');
    let nextMarked = false;
    const list = h('div', { class: 'set-pad timeline' }, items.map((e) => {
      const past = e.time <= hm;
      const isNext = !past && !nextMarked && (nextMarked = true);
      return h('div', { class: 'tl-item' + (past ? ' past' : '') + (isNext ? ' now' : '') },
        h('span', { class: 't', text: e.time }), h('span', { class: 'l', text: e.label }),
        s.skipNext === e.key ? h('span', { class: 'chip warn', text: 'atlanacak' }) : e.kind === 'ceremony' ? h('span', { class: 'chip primary', text: 'Tören' }) : null);
    }));
    const det = h('details', { class: 'group-card' }, h('summary', { class: 'set-row link', style: { listStyle: 'none' } }, h('span', { class: 'sr-ic' }, icon('list', 'sm')),
      h('span', { class: 'sr-tx' }, h('span', { class: 'sr-tt', text: 'Bugünün akışı' }), h('span', { class: 'sr-st', text: items.length + ' olay · ' + (s.day.schoolDay ? s.day.programName : s.day.reason) })), icon('down', 'sm chev')),
      items.length ? list : h('div', { class: 'set-pad muted', text: 'Bugün zil yok.' }));
    if (timelineOpen) det.open = true;
    det.addEventListener('toggle', () => { timelineOpen = det.open; });
    return h('section', { class: 'group' }, h('h2', { class: 'group-title', text: 'Günün akışı' }), det);
  }
  let timelineOpen = false;

  // Kaydedilmemiş değişiklik yoksa canlı durumla yeniden çiz
  App.pages.bell = {
    render,
    onState: () => { if (!dirty) { draft = null; App.render(); } },
    leave: () => { draft = null; dirty = false; }
  };
})();
