// Duyurular sayfası: duyuru, nöbetçi, menü, kayan yazı ve medya
'use strict';
(function () {
  let saveTimer = null;
  function saveBoard() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const b = App.config.board;
      await save(api('PUT', '/board', {
        announcements: b.announcements.map((x) => ({ text: (x.text || '').trim(), from: x.from || undefined, to: x.to || undefined })).filter((x) => x.text),
        duty: b.duty.filter((x) => x.place.trim() || x.name.trim()).map((x) => ({ place: x.place.trim() || '—', name: x.name.trim() })),
        menu: b.menu.map((x) => x.trim()).filter(Boolean),
        ticker: (b.ticker || '').trim(),
        countdowns: b.countdowns.filter((x) => x.date).map((x) => ({ title: x.title.trim() || 'Etkinlik', date: x.date })),
        achievements: (b.achievements || []).filter((x) => (x.title || '').trim() || (x.who || '').trim())
      }), 'TV\'de yayında');
    }, 700);
  }

  // ---------- Tarih aralığı (duyuru ve medya için) ----------
  const dkey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const todayKey = () => dkey(new Date());
  const shortDay = (k) => { const [, m, d] = k.split('-').map(Number); return d + ' ' + MONTHS[m - 1].slice(0, 3); };
  // 'live' | 'wait' | 'done' | 'always'
  function rangeState(x) {
    const t = todayKey();
    if (!x.from && !x.to) return 'always';
    if (x.from && t < x.from) return 'wait';
    if (x.to && t > x.to) return 'done';
    return 'live';
  }
  function rangeText(x) {
    if (!x.from && !x.to) return 'Her gün';
    if (x.from && x.to) return x.from === x.to ? shortDay(x.from) : shortDay(x.from) + ' – ' + shortDay(x.to);
    return x.from ? shortDay(x.from) + '\'dan itibaren' : shortDay(x.to) + '\'a kadar';
  }
  function dateChip(item, onChange) {
    const st = rangeState(item);
    const label = st === 'done' ? 'Süresi doldu' : st === 'wait' ? 'Bekliyor · ' + rangeText(item) : rangeText(item);
    return h('button', { class: 'date-chip ' + st, type: 'button', title: 'Ne zaman gösterilsin?', onclick: () => editRange(item, onChange) }, icon('calendar', 'sm'), label);
  }
  function editRange(item, onChange) {
    const from = h('input', { type: 'date', value: item.from || '' });
    const to = h('input', { type: 'date', value: item.to || '' });
    const add = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dkey(d); };
    const quick = (label, f, t) => h('button', { class: 'btn sm', type: 'button', onclick: () => { from.value = f; to.value = t; } }, label);
    let sh;
    const done = (clear) => {
      item.from = clear ? undefined : from.value || undefined;
      item.to = clear ? undefined : to.value || undefined;
      if (item.from && item.to && item.to < item.from) { const x = item.from; item.from = item.to; item.to = x; }
      sh.close(); onChange();
    };
    sh = sheet({ title: 'Ne zaman gösterilsin?', size: 'sm',
      body: h('div', { class: 'grid', style: { gap: '14px' } },
        h('p', { class: 'small muted', style: { margin: 0 }, text: 'Bu tarihlerin dışında TV\'de görünmez; tarihi gelince kendiliğinden başlar, bitince kendiliğinden kalkar.' }),
        h('div', { class: 'row', style: { flexWrap: 'wrap' } }, quick('Bugün', add(0), add(0)), quick('Yarın', add(1), add(1)), quick('1 hafta', add(0), add(6)), quick('1 ay', add(0), add(29))),
        field('Başlangıç', from), field('Bitiş (bu gün dahil)', to)),
      foot: [h('button', { class: 'btn', type: 'button', onclick: () => done(true) }, 'Her gün göster'), h('button', { class: 'btn primary', type: 'button', onclick: () => done(false) }, 'Kaydet')] });
  }

  // ---------- Başarı kartları ----------
  function achEditor(list) {
    const box = h('div', { class: 'ach-list' });
    const draw = () => {
      box.innerHTML = '';
      if (!list.length) box.append(h('div', { class: 'muted small', text: 'Henüz başarı kartı yok. Örn. "İl birinciliği · Robotik takımımız".' }));
      list.forEach((a, i) => {
        const inp = (key, ph, tag = 'input') => {
          const e = h(tag, { value: a[key] || '', placeholder: ph, 'aria-label': ph, rows: tag === 'textarea' ? 2 : undefined });
          if (tag === 'textarea') e.value = a[key] || '';
          e.addEventListener('input', () => { a[key] = e.value; saveBoard(); });
          return e;
        };
        const photo = h('button', { class: 'ach-thumb', type: 'button', title: 'Fotoğraf seç' },
          a.photo ? h('img', { src: mediaUrl(a.photo), alt: '' }) : h('span', {}, icon('image'), h('small', { text: 'Fotoğraf' })));
        photo.onclick = async () => {
          const fs = await pickFile('image/*');
          if (!fs.length) return;
          toast('Yükleniyor…');
          const r = await upload('/image/upload?name=' + encodeURIComponent(fs[0].name), fs[0]);
          if (!r.ok) return toast(r.error || 'Yüklenemedi', true);
          a.photo = r.file; saveBoard(); draw();
        };
        const on = h('input', { type: 'checkbox', checked: a.enabled !== false });
        on.onchange = () => { a.enabled = on.checked; saveBoard(); draw(); };
        box.append(h('div', { class: 'ach-item' + (a.enabled === false || ['done', 'wait'].includes(rangeState(a)) ? ' off' : '') },
          photo,
          h('div', { class: 'ach-fields' },
            inp('title', 'Başlık (örn. İl Birinciliği)'),
            inp('who', 'Kim? (örn. Robotik Takımımız · 7-A Ayşe Yılmaz)'),
            inp('text', 'Kısa açıklama (isteğe bağlı)', 'textarea'),
            h('div', { class: 'row', style: { flexWrap: 'wrap', gap: '8px' } },
              dateChip(a, () => { saveBoard(); draw(); }),
              h('label', { class: 'row small', style: { gap: '6px' } }, on, 'Yayında'),
              a.photo ? h('button', { class: 'btn sm', type: 'button', onclick: () => { a.photo = undefined; saveBoard(); draw(); } }, 'Fotoğrafı kaldır') : null,
              h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sil', style: { marginLeft: 'auto' }, onclick: async () => {
                if (!(await confirmBox({ title: 'Başarı kartı silinsin mi?', text: a.title || a.who || '', ok: 'Sil', danger: true }))) return;
                list.splice(i, 1); saveBoard(); draw();
              } }, icon('trash', 'sm'))))));
      });
      box.append(h('button', { class: 'btn sm', style: { alignSelf: 'flex-start' }, type: 'button', onclick: () => {
        list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: '', who: '', text: '', enabled: true });
        draw();
        const ins = box.querySelectorAll('.ach-fields input'); ins[ins.length - 2].focus();
      } }, icon('plus', 'sm'), 'Başarı ekle'));
    };
    draw();
    return box;
  }

  // Duyurular: metin + tarih aralığı
  function annEditor(list) {
    const box = h('div', { class: 'list-rows' });
    const draw = () => {
      box.innerHTML = '';
      if (!list.length) box.append(h('div', { class: 'muted small', text: 'Henüz duyuru yok.' }));
      list.forEach((item, i) => {
        const inp = h('input', { value: item.text || '', placeholder: 'Duyuru metni', 'aria-label': 'Duyuru metni' });
        inp.addEventListener('input', () => { item.text = inp.value; saveBoard(); });
        box.append(h('div', { class: 'list-row ann-row' + (['done', 'wait'].includes(rangeState(item)) ? ' dim' : '') }, h('span', { class: 'num', text: i + 1 }), inp,
          dateChip(item, () => { saveBoard(); draw(); }),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sil', onclick: () => { list.splice(i, 1); draw(); saveBoard(); } }, icon('trash', 'sm'))));
      });
      const expired = list.filter((x) => rangeState(x) === 'done').length;
      box.append(h('div', { class: 'row' },
        h('button', { class: 'btn sm', type: 'button', onclick: () => { list.push({ text: '' }); draw(); const ins = box.querySelectorAll('input'); ins[ins.length - 1].focus(); } }, icon('plus', 'sm'), 'Duyuru ekle'),
        expired ? h('button', { class: 'btn sm', type: 'button', onclick: () => { for (let i = list.length - 1; i >= 0; i--) if (rangeState(list[i]) === 'done') list.splice(i, 1); draw(); saveBoard(); } }, icon('trash', 'sm'), 'Süresi dolan ' + expired + ' duyuruyu sil') : null));
    };
    draw();
    return box;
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
    b.announcements = (b.announcements || []).map((a) => (typeof a === 'string' ? { text: a } : a));
    b.duty = b.duty || [];
    b.menu = b.menu || [];
    b.countdowns = b.countdowns || [];
    b.achievements = b.achievements || [];
    const ticker = h('input', { value: b.ticker || '', placeholder: 'Örn. Yarın veli toplantısı 14:00\'te' });
    ticker.oninput = () => { b.ticker = ticker.value; saveBoard(); };
    root.append(pageWrap(pageHead('Duyurular', 'TV\'de görünen içerik. Yazdıklarınız birkaç saniye içinde TV\'ye yansır.'),
      group('Duyurular', [padBox(annEditor(b.announcements))], 'Tarih vermezseniz her gün görünür. Tarihli duyuru, günü gelince kendiliğinden başlar, bitince kalkar.'),
      group('Başarılar', [padBox(achEditor(b.achievements))], (App.config.display || {}).layout === 'classic'
        ? 'Başarı kartları Medya düzenlerinde görünür; şu an TV Klasik düzende. Ayarlar › TV ekranı › Düzen.'
        : 'TV\'de medyaların arasında 12 saniyelik tebrik kartı olarak gösterilir. Fotoğraf isteğe bağlı.'),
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
  // Medya adı: tıklayıp değiştirilir (bilgi satırında "Sıradaki: ..." olarak görünür)
  function nameInput(m, saveMedia) {
    const inp = h('input', { class: 'media-title', value: m.name || '', maxlength: 80, 'aria-label': 'Medya adı', title: 'Adı değiştirmek için tıklayın' });
    let t = null;
    const commit = () => {
      clearTimeout(t);
      const v = inp.value.trim();
      if (!v) { inp.value = m.name; return; }
      if (v === m.name) return;
      m.name = v;
      saveMedia('Ad kaydedildi');
    };
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(commit, 900); });
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = m.name; inp.blur(); } });
    return h('label', { class: 'media-name' }, inp, icon('edit', 'sm'));
  }

  // Video biçimi ve TV'nin oynatıp oynatamadığına göre açıklama
  function videoLabel(v) {
    if (!v || v.codec === 'unknown') return '';
    const name = { h264: 'H.264', hevc: 'HEVC (H.265)', vp9: 'VP9', av1: 'AV1' }[v.codec] || v.codec;
    return name + (v.profile ? ' ' + v.profile : '') + (v.width ? ' · ' + v.width + '×' + v.height : '');
  }
  function mediaWarning(m) {
    const failed = ((App.state && App.state.mediaErrors) || []).includes(m.id);
    const v = m.video;
    const why = v && v.codec === 'hevc' ? 'Video HEVC (H.265) biçiminde; bu bilgisayar bu biçimi çözemiyor.'
      : v && v.risky ? 'Video ' + videoLabel(v) + ' biçiminde (10 bit ya da yüksek renk); tarayıcılar bu türü çözemiyor.'
      : null;
    const fix = 'Çözüm: telefondan WhatsApp ile kendinize gönderip oradan kaydedin ya da HandBrake ile "Fast 1080p30" ayarında MP4\'e çevirip yeniden yükleyin.';
    if (failed) {
      const reason = ((App.state.mediaErrorReasons || {})[m.id]) || '';
      return h('div', { class: 'small', style: { color: 'var(--bad)', marginTop: '4px' } },
        h('b', { text: 'TV bu dosyayı oynatamadı, atlıyor. ' }), (why || (reason ? 'Hata: ' + reason + '. ' : '')) + ' ' + (m.type === 'video' ? fix : 'Dosya bozuk olabilir; yeniden yükleyin.'));
    }
    if (v && v.risky) return h('div', { class: 'small', style: { color: 'var(--warn)', marginTop: '4px' }, text: 'Dikkat: ' + why + ' TV oynatamazsa atlar. ' + fix });
    return null;
  }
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
      h('div', { class: 'small', text: 'MP4, MOV, WEBM, JPG, PNG, WEBP, GIF · videolar her zaman sessiz oynar' }),
      h('button', { class: 'btn primary', type: 'button', onclick: async () => { const fs = await pickFile('image/*,video/*,.mov', true); if (fs.length) doUpload(fs); } }, 'Dosya seç'),
      prog, progText);
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('drag'); doUpload([...e.dataTransfer.files]); });

    const list = c.media || [];
    const saveMedia = (msg) => save(api('PUT', '/media', { items: list.map((m) => ({ id: m.id, name: m.name, duration: m.duration, enabled: m.enabled !== false, from: m.from || null, to: m.to || null })) }), msg);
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
      ctrl.append(dateChip(m, () => saveMedia().then(() => App.render())), h('label', { class: 'row small', style: { gap: '6px' } }, on, 'Yayında'),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Yukarı', disabled: i === 0, onclick: () => { list.splice(i - 1, 0, list.splice(i, 1)[0]); saveMedia(); App.render(); } }, icon('up', 'sm')),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Aşağı', disabled: i === list.length - 1, onclick: () => { list.splice(i + 1, 0, list.splice(i, 1)[0]); saveMedia(); App.render(); } }, icon('down', 'sm')),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Sil', onclick: async () => {
          if (!(await confirmBox({ title: m.name + ' silinsin mi?', text: 'Dosya kalıcı olarak silinir.', ok: 'Sil', danger: true }))) return;
          await save(api('DELETE', '/media/' + m.id), 'Silindi'); App.reloadConfig();
        } }, icon('trash', 'sm')));
      return h('div', { class: 'media-item' + (m.enabled === false || ['done', 'wait'].includes(rangeState(m)) ? ' off' : '') }, thumb, h('div', {}, nameInput(m, saveMedia), h('div', { class: 'small muted', text: (m.type === 'image' ? 'Resim / afiş' : 'Video' + (videoLabel(m.video) ? ' · ' + videoLabel(m.video) : '')) + ' · ' + (i + 1) + '. sırada' }),
        mediaWarning(m), ctrl));
    }));

    const d = c.display;
    let hint = null;
    if (list.length && d.layout === 'classic') {
      hint = h('div', { class: 'notice', style: { marginTop: '12px', marginBottom: 0 } }, icon('info'), h('div', {}, h('b', { text: 'Medya TV\'de görünmüyor' }), 'TV şu an Klasik düzende. ', h('br'),
        h('button', { class: 'btn sm', style: { marginTop: '8px' }, type: 'button', onclick: async () => { await save(api('PUT', '/display', { layout: 'media' }), 'Düzen: Medya + bilgi'); App.reloadConfig(); } }, 'Medya + bilgi düzenine geç')));
    }
    const expired = list.filter((m) => rangeState(m) === 'done');
    const cleanup = expired.length ? h('button', { class: 'btn sm', style: { marginTop: '10px' }, type: 'button', onclick: async () => {
      if (!(await confirmBox({ title: 'Süresi dolan ' + expired.length + ' medya silinsin mi?', text: expired.map((m) => m.name).join(', ') + ' · dosyalar kalıcı olarak silinir.', ok: 'Sil', danger: true }))) return;
      for (const m of expired) await api('DELETE', '/media/' + m.id);
      toast('Silindi'); App.reloadConfig();
    } }, icon('trash', 'sm'), 'Süresi dolan ' + expired.length + ' medyayı sil') : null;
    return group('Medya', [padBox(dz, hint, list.length ? h('div', { style: { marginTop: '8px' } }, items) : null, cleanup)], 'Etkinlik videoları, resimler ve afişler TV\'de sırayla gösterilir.');
  }

  // TV bir medyayı oynatamadığında uyarı hemen görünsün (yazı yazılırken sayfa yenilenmez)
  let errKey = '';
  function onState() {
    const k = ((App.state && App.state.mediaErrors) || []).join(',');
    if (k === errKey) return;
    const first = errKey === '' && !k;
    errKey = k;
    if (first) return;
    const a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    App.render();
  }
  App.pages.board = { render, onState };
})();
