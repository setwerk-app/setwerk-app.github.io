// Zugang: Setwerk-Konto (gleiche Anmeldung wie in der Setwerk-App) oder persönlicher Zugangslink. Vom Link steht hier nur die Prüfsumme.
{
const HASH = '3840e152257f8884cbebca5faf125d3af3f93787a3d1865fa52b7aa4069b02e5';
const G = document.getElementById('gate'), q = s => G.querySelector(s), box = document.getElementById('box'), LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const tokenOk = async t => !!t && await sha(t.trim().toLowerCase()) === HASH;
// Gespeicherte Setwerk-Anmeldung lesen – geht auch ohne Internet
const stored = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^sb-.+-auth-token$/.test(k)) { const v = JSON.parse(localStorage.getItem(k)); const u = v?.user || v?.currentSession?.user; if (u) return u; } } } catch {} return null; };
let sb = null, link = false; const open = () => { G.hidden = true; box.inert = false; info(); }, lock = () => { G.hidden = false; box.inert = true; };
const info = () => { const u = stored(), el = document.getElementById('konto'); el.textContent = link ? 'Du bist über deinen persönlichen Link drin.' : u ? 'Angemeldet als ' + (u.email || 'Setwerk-Konto') + '.' : ''; document.getElementById('raus').hidden = link || !u; };
const script = src => new Promise((r, j) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = j; document.head.append(s); });
async function client() {
  if (sb) return sb; if (!window.SETWERK_SUPABASE) await script('../config.js'); if (!window.supabase) await script('../app/vendor/supabase.min.js').catch(() => script('../vendor/supabase.min.js')); // Website: /app/vendor, Desktop-App: /vendor const c = window.SETWERK_SUPABASE;
  sb = window.supabase.createClient(c.url, c.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange((e, s) => { if (s?.user) open(); else if (e === 'SIGNED_OUT' && !link && !window.E?.playing) { view('mail'); lock(); } }); return sb;
}
let mail = ''; const err = t => { q('#ge').textContent = t || ''; }, view = v => { for (const p of G.querySelectorAll('[data-v]')) p.hidden = p.dataset.v !== v; err(); };
q('#gs').onclick = async e => {
  const b = e.currentTarget; mail = q('#gm').value.trim(); if (!/^\S+@\S+\.\S+$/.test(mail)) return err('Bitte eine gültige E-Mail-Adresse eingeben.'); if (!q('#gc').checked) return err('Bitte bestätige Alter und Nutzungsbedingungen.');
  b.disabled = true; err('Wird gesendet …'); try { const { error } = await (await client()).auth.signInWithOtp({ email: mail, options: { shouldCreateUser: true, emailRedirectTo: /^https?:$/.test(location.protocol) && !/^setwerk\.app$/.test(location.hostname) ? location.origin + '/app/' : 'https://setwerk-app.de/app/' } }); if (error && !(error.status === 429 || /rate|security purposes/i.test(error.message))) throw error; view('code'); q('#gt').textContent = mail; if (error) err('Eine Mail ist gerade schon raus. Schau auch im Spam-Ordner nach.'); q('#gk').focus(); }
  catch (x) { err(navigator.onLine === false ? 'Du bist offline. Zum Anmelden brauchst du kurz Internet.' : 'Senden hat nicht geklappt: ' + (x?.message || 'keine Verbindung')); } b.disabled = false;
};
q('#gv').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const { error } = await (await client()).auth.verifyOtp({ email: mail, token: q('#gk').value.replace(/\s/g, ''), type: 'email' }); if (error) err('Der Code stimmt nicht oder ist abgelaufen.'); else open(); } catch { err('Keine Verbindung. Versuch es gleich nochmal.'); } b.disabled = false; };
q('#gb').onclick = () => view('mail'); q('#gl').onclick = () => { view('link'); q('#gz').focus(); }; q('#gx').onclick = () => view('mail');
const useToken = async t => { if (!await tokenOk(t)) return false; link = true; LS.set('kiste.link', t.trim().toLowerCase()); open(); return true; };
q('#gy').onclick = async () => { const v = q('#gz').value.trim(), m = v.match(/[?&]k=([^&#]+)/); if (!await useToken(m ? decodeURIComponent(m[1]) : v)) err('Dieser Link passt nicht.'); };
for (const [i, b] of [['#gm', '#gs'], ['#gk', '#gv'], ['#gz', '#gy']]) q(i).addEventListener('keydown', e => { if (e.key === 'Enter') q(b).click(); });
document.getElementById('raus').onclick = async () => { document.getElementById('hd').close(); if (window.E?.playing) document.getElementById('play').click(); try { await (await client()).auth.signOut({ scope: 'local' }); } catch {} view('mail'); lock(); };
if (window.parent !== window) { const b = document.createElement('button'); b.textContent = '← Setwerk'; b.id = 'zurueck'; b.onclick = () => { if (window.E?.playing && !b.dataset.s) { b.dataset.s = 1; b.textContent = 'Stoppt! Sicher?'; setTimeout(() => { delete b.dataset.s; b.textContent = '← Setwerk'; }, 3000); return; } window.parent.postMessage('kiste-zu', /^null$/.test(location.origin) ? '*' : location.origin); }; document.getElementById('help').before(b); }
(async () => {
  if (await useToken(new URLSearchParams(location.search).get('k')) || await useToken(LS.get('kiste.link'))) return;
  if (stored()) { open(); client().catch(() => {}); } else { view('mail'); lock(); if (/access_token|code=/.test(location.hash + location.search)) client().catch(() => {}); }
})();
}
