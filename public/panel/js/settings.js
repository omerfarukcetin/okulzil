// Ayarlar: tek liste + alt sayfalar + arama. Her değişiklik anında kaydedilir.
'use strict';
(function () {
  const go = (sub) => { App.sub.set = sub; App.render(); scrollTo(0, 0); };
  const back = (to, label) => ({ label: label || 'Ayarlar', onClick: () => go(to || 'home') });
  const putSettings = (patch, msg) => save(api('PUT', '/settings', patch), msg);
  const putDisplay = (patch, msg) => {
    const d = App.config.display;
    for (const [k, v] of Object.entries(patch)) d[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? { ...(d[k] || {}), ...v } : v;
    return save(api('PUT', '/display', patch), msg);
  };

  const SIZES = [['small', 'Küçük'], ['medium', 'Orta'], ['large', 'Büyük']];
  const sz = (v) => ({ normal: 'medium', big: 'large' }[v] || v || 'medium');
  const THEMES = [
    ['dark', 'Gece', '#0E1A2B', '#15233A', '#F2A93B'], ['light', 'Gündüz', '#EEF1F5', '#FFFFFF', '#F2A93B'],
    ['ocean', 'Okyanus', '#0B2545', '#13315C', '#6CA8FF'], ['forest', 'Orman', '#0F2A22', '#163A2F', '#4FC3A1'],
    ['flag', 'Bayrak', '#8E0E1F', '#A8182C', '#FFFFFF'], ['sand', 'Kum', '#F5EFE6', '#FFFDF8', '#FF7A59'],
    ['contrast', 'Yüksek kontrast', '#000000', '#141414', '#F2A93B']
  ];
  const LAYOUTS = [
    ['classic', 'Klasik', [[6, 12, 42, 34], [6, 52, 42, 20, 'a'], [52, 12, 42, 30], [52, 48, 20, 24], [74, 48, 20, 24]]],
    ['media', 'Medya + bilgi', [[6, 12, 60, 60, 'm'], [6, 78, 60, 10], [70, 12, 24, 22], [70, 38, 24, 14, 'a'], [70, 56, 24, 32]]],
    ['fullmedia', 'Tam ekran medya', [[0, 0, 100, 100, 'm'], [5, 78, 20, 14], [28, 78, 44, 14], [75, 78, 20, 14, 'a']]]
  ];
  const ACCENTS = ['#F2A93B', '#4FC3A1', '#6CA8FF', '#FF7A59', '#C084FC', '#E30A17', '#FFFFFF'];
  const themeName = (id) => (THEMES.find((t) => t[0] === id) || [0, 'Gece'])[1];

  // ---------- Arama dizini ----------
  const INDEX = [
    ['Okul adı', 'okul ismi ad', 'school'], ['Okul logosu', 'logo amblem boyut küçük büyük', 'school'], ['Medya geçiş efekti', 'medya geçiş efekt animasyon kayma yakınlaşma bulanık', 'tv'], ['Medya göstergesi', 'gösterge çubuk sayaç ilerleme sıradaki medya süre', 'tv'], ['Alt şerit boyutu', 'tam ekran medya şerit bant alt kalın ince', 'tv'], ['Otomatik yedekler', 'yedek geri yükle geri dön otomatik', 'backups'], ['Güncelleme', 'güncelleme sürüm yeni sürüm kur', 'system'], ['Sistem durumu', 'durum sağlık pano ses son zil çalmadı', 'system'], ['Okul adı ve logo boyutu', 'boyut büyüklük küçük orta büyük yazı', 'school'], ['Toplanma alanı', 'acil deprem yangın toplanma', 'school'],
    ['PIN değiştir', 'pin şifre parola güvenlik', 'security'],
    ['TV teması', 'tema renk koyu açık gece gündüz', 'tv'], ['Vurgu rengi', 'renk vurgu', 'tv'], ['Ekran düzeni', 'düzen medya klasik tam ekran', 'tv'],
    ['Ekranda görünenler', 'nöbetçi menü hava geri sayım günün sözü atasözü deyim medya', 'tv'],
    ['Teneffüs görünümü', 'teneffüs öğle arası uyarı sınıflara renk', 'tv-status'], ['Ekran karartma', 'karartma siyah gece kapat tasarruf', 'tv-dim'],
    ['Zil sesleri', 'zil ses giriş çıkış öğretmen', 'sounds'], ['İstiklal Marşı sesi', 'marş istiklal ses', 'sounds'], ['Siren ve alarm sesleri', 'siren alarm deprem yangın', 'sounds'], ['Teneffüs müziği', 'müzik teneffüs şarkı', 'sounds'],
    ['Ders günleri', 'gün hafta cumartesi', 'calendar'], ['Tatiller', 'tatil bayram resmi yarıyıl ara tatil', 'calendar'],
    ['Hava durumu', 'hava şehir sıcaklık', 'weather'], ['Telefona bildirim', 'telegram bildirim telefon mesaj', 'telegram'],
    ['Yedekleme', 'yedek geri yükle zip', 'system'], ['Bağlantı adresleri', 'adres ip pano panel', 'system'], ['TV\'de ses testi', 'test ses dene', 'system'],
    ['Kurulum sihirbazı', 'sihirbaz kurulum', 'system'], ['Kayıt', 'kayıt log geçmiş', 'log'],
    ['Zil programı', 'ders saatleri program zil', '#bell'], ['Törenler', 'tören bayrak saygı duruşu 10 kasım', '#cer'], ['Tören ekranları', 'marş ekranı bayrak videosu ay yıldız', '#cer-anthem']
  ];
  const lower = (s) => s.toLocaleLowerCase('tr-TR');
  function openIndex(target) {
    if (target === '#bell') return App.go('bell');
    if (target === '#cer') return App.go('cer', 'list');
    if (target === '#cer-anthem') return App.go('cer', 'anthem');
    go(target);
  }

  // ================= ANA LİSTE =================
  function home(root) {
    const c = App.config;
    const st = App.state;
    const results = h('div');
    const listBox = h('div');
    const q = h('input', { type: 'search', placeholder: 'Ayarlarda ara (örn. karartma, logo, marş)', 'aria-label': 'Ayarlarda ara' });
    q.oninput = () => {
      const t = lower(q.value.trim());
      listBox.classList.toggle('hidden', !!t);
      results.innerHTML = '';
      if (!t) return;
      const hits = INDEX.filter(([title, kw]) => lower(title + ' ' + kw).includes(t));
      results.append(group('Sonuçlar', hits.length ? hits.map(([title, , target]) => setRow({ icon: 'search', title, onClick: () => openIndex(target) })) : [padBox(h('span', { class: 'muted', text: 'Sonuç yok.' }))]));
    };
    const tg = c.telegram || {};
    const w = c.weather || {};
    listBox.append(
      group('Okul', [
        setRow({ icon: 'school', title: 'Okul bilgileri', sub: 'Ad, logo, toplanma alanı', value: c.schoolName, onClick: () => go('school') }),
        setRow({ icon: 'lock', title: 'Güvenlik', sub: 'Panel PIN\'i', onClick: () => go('security') })]),
      group('Ekran ve ses', [
        setRow({ icon: 'monitor', title: 'TV ekranı', sub: 'Tema, düzen, ekranda görünenler, teneffüs, karartma', value: themeName(c.display.theme), onClick: () => go('tv') }),
        setRow({ icon: 'flag', title: 'Tören ekranları', sub: 'İstiklal Marşı ekranı, bayrak videosu', onClick: () => App.go('cer', 'anthem') }),
        setRow({ icon: 'volume', title: 'Sesler', sub: 'Zil, marş, siren, alarm, teneffüs müziği', onClick: () => go('sounds') })]),
      group('Zaman', [
        setRow({ icon: 'calendar', title: 'Takvim', sub: 'Ders günleri ve tatiller', value: c.weekdays.length + ' gün', onClick: () => go('calendar') }),
        setRow({ icon: 'bell', title: 'Zil programı', sub: 'Ders saatleri, güne göre program', onClick: () => App.go('bell') })]),
      group('Bağlantılar', [
        setRow({ icon: 'cloud', title: 'Hava durumu', value: w.enabled && w.city ? w.city : 'Kapalı', onClick: () => go('weather') }),
        setRow({ icon: 'send', title: 'Telefona bildirim', sub: 'Telegram', value: tg.enabled && (tg.chats || []).length ? 'Açık' : 'Kapalı', onClick: () => go('telegram') })]),
      group('Sistem', [
        setRow({ icon: 'info', title: 'Sistem ve yedekleme', sub: 'Adresler, ses testi, yedek, sürüm', onClick: () => go('system') }),
        setRow({ icon: 'wand', title: 'Kurulum sihirbazı', onClick: () => App.wizard() })]));
    root.append(pageWrap(pageHead('Ayarlar', st.schoolName),
      h('div', { class: 'searchbox' }, icon('search'), q), results, listBox));
  }

  // ================= OKUL =================
  function school(root) {
    const c = App.config;
    const d = c.display;
    const name = h('input', { value: c.schoolName });
    const area = h('input', { value: (c.emergency && c.emergency.assemblyArea) || '' });
    const logoBox = h('div', { class: 'img-box dark' }, d.logo ? h('img', { src: mediaUrl(d.logo), alt: 'Okul logosu' }) : 'Logo yok');
    root.append(pageWrap(pageHead('Okul bilgileri', null, { back: back() }),
      group('Genel', [
        inputRow('Okul adı', 'TV\'de ve panelde görünür', name, (v) => v.trim() && putSettings({ schoolName: v.trim() })),
        inputRow('Acil durum toplanma alanı', 'Deprem ve yangın ekranlarında yazar', area, (v) => putSettings({ emergency: { assemblyArea: v.trim() } }))]),
      group('Logo', [
        padBox(h('div', { class: 'img-pick' }, logoBox, h('div', { class: 'row' },
          h('button', { class: 'btn sm primary', type: 'button', onclick: async () => {
            const [f] = await pickFile('image/png,image/jpeg,image/webp,image/svg+xml,image/gif'); if (!f) return;
            const r = await save(upload('/logo/upload?name=' + encodeURIComponent(f.name), f), 'Logo yüklendi');
            if (r.ok) App.reloadConfig();
          } }, icon('upload', 'sm'), d.logo ? 'Değiştir' : 'Logo yükle'),
          d.logo ? h('button', { class: 'btn sm ghost', type: 'button', onclick: async () => { await save(api('DELETE', '/logo'), 'Logo kaldırıldı'); App.reloadConfig(); } }, 'Kaldır') : null))),
        setRow({ title: 'Logo boyutu', sub: 'TV\'deki logo', control: segmented(SIZES, sz(d.logoSize), (v) => putDisplay({ logoSize: v })) }),
        setRow({ title: 'Okul adı boyutu', sub: 'TV\'deki okul adı yazısı', control: segmented(SIZES, sz(d.nameSize), (v) => putDisplay({ nameSize: v })) }),
        switchRow('Logonun arkasına beyaz zemin', 'Koyu temada görünmeyen logolar için', d.logoBg, (v) => putDisplay({ logoBg: v }))],
      'Şeffaf arka planlı PNG en iyi sonucu verir.')));
  }

  // ================= GÜVENLİK =================
  function security(root) {
    const p1 = h('input', { type: 'password', inputmode: 'numeric', placeholder: '4–8 rakam', autocomplete: 'new-password' });
    const p2 = h('input', { type: 'password', inputmode: 'numeric', placeholder: 'Tekrar', autocomplete: 'new-password' });
    root.append(pageWrap(pageHead('Güvenlik', null, { back: back() }),
      group('Panel PIN\'i', [
        inputRow('Yeni PIN', null, p1), inputRow('Yeni PIN (tekrar)', null, p2),
        padBox(h('button', { class: 'btn primary', type: 'button', onclick: async () => {
          if (!/^\d{4,8}$/.test(p1.value)) return toast('PIN 4–8 rakam olmalı', true);
          if (p1.value !== p2.value) return toast('PIN\'ler aynı değil', true);
          const r = await putSettings({ newPin: p1.value }, 'PIN değişti');
          if (r.ok) { App.pin = p1.value; try { localStorage.setItem('zilPin', App.pin); } catch (e) {} p1.value = p2.value = ''; }
        } }, icon('lock', 'sm'), 'PIN\'i değiştir'))],
      'Okul ağındaki herkes panelin adresine ulaşabilir; PIN\'i sadece yetkililerle paylaşın.')));
  }

  // ================= TV EKRANI =================
  let demo = 'lesson';
  function previewCard(demos) {
    demos = demos || [['lesson', 'Ders'], ['break', 'Teneffüs'], ['warn', 'Uyarı']];
    if (!demos.some(([v]) => v === demo)) demo = demos[0][0];
    const frame = h('iframe', { class: 'preview-frame', title: 'TV önizlemesi', src: '/pano/?preview=1&demo=' + demo });
    return h('div', { class: 'preview' }, group('Önizleme', [padBox(frame,
      h('div', { style: { marginTop: '10px' } }, segmented(demos, demo, (v) => { demo = v; frame.src = '/pano/?preview=1&demo=' + v; }, 'block')))]));
  }
  function tv(root) {
    const c = App.config;
    const d = c.display;
    const q = c.quote || {};
    const w = c.weather || {};
    const tile = (on, label, prev, onclick) => h('button', { class: 'tile', type: 'button', 'aria-pressed': String(on), onclick }, prev, label);
    const themes = h('div', { class: 'tiles' }, THEMES.map(([id, name, bg, card, acc]) => tile(d.theme === id, name,
      h('span', { class: 'tprev', style: { background: bg } }, h('i', { style: { left: '8%', top: '14%', width: '40%', height: '30%', background: card } }), h('i', { style: { left: '52%', top: '14%', width: '40%', height: '30%', background: card } }), h('i', { style: { left: '8%', top: '54%', width: '84%', height: '30%', background: acc } })),
      async () => { await putDisplay({ theme: id, accent: acc }, 'Tema: ' + name); App.render(); })));
    const layouts = h('div', { class: 'tiles' }, LAYOUTS.map(([id, name, blocks]) => tile(d.layout === id, name,
      h('span', { class: 'tprev', style: { background: '#0E1A2B' } }, blocks.map(([x, y, ww, hh, k]) => h('i', { style: { left: x + '%', top: y + '%', width: ww + '%', height: hh + '%', background: k === 'm' ? '#6CA8FF' : k === 'a' ? '#F2A93B' : '#2B3B55' } }))),
      async () => { await putDisplay({ layout: id }, 'Düzen: ' + name); App.render(); })));
    const sw = h('div', { class: 'swatches' }, ACCENTS.map((col) => h('button', { class: 'swatch', type: 'button', style: { background: col }, 'aria-label': 'Vurgu ' + col, 'aria-pressed': String((d.accent || '').toLowerCase() === col.toLowerCase()), onclick: async () => { await putDisplay({ accent: col }, 'Vurgu rengi değişti'); App.render(); } })));
    const custom = h('input', { type: 'color', value: d.accent || '#F2A93B', 'aria-label': 'Özel vurgu rengi' });
    custom.onchange = async () => { await putDisplay({ accent: custom.value }, 'Vurgu rengi değişti'); App.render(); };
    sw.append(custom);
    const noMedia = !(c.media || []).length;
    const dm = d.dim || {};
    const st = d.status || {};

    const left = h('div', {},
      group('Tema', [padBox(themes)]),
      group('Vurgu rengi', [padBox(sw)]),
      group('Düzen', [padBox(layouts)], noMedia ? 'Medya eklenmediyse TV her zaman Klasik düzende görünür. Medya: Duyurular sayfası.' : null),
      group('Medya', [
        selectRow('Geçiş efekti', 'Bir afiş ya da videodan diğerine geçerken', [['fade', 'Yumuşak geçiş'], ['slide', 'Kayarak'], ['zoom', 'Yavaş yakınlaşma']], d.mediaFx || 'fade', (v) => putDisplay({ mediaFx: v }, 'Kaydedildi')),
        selectRow('Gösterge', 'Sıradaki medyaya ne kadar kaldığını gösterir', [['bars', 'Çubuklar (üstte, her medya bir parça)'], ['line', 'İnce çizgi (altta)'], ['ring', 'Köşede sayaç'], ['info', 'Bilgi satırı (sıra ve sıradaki)'], ['none', 'Gösterme']], d.mediaIndicator || 'bars', (v) => putDisplay({ mediaIndicator: v }, 'Kaydedildi')),
        switchRow('Kenarları bulanık doldur', 'Dikey afiş ve videolarda siyah boşluk yerine bulanık arka plan', d.mediaBlur !== false, (v) => putDisplay({ mediaBlur: v }, 'Kaydedildi')),
        setRow({ title: 'Alt şerit boyutu', sub: 'Tam ekran medya düzeninde saat ve kayan yazı şeridi', control: segmented([['small', 'İnce'], ['medium', 'Orta'], ['large', 'Kalın']], d.barSize || 'medium', (v) => putDisplay({ barSize: v }, 'Kaydedildi')) })]),
      group('Ekranda görünenler', [
        switchRow('Nöbetçi öğretmenler', null, d.showDuty !== false, (v) => putDisplay({ showDuty: v }, 'Kaydedildi')),
        switchRow('Yemek menüsü', null, d.showMenu !== false, (v) => putDisplay({ showMenu: v }, 'Kaydedildi')),
        switchRow('Günün sözü', 'Atasözü ya da deyim; içerik Duyurular sayfasında', q.enabled !== false, async (v) => { App.config.quote = { ...q, enabled: v }; await save(api('PUT', '/quote', { enabled: v }), 'Kaydedildi'); }),
        switchRow('Geri sayımlar', 'Etkinlikler Duyurular sayfasında', d.showCountdown !== false, (v) => putDisplay({ showCountdown: v }, 'Kaydedildi')),
        setRow({ title: 'Hava durumu', sub: 'Şehir ve açma/kapama', value: w.enabled && w.city && d.showWeather !== false ? w.city : 'Kapalı', onClick: () => go('weather') }),
        switchRow('Medyayı sadece teneffüste göster', 'Ders sırasında Klasik düzen', d.mediaOnlyBreaks, (v) => putDisplay({ mediaOnlyBreaks: v }, 'Kaydedildi'))]),
      group('Davranış', [
        setRow({ icon: 'bell', title: 'Teneffüs görünümü', sub: 'Teneffüste renk ve yazı', value: st.enabled === false ? 'Kapalı' : 'Açık', onClick: () => go('tv-status') }),
        setRow({ icon: 'moon', title: 'Ekran karartma', sub: 'Ders saatleri dışında siyah ekran', value: dm.mode === 'off' ? 'Kapalı' : 'Açık', onClick: () => go('tv-dim') })]));
    root.append(h('div', { class: 'page wide' }, pageHead('TV ekranı', 'Koridordaki TV\'lerin görünümü. Değişiklikler anında TV\'ye yansır.', { back: back() }),
      h('div', { class: 'look-layout' }, left, previewCard())));
  }

  const STATUS_DEF = { enabled: true, bigCountdown: true, breakText: 'TENEFFÜS', lunchText: 'ÖĞLE ARASI', warnText: 'SINIFLARINIZA GEÇİN', warnMinutes: 2, breakColor: '#2E9E5B', lunchColor: '#E07B1A', warnColor: '#F2C230' };
  function tvStatus(root) {
    const st = { ...STATUS_DEF, ...(App.config.display.status || {}) };
    const putS = (patch) => putDisplay({ status: patch }, 'Kaydedildi');
    const stateRow = (label, tk, ck) => {
      const t = h('input', { value: st[tk], 'aria-label': label + ' yazısı' });
      let tm;
      t.oninput = () => { clearTimeout(tm); tm = setTimeout(() => putS({ [tk]: t.value.trim() || STATUS_DEF[tk] }), 600); };
      const c = h('input', { type: 'color', value: st[ck], 'aria-label': label + ' rengi' });
      c.onchange = () => putS({ [ck]: c.value });
      return h('div', { class: 'set-row stack' }, h('span', { class: 'sr-tt', text: label }),
        h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, t), c));
    };
    const wm = h('input', { type: 'number', min: 0, max: 10, value: st.warnMinutes, 'aria-label': 'Uyarı süresi (dakika)' });
    wm.onchange = () => putS({ warnMinutes: Number(wm.value) || 0 });
    root.append(h('div', { class: 'page wide' }, pageHead('Teneffüs görünümü', 'Teneffüs ve öğle arasında TV\'nin rengi ve yazısı değişir.', { back: back('tv', 'TV ekranı') }),
      h('div', { class: 'look-layout' }, h('div', {},
        group('Genel', [
          switchRow('Teneffüste renk değişsin', null, st.enabled, (v) => putS({ enabled: v })),
          switchRow('En büyük yazı derse kalan süre olsun', 'Saat küçük karta geçer', st.bigCountdown, (v) => putS({ bigCountdown: v })),
          setRow({ title: 'Uyarı süresi', sub: 'Ders başlamadan kaç dakika önce (0 = kapalı)', control: wm })]),
        group('Yazılar ve renkler', [stateRow('Teneffüs', 'breakText', 'breakColor'), stateRow('Öğle arası', 'lunchText', 'lunchColor'), stateRow('Uyarı', 'warnText', 'warnColor'),
          setRow({ icon: 'auto', title: 'Varsayılanlara dön', onClick: async () => { await putS({ ...STATUS_DEF }); App.render(); } })])),
      previewCard([['break', 'Teneffüs'], ['warn', 'Uyarı'], ['lesson', 'Ders']]))));
  }

  function tvDim(root) {
    const d = App.config.display;
    const dm = { mode: 'auto', before: 30, after: 30, holidays: true, ...(d.dim || {}) };
    const putDim = (patch) => { Object.assign(dm, patch); d.dim = { ...dm }; return save(api('PUT', '/dim', patch), 'Kaydedildi'); };
    const before = h('input', { type: 'number', min: 0, max: 180, value: dm.before, 'aria-label': 'Dakika' }); before.onchange = () => putDim({ before: Number(before.value) || 0 });
    const after = h('input', { type: 'number', min: 0, max: 180, value: dm.after, 'aria-label': 'Dakika' }); after.onchange = () => putDim({ after: Number(after.value) || 0 });
    const now = async (value, msg) => { await save(api('POST', '/dim/now', { value, minutes: 180 }), msg); setTimeout(() => App.render(), 300); };
    root.append(pageWrap(pageHead('Ekran karartma', 'Ders saatleri dışında TV\'lere siyah ekran gider: elektrik tasarrufu ve ekranlarda iz kalmaması için.', { back: back('tv', 'TV ekranı') }),
      group('Otomatik', [
        switchRow('Ders saatleri dışında karart', null, dm.mode !== 'off', (v) => putDim({ mode: v ? 'auto' : 'off' })),
        setRow({ title: 'İlk dersten önce açılma', sub: 'Dakika', control: before }),
        setRow({ title: 'Son dersten sonra kararma', sub: 'Dakika', control: after }),
        switchRow('Hafta sonu ve tatillerde karart', null, dm.holidays !== false, (v) => putDim({ holidays: v }))],
      'Törenler, alarmlar ve anonslar karartmayı her zaman açar.'),
      group('Şimdi', [
        setRow({ title: 'TV şu an', value: tvDimmed(App.state) ? 'Karartılmış' : 'Açık' }),
        setRow({ icon: 'moon', title: 'Şimdi karart', sub: '3 saatliğine', onClick: () => now('dim', 'TV ekranları karartıldı') }),
        setRow({ icon: 'sun', title: 'Şimdi aç', sub: '3 saatliğine', onClick: () => now('wake', 'TV ekranları açıldı') }),
        setRow({ icon: 'auto', title: 'Otomatiğe dön', onClick: () => now('auto', 'Otomatik karartmaya dönüldü') })])));
  }

  // ================= SESLER =================
  const ROLES = [
    ['Ziller', [['student', 'Derse giriş zili'], ['teacher', 'Öğretmen zili'], ['end', 'Çıkış zili']]],
    ['Törenler', [['anthem', 'İstiklal Marşı'], ['siren', 'Saygı duruşu sireni']]],
    ['Anons', [['chime', 'Anons öncesi ses']]],
    ['Acil durum', [['deprem', 'Deprem alarmı'], ['yangin', 'Yangın alarmı'], ['tahliye', 'Tahliye alarmı'], ['kilit', 'Sınıfta kal alarmı']]]
  ];
  let player = null;
  function listen(file, btn) {
    const wasPlaying = btn && btn.hasAttribute('data-playing');
    if (player) { player.pause(); player = null; }
    document.querySelectorAll('[data-playing]').forEach((b) => { b.removeAttribute('data-playing'); b.replaceChildren(icon('play', 'sm')); });
    if (wasPlaying || !file) return;
    player = new Audio(soundUrl(file));
    player.play().catch(() => toast('Ses çalınamadı', true));
    btn.setAttribute('data-playing', '');
    btn.replaceChildren(icon('stop', 'sm'));
    player.onended = () => { btn.removeAttribute('data-playing'); btn.replaceChildren(icon('play', 'sm')); };
  }
  async function sounds(root) {
    const lib = await api('GET', '/sounds');
    root.innerHTML = '';
    const head = pageHead('Sesler', 'Her iş için bir ses seçin ya da doğrudan yükleyin. ▶ sesi bu cihazda çalar.', { back: back() });
    if (!lib.files) return root.append(pageWrap(head, h('div', { class: 'empty', text: lib.error || 'Ses listesi alınamadı' })));
    const names = new Set(lib.files.map((f) => f.name));
    const roleRow = ([role, label]) => {
      const cur = lib.roles[role] || '';
      const ok = cur && names.has(cur);
      const sel = h('select', { 'aria-label': label }, h('option', { value: '', text: 'Programın kendi sesi', selected: !ok }), lib.files.map((f) => h('option', { value: f.name, text: f.name, selected: f.name === cur })));
      sel.onchange = async () => { await save(api('PUT', '/sounds/roles', { [role]: sel.value }), label + ' değişti'); App.render(); };
      const play = h('button', { class: 'icon-btn', type: 'button', 'aria-label': label + ' dinle', disabled: !ok }, icon('play', 'sm'));
      play.onclick = () => listen(sel.value, play);
      const up = h('button', { class: 'icon-btn', type: 'button', 'aria-label': label + ' için ses yükle', title: 'Ses yükle', onclick: async () => {
        const [f] = await pickFile('audio/*'); if (!f) return;
        const r = await save(upload('/sounds/upload?role=' + role + '&name=' + encodeURIComponent(f.name), f), label + ' yüklendi');
        if (r.ok) App.render();
      } }, icon('upload', 'sm'));
      return h('div', { class: 'set-row stack' },
        h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('span', { class: 'sr-tt grow', text: label }), ok ? null : h('span', { class: 'chip warn', text: 'yedek ses' })),
        h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, sel), play, up));
    };
    const fileRow = (f, folder) => {
      const file = (folder ? folder + '/' : '') + f.name;
      const used = !folder && Object.values(lib.roles).includes(f.name);
      const play = h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Dinle' }, icon('play', 'sm'));
      play.onclick = () => listen(file, play);
      return h('div', { class: 'set-row' }, h('span', { class: 'sr-ic' }, icon(folder ? 'music' : 'volume', 'sm')),
        h('span', { class: 'sr-tx' }, h('span', { class: 'sr-tt', text: f.name }), h('span', { class: 'sr-st', text: Math.max(1, Math.round(f.size / 1024)) + ' KB' + (used ? ' · kullanımda' : '') + (f.source === 'bundled' ? ' · hazır' : '') })),
        h('span', { class: 'sr-ctl' }, play, f.source === 'uploaded' ? h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Sil', onclick: async () => {
          if (used && !(await confirmBox({ title: f.name + ' silinsin mi?', text: 'Bu ses kullanımda. Silinirse yerine programın kendi sesi çalar.', ok: 'Sil', danger: true }))) return;
          await save(api('DELETE', '/sounds/' + encodeURIComponent(f.name) + (folder ? '?folder=muzik' : '')), 'Silindi'); App.render();
        } }, icon('trash', 'sm')) : null));
    };
    const multiUpload = async (music) => {
      const fs = await pickFile('audio/*', true);
      for (const f of fs) await save(upload('/sounds/upload?' + (music ? 'folder=muzik&' : '') + 'name=' + encodeURIComponent(f.name), f), f.name + ' yüklendi');
      if (fs.length) App.render();
    };
    root.append(pageWrap(head,
      ROLES.map(([g, roles]) => group(g, roles.map(roleRow))),
      group('Teneffüs müziği', [
        switchRow('Teneffüslerde müzik çal', 'Öğretmen ziliyle birlikte durur', App.config.breakMusic, async (v) => { App.config.breakMusic = v; await putSettings({ breakMusic: v }, 'Kaydedildi'); }),
        ...lib.music.map((f) => fileRow(f, 'muzik')),
        setRow({ icon: 'upload', title: 'Müzik yükle', onClick: () => multiUpload(true) })]),
      group('Ses kütüphanesi', [
        ...(lib.files.length ? lib.files.map((f) => fileRow(f)) : [padBox(h('span', { class: 'muted', text: 'Henüz ses yüklenmedi.' }))]),
        setRow({ icon: 'upload', title: 'Ses yükle', onClick: () => multiUpload(false) })], 'Yüklenen bir sesi birden çok iş için seçebilirsiniz.')));
  }

  // ================= TAKVİM =================
  function calendar(root) {
    const c = App.config;
    const days = [...c.weekdays];
    const hol = (c.holidays || []).map((x) => ({ ...x, yearly: x.date.length === 5 }));
    const brk = (c.breaks || []).map((x) => ({ ...x }));
    const year = serverNow().getFullYear();
    let tm = null;
    const persist = () => {
      clearTimeout(tm);
      tm = setTimeout(async () => {
        const holidays = hol.filter((x) => x.date).map((x) => ({ date: x.date, name: (x.name || '').trim() || 'Tatil' }));
        const breaks = brk.filter((x) => x.from && x.to).map((x) => ({ from: x.from <= x.to ? x.from : x.to, to: x.from <= x.to ? x.to : x.from, name: (x.name || '').trim() || 'Tatil' }));
        c.weekdays = [...days]; c.holidays = holidays; c.breaks = breaks;
        await putSettings({ weekdays: days, holidays, breaks }, 'Kaydedildi');
      }, 600);
    };
    const dayBox = h('div', { class: 'daychips' });
    const drawDays = () => {
      dayBox.innerHTML = '';
      for (const n of [1, 2, 3, 4, 5, 6, 0]) dayBox.append(h('button', { type: 'button', 'aria-pressed': String(days.includes(n)), text: DAYS_SHORT[n], onclick: () => { const i = days.indexOf(n); if (i >= 0) days.splice(i, 1); else days.push(n); drawDays(); persist(); } }));
    };
    drawDays();
    const holCard = h('div');
    const drawHol = () => {
      holCard.replaceChildren(group('Tatiller', [
        ...hol.map((x, i) => {
          const date = h('input', { type: 'date', value: x.yearly ? year + '-' + x.date : x.date, 'aria-label': 'Tarih' });
          date.onchange = () => { if (date.value) { x.date = x.yearly ? date.value.slice(5) : date.value; persist(); } };
          const name = h('input', { value: x.name, placeholder: 'Tatil adı', 'aria-label': 'Tatil adı' });
          name.oninput = () => { x.name = name.value; persist(); };
          const yr = h('select', { 'aria-label': 'Tekrar' }, h('option', { value: '1', text: 'Her yıl', selected: x.yearly }), h('option', { value: '0', text: 'Bir kez', selected: !x.yearly }));
          yr.onchange = () => { x.yearly = yr.value === '1'; x.date = x.yearly ? (date.value || year + '-01-01').slice(5) : date.value || year + '-01-01'; persist(); };
          return h('div', { class: 'set-row stack' }, h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, name),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sil', onclick: () => { hol.splice(i, 1); drawHol(); persist(); } }, icon('trash', 'sm'))),
            h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, date), h('div', { style: { width: '120px' } }, yr)));
        }),
        setRow({ icon: 'plus', title: 'Tatil ekle', onClick: () => { hol.push({ date: serverNow().toISOString().slice(0, 10), name: '', yearly: false }); drawHol(); } })],
      'Resmî tatiller her yıl tekrar eder. Dinî bayramları her yıl "Bir kez" olarak ekleyin.'));
    };
    drawHol();
    const brkCard = h('div');
    const drawBrk = () => {
      brkCard.replaceChildren(group('Uzun tatiller', [
        ...brk.map((x, i) => {
          const from = h('input', { type: 'date', value: x.from, 'aria-label': 'Başlangıç' }); from.onchange = () => { x.from = from.value; persist(); };
          const to = h('input', { type: 'date', value: x.to, 'aria-label': 'Bitiş' }); to.onchange = () => { x.to = to.value; persist(); };
          const name = h('input', { value: x.name, placeholder: 'Örn. Yarıyıl tatili', 'aria-label': 'Ad' }); name.oninput = () => { x.name = name.value; persist(); };
          return h('div', { class: 'set-row stack' }, h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, name),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sil', onclick: () => { brk.splice(i, 1); drawBrk(); persist(); } }, icon('trash', 'sm'))),
            h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, from), h('span', { class: 'muted', text: '→' }), h('div', { class: 'grow' }, to)));
        }),
        setRow({ icon: 'plus', title: 'Uzun tatil ekle', onClick: () => { const t = serverNow().toISOString().slice(0, 10); brk.push({ from: t, to: t, name: '' }); drawBrk(); } })],
      'Ara tatil, yarıyıl tatili gibi tarih aralıkları.'));
    };
    drawBrk();
    root.append(pageWrap(pageHead('Takvim', 'Seçili olmayan günlerde ve tatillerde zil çalmaz.', { back: back() }),
      group('Ders günleri', [padBox(dayBox)]), holCard, brkCard));
  }

  // ================= HAVA DURUMU =================
  function weather(root) {
    const w = { enabled: false, city: '', ...(App.config.weather || {}) };
    const q = h('input', { type: 'search', placeholder: 'Şehir ya da ilçe (örn. Beylikdüzü)', 'aria-label': 'Şehir ara' });
    const results = h('div');
    const live = App.state.weather;
    const search = async () => {
      const text = q.value.trim();
      if (text.length < 2) return;
      results.replaceChildren(group('Sonuçlar', [padBox(h('span', { class: 'muted', text: 'Aranıyor…' }))]));
      const r = await api('GET', '/weather/search?q=' + encodeURIComponent(text));
      if (!r.ok) return results.replaceChildren(group('Sonuçlar', [padBox(h('span', { style: { color: 'var(--bad)' }, text: r.error }))]));
      results.replaceChildren(group('Sonuçlar', r.results.length ? r.results.map((x) => setRow({ icon: 'cloud', title: x.name, sub: x.region, onClick: async () => {
        await save(api('PUT', '/weather', { city: x.name, lat: x.lat, lon: x.lon, enabled: true }), 'Hava durumu: ' + x.name);
        App.config.weather = { ...w, city: x.name, lat: x.lat, lon: x.lon, enabled: true };
        App.render();
      } })) : [padBox(h('span', { class: 'muted', text: 'Sonuç bulunamadı.' }))]));
    };
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    root.append(pageWrap(pageHead('Hava durumu', 'TV\'nin sağ üstünde sıcaklık ve gün içi en yüksek/en düşük değerler görünür.', { back: back() }),
      group('Durum', [
        switchRow('TV\'de hava durumunu göster', 'Okul bilgisayarında internet gerekir', w.enabled && App.config.display.showWeather !== false, async (v) => { App.config.weather = { ...w, enabled: v }; App.config.display.showWeather = v; await save(Promise.all([api('PUT', '/weather', { enabled: v }), api('PUT', '/display', { showWeather: v })]), 'Kaydedildi'); }),
        setRow({ title: 'Seçili yer', value: w.city || 'Seçilmedi' }),
        setRow({ title: 'Şu an', value: live ? live.temp + '° (' + live.max + '° / ' + live.min + '°)' : w.enabled && w.city ? 'Bilgi bekleniyor' : '—' })]),
      group('Yer seç', [h('div', { class: 'set-row stack' }, h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, h('div', { class: 'grow' }, q), h('button', { class: 'btn', type: 'button', onclick: search }, 'Ara')))]),
      results));
  }

  // ================= TELEGRAM =================
  function telegram(root) {
    const t = { enabled: false, hasToken: false, chats: [], events: {}, ...(App.config.telegram || {}) };
    const ev = { alarm: true, ceremony: false, audio: true, system: true, daily: true, ...t.events };
    const putT = (patch, msg) => {
      const cur = App.config.telegram || {};
      App.config.telegram = { ...cur, ...patch, events: { ...(cur.events || {}), ...(patch.events || {}) }, hasToken: patch.token === null ? false : patch.token ? true : cur.hasToken };
      if (patch.token === null) { App.config.telegram.chats = []; App.config.telegram.enabled = false; }
      delete App.config.telegram.token;
      return save(api('PUT', '/telegram', patch), msg === undefined ? 'Kaydedildi' : msg);
    };
    const token = h('input', { type: 'password', placeholder: t.hasToken ? 'Kayıtlı · değiştirmek için yenisini yapıştırın' : '123456789:ABC…', autocomplete: 'off' });
    const found = h('div');
    const discover = async () => {
      found.replaceChildren(group('Bulunan sohbetler', [padBox(h('span', { class: 'muted', text: 'Aranıyor…' }))]));
      const r = await api('POST', '/telegram/discover');
      if (!r.ok) return found.replaceChildren(group('Bulunan sohbetler', [padBox(h('span', { style: { color: 'var(--bad)' }, text: r.error }))]));
      const fresh = r.chats.filter((c) => !t.chats.some((x) => String(x.id) === String(c.id)));
      found.replaceChildren(group('Bulunan sohbetler', fresh.length ? fresh.map((c) => setRow({ icon: 'plus', title: c.name, sub: 'Eklemek için dokunun', onClick: async () => {
        t.chats.push(c); await putT({ chats: t.chats, enabled: true }, c.name + ' eklendi'); App.render();
      } })) : [padBox(h('span', { class: 'muted', text: 'Yeni sohbet yok. Telefondan @' + r.bot + ' botuna bir mesaj yazıp tekrar deneyin.' }))]));
    };
    root.append(pageWrap(pageHead('Telefona bildirim', 'Alarm başladığında ya da zil sesi çıkmadığında Telegram ile haber verir. İnternet gerekir.', { back: back() }),
      group('Durum', [
        switchRow('Bildirimler açık', null, t.enabled, (v) => putT({ enabled: v })),
        setRow({ icon: 'send', title: 'Test mesajı gönder', onClick: () => save(api('POST', '/telegram/test'), 'Test mesajı gönderildi') })]),
      group('Ne zaman haber verilsin?', [
        switchRow('Alarm başlayınca ve durunca', null, ev.alarm, (v) => putT({ events: { alarm: v } })),
        switchRow('Zil sesi çıkmayınca', 'Pano kapalı ya da sesi kapalıyken zil çalarsa', ev.audio, (v) => putT({ events: { audio: v } })),
        switchRow('Tören başlayınca', null, ev.ceremony, (v) => putT({ events: { ceremony: v } })),
        switchRow('Sabah kontrolü', 'İlk zilden önce: bugünkü program ve TV panosu durumu', ev.daily, (v) => putT({ events: { daily: v } })),
        switchRow('Sistem açılınca', 'Bilgisayar yeniden başladığında, beklenmedik kapanmada ve güncellemede', ev.system, (v) => putT({ events: { system: v } }))]),
      group('Bildirim gidecek sohbetler', [
        ...t.chats.map((ch, i) => h('div', { class: 'set-row' }, h('span', { class: 'sr-ic' }, icon('send', 'sm')), h('span', { class: 'sr-tx' }, h('span', { class: 'sr-tt', text: ch.name })),
          h('span', { class: 'sr-ctl' }, h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'Kaldır', onclick: async () => { t.chats.splice(i, 1); await putT({ chats: t.chats }, 'Kaldırıldı'); App.render(); } }, icon('trash', 'sm'))))),
        setRow({ icon: 'search', title: 'Sohbetleri bul', sub: 'Bota mesaj yazan kişileri ve grupları listeler', onClick: discover })]),
      found,
      group('Kurulum (bir kez)', [
        inputRow('1. Bot anahtarı', 'Telegram\'da @BotFather\'a yazın, /newbot ile bot oluşturun ve verdiği anahtarı yapıştırın.', token, (v) => v.trim() && putT({ token: v.trim() }, 'Bot anahtarı kaydedildi')),
        padBox(h('p', { class: 'small muted', style: { margin: 0 }, text: '2. Bildirim alacak kişiler bota telefondan bir mesaj yazsın ya da botu idarecilerin Telegram grubuna ekleyin. 3. Yukarıdan "Sohbetleri bul" ile ekleyin.' })),
        t.hasToken ? setRow({ icon: 'trash', title: 'Bot bağlantısını sil', danger: true, onClick: async () => {
          if (!(await confirmBox({ title: 'Bot bağlantısı silinsin mi?', text: 'Anahtar ve sohbet listesi silinir, bildirim gitmez.', ok: 'Sil', danger: true }))) return;
          await putT({ token: null }, 'Bot bağlantısı silindi'); await App.reloadConfig();
        } }) : null])));
  }

  // ================= SİSTEM =================
  const ago = (ms) => {
    const m = Math.round((Date.now() - ms) / 60000);
    return m < 1 ? 'az önce' : m < 60 ? m + ' dk önce' : m < 1440 ? Math.round(m / 60) + ' saat önce' : Math.round(m / 1440) + ' gün önce';
  };
  const fmtDay = (d) => { const [y, mo, da] = d.split('-').map(Number); return da + ' ' + MONTHS[mo - 1] + ' ' + y; };
  function statusRow(ok, title, sub) {
    return h('div', { class: 'set-row' }, h('span', { class: 'sr-ic' + (ok === false ? ' danger' : ok ? ' ok' : '') }, icon(ok === false ? 'alert' : ok === null ? 'info' : 'check', 'sm')),
      h('span', { class: 'sr-tx' }, h('span', { class: 'sr-tt' + (ok === false ? ' danger' : ''), text: title }), sub ? h('span', { class: 'sr-st', text: sub }) : null));
  }
  function updateRows(u, reload) {
    const rows = [];
    if (!u || !u.supported) {
      rows.push(statusRow(null, 'Otomatik güncelleme kapalı', 'Sadece kurulum dosyasıyla (exe) kurulan programda çalışır. Şu an proje klasöründen çalışıyor; güncellemek için guncelle.bat.'));
      return rows;
    }
    const txt = {
      idle: ['Henüz kontrol edilmedi', null], checking: ['Kontrol ediliyor…', null], latest: ['Program güncel', true],
      downloading: ['Yeni sürüm iniyor: ' + u.version + ' · %' + u.progress, null],
      downloaded: ['Yeni sürüm hazır: ' + u.version, null], error: ['Güncelleme kontrol edilemedi', false]
    }[u.state] || ['?', null];
    rows.push(statusRow(txt[1], txt[0], u.state === 'downloaded' ? 'Ders yokken (akşam, gece ya da hafta sonu) kendiliğinden kurulur.' : u.state === 'error' ? (u.error || 'İnternet bağlantısını kontrol edin') : 'Kurulu sürüm: ' + u.current + (u.lastCheck ? ' · son kontrol ' + ago(u.lastCheck) : '')));
    if (u.state === 'downloaded') {
      rows.push(setRow({ icon: 'download', title: 'Şimdi kur', sub: 'Program 10-20 saniye kapanıp yeniden açılır; bu sırada zil çalmaz', onClick: async () => {
        if (!(await confirmBox({ title: 'Güncelleme şimdi kurulsun mu?', text: 'Program kısa süre kapanıp yeniden açılır. Ders sırasındaysanız zil kaçabilir.', ok: 'Kur' }))) return;
        await save(api('POST', '/update/install'), 'Kuruluyor, program birazdan yeniden açılacak');
      } }));
    } else {
      rows.push(setRow({ icon: 'search', title: 'Güncellemeleri denetle', onClick: async () => { toast('Kontrol ediliyor…'); await api('POST', '/update/check'); reload(); } }));
    }
    return rows;
  }
  async function system(root) {
    const [info, hl] = await Promise.all([api('GET', '/info'), api('GET', '/health')]);
    root.innerHTML = '';
    const tests = [['student', 'Giriş zili'], ['teacher', 'Öğretmen zili'], ['end', 'Çıkış zili'], ['siren', 'Siren'], ['chime', 'Anons sesi'], ['deprem', 'Deprem'], ['yangin', 'Yangın']];
    const addr = (label, text) => h('div', { class: 'set-row stack' }, h('span', { class: 'sr-st', text: label }), h('div', { class: 'addr', text }));
    const a = hl.audio || {};
    const st = hl.startup || {};
    const health = [
      statusRow(a.ready > 0 ? true : false, a.ready > 0 ? 'TV panosu açık, ses hazır' : a.panos ? 'TV panosu açık ama sesi kapalı' : 'TV panosu açık değil',
        a.ready > 0 ? null : a.panos ? 'Sistem odasındaki ekrana bir kez tıklayın' : 'Bu durumda zil çalmaz'),
      statusRow(hl.lastBell ? (hl.lastBell.silent ? null : hl.lastBell.heard) : null,
        hl.lastBell ? 'Son zil ' + hl.lastBell.time + (hl.lastBell.silent ? ' (sessiz)' : hl.lastBell.heard ? '' : ' · ses çıkmadı') : 'Program açıldığından beri zil çalmadı',
        hl.nextBell ? 'Sıradaki: ' + hl.nextBell.time + ' · ' + hl.nextBell.label : hl.schoolDay ? 'Bugün başka zil yok' : 'Bugün ders yok'),
      st.crashed ? statusRow(false, 'Program beklenmedik şekilde kapanmıştı', 'Son çalışma ' + new Date(st.lastAlive).toTimeString().slice(0, 5) + (st.missed && st.missed.length ? ' · çalmayan ziller: ' + st.missed.join(', ') : '') + ' (elektrik kesintisi ya da bilgisayar kapatıldı)') : null,
      statusRow(hl.lastBackup ? true : null, hl.lastBackup ? 'Son otomatik yedek: ' + fmtDay(hl.lastBackup.date) : 'Henüz otomatik yedek yok', 'Her gün bir kez alınır, son 30 gün saklanır'),
      statusRow(hl.telegram ? true : null, hl.telegram ? 'Sorun olursa telefona bildirim gider' : 'Telefona bildirim kapalı', hl.telegram ? null : 'Zil çalmazsa haberiniz olsun diye açmanızı öneririz'),
      hl.telegram ? null : setRow({ icon: 'send', title: 'Telefona bildirimi kur', onClick: () => go('telegram') })
    ];
    root.append(pageWrap(pageHead('Sistem ve yedekleme', null, { back: back() }),
      group('Durum', health),
      group('Güncelleme', updateRows(hl.update, () => go('system'))),
      group('Yedekleme', [
        setRow({ icon: 'calendar', title: 'Otomatik yedekler', sub: 'Günlük, son 30 gün · ayarlar, sesler, logo', value: hl.lastBackup ? fmtDay(hl.lastBackup.date) : '', onClick: () => go('backups') }),
        setRow({ icon: 'download', title: 'Tam yedeği indir', sub: 'Ayarlar, sesler, logo ve medya tek dosyada (başka bilgisayara taşımak için)', onClick: downloadBackup }),
        setRow({ icon: 'upload', title: 'Yedek dosyasından geri yükle', sub: 'PIN değişmez, şu anki ayarlar ayrıca saklanır', onClick: restoreBackup })]),
      group('Bağlantı adresleri', [
        addr('TV panosu (sistem odasındaki bilgisayarda)', 'http://localhost:' + (info.port || 3000) + '/pano/'),
        ...(info.addresses || []).map((x) => addr('Kontrol paneli (okul ağından)', 'http://' + x + ':' + info.port + '/panel/'))]),
      group('TV\'de ses testi', [padBox(h('div', { class: 'row' }, tests.map(([k, n]) => h('button', { class: 'btn sm', type: 'button', onclick: () => save(api('POST', '/test-sound', { sound: k }), n + ' çalınıyor') }, icon('volume', 'sm'), n))))],
      'Sesi sistem odasındaki hoparlörlerden çalar.'),
      group('Diğer', [
        setRow({ icon: 'log', title: 'Kayıt', sub: 'Son olaylar', onClick: () => go('log') }),
        setRow({ icon: 'wand', title: 'Kurulum sihirbazı', onClick: () => App.wizard() }),
        setRow({ icon: 'info', title: 'Program sürümü', value: hl.version || info.build || '?' }),
        setRow({ icon: 'lock', title: 'Çıkış yap', danger: true, onClick: () => App.logout() })])));
  }
  async function backups(root) {
    const list = await api('GET', '/backups');
    root.innerHTML = '';
    const today = new Date();
    const todayKey = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    const dl = async (b) => {
      try {
        const r = await fetch('/api/backups/' + b.file, { headers: { 'x-pin': App.pin } });
        if (!r.ok) throw new Error();
        const url = URL.createObjectURL(await r.blob());
        const el = h('a', { href: url, download: b.file }); document.body.appendChild(el); el.click(); el.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch (e) { toast('İndirilemedi', true); }
    };
    const restore = async (b) => {
      if (!(await confirmBox({ title: fmtDay(b.date) + ' yedeğine dönülsün mü?', text: 'Ayarlar, zil programları, törenler ve duyurular o günkü haline döner. Medyadaki video ve afişler silinmez. PIN değişmez.', ok: 'Geri dön', danger: true }))) return;
      const r = await save(api('POST', '/backups/' + b.file + '/restore'), fmtDay(b.date) + ' yedeğine dönüldü');
      if (r.ok) { await App.reloadConfig(); go('system'); }
    };
    const rows = (Array.isArray(list) ? list : []).map((b) => h('div', { class: 'set-row' },
      h('span', { class: 'sr-ic' }, icon('calendar', 'sm')),
      h('span', { class: 'sr-tx' }, h('span', { class: 'sr-tt', text: fmtDay(b.date) + (b.date === todayKey ? ' · bugün' : '') }), h('span', { class: 'sr-st', text: Math.max(1, Math.round(b.size / 1024)) + ' KB' })),
      h('span', { class: 'sr-ctl' },
        h('button', { class: 'btn sm', type: 'button', onclick: () => restore(b) }, 'Geri dön'),
        h('button', { class: 'icon-btn sm', type: 'button', 'aria-label': 'İndir', onclick: () => dl(b) }, icon('download', 'sm')))));
    root.append(pageWrap(pageHead('Otomatik yedekler', 'Program her gün bir kez ayarların yedeğini alır. Yanlışlıkla bir şey silinir ya da bozulursa o günkü haline dönebilirsiniz.', { back: back('system', 'Sistem') }),
      group('Yedekler', rows.length ? rows : [padBox(h('span', { class: 'muted', text: 'Henüz yedek yok. İlk yedek program açıldıktan bir dakika sonra alınır.' }))],
        'Video ve afişler yer kaplamasın diye otomatik yedeğe girmez; onlar için "Tam yedeği indir"i kullanın.'),
      group(null, [setRow({ icon: 'plus', title: 'Şimdi yedek al', onClick: async () => { await save(api('POST', '/backups/now'), 'Yedek alındı'); go('backups'); } })])));
  }
  async function downloadBackup() {
    try {
      const r = await fetch('/api/backup', { headers: { 'x-pin': App.pin } });
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const name = (r.headers.get('Content-Disposition') || '').match(/filename="(.+)"/);
      const a = h('a', { href: URL.createObjectURL(blob), download: name ? name[1] : 'okulzil-yedek.zip' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast('Yedek indirildi');
    } catch (err) { toast('Yedek alınamadı', true); }
  }
  async function restoreBackup() {
    const [f] = await pickFile('.zip,application/zip');
    if (!f) return;
    const ok = await confirmBox({ title: 'Yedek geri yüklensin mi?', text: 'Şu anki ayarların yerine yedekteki ayarlar, sesler ve medya gelir. PIN değişmez. Şu anki ayarlar ayrıca saklanır.', ok: 'Geri yükle', danger: true });
    if (!ok) return;
    toast('Geri yükleniyor…');
    const r = await save(upload('/backup/restore', f), 'Yedek geri yüklendi');
    if (r.ok) await App.reloadConfig();
  }
  async function log(root) {
    const list = await api('GET', '/log');
    root.innerHTML = '';
    root.append(pageWrap(pageHead('Kayıt', 'Son olaylar, en yeni üstte', { back: back('system', 'Sistem') }),
      group(null, (Array.isArray(list) ? list : []).slice(0, 100).map((l) => {
        const [t, ...rest] = l.split(' · ');
        return h('div', { class: 'set-row' }, h('span', { class: 'sr-tx' }, h('span', { class: 'sr-tt', style: { fontWeight: 500 }, text: rest.join(' · ') }), h('span', { class: 'sr-st', text: t })));
      }))));
  }

  const PAGES = { home, school, security, tv, 'tv-status': tvStatus, 'tv-dim': tvDim, sounds, calendar, weather, telegram, system, backups, log };
  const ALIAS = { general: 'school', look: 'tv', notify: 'telegram' };
  function render(root) {
    const sub = ALIAS[App.sub.set] || App.sub.set || 'home';
    (PAGES[sub] || home)(root);
  }
  App.pages.set = { render, leave: () => { if (player) { player.pause(); player = null; } App.sub.set = 'home'; } };
})();
