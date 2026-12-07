// Duyurular sayfası: duyuru, nöbetçi, menü, kayan yazı ve medya
'use strict';
(function () {
  let saveTimer = null;
  function saveBoard() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const b = App.config.board;
      await save(api('PUT', '/board', {
        announcements: b.announcements.map((x) => x.trim()).filter(Boolean),
        duty: b.duty.filter((x) => x.place.trim() || x.name.trim()).map((x) => ({ place: x.place.trim() || '—', name: x.name.trim() })),
        menu: b.menu.map((x) => x.trim()).filter(Boolean),
        ticker: (b.ticker || '').trim(),
        countdowns: b.countdowns.filter((x) => x.date).map((x) => ({ title: x.title.trim() || 'Etkinlik', date: x.date }))
      }), 'TV\'de yayında');
    }, 700);
  }

  // Satır satır liste düzenleyici
  function rowsEditor({ list, make, empty, addLabel, cols }) {
    const box = h('div', { class: 'list-rows' });
    const draw = () => {
      box.innerHTML = '';
      if (!list.length) box.append(h('div', { class: 'muted small', text: empty }));
      list.forEach((item, i) => {
        const inputs = cols.map(([key, ph, w, type]) => {
          const inp = h('input', { type: type || 'text', value: key ? item[key] : item, placeholder: ph, 'aria-label': ph, style: w ? { maxWidth: w } : null });
          inp.addEventListener(type === 'date' ? 'change' : 'input', () => { if (key) item[key] = inp.value; else list[i] = inp.value; saveBoard(); });
          return inp;
        });
        box.append(h('div', { class: 'list-row' }, h('span', { class: 'num', text: i + 1 }), inputs,
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Satırı sil', onclick: () => { list.splice(i, 1); draw(); saveBoard(); } }, icon('trash', 'sm'))));
      });
      box.append(h('button', { class: 'btn sm', style: { alignSelf: 'flex-start' }, type: 'button', onclick: () => { list.push(make()); draw(); const ins = box.querySelectorAll('input'); if (ins.length) ins[ins.length - cols.length].focus(); } }, icon('plus', 'sm'), addLabel));
    };
    draw();
    return box;
  }

  function render(root) {
    const b = App.config.board;
    b.announcements = b.announcements || [];
    b.duty = b.duty || [];
    b.menu = b.menu || [];
    b.countdowns = b.countdowns || [];
    const ticker = h('input', { value: b.ticker || '', placeholder: 'Örn. Yarın veli toplantısı 14:00\'te' });
    ticker.oninput = () => { b.ticker = ticker.value; saveBoard(); };
    root.append(pageWrap(pageHead('Duyurular', 'TV\'de görünen içerik. Yazdıklarınız birkaç saniye içinde TV\'ye yansır.'),
      group('Duyurular', [padBox(rowsEditor({ list: b.announcements, make: () => '', empty: 'Henüz duyuru yok.', addLabel: 'Duyuru ekle', cols: [[null, 'Duyuru metni']] }))], 'TV\'de sırayla 10 saniyede bir değişir.'),
      group('Kayan yazı', [h('div', { class: 'set-row stack' }, ticker)]),
      group('Nöbetçi öğretmenler', [padBox(rowsEditor({ list: b.duty, make: () => ({ place: '', name: '' }), empty: 'Henüz nöbetçi yok.', addLabel: 'Nöbetçi ekle', cols: [['place', 'Yer (örn. Zemin kat)', '160px'], ['name', 'Öğretmen']] }))]),
      group('Günün menüsü', [padBox(rowsEditor({ list: b.menu, make: () => '', empty: 'Menü girilmedi.', addLabel: 'Yemek ekle', cols: [[null, 'Yemek']] }))]),
      group('Geri sayımlar', [padBox(rowsEditor({ list: b.countdowns, make: () => ({ title: '', date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) }), empty: 'Henüz geri sayım yok.', addLabel: 'Geri sayım ekle', cols: [['title', 'Etkinlik (örn. LGS)'], ['date', 'Tarih', '170px', 'date']] }))], 'En yakın ikisi TV\'de görünür: "LGS · 187 gün".'),
      quoteGroup(),
      mediaGroup(),
      h('p', { class: 'group-foot', style: { marginTop: '18px' } }, 'Bu kutuların TV\'de görünüp görünmeyeceği: ', h('button', { class: 'back', style: { display: 'inline-flex', margin: 0 }, type: 'button', onclick: () => App.go('set', 'tv') }, 'Ayarlar › TV ekranı'))));
  }

  // ---------- Günün sözü (içerik) ----------
  function quoteGroup() {
    const q = { enabled: true, kinds: 'both', showMeaning: true, custom: [], ...(App.config.quote || {}) };
    const putQ = (patch, msg) => { Object.assign(q, patch); App.config.quote = { ...q }; return save(api('PUT', '/quote', patch), msg === undefined ? 'Kaydedildi' : msg); };
    const today = App.state.quote;
    let saveT = null;
    const custom = q.custom.map((x) => ({ ...x }));
    const saveCustom = () => { clearTimeout(saveT); saveT = setTimeout(() => putQ({ custom: custom.filter((x) => x.text.trim()) }), 700); };
    const box = h('div', { class: 'list-rows' });
    const draw = () => {
      box.innerHTML = '';
      custom.forEach((x, i) => {
        const t = h('input', { value: x.text, placeholder: 'Söz', 'aria-label': 'Söz' }); t.oninput = () => { x.text = t.value; saveCustom(); };
        const m = h('input', { value: x.meaning, placeholder: 'Anlamı (isteğe bağlı)', 'aria-label': 'Anlamı' }); m.oninput = () => { x.meaning = m.value; saveCustom(); };
        box.append(h('div', { class: 'list-row', style: { flexWrap: 'wrap' } }, h('div', { class: 'grow', style: { minWidth: '160px' } }, t), h('div', { class: 'grow', style: { minWidth: '160px' } }, m),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sil', onclick: () => { custom.splice(i, 1); draw(); saveCustom(); } }, icon('trash', 'sm'))));
      });
      box.append(h('button', { class: 'btn sm', style: { alignSelf: 'flex-start' }, type: 'button', onclick: () => { custom.push({ text: '', meaning: '' }); draw(); } }, icon('plus', 'sm'), 'Kendi sözünü ekle'));
    };
    draw();
    return group('Günün sözü', [
      setRow({ icon: 'quote', title: today ? today.text : 'TV\'de kapalı', sub: today ? (today.meaning || today.kind) : 'Açmak için: Ayarlar › TV ekranı › Günün sözü' }),
      selectRow('Neler gösterilsin?', null, [['both', 'Atasözü ve deyim'], ['atasozu', 'Sadece atasözü'], ['deyim', 'Sadece deyim'], ['custom', 'Sadece benim sözlerim']], q.kinds, (v) => putQ({ kinds: v })),
      switchRow('Anlamını da göster', null, q.showMeaning !== false, (v) => putQ({ showMeaning: v })),
      h('div', { class: 'set-row stack' }, h('span', { class: 'sr-tt', text: 'Kendi sözlerim' }), h('span', { class: 'sr-st', text: 'Eklediğiniz sözler de sıraya girer (örn. Atatürk\'ün sözleri, okulun sloganı).' }), box)]);
  }

  // ---------- Medya ----------
  function mediaGroup() {
    const c = App.config;
    const prog = h('div', { class: 'progress hidden' }, h('div'));
    const progText = h('div', { class: 'small muted' });
    const doUpload = async (files) => {
      const errs = [];
      prog.classList.remove('hidden');
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const r = await upload('/media/upload?name=' + encodeURIComponent(f.name), f, (p) => {
          prog.firstChild.style.width = Math.round(p * 100) + '%';
          progText.textContent = (files.length > 1 ? (i + 1) + '/' + files.length + ' · ' : '') + f.name + ' · %' + Math.round(p * 100);
        });
        if (!r.ok) errs.push(f.name + ': ' + r.error);
      }
      prog.classList.add('hidden'); progText.textContent = '';
      if (errs.length) toast(errs.join(' · '), true); else toast('Yüklendi');
      await App.reloadConfig();
    };
    const dz = h('div', { class: 'dropzone' },
      icon('upload', 'lg'), h('div', { style: { marginTop: '6px', fontWeight: 600 }, text: 'Video, resim ya da afişleri buraya sürükleyin' }),
      h('div', { class: 'small', text: 'MP4, WEBM, JPG, PNG, WEBP, GIF · videolar her zaman sessiz oynar' }),
      h('button', { class: 'btn primary', type: 'button', onclick: async () => { const fs = await pickFile('image/*,video/mp4,video/webm', true); if (fs.length) doUpload(fs); } }, 'Dosya seç'),
      prog, progText);
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('drag'); doUpload([...e.dataTransfer.files]); });

    const list = c.media || [];
    const saveMedia = () => save(api('PUT', '/media', { items: list.map((m) => ({ id: m.id, duration: m.duration, enabled: m.enabled !== false })) }));
    const items = h('div', {}, list.map((m, i) => {
      const thumb = m.type === 'image' ? h('img', { class: 'thumb', src: mediaUrl(m.file), alt: '' }) : h('video', { class: 'thumb', src: mediaUrl(m.file) + '#t=1', muted: true, preload: 'metadata' });
      if (thumb.tagName === 'VIDEO') thumb.muted = true;
      const ctrl = h('div', { class: 'media-ctrl' });
      if (m.type === 'image') {
        const dur = h('input', { type: 'number', min: 3, max: 600, value: m.duration || 10, 'aria-label': 'Gösterim süresi (saniye)' });
        dur.onchange = () => { m.duration = Math.max(3, Math.min(600, Number(dur.value) || 10)); saveMedia(); };
        ctrl.append(dur, h('span', { class: 'small muted', text: 'sn' }));
      } else ctrl.append(h('span', { class: 'chip', text: 'Video · sessiz' }));
      const on = h('input', { type: 'checkbox', checked: m.enabled !== false });
      on.onchange = () => { m.enabled = on.checked; saveMedia().then(() => App.render()); };
      ctrl.append(h('label', { class: 'row small', style: { gap: '6px' } }, on, 'Yayında'),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Yukarı', disabled: i === 0, onclick: () => { list.splice(i - 1, 0, list.splice(i, 1)[0]); saveMedia(); App.render(); } }, icon('up', 'sm')),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Aşağı', disabled: i === list.length - 1, onclick: () => { list.splice(i + 1, 0, list.splice(i, 1)[0]); saveMedia(); App.render(); } }, icon('down', 'sm')),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Sil', onclick: async () => {
          if (!(await confirmBox({ title: m.name + ' silinsin mi?', text: 'Dosya kalıcı olarak silinir.', ok: 'Sil', danger: true }))) return;
          await save(api('DELETE', '/media/' + m.id), 'Silindi'); App.reloadConfig();
        } }, icon('trash', 'sm')));
      return h('div', { class: 'media-item' + (m.enabled === false ? ' off' : '') }, thumb, h('div', {}, h('div', { class: 'media-title', text: m.name }), h('div', { class: 'small muted', text: (m.type === 'image' ? 'Resim / afiş' : 'Video') + ' · ' + (i + 1) + '. sırada' }), ctrl));
    }));

    const d = c.display;
    let hint = null;
    if (list.length && d.layout === 'classic') {
      hint = h('div', { class: 'notice', style: { marginTop: '12px', marginBottom: 0 } }, icon('info'), h('div', {}, h('b', { text: 'Medya TV\'de görünmüyor' }), 'TV şu an Klasik düzende. ', h('br'),
        h('button', { class: 'btn sm', style: { marginTop: '8px' }, type: 'button', onclick: async () => { await save(api('PUT', '/display', { layout: 'media' }), 'Düzen: Medya + bilgi'); App.reloadConfig(); } }, 'Medya + bilgi düzenine geç')));
    }
    return group('Medya', [padBox(dz, hint, list.length ? h('div', { style: { marginTop: '8px' } }, items) : null)], 'Etkinlik videoları, resimler ve afişler TV\'de sırayla gösterilir.');
  }

  App.pages.board = { render };
})();
