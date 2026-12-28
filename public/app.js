// Waitlist signups go to Firestore through the REST API.
// firestore.rules lets visitors create records only.
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const base = isLocal ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com';
const source = (new URLSearchParams(location.search).get('src') || 'direct').slice(0, 50);

async function save(data) {
  try {
    const cfg = await fetch('/__/firebase/init.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
    let url = `${base}/v1/projects/${cfg.projectId || 'trulyowed'}/databases/(default)/documents/waitlist`;
    if (cfg.apiKey && !isLocal) url += `?key=${encodeURIComponent(cfg.apiKey)}`;
    const fields = {};
    for (const [k, v] of Object.entries(data)) {
      fields[k] = typeof v === 'boolean' ? { booleanValue: v }
        : v instanceof Date ? { timestampValue: v.toISOString() }
        : { stringValue: v };
    }
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
    return res.ok;
  } catch (e) {
    return false;
  }
}

document.querySelectorAll('form.waitlist').forEach(form => {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const error = form.querySelector('.error');
    const button = form.querySelector('button');
    error.hidden = true;
    if (!form.checkValidity() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.value.trim())) {
      error.textContent = 'Enter your work email and choose a role.';
      error.hidden = false;
      return;
    }
    const data = { email: form.email.value.trim(), role: form.role.value, source, createdAt: new Date() };
    if (form.closing && form.closing.value) data.closing = form.closing.value;
    if (form.tester) data.tester = form.tester.checked;
    button.disabled = true;
    // The hidden "website" field catches simple bots.
    const ok = form.website.value ? true : await save(data);
    button.disabled = false;
    if (!ok) {
      error.textContent = 'That didn’t save. Please try again, or email hello@trulyowed.com.';
      error.hidden = false;
      return;
    }
    const done = document.createElement('p');
    done.className = 'done';
    done.setAttribute('role', 'status');
    done.textContent = 'You’re on the list. While you wait, The Owner’s Project has a free Pay Application Review Checklist for checking pay apps by hand. ';
    const link = document.createElement('a');
    link.href = 'https://theownersproject.com';
    link.textContent = 'Visit theownersproject.com';
    done.append(link);
    form.replaceWith(done);
  });
});
