// "Still coming?" Sends a guest's answer to the Google Apps Script web app named in the form's
// data-endpoint, which adds a row to the "Still coming" tab of the RSVP sheet. The answer is also
// remembered on this device, so the card shows the thank-you on a later visit.
(() => {
  const form = document.querySelector('[data-still]');
  if (!form) return;
  const url = form.dataset.endpoint || '';
  const ask = form.querySelector('.still__ask'), done = form.querySelector('.still__done');
  const msg = form.querySelector('.still__msg'), send = form.querySelector('.still__send');
  const lang = () => document.body.dataset.lang === 'es' ? 'es' : 'en';
  const T = {
    en: { name: 'Please add your name.', pick: 'Please choose yes or no.', fail: 'That didn’t go through. Please try again, or text us.',
          yesT: 'See you there!', yes: (n) => `Thank you, ${n}. We’ll save your seat for Friday, March 12.`,
          noT: 'We’ll miss you', no: (n) => `Thank you for letting us know, ${n}. It truly is OK.`, preview: ' (Preview only: this answer wasn’t saved.)' },
    es: { name: 'Por favor, escribe tu nombre.', pick: 'Por favor, elige sí o no.', fail: 'No se pudo enviar. Inténtalo de nuevo o mándanos un mensaje.',
          yesT: '¡Nos vemos allí!', yes: (n) => `Gracias, ${n}. Te guardamos tu lugar para el viernes 12 de marzo.`,
          noT: 'Te vamos a extrañar', no: (n) => `Gracias por avisarnos, ${n}. De verdad, está bien.`, preview: ' (Solo vista previa: esta respuesta no se guardó.)' },
  };
  // no sheet connected yet: ask guests to text instead of taking answers that would go nowhere
  if (!url) { ask.hidden = true; done.hidden = true; const off = form.querySelector('.still__off'); if (off) off.hidden = false; return; }
  const KEY = 'nc-still';
  const first = (n) => n.trim().split(/\s+/)[0];
  const show = (rec, preview) => {
    const t = T[lang()];
    done.querySelector('[data-done-title]').textContent = rec.going === 'yes' ? t.yesT : t.noT;
    done.querySelector('[data-done-text]').textContent = (rec.going === 'yes' ? t.yes : t.no)(first(rec.name)) + (preview ? t.preview : '');
    ask.hidden = true; done.hidden = false;
  };
  try { const rec = JSON.parse(localStorage.getItem(KEY) || 'null'); if (rec && rec.name) show(rec); } catch (e) {}
  document.addEventListener('click', (e) => { if (e.target.closest('[data-set-lang]') && !done.hidden) setTimeout(() => { try { show(JSON.parse(localStorage.getItem(KEY)), !url); } catch (_) {} }, 0); });
  form.querySelector('[data-again]').addEventListener('click', () => { done.hidden = true; ask.hidden = false; form.elements.name.focus(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = T[lang()], d = new FormData(form);
    const name = String(d.get('name') || '').trim(), going = d.get('going');
    if (!name) { msg.textContent = t.name; form.elements.name.focus(); return; }
    if (!going) { msg.textContent = t.pick; return; }
    msg.textContent = ''; send.disabled = true;
    const rec = { name, going, note: String(d.get('note') || '').trim() };
    try {
      if (url) {
        const body = new URLSearchParams({ ...rec, lang: lang(), website: String(d.get('website') || '') });
        await fetch(url, { method: 'POST', mode: 'no-cors', body });
      } else {
        await new Promise((r) => setTimeout(r, 600));
      }
      try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (_) {}
      show(rec, !url);
    } catch (err) {
      msg.textContent = t.fail;
    } finally { send.disabled = false; }
  });
})();
