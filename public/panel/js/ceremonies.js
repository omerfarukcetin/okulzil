// Törenler: liste, tören ayarları (alt sayfa) ve tören ekranları. Her değişiklik anında kaydedilir.
'use strict';
(function () {
  const sub = () => App.sub.cer || 'list';
  const go = (s) => { App.sub.cer = s; App.render(); scrollTo(0, 0); };
  const fmtDate = (md) => { const [m, d] = md.split('-').map(Number); return d + ' ' + MONTHS[m - 1]; };

  function summary(c) {
    if (c.mode === 'off') return 'Kapalı';
    const r = c.rule;
    let when = 'Ekranı siz açarsınız';
    if (c.mode === 'auto' && r) {
      const t = r.time === 'afterLast' ? 'son dersten sonra' : r.time;
      when = (r.type === 'weekly' ? 'Her ' + DAYS[r.day].toLowerCase() : 'Her yıl ' + (r.dates || []).map(fmtDate).join(', ')) + ' ' + t;
    }
    const snd = c.soundStart === 'auto' ? (c.mode === 'auto' && c.soundDelay > 0 ? 'ses ' + c.soundDelay + ' dk sonra kendiliğinden' : 'ses kendiliğinden') : 'ses komutla';
    return when + ' · ' + snd;
  }

  // ================= LİSTE =================
  function list(root) {
    const s = App.state;
    const cards = App.config.ceremonies.map((cer) => {
      const open = s.mode === 'ceremony' && s.ceremony.id === cer.id;
      const waiting = open && s.ceremony.waiting;
      let main;
      if (waiting) main = h('button', { class: 'btn primary', type: 'button', onclick: async () => { const r = await api('POST', '/ceremony/go'); if (!r.ok) toast(r.error, true); } }, icon('play', 'sm'), 'Başlat');
      else if (open) main = h('button', { class: 'btn danger', type: 'button', onclick: () => api('POST', '/stop') }, icon('stop', 'sm'), 'Durdur');
      else main = h('button', { class: 'btn sm', type: 'button', disabled: s.mode !== 'normal' || cer.mode === 'off', onclick: async () => { const r = await api('POST', '/ceremonies/' + cer.id + '/start'); if (!r.ok) toast(r.error, true); } }, icon(cer.soundStart === 'auto' ? 'play' : 'monitor', 'sm'), cer.soundStart === 'auto' ? 'Başlat' : 'Ekranı aç');
      return h('div', { class: 'set-row' + (cer.mode === 'off' ? ' muted' : '') },
        h('span', { class: 'sr-ic' }, icon('flag', 'sm')),
        h('button', { class: 'sr-tx', style: { background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }, type: 'button', onclick: () => go('edit:' + cer.id) },
          h('span', { class: 'sr-tt', text: cer.name + (open ? (waiting ? ' · ekran açık' : ' · çalıyor') : '') }),
          h('span', { class: 'sr-st', text: summary(cer) })),
        h('span', { class: 'sr-ctl' }, main, h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': cer.name + ' ayarları', onclick: () => go('edit:' + cer.id) }, icon('right', 'sm'))));
    });
    root.append(pageWrap(pageHead('Törenler', 'Önce ekran açılır, öğretmen işaret verince "Başlat" ile ses çalar.'),
      group('Törenler', [...cards, setRow({ icon: 'plus', title: 'Yeni tören', onClick: addCeremony })], 'Bir törenin ayarlarını açmak için adına dokunun.'),
      group('Ekran', [setRow({ icon: 'monitor', title: 'İstiklal Marşı ekranı', sub: 'Ay yıldız, görsel ya da bayrak videosu; yazılar ve renk', onClick: () => go('anthem') })],
        'Saygı duruşu ekranı her törenin kendi ayarlarındadır.')));
  }

  async function addCeremony() {
    const r = await api('POST', '/ceremonies', { name: 'Yeni tören' });
    if (!r.ok) return toast(r.error, true);
    await App.reloadConfig(false);
    go('edit:' + r.id);
  }

  // ================= TÖREN AYARLARI =================
  function edit(root, id) {
    const cer = App.config.ceremonies.find((x) => x.id === id);
    if (!cer) return go('list');
    const d = cer; // doğrudan düzenlenir, her değişiklik kaydedilir
    d.rule = d.rule || { type: 'weekly', day: 1, time: '08:00', onlySchoolDays: true };
    let enabled = d.mode !== 'off';
    let autoOpen = d.mode === 'auto';
    let tm = null;
    const persist = (now) => {
      clearTimeout(tm);
      const run = async () => {
        if (autoOpen && d.rule.type === 'yearly' && !(d.rule.dates || []).length) return toast('Otomatik açılması için en az bir tarih ekleyin', true);
        d.mode = !enabled ? 'off' : autoOpen ? 'auto' : 'manual';
        await save(api('PUT', '/ceremonies/' + d.id, { name: (d.name || '').trim() || 'Tören', mode: d.mode, rule: d.rule, steps: d.steps, screen: d.screen, soundStart: d.soundStart === 'auto' ? 'auto' : 'command', soundDelay: d.soundDelay || 0 }), 'Kaydedildi');
      };
      if (now) run(); else tm = setTimeout(run, 600);
    };
    const redraw = () => { root.innerHTML = ''; edit(root, id); };

    const name = h('input', { value: d.name });
    name.oninput = () => { d.name = name.value; persist(); };

    // Zamanlama
    const r = d.rule;
    const schedRows = [];
    if (enabled && autoOpen) {
      schedRows.push(h('div', { class: 'set-row stack' }, segmented([['weekly', 'Her hafta'], ['yearly', 'Her yıl belirli günler']], r.type, (v) => { r.type = v; if (v === 'yearly' && !r.dates) r.dates = []; persist(true); redraw(); }, 'block')));
      if (r.type === 'weekly') {
        schedRows.push(h('div', { class: 'set-row stack' }, h('span', { class: 'sr-st', text: 'Gün' }),
          h('div', { class: 'daychips' }, [1, 2, 3, 4, 5, 6, 0].map((n) => h('button', { type: 'button', 'aria-pressed': String(r.day === n), text: DAYS_SHORT[n], onclick: () => { r.day = n; persist(true); redraw(); } })))));
      } else {
        const dd = h('select', { 'aria-label': 'Gün' }, Array.from({ length: 31 }, (_, i) => h('option', { value: i + 1, text: i + 1 })));
        const mm = h('select', { 'aria-label': 'Ay' }, MONTHS.map((m, i) => h('option', { value: i + 1, text: m })));
        schedRows.push(h('div', { class: 'set-row stack' }, h('span', { class: 'sr-st', text: 'Tarihler' }),
          h('div', { class: 'cer-chips' }, (r.dates || []).length ? r.dates.map((md, i) => h('span', { class: 'chip primary' }, fmtDate(md), h('button', { class: 'btn ghost sm', style: { minHeight: '22px', padding: '0 4px' }, type: 'button', 'aria-label': fmtDate(md) + ' kaldır', onclick: () => { r.dates.splice(i, 1); persist(true); redraw(); } }, icon('x', 'sm')))) : h('span', { class: 'muted small', text: 'Henüz tarih yok' })),
          h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { style: { width: '84px' } }, dd), h('div', { class: 'grow' }, mm),
            h('button', { class: 'btn', type: 'button', onclick: () => { const v = pad(mm.value) + '-' + pad(dd.value); r.dates = r.dates || []; if (!r.dates.includes(v)) r.dates.push(v); persist(true); redraw(); } }, icon('plus', 'sm'), 'Ekle'))));
      }
      const afterLast = r.time === 'afterLast';
      const time = h('input', { type: 'time', value: afterLast ? '15:00' : r.time || '08:00', disabled: afterLast, 'aria-label': 'Saat' });
      time.onchange = () => { r.time = time.value; persist(true); };
      schedRows.push(
        setRow({ title: 'Ekranın açılacağı saat', control: time }),
        switchRow('Son ders bitince aç', null, afterLast, (v) => { r.time = v ? 'afterLast' : time.value || '15:00'; persist(true); redraw(); }),
        switchRow('Sadece ders günlerinde', 'Kapalıysa hafta sonu ve tatilde de açılır (örn. 10 Kasım)', r.onlySchoolDays !== false, (v) => { r.onlySchoolDays = v; persist(true); }));
    }

    // Ses
    const delay = h('input', { type: 'number', min: 0, max: 120, value: d.soundDelay || 0, 'aria-label': 'Dakika' });
    delay.onchange = () => { d.soundDelay = Math.max(0, Number(delay.value) || 0); persist(true); };

    // Adımlar
    const stepRows = d.steps.map((st, i) => {
      const type = h('select', { 'aria-label': (i + 1) + '. adım' }, Object.entries(STEP_NAMES).map(([v, n]) => h('option', { value: v, text: n, selected: st.type === v })));
      const sec = h('input', { type: 'number', min: 5, max: 600, value: st.seconds || 60, disabled: st.type === 'anthem', 'aria-label': 'Süre (saniye)' });
      type.onchange = () => { st.type = type.value; if (st.type === 'anthem') delete st.seconds; else st.seconds = Number(sec.value) || 60; persist(true); redraw(); };
      sec.onchange = () => { st.seconds = Math.max(5, Math.min(600, Number(sec.value) || 60)); persist(true); };
      const waitCb = i > 0 ? (() => { const cb = h('input', { type: 'checkbox', checked: !!st.wait }); cb.onchange = () => { st.wait = cb.checked; persist(true); }; return h('label', { class: 'row small muted', style: { gap: '8px' } }, cb, 'Bu adımdan önce öğretmen komutunu bekle'); })() : null;
      return h('div', { class: 'set-row stack' },
        h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('span', { class: 'sr-tt', style: { width: '24px' }, text: i + 1 }), h('div', { class: 'grow' }, type),
          h('div', { style: { width: '84px' } }, sec), h('span', { class: 'small muted', text: 'sn' }),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Adımı sil', disabled: d.steps.length < 2, onclick: () => { d.steps.splice(i, 1); persist(true); redraw(); } }, icon('trash', 'sm'))),
        waitCb);
    });

    // Saygı duruşu ekranı
    const hasSaygi = d.steps.some((x) => x.type !== 'anthem');
    let screenGroup = null;
    if (hasSaygi) {
      const S = d.screen = { bg: '#121212', kicker: '', title: 'Saygı Duruşu', message: '', image: null, grayscale: false, showSteps: true, ...(d.screen || {}) };
      const title = h('input', { value: S.title }); title.oninput = () => { S.title = title.value; persist(); };
      const kick = h('input', { value: S.kicker, placeholder: 'Boşsa tarih ve saat yazar' }); kick.oninput = () => { S.kicker = kick.value; persist(); };
      const msg = h('textarea', { rows: 3, value: S.message }); msg.oninput = () => { S.message = msg.value; persist(); };
      const bg = h('input', { type: 'color', value: S.bg, 'aria-label': 'Arka plan rengi' }); bg.onchange = () => { S.bg = bg.value; persist(true); };
      screenGroup = group('Saygı duruşu ekranı', [
        inputRow('Başlık', null, title), inputRow('Üst yazı', null, kick), inputRow('Mesaj', null, msg),
        padBox(h('div', { class: 'img-pick' }, h('div', { class: 'img-box dark' }, S.image ? h('img', { src: mediaUrl(S.image), alt: '' }) : 'Görsel yok'),
          h('div', { class: 'row' },
            h('button', { class: 'btn sm', type: 'button', onclick: async () => {
              const [f] = await pickFile('image/*'); if (!f) return;
              const res = await upload('/image/upload?name=' + encodeURIComponent(f.name), f);
              if (!res.ok) return toast(res.error, true);
              S.image = res.file; persist(true); redraw();
            } }, icon('upload', 'sm'), S.image ? 'Değiştir' : 'Görsel seç'),
            S.image ? h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { S.image = null; persist(true); redraw(); } }, 'Kaldır') : null))),
        switchRow('Görseli siyah-beyaz göster', null, S.grayscale, (v) => { S.grayscale = v; persist(true); }),
        switchRow('Adımları ve geri sayımı göster', null, S.showSteps !== false, (v) => { S.showSteps = v; persist(true); }),
        setRow({ title: 'Arka plan rengi', control: bg })], 'Önizlemek için töreni "Ekranı aç" ile açın; ses komut gelene kadar çalmaz.');
    }

    root.append(pageWrap(pageHead(d.name || 'Tören', summary(d), { back: { label: 'Törenler', onClick: () => go('list') } }),
      group('Genel', [inputRow('Tören adı', null, name),
        switchRow('Etkin', 'Kapalı törenler otomatik açılmaz ve ana sayfada görünmez', enabled, (v) => { enabled = v; persist(true); redraw(); })]),
      enabled ? group('Zamanlama', [switchRow('Saatinde kendisi açılsın', 'Kapalıysa ekranı siz açarsınız', autoOpen, (v) => { autoOpen = v; persist(true); redraw(); }), ...schedRows]) : null,
      group('Ses ne zaman başlasın?', [
        h('div', { class: 'set-row stack' }, segmented([['command', 'Öğretmen komutuyla'], ['auto', 'Kendiliğinden']], d.soundStart === 'auto' ? 'auto' : 'command', (v) => { d.soundStart = v; persist(true); redraw(); }, 'block'),
          h('span', { class: 'sr-st', text: d.soundStart === 'auto' ? 'Ekran açılınca ses de başlar.' : 'Ekran açılır, ses ancak "Başlat"a basılınca çalar.' })),
        d.soundStart === 'auto' && autoOpen ? setRow({ title: 'Ekran açıldıktan kaç dakika sonra', sub: 'Örn. 10 Kasım: ekran 09:00, siren 09:05', control: delay }) : null]),
      group('Adımlar', [...stepRows, setRow({ icon: 'plus', title: 'Adım ekle', onClick: () => { d.steps.push({ type: 'silence', seconds: 60 }); persist(true); redraw(); } })]),
      screenGroup,
      group(null, [setRow({ icon: 'trash', title: 'Töreni sil', danger: true, onClick: async () => {
        if (!(await confirmBox({ title: d.name + ' silinsin mi?', text: 'Tören ve ayarları kalıcı olarak silinir.', ok: 'Sil', danger: true }))) return;
        await save(api('DELETE', '/ceremonies/' + d.id), 'Silindi');
        await App.reloadConfig(false);
        go('list');
      } })])));
  }

  // ================= İSTİKLAL MARŞI EKRANI =================
  const ANTHEM_DEF = { bg: '#C8102E', kicker: 'LÜTFEN AYAĞA KALKINIZ', title: 'İstiklal Marşı', showCeremonyName: true, visual: 'flag', image: null, video: null, showProgress: true };
  function anthem(root) {
    const dsp = App.config.display;
    const a = { ...ANTHEM_DEF, ...(dsp.anthemScreen || {}) };
    const putA = (patch) => { Object.assign(a, patch); dsp.anthemScreen = { ...a }; return save(api('PUT', '/display', { anthemScreen: patch }), 'Kaydedildi'); };
    const kick = h('input', { value: a.kicker });
    const title = h('input', { value: a.title });
    const bg = h('input', { type: 'color', value: a.bg, 'aria-label': 'Arka plan rengi' }); bg.onchange = () => putA({ bg: bg.value });
    const isVid = a.visual === 'video';
    const file = isVid ? a.video : a.image;
    const prog = h('div', { class: 'small muted' });
    const visualRows = (a.visual === 'image' || isVid) ? [padBox(h('div', { class: 'img-pick' },
      h('div', { class: 'img-box dark' }, file ? (isVid ? h('video', { src: mediaUrl(file), muted: true, autoplay: true, loop: true, playsinline: true }) : h('img', { src: mediaUrl(file), alt: '' })) : (isVid ? 'Video yok' : 'Görsel yok')),
      h('div', {}, h('div', { class: 'row' },
        h('button', { class: 'btn sm primary', type: 'button', onclick: async () => {
          const [f] = await pickFile(isVid ? 'video/mp4,video/webm' : 'image/*'); if (!f) return;
          const r = await upload('/image/upload?name=' + encodeURIComponent(f.name), f, (p) => { prog.textContent = 'Yükleniyor %' + Math.round(p * 100); });
          prog.textContent = '';
          if (!r.ok) return toast(r.error, true);
          await putA({ [isVid ? 'video' : 'image']: r.file }); App.render();
        } }, icon('upload', 'sm'), file ? 'Değiştir' : isVid ? 'Video seç' : 'Görsel seç'),
        file ? h('button', { class: 'btn sm ghost', type: 'button', onclick: async () => { await putA({ [isVid ? 'video' : 'image']: null }); App.render(); } }, 'Kaldır') : null),
        h('div', { class: 'small muted', style: { marginTop: '6px' }, text: isVid ? 'Tam ekran ve sessiz oynar; marş sesi ayrıca çalar.' : 'Örn. bayrak fotoğrafı ya da okul amblemi.' }), prog)))] : [];
    const frame = h('iframe', { class: 'preview-frame', title: 'Önizleme', src: '/pano/?preview=1&demo=anthem' });
    const reloadPreview = () => setTimeout(() => { frame.src = '/pano/?preview=1&demo=anthem&t=' + Date.now(); }, 400);
    root.append(h('div', { class: 'page wide' }, pageHead('İstiklal Marşı ekranı', 'Bütün törenlerde marş çalarken TV\'de görünür.', { back: { label: 'Törenler', onClick: () => go('list') } }),
      h('div', { class: 'look-layout' }, h('div', {},
        group('Görsel', [
          h('div', { class: 'set-row stack' }, segmented([['flag', 'Ay yıldız'], ['image', 'Görsel'], ['video', 'Bayrak videosu'], ['none', 'Sadece yazı']], a.visual, async (v) => { await putA({ visual: v }); App.render(); }, 'block')),
          ...visualRows]),
        group('Yazılar', [
          inputRow('Üst yazı', null, kick, (v) => putA({ kicker: v }).then(reloadPreview)),
          inputRow('Başlık', null, title, (v) => putA({ title: v.trim() || 'İstiklal Marşı' }).then(reloadPreview)),
          switchRow('Başlığın altında tören adı', null, a.showCeremonyName, (v) => putA({ showCeremonyName: v })),
          switchRow('İlerleme çubuğu', 'Marşın ne kadarının çaldığını gösterir', a.showProgress, (v) => putA({ showProgress: v })),
          setRow({ title: 'Arka plan rengi', control: bg })])),
      h('div', { class: 'preview' }, group('Önizleme', [padBox(frame)])))));
  }

  function render(root) {
    const s = sub();
    if (s.startsWith('edit:')) return edit(root, s.slice(5));
    if (s === 'anthem') return anthem(root);
    list(root);
  }
  App.pages.cer = {
    render,
    // Düzenleme sırasında yeniden çizme (yazılanlar kaybolmasın); listede canlı güncelle
    onState: () => { if (sub() === 'list') App.render(); },
    leave: () => { App.sub.cer = 'list'; }
  };
})();
