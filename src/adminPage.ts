/**
 * Pagina panoului de admin: HTML + CSS + JS fără dependențe externe.
 * JS-ul e servit separat la /admin/app.js (CSP fără 'unsafe-inline' pentru scripturi).
 * Toate datele din feed sunt puse în pagină doar prin textContent (fără innerHTML).
 */
import { buildImportTable, buildXlsx, buildZip, translateValue } from './bapp';

export const ADMIN_HTML = String.raw`<!doctype html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>SpotVision Feed Hub · Admin</title>
<style>
:root {
  --bg: #f6f7f9; --panel: #ffffff; --text: #1b1f24; --muted: #5f6b7a; --border: #dde2e8;
  --accent: #e8590c; --accent-text: #ffffff; --ok: #1f7a3d; --ok-bg: #e3f4e8; --warn: #8a5a00; --warn-bg: #fff3d6;
  --bad: #b42318; --bad-bg: #fde7e5; --info: #1d4ed8; --info-bg: #e5edff; --row: #fafbfc;
  --radius: 10px; --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #111418; --panel: #1a1e24; --text: #e7eaee; --muted: #9aa5b1; --border: #2c323a;
    --accent: #ff7a2f; --accent-text: #1a1206; --ok: #6fd28f; --ok-bg: #16301f; --warn: #f2c35b; --warn-bg: #3a2e12;
    --bad: #ff8a80; --bad-bg: #3b1a18; --info: #93b4ff; --info-bg: #1a2540; --row: #1e232a;
  }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.45 var(--font); }
header { background: var(--panel); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 5; }
.bar { max-width: 1200px; margin: 0 auto; padding: 10px 16px; display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.brand { font-weight: 700; font-size: 17px; }
.brand span { color: var(--accent); }
nav { display: flex; gap: 4px; flex-wrap: wrap; }
nav button { background: none; border: 0; color: var(--muted); padding: 8px 12px; border-radius: 8px; font: inherit; cursor: pointer; }
nav button[aria-current="page"] { background: var(--bg); color: var(--text); font-weight: 600; }
.spacer { flex: 1; }
main { max-width: 1200px; margin: 0 auto; padding: 20px 16px 48px; }
h2 { font-size: 18px; margin: 0 0 12px; }
h3 { font-size: 15px; margin: 0 0 10px; }
.muted { color: var(--muted); }
.small { font-size: 13px; }
.card { background: var(--panel); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 16px; }
.stat { background: var(--panel); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px; }
.stat .label { color: var(--muted); font-size: 13px; }
.stat .value { font-size: 26px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
.stat .hint { color: var(--muted); font-size: 12px; margin-top: 2px; }
.badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.b-ok { background: var(--ok-bg); color: var(--ok); }
.b-warn { background: var(--warn-bg); color: var(--warn); }
.b-bad { background: var(--bad-bg); color: var(--bad); }
.b-info { background: var(--info-bg); color: var(--info); }
.b-muted { background: var(--bg); color: var(--muted); border: 1px solid var(--border); }
.alert { border-radius: var(--radius); padding: 12px 14px; margin-bottom: 16px; border: 1px solid transparent; }
.alert.bad { background: var(--bad-bg); color: var(--bad); }
.alert.warn { background: var(--warn-bg); color: var(--warn); }
.alert.info { background: var(--info-bg); color: var(--info); }
.table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius); background: var(--panel); }
table { border-collapse: collapse; width: 100%; font-size: 14px; }
th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
th { font-size: 12px; text-transform: uppercase; letter-spacing: .03em; color: var(--muted); background: var(--row); position: sticky; top: 0; }
tr:last-child td { border-bottom: 0; }
th.num { text-align: right; }
td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
td.code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; white-space: nowrap; }
.toolbar { display: flex; gap: 10px; flex-wrap: wrap; align-items: end; margin-bottom: 12px; }
.toolbar .field { min-width: 160px; }
.toolbar .grow { flex: 1; min-width: 220px; }
label { display: block; font-size: 13px; color: var(--muted); margin-bottom: 4px; }
input, select, textarea { width: 100%; font: inherit; color: var(--text); background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; }
input:focus, select:focus, textarea:focus, button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
button.btn { font: inherit; border-radius: 8px; padding: 8px 14px; border: 1px solid var(--border); background: var(--panel); color: var(--text); cursor: pointer; }
button.primary { background: var(--accent); color: var(--accent-text); border-color: var(--accent); font-weight: 600; }
button.danger { color: var(--bad); }
button.link { background: none; border: 0; color: var(--accent); cursor: pointer; padding: 0; font: inherit; text-decoration: underline; }
button:disabled { opacity: .55; cursor: default; }
.row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.help { font-size: 12px; color: var(--muted); margin-top: 4px; }
.feed-link { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; flex-wrap: wrap; }
.feed-link code { background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 4px 8px; font-size: 13px; overflow-wrap: anywhere; }
.thumb { width: 56px; height: 56px; object-fit: contain; background: #fff; border: 1px solid var(--border); border-radius: 6px; display: block; }
.thumb-cell { width: 76px; }
.thumb-cell a { display: inline-block; }
.thumb-missing { width: 56px; height: 56px; border: 2px dashed var(--bad); border-radius: 6px; color: var(--bad); font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1.1; background: var(--bad-bg); }
.thumb-cell .badge { margin-top: 4px; font-size: 11px; }
.pager { display: flex; gap: 8px; align-items: center; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap; }
dialog { border: 1px solid var(--border); border-radius: var(--radius); background: var(--panel); color: var(--text); padding: 20px; width: min(480px, calc(100vw - 32px)); }
dialog::backdrop { background: rgba(0,0,0,.45); }
.login { max-width: 380px; margin: 12vh auto; }
.hidden { display: none !important; }
.cat-pick { position: relative; min-width: 240px; max-width: 360px; }
.cat-pick input { padding-right: 28px; }
.cat-pick .clear { position: absolute; right: 6px; top: 6px; background: none; border: 0; color: var(--muted); cursor: pointer; font-size: 16px; line-height: 1; padding: 2px 4px; }
.cat-pick ul { position: static; margin: 2px 0 0; padding: 4px 0; list-style: none; background: var(--panel); border: 1px solid var(--border); border-radius: 8px; max-height: 260px; overflow-y: auto; box-shadow: 0 6px 18px rgba(0,0,0,.15); }
.cat-pick li { padding: 6px 10px; cursor: pointer; font-size: 13px; }
.cat-pick li .top { color: var(--muted); }
.cat-pick li.active, .cat-pick li:hover { background: var(--bg); }
.cat-pick li.empty { color: var(--muted); cursor: default; }
.toast { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); background: var(--text); color: var(--bg); padding: 10px 16px; border-radius: 8px; z-index: 20; max-width: calc(100vw - 32px); }
@media (max-width: 640px) {
  .stat .value { font-size: 22px; }
  .hide-sm { display: none; }
  /* Lista de produse ca și carduri pe telefon */
  table.cards thead { display: none; }
  table.cards tr { display: block; padding: 10px 12px; border-bottom: 1px solid var(--border); }
  table.cards tr:last-child { border-bottom: 0; }
  table.cards td { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; border: 0; text-align: right; }
  table.cards td::before { content: attr(data-label); color: var(--muted); font-size: 12px; text-align: left; flex-shrink: 0; }
  table.cards td.code { font-weight: 700; }
  table.cards td.hide-sm { display: flex; }
  table.cards td.thumb-cell { width: auto; }
  .bar { gap: 8px; }
}
</style>
</head>
<body>
<div id="login" class="login card hidden">
  <h2>SpotVision Feed Hub · Admin</h2>
  <p class="muted small">Introdu ADMIN_TOKEN, secretul setat în GitHub.</p>
  <form id="login-form">
    <label for="token">Token admin</label>
    <input id="token" type="password" autocomplete="current-password" required>
    <div class="row" style="margin-top:12px">
      <button class="btn primary" type="submit">Intră</button>
      <span id="login-error" class="small" style="color:var(--bad)"></span>
    </div>
  </form>
</div>

<div id="app" class="hidden">
  <header>
    <div class="bar">
      <div class="brand">SpotVision <span>Feed Hub</span></div>
      <nav id="tabs">
        <button data-tab="status" aria-current="page">Status</button>
        <button data-tab="products">Produse</button>
        <button data-tab="settings">Setări</button>
        <button data-tab="overrides">Excepții</button>
        <button data-tab="tech">Date tehnice</button>
        <button data-tab="media">Poze și fișe</button>
        <button data-tab="site">Poze site</button>
        <button data-tab="metalico">Feed Metalico</button>
      </nav>
      <div class="spacer"></div>
      <button class="btn primary" id="sync" title="Citește feed-ul acum și actualizează CEL și clienții">Sincronizează acum</button>
      <button class="btn" id="refresh" title="Reîncarcă datele">Reîncarcă</button>
      <button class="btn" id="logout">Ieșire</button>
    </div>
  </header>
  <main>
    <section id="tab-status"></section>
    <section id="tab-products" class="hidden">
      <div class="toolbar">
        <div class="grow"><label for="q">Caută după cod, nume sau EAN</label><input id="q" type="search" placeholder="cod, nume sau EAN"></div>
        <div class="field"><label for="f-cel">CEL</label>
          <select id="f-cel">
            <option value="">Toate</option>
            <option value="orderable">Comandabile</option>
            <option value="blocked">Blocate (orice motiv)</option>
            <option value="prag">Sub prag</option>
            <option value="pret">Preț 0</option>
            <option value="blocat">Blocate manual</option>
            <option value="fara-stoc">Fără stoc</option>
          </select></div>
        <div class="field"><label for="f-client">Clienți</label>
          <select id="f-client">
            <option value="">Toate</option>
            <option value="1">Disponibile</option>
            <option value="0">Indisponibile</option>
          </select></div>
        <div class="field"><label for="f-img">Poze</label>
          <select id="f-img">
            <option value="">Toate</option>
            <option value="gallery">Cu galerie</option>
            <option value="nogallery">Fără galerie</option>
            <option value="broken">Poza nu se încarcă</option>
          </select></div>
        <div class="field"><label for="f-ean">EAN</label>
          <select id="f-ean">
            <option value="">Toate</option>
            <option value="problem">Cu probleme (orice)</option>
            <option value="missing">Lipsă</option>
            <option value="invalid">Invalid</option>
            <option value="duplicate">Duplicat</option>
            <option value="ok">Corecte</option>
          </select></div>
        <div class="field"><label for="f-ov">Excepții</label>
          <select id="f-ov">
            <option value="">Toate</option>
            <option value="1">Doar cu excepție</option>
          </select></div>
      </div>
      <div id="products-info" class="muted small" style="margin-bottom:8px"></div>
      <div class="table-wrap">
        <table class="cards">
          <thead><tr>
            <th>Poză</th><th>Cod</th><th>EAN</th><th>Nume</th><th class="num">Stoc</th><th class="num hide-sm">Preț</th>
            <th class="num hide-sm">Taxa verde</th><th>CEL</th><th>Clienți</th><th></th>
          </tr></thead>
          <tbody id="products-body"></tbody>
        </table>
      </div>
      <div class="pager">
        <button class="btn" id="prev">Înapoi</button>
        <span id="page-info" class="small muted"></span>
        <button class="btn" id="next">Înainte</button>
      </div>
    </section>
    <section id="tab-settings" class="hidden"></section>
    <section id="tab-overrides" class="hidden"></section>
    <section id="tab-tech" class="hidden">
      <div class="card">
        <h2>Date tehnice și poze de la producător</h2>
        <p id="tech-info" class="muted small">Se încarcă…</p>
        <label for="tech-codes">Codurile produselor (unul pe rând sau separate prin virgulă / spațiu)</label>
        <textarea id="tech-codes" rows="6" placeholder="BR-BH07-04101&#10;BR-BA13-60920"></textarea>
        <div class="row" style="margin-top:10px">
          <button class="btn" type="button" id="tech-preview">Verifică codurile</button>
          <button class="btn primary" type="button" id="tech-download">Descarcă fișierul de import (.xlsx)</button>
          <button class="link small" type="button" id="tech-all">Pune toate produsele legate</button>
          <button class="link small" type="button" id="tech-clear">Golește</button>
        </div>
        <div class="card" style="margin:14px 0 0;background:var(--bg)">
          <h3>Feed pentru importul în site (Teamshare)</h3>
          <p id="tech-feed-info" class="small muted">Se încarcă…</p>
          <div class="row">
            <button class="btn primary" type="button" id="tech-feed-add">Adaugă codurile de mai sus la feed</button>
            <button class="btn" type="button" id="tech-feed-save">Înlocuiește lista feed-ului cu codurile de mai sus</button>
            <button class="link small" type="button" id="tech-feed-load">Încarcă lista salvată în căsuță</button>
          </div>
          <p class="help">„Adaugă” păstrează produsele deja din feed; „Înlocuiește” păstrează doar codurile din căsuță. Feed-ul conține doar produsele din lista salvată, cu aceeași mapare și aceleași traduceri ca fișierul .xlsx. După salvare pornește automat o sincronizare (sub un minut); apoi se regenerează la fiecare „Sincronizează acum”.</p>
        </div>
        <p class="help">Fișierul conține doar codul, coloanele tehnice cu valori și pozele (ProductImage + AddImages). Câmpurile care nu sunt în fișier (preț, stoc, descriere) nu se schimbă la import.</p>
        <div id="tech-result" style="margin-top:12px"></div>
      </div>
      <div class="card" id="tech-feed-box">
        <div class="row" style="justify-content:space-between">
          <h2 style="margin:0">Produse în feed</h2>
          <span id="tech-feed-summary" class="small muted"></span>
        </div>
        <div class="toolbar" style="margin-top:10px">
          <div class="grow"><label for="tech-feed-q">Caută în feed (cod, nume, categorie)</label><input id="tech-feed-q" type="search"></div>
          <div class="field"><label for="tech-feed-f">Arată</label>
            <select id="tech-feed-f">
              <option value="">Toate</option>
              <option value="new">Doar produse noi</option>
              <option value="existing">Doar produse existente</option>
              <option value="nocat">Produse noi fără categorie</option>
              <option value="missing">Negăsite la producător</option>
            </select></div>
          <div class="field"><label for="tech-feed-sort">Ordine</label>
            <select id="tech-feed-sort">
              <option value="">Ca în listă</option>
              <option value="new">Adăugate recent întâi</option>
              <option value="old">Adăugate demult întâi</option>
            </select></div>
        </div>
        <div id="tech-feed-pending" class="alert warn hidden"></div>
        <div id="tech-feed-list"></div>
      </div>
      <details class="card" id="tech-mapping-box">
        <summary><strong>Mapare atribute → coloane Teamshare și traduceri</strong></summary>
        <div id="tech-mapping" style="margin-top:12px"></div>
      </details>
    </section>
    <section id="tab-media" class="hidden">
      <div class="card">
        <h2>Poze și fișe tehnice</h2>
        <p class="muted small">Caută orice produs Braytron și descarcă pozele (convertite în JPG sau în formatul original WebP) și fișa tehnică PDF.</p>
        <div class="toolbar">
          <div class="grow"><label for="media-q">Caută după codul tău, codul Braytron, nume sau EAN (mai multe coduri: separă-le prin virgulă)</label><input id="media-q" type="search" placeholder="ex. BR-BD60-03280, BD60-01180, BY41-00110"></div>
          <div class="field"><label for="media-fmt">Format poze</label>
            <select id="media-fmt"><option value="jpg">JPG (convertit)</option><option value="webp">WebP (original)</option></select></div>
        </div>
        <div id="media-info" class="muted small" style="margin-bottom:8px"></div>
        <div id="media-list"></div>
      </div>
    </section>
    <section id="tab-site" class="hidden">
      <div class="card">
        <h2>Poze și fișiere de pe site</h2>
        <p class="muted small">Toate produsele de pe spotvisionelectric.ro, de la orice producător: poza principală (mare), galeria și fișierele (fișe tehnice, declarații). Se actualizează la fiecare sincronizare.</p>
        <div class="toolbar">
          <div class="grow"><label for="site-q">Caută după cod, nume sau EAN (mai multe coduri: separă-le prin virgulă)</label><input id="site-q" type="search" placeholder="ex. BR-BS01-00810, BR-BD60-03280, BR-BN10-03804"></div>
          <div class="field"><label for="site-brand">Producător</label><select id="site-brand"><option value="">Toți</option></select></div>
        </div>
        <div id="site-info" class="muted small" style="margin-bottom:8px"></div>
        <div id="site-list"></div>
      </div>
    </section>
    <section id="tab-metalico" class="hidden">
      <div class="card">
        <h2>Feed Metalico</h2>
        <p class="muted small">Jgheaburi de cabluri și accesorii Metalico, extrase din catalogul și fișa generală PDF ale producătorului (fără prețuri). Pozele sunt pe familii de produse, unde le avem. Produsele pornite intră în același feed cu datele tehnice Braytron.</p>
        <p id="met-info" class="small">Se încarcă…</p>
        <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin:6px 0"><input type="checkbox" id="met-enabled" style="width:auto;margin:0"> Trimite produsele Metalico în /date-tehnice.xml</label>
        <div class="toolbar" style="margin-top:10px">
          <div class="field"><label for="met-prefix">Prefixul codului pe site</label><input id="met-prefix" type="text" maxlength="10" style="width:110px"></div>
          <div class="grow small muted" id="met-example" style="align-self:end"></div>
        </div>
        <details style="margin-top:12px">
          <summary><strong>Păstrează în feed doar anumite coduri</strong></summary>
          <label for="met-only" style="margin-top:8px">Codurile Metalico, câte unul pe rând (poți lipi coloana de coduri din Excel); restul produselor ies din feed</label>
          <textarea id="met-only" rows="6" placeholder="FPK 405 06 PG&#10;KA90 410 08 PG&#10;DKL 40 PG"></textarea>
          <div class="row" style="margin-top:8px">
            <button class="btn" type="button" id="met-only-apply">Păstrează doar aceste coduri</button>
            <span id="met-only-info" class="small"></span>
          </div>
        </details>
        <div class="row" style="margin-top:10px">
          <button class="btn primary" type="button" id="met-save">Salvează și sincronizează</button>
          <span id="met-dirty" class="small"></span>
        </div>
        <p class="help">În feed, fiecare produs are: cod (prefix + codul Metalico, cu spațiile lui; lasă prefixul gol pentru codul exact al producătorului), denumire, producător, cod furnizor, tip produs, caracteristicile pe coloanele Teamshare, greutate, poze (unde avem) și o descriere cu toate caracteristicile. Fără preț și fără stoc: le pui pe site separat.</p>
      </div>
      <details class="card" id="met-cats-box" open>
        <summary><strong>Categoria pe site, pentru fiecare familie</strong></summary>
        <p class="help">Fără categorie, Teamshare creează produsul necategorisit. Alege categoria înainte de primul import.</p>
        <div id="met-cats" style="margin-top:10px"></div>
      </details>
      <div class="card">
        <h2>Produse</h2>
        <div class="toolbar">
          <div class="grow"><label for="met-q">Caută după cod sau nume (mai multe coduri: separă-le prin virgulă)</label><input id="met-q" type="search" placeholder="ex. FPK 405 06 PG, KA90 410 08 PG"></div>
          <div class="field"><label for="met-fam">Familie</label><select id="met-fam"><option value="">Toate</option></select></div>
          <div class="field"><label for="met-show">Arată</label>
            <select id="met-show"><option value="">Toate</option><option value="in">Doar în feed</option><option value="out">Doar scoase</option><option value="photo">Cu poze</option><option value="nophoto">Fără poze</option></select></div>
        </div>
        <div id="met-list-info" class="muted small" style="margin-bottom:8px"></div>
        <div id="met-list"></div>
      </div>
    </section>
  </main>
</div>

<dialog id="edit">
  <form id="edit-form" method="dialog">
    <h3 id="edit-title">Excepție</h3>
    <p id="edit-sub" class="muted small" style="margin-top:-4px"></p>
    <div style="margin-bottom:12px">
      <label for="e-cel">Pe CEL</label>
      <select id="e-cel">
        <option value="default">Implicit (după reguli)</option>
        <option value="block">Blochează: stoc 0, nu se poate comanda</option>
        <option value="ignore-threshold">Fără prag: trimite stocul real chiar și sub prag</option>
      </select>
    </div>
    <div style="margin-bottom:12px">
      <label for="e-client">În feed-ul clienților</label>
      <select id="e-client">
        <option value="default">Implicit (după reguli)</option>
        <option value="block">Blochează: apare indisponibil</option>
        <option value="ignore-threshold">Fără prag: disponibil dacă are stoc</option>
      </select>
    </div>
    <div style="margin-bottom:12px">
      <label for="e-note">Notă (opțional)</label>
      <input id="e-note" maxlength="200" placeholder="ex. stoc rezervat pentru un client">
    </div>
    <p class="help">Regula prețului 0 rămâne activă și cu „Fără prag”. Modificarea se aplică la următoarea sincronizare (butonul „Sincronizează acum”).</p>
    <div class="row" style="justify-content:flex-end;margin-top:14px">
      <button class="btn" type="button" id="e-cancel">Renunță</button>
      <button class="btn primary" type="button" id="e-save">Salvează</button>
    </div>
  </form>
</dialog>
<div id="toast" class="toast hidden" role="status"></div>
<script src="/admin/app.js"></script>
</body>
</html>`;

export const ADMIN_JS =
  // Funcțiile pentru fișierul de import (din bapp.ts), injectate ca expresii: numele interne nu contează.
  // wrangler (esbuild cu keepNames) poate adăuga apeluri __name(fn, "nume") în funcții: le neutralizăm.
  'var __name = typeof __name === "function" ? __name : function (f) { return f; };\n' +
  'var BAPP = {\n' +
  '  translateValue: (' + translateValue.toString() + '),\n' +
  '  buildImportTable: (' + buildImportTable.toString() + '),\n' +
  '  buildXlsx: (' + buildXlsx.toString() + '),\n' +
  '  buildZip: (' + buildZip.toString() + ')\n' +
  '};\n' +
  String.raw`(function () {
'use strict';

var TOKEN_KEY = 'feed-admin-token';
var PAGE_SIZE = 50;
var state = { token: '', overview: null, snapshot: null, overrides: {}, page: 0, filtered: [] };

var REASONS = {
  'ok': ['comandabil', 'b-ok'],
  'exceptie': ['fără prag (excepție)', 'b-info'],
  'prag': ['sub prag', 'b-warn'],
  'pret': ['preț 0', 'b-bad'],
  'blocat': ['blocat manual', 'b-bad'],
  'fara-stoc': ['fără stoc', 'b-muted']
};
var CLIENT_REASONS = {
  'ok': ['disponibil', 'b-ok'],
  'exceptie': ['disponibil (excepție)', 'b-info'],
  'prag': ['indisponibil: sub prag', 'b-warn'],
  'blocat': ['blocat manual', 'b-bad'],
  'fara-stoc': ['indisponibil: fără stoc', 'b-muted']
};
var MODE_LABELS = { 'block': 'Blocat', 'ignore-threshold': 'Fără prag' };

// ---------- utilitare ----------
function $(id) { return document.getElementById(id); }
function el(tag, attrs, children) {
  var n = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    if (attrs[k] === null || attrs[k] === undefined) continue; // atribut absent (ex. disabled: null)
    if (k === 'class') n.className = attrs[k];
    else if (k === 'text') n.textContent = attrs[k];
    else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
    else n.setAttribute(k, attrs[k]);
  }
  (children || []).forEach(function (c) {
    if (c === null || c === undefined) return;
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return n;
}
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
function fmtNum(n) { return n === null || n === undefined ? '-' : Number(n).toLocaleString('ro-RO'); }
function fmtPrice(n) { return n === null || n === undefined ? '-' : Number(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function fmtTime(s) { if (!s) return '-'; var d = new Date(s); if (isNaN(d.getTime())) return String(s); return d.toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' }); }
function ago(s) {
  if (!s) return '';
  var m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 1) return 'acum';
  if (m < 60) return 'acum ' + m + ' min';
  var h = Math.floor(m / 60);
  if (h < 48) return 'acum ' + h + ' h';
  return 'acum ' + Math.floor(h / 24) + ' zile';
}
function badge(pair) { return el('span', { class: 'badge ' + pair[1], text: pair[0] }); }
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.timer); toast.timer = setTimeout(function () { t.classList.add('hidden'); }, 3500);
}
function store(get, value) {
  try {
    if (get) return sessionStorage.getItem(TOKEN_KEY) || '';
    if (value) sessionStorage.setItem(TOKEN_KEY, value); else sessionStorage.removeItem(TOKEN_KEY);
  } catch (e) { return ''; }
  return '';
}

function api(method, path, body) {
  var opts = { method: method, headers: { 'Authorization': 'Bearer ' + state.token } };
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  return fetch('/admin/api/' + path, opts).then(function (r) {
    return r.text().then(function (t) {
      var data = null;
      try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
      if (!r.ok) {
        var err = new Error((data && data.error) || ('HTTP ' + r.status));
        err.status = r.status; throw err;
      }
      return data;
    });
  });
}

// ---------- autentificare ----------
function showLogin(msg) {
  $('app').classList.add('hidden'); $('login').classList.remove('hidden');
  $('login-error').textContent = msg || ''; $('token').focus();
}
$('login-form').addEventListener('submit', function (e) {
  e.preventDefault();
  state.token = $('token').value.trim();
  load(true).catch(function () {});
});
$('logout').addEventListener('click', function () { store(false, ''); state.token = ''; $('token').value = ''; showLogin(); });
$('refresh').addEventListener('click', function () { load(false).then(function () { toast('Date reîncărcate'); }).catch(function () {}); });

// ---------- Sincronizare manuală ----------
var SYNC_POLL_MS = 5000, SYNC_TIMEOUT_MS = 4 * 60 * 1000;
state.syncing = null; // { since, prevStartedAt, timer }
function syncButton(text, disabled) { var b = $('sync'); b.textContent = text; b.disabled = !!disabled; }
$('sync').addEventListener('click', function () {
  if (state.syncing) return;
  // Setările Metalico nesalvate ar fi ignorate: le salvăm (salvarea pornește și sincronizarea).
  if (typeof met !== 'undefined' && met.dirty && met.settings) {
    if (confirm('Ai modificări nesalvate în Feed Metalico. Le salvez și pornesc sincronizarea cu ele?')) { $('met-save').click(); return; }
  }
  var prev = state.overview && state.overview.status ? state.overview.status.startedAt : null;
  syncButton('Se pornește…', true);
  api('POST', 'sync').then(function () {
    watchSync(prev);
    toast('Sincronizare pornită. Durează de obicei sub un minut.');
  }).catch(function (e) {
    syncButton('Sincronizează acum', false);
    toast('Nu am putut porni sincronizarea: ' + e.message);
  });
});
/** Sincronizarea a fost pornită: blochează butonul și verifică la 5 s când se termină. */
function watchSync(prev) {
  if (state.syncing && state.syncing.timer) clearTimeout(state.syncing.timer);
  state.syncing = { since: Date.now(), prevStartedAt: prev };
  syncButton('Se sincronizează…', true);
  renderStatus();
  pollSync();
}
function pollSync() {
  var s = state.syncing; if (!s) return;
  if (Date.now() - s.since > SYNC_TIMEOUT_MS) {
    state.syncing = null; syncButton('Sincronizează acum', false); renderStatus();
    toast('Sincronizarea durează mai mult decât de obicei. Verifică rularea în GitHub Actions.');
    return;
  }
  s.timer = setTimeout(function () {
    api('GET', 'overview').then(function (ov) {
      var st = ov.status;
      if (st && st.startedAt !== s.prevStartedAt && st.finishedAt) {
        state.syncing = null; syncButton('Sincronizează acum', false);
        return load(false).then(function () {
          var tf = st.techFeed;
          var extra = tf ? ' Feed date tehnice: ' + fmtNum(tf.products) + ' produse din ' + fmtNum(tf.codes) + ' coduri' + (tf.missing ? ' (' + fmtNum(tf.missing) + ' negăsite la Braytron)' : '') + (tf.metalico ? ' + ' + fmtNum(tf.metalico) + ' Metalico' : '') + '.' : '';
          toast((st.ok ? 'Sincronizare terminată cu succes.' : 'Sincronizarea s-a terminat cu erori. Vezi tab-ul Status.') + extra);
          if (!$('tab-tech').classList.contains('hidden')) { renderTechFeedInfo(); }
          if (!$('tab-metalico').classList.contains('hidden')) { renderMetInfo(); }
        });
      }
      pollSync();
    }).catch(function () { pollSync(); });
  }, SYNC_POLL_MS);
}

// ---------- încărcare ----------
function load(fromLogin) {
  return api('GET', 'overview').then(function (ov) {
    state.overview = ov; state.overrides = ov.overrides || {};
    if (fromLogin) store(false, state.token);
    $('login').classList.add('hidden'); $('app').classList.remove('hidden');
    renderStatus(); renderSettings(); renderOverrides(); loadAutoSync();
    if (!$('tab-tech').classList.contains('hidden')) loadTech(true);
    if (!$('tab-media').classList.contains('hidden')) loadTech(true).then(renderMedia);
    if (!$('tab-site').classList.contains('hidden')) loadSiteMedia(true);
    if (!$('tab-metalico').classList.contains('hidden') && !met.dirty) loadMetalico(true);
    return loadProducts(0);
  }).catch(function (e) {
    if (e.status === 401) { store(false, ''); showLogin(fromLogin ? 'Token greșit' : ''); }
    else if (fromLogin) showLogin('Eroare: ' + e.message);
    else toast('Eroare: ' + e.message);
    throw e;
  });
}

// ---------- lista de produse ----------
// Cloudflare KV ține în cache răspunsurile ~30-60 s (inclusiv „cheia nu există”), deci imediat după
// o sincronizare lista poate lipsi sau poate fi cea veche. Reîncercăm până se potrivește cu statusul.
var PRODUCTS_RETRY_MS = 10000, PRODUCTS_MAX_TRIES = 9;
state.productsMsg = '';
function expectedSnapshotTime() {
  var st = state.overview && state.overview.status;
  return st && st.source ? st.startedAt : null; // doar rulările care au citit feed-ul scriu lista
}
function loadProducts(attempt) {
  clearTimeout(state.productsTimer);
  return api('GET', 'products').then(function (snap) {
    var want = expectedSnapshotTime();
    var stale = want && snap && snap.generatedAt && new Date(snap.generatedAt) < new Date(want);
    state.snapshot = snap; state.productsMsg = ''; buildEanIndex();
    if (stale && attempt < PRODUCTS_MAX_TRIES) {
      state.productsMsg = 'Se încarcă lista nouă de produse (Cloudflare actualizează datele în până la un minut)…';
      state.productsTimer = setTimeout(function () { loadProducts(attempt + 1); }, PRODUCTS_RETRY_MS);
    }
    applyFilters(); renderOverrides(); renderStatus();
  }).catch(function (e) {
    state.snapshot = null;
    if (e.status === 404 && expectedSnapshotTime() && attempt < PRODUCTS_MAX_TRIES) {
      state.productsMsg = 'Se încarcă lista de produse (Cloudflare actualizează datele în până la un minut)…';
      state.productsTimer = setTimeout(function () { loadProducts(attempt + 1); }, PRODUCTS_RETRY_MS);
    } else if (e.status === 404) {
      state.productsMsg = expectedSnapshotTime()
        ? 'Lista de produse nu a apărut încă. Apasă „Reîncarcă” peste un minut sau „Sincronizează acum”.'
        : 'Lista de produse apare după prima sincronizare. Apasă „Sincronizează acum”.';
    } else {
      state.productsMsg = 'Eroare la încărcarea listei de produse: ' + e.message + '. Apasă „Reîncarcă”.';
    }
    applyFilters();
  });
}

// ---------- tab-uri ----------
$('tabs').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-tab]'); if (!b) return;
  showTab(b.getAttribute('data-tab'));
});
function showTab(name) {
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {
    if (b.getAttribute('data-tab') === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  ['status', 'products', 'settings', 'overrides', 'tech', 'media', 'site', 'metalico'].forEach(function (t) { $('tab-' + t).classList.toggle('hidden', t !== name); });
  if (name === 'site') loadSiteMedia();
  if (name === 'metalico') loadMetalico();
  if (name === 'tech') loadTech();
  if (name === 'media') loadTech().then(renderMedia);
  try { history.replaceState(null, '', '#' + name); } catch (e) {}
}

// ---------- Status ----------
function effectiveSettings() {
  var ov = state.overview || {};
  if (ov.settings) return { s: ov.settings, source: 'panou' };
  var st = ov.status && ov.status.settings;
  if (st) return { s: st, source: st.source || 'workflow' };
  return { s: { availableMinStock: 10, celMinStock: 10, celStockBuffer: 0, celMaxStock: 0, celBlockZeroPrice: true }, source: 'implicit' };
}

function stat(label, value, hint) {
  return el('div', { class: 'stat' }, [el('div', { class: 'label', text: label }), el('div', { class: 'value', text: value }), hint ? el('div', { class: 'hint', text: hint }) : null]);
}

// Linkurile afișate în panou sunt pe domeniul tău. (Variantele directe pe workers.dev merg și ele,
// fără găzduirea cu protecție anti-bot din fața domeniului.)
var FEED_ORIGIN = 'https://feed.spotvisionelectric.ro';
function feedLink(title, path) {
  var url = FEED_ORIGIN + path;
  var copy = el('button', { class: 'btn', type: 'button', text: 'Copiază', onclick: function () {
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copiat'); }, function () { toast(url); });
  } });
  return el('div', { class: 'feed-link' }, [el('strong', { text: title + ':' }), el('code', { text: url }), copy,
    el('a', { href: path, target: '_blank', rel: 'noopener', class: 'small', text: 'Deschide' })]);
}

function galleryStat() {
  var rows = (state.snapshot && state.snapshot.rows) || [];
  if (!rows.length || rows[0].length <= COL.gallery) return { value: '-', hint: 'apare după sincronizare' };
  var none = rows.filter(function (r) { return !(r[COL.gallery] > 0); }).length;
  return { value: fmtNum(none), hint: 'din ' + fmtNum(rows.length) + ' produse' };
}

// ---------- Sincronizare automată ----------
state.autoSync = null; // { hours, options, state }
function hoursLabel(h) { return h === 0 ? 'oprită' : h === 1 ? 'în fiecare oră' : 'la fiecare ' + h + ' ore'; }
function loadAutoSync() {
  return api('GET', 'auto-sync').then(function (r) { state.autoSync = r; renderStatus(); }).catch(function () {});
}
function autoSyncBox() {
  var a = state.autoSync;
  var box = el('div', { class: 'alert info', style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' });
  box.appendChild(el('strong', { text: 'Sincronizare automată:' }));
  if (!a) { box.appendChild(document.createTextNode(' se încarcă…')); return box; }
  var sel = el('select', { id: 'auto-sync-hours' });
  (a.options || []).forEach(function (h) {
    var o = el('option', { value: String(h), text: hoursLabel(h) });
    if (h === a.hours) o.selected = true;
    sel.appendChild(o);
  });
  sel.addEventListener('change', function () {
    var h = Number(sel.value); sel.disabled = true;
    api('PUT', 'auto-sync', { hours: h }).then(function () {
      a.hours = h;
      toast(h ? 'Sincronizarea automată rulează ' + hoursLabel(h) + '. Prima pornire: la următoarea verificare GitHub, în cel mult o oră.' : 'Sincronizarea automată e oprită. Rămâne butonul „Sincronizează acum”.');
    }).catch(function (e) { toast('Eroare: ' + e.message); }).then(function () { sel.disabled = false; renderStatus(); });
  });
  box.appendChild(sel);
  var st = a.state || {};
  var info = st.lastAt ? 'Ultima pornire automată: ' + fmtTime(st.lastAt) + ' (' + ago(st.lastAt) + ').' : (a.hours ? 'Încă nu a pornit automat. Pornește când CEL, Meta sau Teamshare citesc un feed, când deschizi panoul sau din programarea GitHub, dacă a trecut intervalul.' : '');
  if (info) box.appendChild(el('span', { class: 'muted small', text: info }));
  if (st.error && st.lastTryAt && (!st.lastAt || st.lastTryAt > st.lastAt)) {
    box.appendChild(el('span', { class: 'small', style: 'color:var(--bad, #b42318)', text: 'Ultima încercare (' + ago(st.lastTryAt) + ') a eșuat: ' + st.error }));
  }
  return box;
}

function renderStatus() {
  var root = $('tab-status'); clear(root);
  var ov = state.overview || {};
  var st = ov.status;
  if (!st) {
    root.appendChild(el('div', { class: 'alert info', text: 'Nu există încă nicio sincronizare. Rulează „Sincronizare feed” din GitHub Actions.' }));
    return;
  }
  var head = el('div', { class: 'row', style: 'margin-bottom:12px' }, [
    el('h2', { style: 'margin:0', text: 'Ultima sincronizare' }),
    st.ok ? badge(['reușită', 'b-ok']) : badge(['eșuată', 'b-bad']),
    el('span', { class: 'muted small', text: fmtTime(st.startedAt) + ' (' + ago(st.startedAt) + ')' })
  ]);
  root.appendChild(head);
  root.appendChild(autoSyncBox());

  var mins = st.startedAt ? (Date.now() - new Date(st.startedAt).getTime()) / 60000 : 0;
  if (state.syncing) root.appendChild(el('div', { class: 'alert info', text: 'Sincronizare în curs, pornită ' + ago(new Date(state.syncing.since).toISOString()) + '. Pagina se actualizează singură când se termină.' }));
  else if (mins > 24 * 60) root.appendChild(el('div', { class: 'alert warn', text: 'Datele sunt mai vechi de o zi. Stocul de pe CEL și din feed-ul clienților e cel de la ultima sincronizare. Apasă „Sincronizează acum” și verifică mai sus sincronizarea automată.' }));
  else if (mins > 60) root.appendChild(el('div', { class: 'alert info', text: 'Datele sunt din ' + ago(st.startedAt) + '. Apasă „Sincronizează acum” ca să actualizezi stocul pe CEL și la clienți.' }));
  if (st.error) root.appendChild(el('div', { class: 'alert bad', text: 'Eroare: ' + st.error }));
  if (st.cel && st.cel.error) root.appendChild(el('div', { class: 'alert bad', text: 'Eroare API CEL: ' + st.cel.error }));
  (st.warnings || []).forEach(function (w) { root.appendChild(el('div', { class: 'alert warn', text: w })); });

  var src = st.source || {}, cf = st.celFeed || {};
  var nOv = Object.keys(state.overrides || {}).length;
  root.appendChild(el('div', { class: 'grid' }, [
    stat('Produse în feed', fmtNum(src.products)),
    stat('Disponibile la clienți', fmtNum(src.available), src.unavailable !== undefined ? fmtNum(src.unavailable) + ' indisponibile' : ''),
    stat('Comandabile pe CEL', fmtNum(cf.orderable), cf.products !== undefined ? fmtNum(cf.products - cf.orderable) + ' cu stoc 0' : ''),
    stat('Blocate pentru preț 0', fmtNum(cf.blockedNoPrice)),
    stat('Excepții active', fmtNum(nOv)),
    stat('Fără galerie foto', galleryStat().value, galleryStat().hint),
    (function () {
      var e = eanStats();
      return e ? stat('Probleme EAN', fmtNum(e.problems), fmtNum(e.missing) + ' lipsă · ' + fmtNum(e.invalid) + ' invalide · ' + fmtNum(e.dup) + ' duplicate')
               : stat('Probleme EAN', '-', 'apare după sincronizare');
    })()
  ]));

  var es = effectiveSettings();
  var card = el('div', { class: 'card' }, [
    el('h3', { text: 'Linkuri feed' }),
    feedLink('CEL', '/cel.xml'),
    feedLink('Clienți', '/feed.xml'),
    feedLink('Facebook', '/facebook.xml'),
    feedLink('Date tehnice', '/date-tehnice.xml'),
    el('p', { class: 'help', text: 'Dacă ai setat CEL_FEED_TOKEN sau CLIENT_FEED_TOKEN, adaugă la link ?token=... .' }),
    el('h3', { style: 'margin-top:14px', text: 'Reguli în vigoare' }),
    el('p', { class: 'small', style: 'margin:0' }, [
      'Clienți: disponibil de la ' + es.s.availableMinStock + ' buc. · CEL: comandabil de la ' + es.s.celMinStock + ' buc., rezervă ' + es.s.celStockBuffer + ' buc., maxim ' + (es.s.celMaxStock ? es.s.celMaxStock + ' buc.' : 'nelimitat') + ', preț 0 ' + (es.s.celBlockZeroPrice ? 'blocat' : 'permis') + ' · sursă: ',
      badge([es.source === 'panou' ? 'panou' : 'workflow', es.source === 'panou' ? 'b-info' : 'b-muted'])
    ])
  ]);
  root.appendChild(card);

  var hist = ov.history || [];
  var tb = el('tbody');
  hist.forEach(function (h) {
    tb.appendChild(el('tr', null, [
      el('td', { text: fmtTime(h.t) }),
      el('td', null, [h.ok ? badge(['ok', 'b-ok']) : badge(['eroare', 'b-bad'])]),
      el('td', { class: 'num', text: fmtNum(h.products) }),
      el('td', { class: 'num', text: fmtNum(h.available) }),
      el('td', { class: 'num', text: fmtNum(h.celOrderable) }),
      el('td', { class: 'small', text: h.error || '' })
    ]));
  });
  root.appendChild(el('h3', { text: 'Istoric (ultimele ' + hist.length + ' rulări)' }));
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', null, [
    el('thead', null, [el('tr', null, [el('th', { text: 'Când' }), el('th', { text: 'Rezultat' }), el('th', { class: 'num', text: 'Produse' }),
      el('th', { class: 'num', text: 'Disp. clienți' }), el('th', { class: 'num', text: 'Comand. CEL' }), el('th', { text: 'Eroare' })])]),
    tb
  ])]));
}

// ---------- Produse ----------
var COL = { sku: 0, name: 1, stock: 2, price: 3, cel: 4, celReason: 5, client: 6, clientReason: 7, image: 8, greenTax: 9, gallery: 10, ean: 11, eanValid: 12 };
state.eanIndex = {}; // EAN -> lista de coduri de produs care îl folosesc
state.brokenImages = {}; // cod -> true pentru pozele care nu s-au încărcat (în această sesiune)

['q', 'f-cel', 'f-client', 'f-ov', 'f-img', 'f-ean'].forEach(function (id) {
  $(id).addEventListener(id === 'q' ? 'input' : 'change', function () { state.page = 0; applyFilters(); });
});
$('prev').addEventListener('click', function () { if (state.page > 0) { state.page--; renderProducts(); } });
$('next').addEventListener('click', function () { if ((state.page + 1) * PAGE_SIZE < state.filtered.length) { state.page++; renderProducts(); } });

function normalize(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

function buildEanIndex() {
  var idx = {};
  ((state.snapshot && state.snapshot.rows) || []).forEach(function (r) {
    var e = r[COL.ean];
    if (e) (idx[e] = idx[e] || []).push(r[COL.sku]);
  });
  state.eanIndex = idx;
}
/** Starea EAN a unui rând: null dacă lista nu are EAN (versiune veche). */
function eanState(r) {
  if (!state.snapshot || !state.snapshot.eanField || r.length <= COL.eanValid) return null;
  var e = r[COL.ean];
  if (!e) return { missing: true, invalid: false, dupes: [], ok: false };
  var dupes = (state.eanIndex[e] || []).filter(function (s) { return s !== r[COL.sku]; });
  var invalid = !r[COL.eanValid];
  return { missing: false, invalid: invalid, dupes: dupes, ok: !invalid && !dupes.length };
}
function eanCell(r) {
  var td = el('td', { 'data-label': 'EAN' });
  var es = eanState(r);
  if (es === null) { td.textContent = '-'; return td; }
  var wrap = el('div');
  if (es.missing) { wrap.appendChild(badge(['lipsă', 'b-warn'])); td.appendChild(wrap); return td; }
  wrap.appendChild(el('div', { class: 'code small', text: r[COL.ean] }));
  var marks = el('div', { class: 'row', style: 'gap:4px;margin-top:3px' });
  if (es.invalid) marks.appendChild(el('span', { class: 'badge b-bad', title: 'Cifra de control nu se potrivește sau formatul nu e EAN-8/12/13/14', text: 'invalid' }));
  if (es.dupes.length) {
    marks.appendChild(el('span', {
      class: 'badge b-warn',
      title: 'Același EAN apare și la: ' + es.dupes.join(', '),
      text: 'duplicat (' + (es.dupes.length + 1) + ')'
    }));
  }
  if (marks.firstChild) wrap.appendChild(marks);
  if (es.dupes.length) {
    wrap.appendChild(el('div', { class: 'small muted', style: 'margin-top:2px' }, [
      'și la ', el('button', { class: 'link small', type: 'button', text: es.dupes.slice(0, 3).join(', ') + (es.dupes.length > 3 ? '…' : ''), onclick: function () {
        $('q').value = r[COL.ean]; state.page = 0; applyFilters();
      } })
    ]));
  }
  td.appendChild(wrap);
  return td;
}
function eanStats() {
  var rows = (state.snapshot && state.snapshot.rows) || [];
  if (!rows.length || !state.snapshot.eanField || rows[0].length <= COL.eanValid) return null;
  var missing = 0, invalid = 0, dup = 0;
  rows.forEach(function (r) {
    var es = eanState(r);
    if (es.missing) missing++;
    if (es.invalid) invalid++;
    if (es.dupes.length) dup++;
  });
  return { missing: missing, invalid: invalid, dup: dup, problems: rows.filter(function (r) { return !eanState(r).ok; }).length };
}

function applyFilters() {
  var rows = (state.snapshot && state.snapshot.rows) || [];
  var q = normalize($('q').value.trim());
  var fc = $('f-cel').value, fk = $('f-client').value, fo = $('f-ov').value, fi = $('f-img').value, fe = $('f-ean').value;
  state.filtered = rows.filter(function (r) {
    if (q && normalize(r[COL.sku]).indexOf(q) < 0 && normalize(r[COL.name]).indexOf(q) < 0 && String(r[COL.ean] || '').indexOf(q) < 0) return false;
    if (fc === 'orderable' && r[COL.cel] <= 0) return false;
    if (fc === 'blocked' && r[COL.cel] > 0) return false;
    if (fc && fc !== 'orderable' && fc !== 'blocked' && r[COL.celReason] !== fc) return false;
    if (fk !== '' && String(r[COL.client]) !== fk) return false;
    if (fo === '1' && !state.overrides[r[COL.sku]]) return false;
    if (fi === 'gallery' && !(r[COL.gallery] > 0)) return false;
    if (fi === 'nogallery' && r[COL.gallery] > 0) return false;
    if (fi === 'broken' && !(state.brokenImages[r[COL.sku]] || !r[COL.image])) return false;
    if (fe) {
      var es = eanState(r);
      if (es === null) return false; // lista veche, fără EAN
      if (fe === 'problem' && es.ok) return false;
      if (fe === 'ok' && !es.ok) return false;
      if (fe === 'missing' && !es.missing) return false;
      if (fe === 'invalid' && !es.invalid) return false;
      if (fe === 'duplicate' && !es.dupes.length) return false;
    }
    return true;
  });
  renderProducts();
}

function overrideCell(sku) {
  var o = state.overrides[sku];
  var parts = [];
  if (o) {
    if (o.cel) parts.push(badge(['CEL: ' + MODE_LABELS[o.cel], o.cel === 'block' ? 'b-bad' : 'b-info']));
    if (o.client) parts.push(badge(['Clienți: ' + MODE_LABELS[o.client], o.client === 'block' ? 'b-bad' : 'b-info']));
    if (isPending(o)) parts.push(badge(['se aplică la următoarea sincronizare', 'b-warn']));
  }
  parts.push(el('button', { class: 'link small', type: 'button', text: o ? 'Editează' : 'Excepție', onclick: function () { openEdit(sku); } }));
  return el('td', null, [el('div', { class: 'row', style: 'gap:6px' }, parts)]);
}

function imageUrl(r) {
  var path = r[COL.image];
  if (!path) return '';
  return /^https?:/i.test(path) ? path : ((state.snapshot && state.snapshot.imageBase) || '') + path;
}
function bigImage(url) { return url.replace(/_LIST(\.[a-z0-9]+)$/i, '_big$1'); }
function missingBox(text) { return el('div', { class: 'thumb-missing', title: 'Poza principală nu se încarcă', text: text }); }
function galleryBadge(n) {
  if (n === undefined || n === null) return null;
  return n > 0 ? badge(['galerie: ' + n, 'b-ok']) : badge(['fără galerie', 'b-warn']);
}
function thumbCell(r) {
  var url = imageUrl(r);
  var td = el('td', { class: 'thumb-cell', 'data-label': 'Poză' });
  var wrap = el('div');
  if (!url) {
    wrap.appendChild(missingBox('fără poză'));
  } else if (state.brokenImages[r[COL.sku]]) {
    wrap.appendChild(missingBox('poză lipsă'));
  } else {
    var img = el('img', { class: 'thumb', loading: 'lazy', alt: '', referrerpolicy: 'no-referrer', src: url });
    var tries = 0;
    img.addEventListener('error', function () {
      // Site-ul poate refuza cererile prea dese: reîncercăm de două ori înainte să marcăm poza ca lipsă.
      var delays = [3000, 8000];
      if (tries < delays.length) {
        var n = ++tries;
        setTimeout(function () { img.src = url + (url.indexOf('?') < 0 ? '?r=' : '&r=') + n; }, delays[n - 1]);
        return;
      }
      state.brokenImages[r[COL.sku]] = true;
      var a = img.parentNode; if (a && a.parentNode) a.parentNode.replaceChild(missingBox('poză lipsă'), a);
    });
    wrap.appendChild(el('a', { href: bigImage(url), target: '_blank', rel: 'noopener noreferrer', title: 'Deschide poza mare' }, [img]));
  }
  var gb = galleryBadge(r[COL.gallery]);
  if (gb) wrap.appendChild(el('div', null, [gb]));
  td.appendChild(wrap);
  return td;
}
function fmtTax(v) { return v === null || v === undefined ? '-' : fmtPrice(v); }

function isPending(o) {
  var gen = state.snapshot && state.snapshot.generatedAt;
  return !!(o && o.updatedAt && gen && new Date(o.updatedAt) > new Date(gen));
}

function renderProducts() {
  var body = $('products-body'); clear(body);
  var total = state.filtered.length;
  var all = (state.snapshot && state.snapshot.rows) ? state.snapshot.rows.length : 0;
  if (!state.snapshot) {
    $('products-info').textContent = state.productsMsg || 'Se încarcă lista de produse…';
  } else {
    $('products-info').textContent = fmtNum(total) + ' din ' + fmtNum(all) + ' produse · date din ' + fmtTime(state.snapshot.generatedAt) +
      (state.productsMsg ? ' · ' + state.productsMsg : '');
  }
  var start = state.page * PAGE_SIZE;
  state.filtered.slice(start, start + PAGE_SIZE).forEach(function (r) {
    var celReason = REASONS[r[COL.celReason]] || [r[COL.celReason], 'b-muted'];
    var cliReason = CLIENT_REASONS[r[COL.clientReason]] || [r[COL.clientReason], 'b-muted'];
    var oc = overrideCell(r[COL.sku]); oc.setAttribute('data-label', 'Excepție');
    body.appendChild(el('tr', null, [
      thumbCell(r),
      el('td', { class: 'code', 'data-label': 'Cod', text: r[COL.sku] }),
      eanCell(r),
      el('td', { 'data-label': 'Nume', text: r[COL.name] }),
      el('td', { class: 'num', 'data-label': 'Stoc', text: fmtNum(r[COL.stock]) }),
      el('td', { class: 'num hide-sm', 'data-label': 'Preț', text: fmtPrice(r[COL.price]) }),
      el('td', { class: 'num hide-sm', 'data-label': 'Taxa verde', text: fmtTax(r[COL.greenTax]) }),
      el('td', { 'data-label': 'CEL' }, [el('div', null, [el('div', { class: 'small', style: 'margin-bottom:3px', text: 'stoc ' + fmtNum(r[COL.cel]) }), badge(celReason)])]),
      el('td', { 'data-label': 'Clienți' }, [badge(cliReason)]),
      oc
    ]));
  });
  if (!state.snapshot) body.appendChild(el('tr', null, [el('td', { colspan: '10', class: 'muted', text: state.productsMsg || 'Se încarcă lista de produse…' })]));
  if (total === 0 && state.snapshot) body.appendChild(el('tr', null, [el('td', { colspan: '10', class: 'muted', text: 'Niciun produs nu corespunde filtrelor.' })]));
  var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  $('page-info').textContent = 'Pagina ' + (state.page + 1) + ' din ' + pages;
  $('prev').disabled = state.page === 0;
  $('next').disabled = (state.page + 1) >= pages;
}

// ---------- Editare excepție ----------
var editing = null;
function productName(sku) {
  var rows = (state.snapshot && state.snapshot.rows) || [];
  for (var i = 0; i < rows.length; i++) if (rows[i][COL.sku] === sku) return rows[i][COL.name];
  return '';
}
function openEdit(sku) {
  editing = sku;
  var o = state.overrides[sku] || {};
  $('edit-title').textContent = 'Excepție: ' + sku;
  $('edit-sub').textContent = productName(sku) || 'Produsul nu mai apare în feed';
  $('e-cel').value = o.cel || 'default';
  $('e-client').value = o.client || 'default';
  $('e-note').value = o.note || '';
  $('edit').showModal();
}
$('e-cancel').addEventListener('click', function () { $('edit').close(); });
$('e-save').addEventListener('click', function () {
  var btn = $('e-save'); btn.disabled = true;
  saveOverride(editing, $('e-cel').value, $('e-client').value, $('e-note').value).then(function () { $('edit').close(); })
    .catch(function () {}).then(function () { btn.disabled = false; });
});

function saveOverride(sku, cel, client, note) {
  return api('POST', 'override', { sku: sku, cel: cel, client: client, note: note }).then(function (res) {
    if (res.override) state.overrides[sku] = res.override; else delete state.overrides[sku];
    applyFilters(); renderOverrides(); renderStatus();
    toast(res.override ? 'Excepție salvată. Se aplică la următoarea sincronizare.' : 'Excepție ștearsă. Se aplică la următoarea sincronizare.');
  }).catch(function (e) { toast('Eroare: ' + e.message); throw e; });
}

// ---------- Setări ----------
function numField(id, label, value, help) {
  return el('div', null, [el('label', { for: id, text: label }), el('input', { id: id, type: 'number', min: '0', max: '100000', step: '1', value: String(value), required: 'required' }), el('div', { class: 'help', text: help })]);
}
function renderSettings() {
  var root = $('tab-settings'); clear(root);
  var es = effectiveSettings();
  var s = es.s;
  var form = el('form', { id: 'settings-form' });
  form.appendChild(el('div', { class: 'form-grid' }, [
    numField('s-client', 'Prag disponibilitate clienți (buc.)', s.availableMinStock, 'Sub acest stoc produsul apare „indisponibil momentan” în feed-ul clienților.'),
    numField('s-cel', 'Prag comandabil pe CEL (buc.)', s.celMinStock, 'Sub acest stoc, pe CEL se trimite 0.'),
    numField('s-buffer', 'Rezervă CEL (buc.)', s.celStockBuffer, 'Se scade din stocul trimis pe CEL. 0 = stocul real.'),
    numField('s-max', 'Stoc maxim pe CEL (buc.)', s.celMaxStock || 0, 'Pe CEL nu apare mai mult de atât, chiar dacă ai mai mult. 0 = fără limită.'),
    el('div', null, [el('label', { for: 's-price', text: 'Produse cu preț 0' }),
      (function () {
        var sel = el('select', { id: 's-price' }, [el('option', { value: 'true', text: 'Blocate pe CEL (recomandat)' }), el('option', { value: 'false', text: 'Permise' })]);
        sel.value = s.celBlockZeroPrice ? 'true' : 'false'; return sel;
      })(),
      el('div', { class: 'help', text: 'Blocat = stoc 0 pe CEL, ca să nu se vândă la 0 lei.' })])
  ]));
  var actions = el('div', { class: 'row', style: 'margin-top:16px' }, [
    el('button', { class: 'btn primary', type: 'submit', text: 'Salvează setările' }),
    es.source === 'panou' ? el('button', { class: 'btn danger', type: 'button', text: 'Revino la valorile din workflow', onclick: resetSettings }) : null,
    el('span', { class: 'small muted' }, ['Sursa curentă: ', badge([es.source === 'panou' ? 'panou' : 'workflow', es.source === 'panou' ? 'b-info' : 'b-muted'])])
  ]);
  form.appendChild(actions);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var body = {
      availableMinStock: Number($('s-client').value), celMinStock: Number($('s-cel').value),
      celStockBuffer: Number($('s-buffer').value), celMaxStock: Number($('s-max').value), celBlockZeroPrice: $('s-price').value === 'true'
    };
    api('PUT', 'settings', body).then(function (res) {
      state.overview.settings = res.settings; renderSettings(); renderStatus();
      toast('Setări salvate. Se aplică la următoarea sincronizare.');
    }).catch(function (err) { toast('Eroare: ' + err.message); });
  });
  root.appendChild(el('div', { class: 'card' }, [el('h2', { text: 'Setări' }),
    el('p', { class: 'muted small', text: 'Setările salvate aici au prioritate față de cele din fișierul workflow din GitHub. Se aplică la următoarea sincronizare (butonul „Sincronizează acum”).' }), form]));
}
function resetSettings() {
  api('DELETE', 'settings').then(function () {
    state.overview.settings = null; renderSettings(); renderStatus();
    toast('Revenit la valorile din workflow, de la următoarea sincronizare.');
  }).catch(function (e) { toast('Eroare: ' + e.message); });
}

// ---------- Excepții ----------
function renderOverrides() {
  var root = $('tab-overrides'); clear(root);
  var skus = Object.keys(state.overrides || {}).sort();
  root.appendChild(el('h2', { text: 'Excepții pe produs (' + skus.length + ')' }));
  root.appendChild(el('p', { class: 'muted small', text: 'Excepțiile au prioritate față de reguli. Adaugi una din tab-ul Produse, cu butonul „Excepție” de pe rând.' }));
  if (!skus.length) { root.appendChild(el('div', { class: 'alert info', text: 'Nu ai nicio excepție.' })); return; }
  var tb = el('tbody');
  skus.forEach(function (sku) {
    var o = state.overrides[sku];
    tb.appendChild(el('tr', null, [
      el('td', { class: 'code', text: sku }),
      el('td', { text: productName(sku) || '(nu mai apare în feed)' }),
      el('td', { text: o.cel ? MODE_LABELS[o.cel] : '-' }),
      el('td', { text: o.client ? MODE_LABELS[o.client] : '-' }),
      el('td', { class: 'small', text: o.note || '' }),
      el('td', { class: 'small muted', text: fmtTime(o.updatedAt) }),
      el('td', null, [el('div', { class: 'row', style: 'gap:10px' }, [
        isPending(o) ? badge(['în așteptare', 'b-warn']) : null,
        el('button', { class: 'link small', type: 'button', text: 'Editează', onclick: function () { openEdit(sku); } }),
        el('button', { class: 'link small', type: 'button', style: 'color:var(--bad)', text: 'Șterge', onclick: function () {
          if (confirmDelete(sku)) saveOverride(sku, 'default', 'default', '').catch(function () {});
        } })
      ])])
    ]));
  });
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', null, [
    el('thead', null, [el('tr', null, [el('th', { text: 'Cod' }), el('th', { text: 'Nume' }), el('th', { text: 'CEL' }), el('th', { text: 'Clienți' }),
      el('th', { text: 'Notă' }), el('th', { text: 'Modificat' }), el('th', { text: '' })])]),
    tb
  ])]));
}
// Ștergerea se face cu dublu click pe „Șterge” (fără dialog de confirmare al browserului).
var pendingDelete = null;
function confirmDelete(sku) {
  if (pendingDelete === sku) { pendingDelete = null; return true; }
  pendingDelete = sku; toast('Apasă din nou „Șterge” ca să confirmi ștergerea excepției pentru ' + sku);
  setTimeout(function () { if (pendingDelete === sku) pendingDelete = null; }, 4000);
  return false;
}

// ---------- Date tehnice (producător) ----------
var tech = { data: null, mapping: null, meta: null, loading: null, productCategories: {}, catDirty: false };
function techCodes() {
  return $('tech-codes').value.split(/[\s,;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
}
function loadTech(force) {
  if (!state.token) return Promise.resolve(); // se reia după logare
  if (tech.loading && !force) return tech.loading;
  if (tech.data && tech.mapping && !force) return Promise.resolve();
  $('tech-info').textContent = 'Se încarcă datele producătorului (~3 MB)…';
  tech.loading = Promise.all([
    api('GET', 'bapp-mapping'),
    api('GET', 'bapp-feed-codes').then(function (r) { tech.feedCodes = r.codes || []; tech.feedAdded = r.added || {}; renderTechFeedInfo(); }),
    api('GET', 'bapp-product-categories').then(function (r) { tech.productCategories = r.categories || {}; tech.catDirty = false; }),
    api('GET', 'bapp').catch(function (e) { if (e.status === 404) return null; throw e; })
  ]).then(function (res) {
    tech.meta = res[0]; tech.mapping = res[0].mapping; tech.data = res[3];
    renderTechInfo(); renderMapping(); renderFeedList();
  }).catch(function (e) {
    $('tech-info').textContent = 'Eroare: ' + e.message;
  }).then(function () { tech.loading = null; });
  return tech.loading;
}
function renderTechInfo() {
  var d = tech.data;
  if (!d) {
    $('tech-info').textContent = 'Nu există încă date de la producător. Pune secretul BAPP_FEED_URL în GitHub și apasă „Sincronizează acum”.';
    return;
  }
  $('tech-info').textContent = fmtNum(Object.keys(d.products).length) + ' produse de la producător (' + d.source + '), ' +
    fmtNum(Object.keys(d.index).length) + ' legate de codurile tale (' + fmtNum(d.matched.byCode) + ' după cod, ' +
    fmtNum(d.matched.byEan) + ' după EAN) · date din ' + fmtTime(d.generatedAt);
}
// ---------- Lista produselor din feed ----------
tech.feedPage = 0; tech.feedRemove = {};
function feedRows() {
  if (!tech.data || !tech.mapping) return { rows: [], missing: [], sources: {} };
  var m = Object.assign({}, tech.mapping, { productCategories: tech.productCategories || {} });
  var t = BAPP.buildImportTable(tech.feedCodes || [], tech.data, m, BAPP.translateValue, tech.meta.columns);
  return { rows: t.perProduct, missing: t.missing, sources: t.sources };
}
function renderFeedList() {
  var root = $('tech-feed-list'); if (!root) return; clear(root);
  var codes = tech.feedCodes || [];
  var st = state.overview && state.overview.status && state.overview.status.techFeed;
  $('tech-feed-summary').textContent = codes.length
    ? fmtNum(codes.length) + ' coduri salvate' + (st ? ' · la ultima sincronizare: ' + fmtNum(st.products) + ' produse în feed' : ' · feed-ul nu a fost încă generat')
    : '';
  if (!codes.length) { root.appendChild(el('div', { class: 'alert info', text: 'Feed-ul nu are încă produse. Pune codurile în căsuța de sus și apasă „Adaugă codurile de mai sus la feed”.' })); return; }
  if (!tech.data) { root.appendChild(el('p', { class: 'small muted', text: 'Lista apare după ce se încarcă datele producătorului.' })); return; }
  var r = feedRows();
  var items = r.rows.map(function (p) { return { p: p, missing: false }; })
    .concat(r.missing.map(function (c) { return { p: { code: c, supplierCode: '', values: 0, photos: 0, existing: false, category: '', family: '' }, missing: true }; }));
  var q = normalize($('tech-feed-q').value.trim()); var f = $('tech-feed-f').value;
  var list = items.filter(function (it) {
    var p = it.p; var prod = tech.data.products[p.supplierCode];
    if (f === 'new' && (it.missing || p.existing)) return false;
    if (f === 'existing' && !p.existing) return false;
    if (f === 'nocat' && (it.missing || p.existing || p.category)) return false;
    if (f === 'missing' && !it.missing) return false;
    if (q && normalize(p.code + ' ' + p.supplierCode + ' ' + ((prod && prod.n) || '') + ' ' + p.category).indexOf(q) < 0) return false;
    return true;
  });
  // data adăugării: cea mai veche dintre codurile din listă care duc la produs (ex. BD60-03280 și BR-BD60-03280)
  var addedOf = function (code) {
    var t = 0; (r.sources[code] || [code]).forEach(function (raw) { var x = (tech.feedAdded || {})[raw]; if (x && (!t || x < t)) t = x; });
    return t;
  };
  list.forEach(function (it) { it.added = addedOf(it.p.code); });
  var sort = $('tech-feed-sort') ? $('tech-feed-sort').value : '';
  if (sort) list.sort(function (a, b) { var x = a.added || 0, y = b.added || 0; if (!x !== !y) return x ? -1 : 1; return sort === 'new' ? y - x : x - y; });
  var nNew = r.rows.filter(function (p) { return !p.existing; }).length;
  var nNoCat = r.rows.filter(function (p) { return !p.existing && !p.category; }).length;
  root.appendChild(el('p', { class: 'small' }, [
    badge([fmtNum(r.rows.length) + ' găsite', 'b-ok']), ' ', badge([fmtNum(nNew) + ' noi', 'b-info']), ' ',
    nNoCat && (tech.mapping.categoryMode || 'new') !== 'off' ? badge([fmtNum(nNoCat) + ' noi fără categorie', 'b-warn']) : null, ' ',
    r.missing.length ? badge([fmtNum(r.missing.length) + ' negăsite la producător', 'b-bad']) : null, ' ',
    el('span', { class: 'muted', text: '· afișez ' + fmtNum(list.length) })
  ]));
  var PAGE = 100; var pages = Math.max(1, Math.ceil(list.length / PAGE));
  if (tech.feedPage >= pages) tech.feedPage = pages - 1;
  var tb = el('tbody');
  list.slice(tech.feedPage * PAGE, (tech.feedPage + 1) * PAGE).forEach(function (it) {
    var p = it.p; var prod = tech.data.products[p.supplierCode]; var img = prod && prod.p && prod.p[0];
    var removing = !!tech.feedRemove[p.code];
    var catCell = el('td', { 'data-label': 'Categorie în feed' });
    // Categoria se poate schimba direct aici; se salvează cu „Salvează și regenerează feed-ul”.
    if (it.missing) catCell.appendChild(badge(['negăsit la producător: nu intră în feed', 'b-bad']));
    else catCell.appendChild(categoryInput(p, { inFeedList: true }));
    var tr = el('tr', removing ? { style: 'opacity:.45' } : null, [
      el('td', { class: 'thumb-cell', 'data-label': 'Poză' }, [img ? el('a', { href: img, target: '_blank', rel: 'noopener noreferrer' }, [el('img', { class: 'thumb', loading: 'lazy', alt: '', referrerpolicy: 'no-referrer', src: img })]) : missingBox(it.missing ? 'negăsit' : 'fără poză')]),
      el('td', { 'data-label': 'Cod' }, [el('div', { class: 'code', text: p.code }), p.supplierCode && p.supplierCode !== p.code ? el('div', { class: 'code small muted', text: p.supplierCode }) : null,
        it.missing ? null : badge([p.existing ? 'existent' : 'produs nou', p.existing ? 'b-muted' : 'b-info'])]),
      el('td', { 'data-label': 'Nume', text: (prod && prod.n) || '' }),
      el('td', { class: 'num', 'data-label': 'Valori / poze', text: it.missing ? '-' : fmtNum(p.values) + ' / ' + fmtNum(p.photos) }),
      el('td', { 'data-label': 'Adăugat', class: 'small', title: it.added ? ago(new Date(it.added).toISOString()) : 'Adăugat înainte ca aplicația să țină minte data', text: it.added ? fmtTime(new Date(it.added).toISOString()) : 'înainte de 7 dec. 2026' }),
      catCell,
      el('td', { 'data-label': '' }, [
        it.missing || !prod ? null : el('button', { class: 'btn small', type: 'button', title: 'Descarcă pozele și fișa tehnică PDF de la producător, într-o arhivă .zip', text: 'Poze + fișă (.zip)', onclick: function (ev) { downloadProductFiles(p.code, prod, ev.currentTarget, { format: photoFormat() }); } }),
        it.missing || !prod ? null : el('br'),
        el('button', { class: 'link small', type: 'button', style: removing ? '' : 'color:var(--bad)', text: removing ? 'Anulează' : 'Scoate din feed', onclick: function () {
          if (removing) delete tech.feedRemove[p.code]; else tech.feedRemove[p.code] = true;
          renderFeedPending(); renderFeedList();
        } })
      ])
    ]);
    tb.appendChild(tr);
  });
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'cards' }, [
    el('thead', null, [el('tr', null, [el('th', { text: 'Poză' }), el('th', { text: 'Cod' }), el('th', { text: 'Nume' }), el('th', { class: 'num', text: 'Valori / poze' }), el('th', { text: 'Adăugat' }), el('th', { text: 'Categorie în feed' }), el('th', { text: '' })])]),
    tb
  ])]));
  if (pages > 1) {
    root.appendChild(el('div', { class: 'pager' }, [
      el('button', { class: 'btn', type: 'button', text: 'Înapoi', disabled: tech.feedPage === 0 ? 'disabled' : null, onclick: function () { tech.feedPage--; renderFeedList(); } }),
      el('span', { class: 'small muted', text: 'Pagina ' + (tech.feedPage + 1) + ' din ' + pages }),
      el('button', { class: 'btn', type: 'button', text: 'Înainte', disabled: tech.feedPage + 1 >= pages ? 'disabled' : null, onclick: function () { tech.feedPage++; renderFeedList(); } })
    ]));
  }
}
// ---------- Poze + fișă tehnică, pe produs ----------
/** Linkul fișei tehnice PDF a producătorului (sau '' dacă nu există). */
function datasheetUrl(prod) {
  if (!prod || !prod.d) return '';
  return /^https?:/i.test(prod.d) ? prod.d : (tech.data.datasheetBase || '') + prod.d;
}
/** Un fișier de la producător, adus prin Worker (serverele lor nu permit descărcarea direct din panou). */
function fetchProducerFile(u) {
  return fetch('/admin/api/file?url=' + encodeURIComponent(u), { headers: { 'Authorization': 'Bearer ' + state.token } }).then(function (r) {
    if (!r.ok) return r.json().catch(function () { return {}; }).then(function (b) { throw new Error(b.error || ('HTTP ' + r.status)); });
    return r.arrayBuffer();
  }).then(function (b) { return new Uint8Array(b); });
}
/** Formatul ales pentru poze (JPG implicit), ținut minte în browser. */
function photoFormat() {
  try { return localStorage.getItem('svfh-photo-format') === 'webp' ? 'webp' : 'jpg'; } catch (e) { return 'jpg'; }
}
function setPhotoFormat(f) { try { localStorage.setItem('svfh-photo-format', f); } catch (e) {} }
/**
 * Convertește o poză (WebP, PNG…) în JPG, în browser: fundal alb (JPG nu are transparență),
 * aceeași rezoluție, calitate 92%.
 */
function toJpeg(bytes, mime) {
  return createImageBitmap(new Blob([bytes], { type: mime || 'image/webp' })).then(function (bmp) {
    var c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0);
    if (bmp.close) bmp.close();
    return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('conversia în JPG a eșuat')); }, 'image/jpeg', 0.92); });
  }).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { return new Uint8Array(ab); });
}
function saveBlob(data, type, name) {
  var a = el('a', { href: URL.createObjectURL(new Blob([data], { type: type })), download: name });
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
/** Lista fișierelor unui produs: pozele (în formatul ales) și, opțional, fișa PDF. */
function productJobs(code, prod, fmt, withPhotos, withPdf) {
  var jobs = [];
  if (withPhotos) (prod.p || []).filter(Boolean).forEach(function (u, i) {
    var ext = (u.split('?')[0].match(/\.(\w{3,4})$/) || [, 'webp'])[1].toLowerCase();
    var convert = fmt === 'jpg' && ext !== 'jpg' && ext !== 'jpeg';
    jobs.push({ url: u, name: code + '-' + (i + 1) + '.' + (convert ? 'jpg' : ext), label: 'poza ' + (i + 1), convert: convert, mime: 'image/' + ext });
  });
  var pdf = withPdf ? datasheetUrl(prod) : '';
  if (pdf) jobs.push({ url: pdf, name: code + '-fisa-tehnica.pdf', label: 'fișa tehnică' });
  return jobs;
}
function fetchJob(j) {
  // j.fallback: altă adresă încercată dacă prima nu merge (ex. poza mare -> miniatura)
  var get = fetchProducerFile(j.url).catch(function (e) { if (j.fallback) return fetchProducerFile(j.fallback); throw e; });
  return get.then(function (data) { return j.convert ? toJpeg(data, j.mime) : data; });
}
/** Descarcă fișierele (jobs) într-o arhivă .zip; ce nu merge apare în LIPSESC.txt. */
function downloadJobs(zipName, jobs, btn, what) {
  if (!jobs.length) return toast('Nu există fișiere de descărcat.');
  var label = btn.textContent; btn.disabled = true;
  var files = [], failed = [], done = 0;
  btn.textContent = 'Se descarcă 0/' + jobs.length + '…';
  // Câte două odată, ca să nu încarce degeaba Worker-ul.
  var queue = jobs.slice();
  function next() {
    var j = queue.shift(); if (!j) return Promise.resolve();
    return fetchJob(j).then(function (data) { files.push({ name: j.name, data: data, order: jobs.indexOf(j) }); })
      .catch(function (e) { failed.push(j.label + ' (' + e.message + ')'); })
      .then(function () { done++; btn.textContent = 'Se descarcă ' + done + '/' + jobs.length + '…'; return next(); });
  }
  return Promise.all([next(), next()]).then(function () {
    if (!files.length) throw new Error('niciun fișier nu a putut fi descărcat: ' + failed.join('; '));
    files.sort(function (a, b) { return a.order - b.order; });
    // nume unice în arhivă
    var seen = {};
    files.forEach(function (f) { var n = f.name, k = 2; while (seen[n]) { n = f.name.replace(/(\.\w+)?$/, '-' + (k++) + '$1'); } seen[n] = 1; f.name = n; });
    if (failed.length) files.push({ name: 'LIPSESC.txt', data: new TextEncoder().encode('Nu s-au putut descărca:\r\n' + failed.join('\r\n') + '\r\n') });
    saveBlob(BAPP.buildZip(files.map(function (f) { return { name: f.name, data: f.data }; })), 'application/zip', zipName);
    toast(zipName.replace(/\.zip$/, '') + ': ' + (files.length - (failed.length ? 1 : 0)) + ' fișiere descărcate' + (what || '') + (failed.length ? '; lipsesc ' + failed.length + ' (vezi LIPSESC.txt în arhivă)' : '') + '.');
  }).catch(function (e) { toast('Eroare: ' + e.message); })
    .then(function () { btn.disabled = false; btn.textContent = label; });
}
/** Descarcă pozele și fișa unui produs Braytron într-o arhivă .zip (opts: format, photos, pdf). */
function downloadProductFiles(code, prod, btn, opts) {
  opts = opts || {};
  var fmt = opts.format || photoFormat();
  var jobs = productJobs(code, prod, fmt, opts.photos !== false, opts.pdf !== false);
  if (!jobs.length) return toast('Producătorul nu are poze sau fișă tehnică pentru ' + code + '.');
  downloadJobs(code + (opts.pdf === false ? '-poze' : '-poze-si-fisa') + '.zip', jobs, btn, fmt === 'jpg' && opts.photos !== false ? ' (poze JPG)' : '');
}
/** Descarcă un singur fișier (o poză sau fișa), fără arhivă. */
function downloadOne(job, btn) {
  var label = btn.textContent; btn.disabled = true; btn.textContent = '…';
  fetchJob(job).then(function (data) {
    saveBlob(data, /\.pdf$/.test(job.name) ? 'application/pdf' : (/\.jpg$/.test(job.name) ? 'image/jpeg' : job.mime), job.name);
  }).catch(function (e) { toast('Eroare: ' + e.message); })
    .then(function () { btn.disabled = false; btn.textContent = label; });
}

// ---------- Căutare după mai multe coduri (taburile cu poze) ----------
/**
 * Textul din căsuță: mai multe coduri separate prin virgulă, punct și virgulă sau rânduri noi
 * (sau doar spații, dacă toate arată a coduri, ex. „BS01-00810 BD60-03280”). Altfel, o singură căutare.
 */
function searchTerms(raw) {
  var t = String(raw || '').trim();
  if (!t) return { multi: false, terms: [] };
  var parts = t.split(/[,;\n\r\t]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (parts.length < 2) {
    var sp = t.split(/\s+/).filter(Boolean);
    var looksCode = function (x) { return /\d/.test(x) && /^[a-z0-9]+([-_.][a-z0-9]+)+$/i.test(x); };
    if (sp.length > 1 && sp.every(looksCode)) parts = sp;
  }
  return { multi: parts.length > 1, terms: parts.length > 1 ? parts : [t] };
}
/**
 * Caută fiecare termen: întâi potrivire exactă pe cod, altfel toate cuvintele în text.
 * Întoarce rezultatele unice, în ordinea codurilor scrise, și termenii fără rezultat.
 */
function multiSearch(items, codesOf, hayOf, terms) {
  var hits = [], seen = new Set(), missing = [];
  terms.forEach(function (term) {
    var n = normalize(term);
    var exact = items.filter(function (it) { return codesOf(it).some(function (c) { return normalize(c) === n; }); });
    var words = n.split(/\s+/).filter(Boolean);
    var found = exact.length ? exact : items.filter(function (it) { var h = hayOf(it); return words.every(function (w) { return h.indexOf(w) >= 0; }); });
    if (!found.length) missing.push(term);
    found.forEach(function (it) { if (!seen.has(it)) { seen.add(it); hits.push(it); } });
  });
  return { hits: hits, missing: missing };
}
/** Rândul de sub căutare: câte produse, ce coduri lipsesc și butonul pentru toate (într-un singur .zip). */
function searchInfo(box, hits, missing, limit, multi, allJobs, zipName) {
  clear(box);
  box.appendChild(document.createTextNode(fmtNum(hits.length) + ' produse găsite' + (hits.length > limit ? ' · afișez primele ' + limit + ' (caută mai precis)' : '')));
  if (missing.length) box.appendChild(el('span', { style: 'color:var(--bad);margin-left:8px', text: 'Negăsite: ' + missing.join(', ') }));
  if (multi && hits.length > 1) {
    box.appendChild(document.createTextNode(' '));
    box.appendChild(el('button', { class: 'btn primary', type: 'button', style: 'margin-left:8px', text: 'Descarcă toate (' + fmtNum(hits.length) + ' produse, .zip)', title: 'Câte un dosar pentru fiecare produs',
      onclick: function (ev) { downloadJobs(zipName, allJobs(), ev.currentTarget); } }));
  }
}
/** Pune fișierele unui produs într-un dosar cu codul lui (pentru arhiva cu mai multe produse). */
function inFolder(code, jobs) {
  var folder = code.replace(/[\\/:*?"<>|]/g, '_') + '/';
  return jobs.map(function (j) { return Object.assign({}, j, { name: folder + j.name, label: code + ': ' + j.label }); });
}

// ---------- Tab „Poze și fișe” ----------
var media = { q: '', limit: 20 };
function mediaIndex() {
  // codul tău pentru fiecare cod Braytron (legat de site); produsele noi primesc prefixul din Mapare
  if (media.own && media.own.src === tech.data) return media.own.map;
  var map = {};
  Object.keys(tech.data.index || {}).forEach(function (own) { var c = tech.data.index[own]; if (!map[c]) map[c] = own; });
  media.own = { src: tech.data, map: map };
  return map;
}
function renderMedia() {
  var root = $('media-list'); if (!root) return; clear(root);
  $('media-fmt').value = photoFormat();
  if (!tech.data) { $('media-info').textContent = state.token ? 'Se încarcă datele producătorului… (dacă nu apar, apasă „Sincronizează acum”)' : ''; return; }
  var own = mediaIndex();
  var prefix = (tech.mapping && tech.mapping.codePrefix) || '';
  var st = searchTerms($('media-q').value);
  var all = Object.keys(tech.data.products);
  if (!st.terms.length) {
    $('media-info').textContent = fmtNum(all.length) + ' produse Braytron. Scrie un cod, o parte din nume sau un EAN ca să cauți.';
    return;
  }
  var res = multiSearch(all, function (c) { var p = tech.data.products[c]; return [c, own[c] || prefix + c, p.e || '']; },
    function (c) { var p = tech.data.products[c]; return normalize(c + ' ' + (own[c] || prefix + c) + ' ' + (p.n || '') + ' ' + (p.e || '')); }, st.terms);
  var hits = res.hits, limit = st.multi ? 100 : media.limit;
  searchInfo($('media-info'), hits, res.missing, limit, st.multi, function () {
    var jobs = [];
    hits.forEach(function (c) { var code = own[c] || prefix + c; jobs = jobs.concat(inFolder(code, productJobs(code, tech.data.products[c], photoFormat(), true, true))); });
    return jobs;
  }, 'poze-si-fise-' + hits.length + '-produse.zip');
  hits.slice(0, limit).forEach(function (c) {
    var p = tech.data.products[c];
    var code = own[c] || prefix + c;
    var fmt = photoFormat();
    var jobs = productJobs(code, p, fmt, true, false);
    var pdf = datasheetUrl(p);
    var strip = el('div', { class: 'row', style: 'gap:8px;margin:8px 0' });
    jobs.forEach(function (j) {
      strip.appendChild(el('div', { style: 'text-align:center' }, [
        el('img', { class: 'thumb', loading: 'lazy', alt: j.label, referrerpolicy: 'no-referrer', src: j.url, style: 'width:88px;height:88px' }),
        el('button', { class: 'link small', type: 'button', text: (j.convert ? 'JPG' : j.name.split('.').pop().toUpperCase()), title: 'Descarcă ' + j.name, onclick: function (ev) { downloadOne(j, ev.currentTarget); } })
      ]));
    });
    if (!jobs.length) strip.appendChild(missingBox('fără poze'));
    root.appendChild(el('div', { class: 'card', style: 'margin-bottom:10px' }, [
      el('div', { class: 'row', style: 'justify-content:space-between' }, [
        el('div', null, [
          el('div', { class: 'code', text: code }),
          code !== c ? el('div', { class: 'code small muted', text: 'Braytron: ' + c }) : null,
          el('div', { class: 'small', text: p.n || '' }),
          badge([own[c] ? 'pe site' : 'nu e pe site', own[c] ? 'b-muted' : 'b-info'])
        ]),
        el('div', { class: 'row', style: 'gap:6px' }, [
          el('button', { class: 'btn primary', type: 'button', text: 'Tot (.zip)', title: 'Pozele și fișa tehnică într-o arhivă', onclick: function (ev) { downloadProductFiles(code, p, ev.currentTarget, { format: photoFormat() }); } }),
          jobs.length ? el('button', { class: 'btn', type: 'button', text: 'Doar pozele (.zip)', onclick: function (ev) { downloadProductFiles(code, p, ev.currentTarget, { format: photoFormat(), pdf: false }); } }) : null,
          pdf ? el('button', { class: 'btn', type: 'button', text: 'Fișa tehnică (PDF)', onclick: function (ev) { downloadOne({ url: pdf, name: code + '-fisa-tehnica.pdf', label: 'fișa tehnică' }, ev.currentTarget); } }) : null
        ])
      ]),
      strip
    ]));
  });
}
// ---------- Tab „Poze site” ----------
var site = { data: null, loading: null, limit: 20 };
function loadSiteMedia(force) {
  if (!state.token) return Promise.resolve();
  if (site.loading) return site.loading;
  if (site.data && !force) { renderSite(); return Promise.resolve(); }
  $('site-info').textContent = 'Se încarcă lista produselor de pe site (~1,5 MB)…';
  site.loading = api('GET', 'site-media').then(function (d) {
    site.data = d;
    var brands = {}; d.rows.forEach(function (r) { if (r[2]) brands[r[2]] = (brands[r[2]] || 0) + 1; });
    var sel = $('site-brand'); var cur = sel.value; clear(sel);
    sel.appendChild(el('option', { value: '', text: 'Toți (' + fmtNum(d.rows.length) + ')' }));
    Object.keys(brands).sort(function (a, b) { return brands[b] - brands[a]; }).forEach(function (b) { sel.appendChild(el('option', { value: b, text: b + ' (' + fmtNum(brands[b]) + ')' })); });
    sel.value = cur;
    renderSite();
  }).catch(function (e) { $('site-info').textContent = e.status === 404 ? 'Lista apare după următoarea sincronizare. Apasă „Sincronizează acum”.' : 'Eroare: ' + e.message; })
    .then(function () { site.loading = null; });
  return site.loading;
}
/** Poza mare a unei miniaturi de pe site (…_LIST.jpg -> …_big.jpg), ca în feed-ul CEL. */
function siteBig(u) { return u.replace(/_LIST(\.[a-z0-9]+)$/i, '_big$1'); }
function siteJobs(r, photos, files) {
  var base = site.data.base || '';
  var abs = function (u) { return /^https?:/i.test(u) ? u : base + u; };
  var code = r[0], jobs = [];
  if (photos) {
    if (r[4]) { var thumb = abs(r[4]); var big = siteBig(thumb); jobs.push({ url: big, fallback: big !== thumb ? thumb : '', name: code + '-1.' + (thumb.split('.').pop() || 'jpg').toLowerCase(), label: 'poza principală', thumb: thumb }); }
    (r[5] || []).forEach(function (u, i) { var a = abs(u); jobs.push({ url: a, name: code + '-' + (i + 2) + '.' + (a.split('.').pop() || 'jpg').toLowerCase(), label: 'poza ' + (i + 2), thumb: a }); });
  }
  if (files) (r[6] || []).forEach(function (u) { var a = abs(u); jobs.push({ url: a, name: decodeURIComponent(a.split('/').pop()), label: 'fișierul ' + decodeURIComponent(a.split('/').pop()) }); });
  return jobs;
}
function renderSite() {
  var root = $('site-list'); if (!root) return; clear(root);
  if (!site.data) return;
  var st = searchTerms($('site-q').value); var brand = $('site-brand').value;
  var rows = site.data.rows;
  if (!st.terms.length && !brand) { $('site-info').textContent = fmtNum(rows.length) + ' produse pe site. Scrie un cod, o parte din nume sau un EAN, sau alege producătorul.'; return; }
  var pool = brand ? rows.filter(function (r) { return r[2] === brand; }) : rows;
  var res = st.terms.length ? multiSearch(pool, function (r) { return [r[0], r[3]]; }, function (r) { return normalize(r[0] + ' ' + r[1] + ' ' + r[3]); }, st.terms) : { hits: pool, missing: [] };
  var hits = res.hits, limit = st.multi ? 100 : site.limit;
  searchInfo($('site-info'), hits, res.missing, limit, st.multi, function () {
    var jobs = [];
    hits.forEach(function (r) { jobs = jobs.concat(inFolder(r[0], siteJobs(r, true, true))); });
    return jobs;
  }, 'poze-site-' + hits.length + '-produse.zip');
  hits.slice(0, limit).forEach(function (r) {
    var photos = siteJobs(r, true, false), files = siteJobs(r, false, true);
    var strip = el('div', { class: 'row', style: 'gap:8px;margin:8px 0' });
    photos.forEach(function (j) {
      strip.appendChild(el('div', { style: 'text-align:center' }, [
        el('img', { class: 'thumb', loading: 'lazy', alt: j.label, referrerpolicy: 'no-referrer', src: j.thumb, style: 'width:88px;height:88px' }),
        el('button', { class: 'link small', type: 'button', text: 'Descarcă', title: 'Descarcă ' + j.name, onclick: function (ev) { downloadOne(j, ev.currentTarget); } })
      ]));
    });
    if (!photos.length) strip.appendChild(missingBox('fără poze'));
    var fileRow = files.length ? el('div', { class: 'row small', style: 'gap:10px;flex-wrap:wrap' }, [el('span', { class: 'muted', text: 'Fișiere:' })].concat(files.map(function (j) {
      return el('button', { class: 'link small', type: 'button', text: j.name, onclick: function (ev) { downloadOne(j, ev.currentTarget); } });
    }))) : null;
    root.appendChild(el('div', { class: 'card', style: 'margin-bottom:10px' }, [
      el('div', { class: 'row', style: 'justify-content:space-between' }, [
        el('div', null, [
          el('div', { class: 'code', text: r[0] }),
          el('div', { class: 'small', text: r[1] || '' }),
          r[2] ? badge([r[2], 'b-muted']) : null
        ]),
        el('div', { class: 'row', style: 'gap:6px' }, [
          el('button', { class: 'btn primary', type: 'button', text: 'Tot (.zip)', title: 'Pozele și fișierele într-o arhivă', onclick: function (ev) { downloadJobs(r[0] + '-poze-si-fisiere.zip', photos.concat(files), ev.currentTarget); } }),
          photos.length ? el('button', { class: 'btn', type: 'button', text: 'Doar pozele (.zip)', onclick: function (ev) { downloadJobs(r[0] + '-poze.zip', photos, ev.currentTarget); } }) : null
        ])
      ]),
      strip,
      fileRow
    ]));
  });
}
$('site-q').addEventListener('input', function () { clearTimeout(site.t); site.t = setTimeout(renderSite, 200); });
$('site-brand').addEventListener('change', renderSite);
$('media-q').addEventListener('input', function () { clearTimeout(media.t); media.t = setTimeout(renderMedia, 200); });
$('media-fmt').addEventListener('change', function () { setPhotoFormat($('media-fmt').value); renderMedia(); });

function renderFeedPending() {
  var box = $('tech-feed-pending'); clear(box);
  var n = Object.keys(tech.feedRemove).length;
  var cats = !!tech.catDirty;
  box.classList.toggle('hidden', !n && !cats);
  if (!n && !cats) return;
  var what = [];
  if (n) what.push(fmtNum(n) + ' produse marcate pentru scoatere din feed');
  if (cats) what.push('categorii modificate, nesalvate');
  var msg = what.join(' · ');
  box.appendChild(document.createTextNode(msg.charAt(0).toUpperCase() + msg.slice(1) + '. '));
  box.appendChild(el('button', { class: 'btn primary', type: 'button', text: 'Salvează și regenerează feed-ul', onclick: function () {
    var cur = tech.feedCodes || [];
    var codes = cur;
    if (n) {
      // Lista salvată poate avea codul scris altfel decât în feed (ex. codul Braytron BC14-01120
      // în loc de BR-BC14-01120): scoatem toate codurile din listă care duc la produsele marcate.
      var src = feedRows().sources || {};
      var drop = {};
      Object.keys(tech.feedRemove).forEach(function (c) { drop[c] = true; (src[c] || []).forEach(function (x) { drop[x] = true; }); });
      codes = cur.filter(function (c) { return !drop[c]; });
      if (codes.length === cur.length) return toast('Nu am găsit produsele marcate în lista salvată. Reîncarcă pagina și încearcă din nou.');
    }
    var done = [];
    if (n) done.push(fmtNum(n) + ' produse scoase din feed.');
    if (cats) done.push('Categoriile au fost salvate.');
    saveFeedCodes(codes, done.join(' '));
  } }));
  box.appendChild(document.createTextNode(' '));
  box.appendChild(el('button', { class: 'link small', type: 'button', text: 'Renunță', onclick: function () {
    tech.feedRemove = {};
    var again = cats ? api('GET', 'bapp-product-categories').then(function (r) { tech.productCategories = r.categories || {}; tech.catDirty = false; updateCatState(); }) : Promise.resolve();
    again.catch(function (e) { toast('Eroare: ' + e.message); }).then(function () { renderFeedPending(); renderFeedList(); });
  } }));
}
['tech-feed-q', 'tech-feed-f', 'tech-feed-sort'].forEach(function (id) {
  $(id).addEventListener(id === 'tech-feed-q' ? 'input' : 'change', function () { tech.feedPage = 0; renderFeedList(); });
});
/** Salvează lista feed-ului (și categoriile nesalvate), apoi pornește sincronizarea. */
function saveFeedCodes(codes, doneMsg) {
  return (tech.catDirty ? saveProductCategories() : Promise.resolve()).then(function () {
    // sync: true = serverul salvează lista și pornește sincronizarea cu lista trimisă direct
    return api('PUT', 'bapp-feed-codes', { codes: codes, sync: true });
  }).then(function (res) {
    var prevCodes = {}; (tech.feedCodes || []).forEach(function (c) { prevCodes[c] = 1; });
    var oldAdded = tech.feedAdded || {}; var nextAdded = {};
    codes.forEach(function (c) { if (oldAdded[c]) nextAdded[c] = oldAdded[c]; else if (!prevCodes[c]) nextAdded[c] = res.savedAt || Date.now(); });
    tech.feedAdded = nextAdded;
    tech.feedCodes = codes; tech.feedRemove = {};
    renderTechFeedInfo(); renderFeedPending(); renderFeedList();
    var msg = (doneMsg ? doneMsg + ' ' : '') + fmtNum(res.count) + ' coduri salvate.';
    if (res.dispatched) {
      watchSync(state.overview && state.overview.status ? state.overview.status.startedAt : null);
      toast(msg + ' Sincronizarea a pornit și regenerează feed-ul (sub un minut). Îți spun aici când e gata.');
    } else {
      toast(msg + ' Sincronizarea NU a pornit: ' + (res.dispatchError || 'motiv necunoscut') + '. Apasă „Sincronizează acum”.');
    }
    return res;
  }).catch(function (e) { toast('Eroare: ' + e.message); });
}
$('tech-feed-add').addEventListener('click', function () {
  loadTech().then(function () {
    var add = techCodes(); if (!add.length) return toast('Pune cel puțin un cod în căsuță.');
    var cur = tech.feedCodes || []; var seen = {}; cur.forEach(function (c) { seen[c] = true; });
    var fresh = add.filter(function (c) { if (seen[c]) return false; seen[c] = true; return true; });
    if (!fresh.length && !tech.catDirty) return toast('Toate codurile sunt deja în feed.');
    saveFeedCodes(cur.concat(fresh), fmtNum(fresh.length) + ' coduri adăugate.');
  });
});

function renderTechFeedInfo() {
  var root = $('tech-feed-info'); clear(root);
  var n = (tech.feedCodes || []).length;
  var st = state.overview && state.overview.status && state.overview.status.techFeed;
  root.appendChild(document.createTextNode('Link: '));
  root.appendChild(el('a', { href: FEED_ORIGIN + '/date-tehnice.xml', target: '_blank', rel: 'noopener', text: FEED_ORIGIN + '/date-tehnice.xml' }));
  root.appendChild(document.createTextNode(' · ' + (n ? fmtNum(n) + ' coduri salvate' : 'nicio listă salvată')));
  if (st) root.appendChild(document.createTextNode(' · la ultima sincronizare: ' + fmtNum(st.products) + ' produse în feed' + (st.missing ? ', ' + fmtNum(st.missing) + ' negăsite' : '')));
}
$('tech-feed-save').addEventListener('click', function () {
  var codes = techCodes(); var cur = (tech.feedCodes || []).length;
  // O căsuță goală ar goli feed-ul: refuzăm (scoaterea produselor se face din lista „Produse în feed”).
  if (!codes.length) return toast('Căsuța e goală. Pune codurile pe care le vrei în feed; ca să scoți produse, folosește „Scoate din feed” din listă.');
  if (cur && !tech.confirmReplace) {
    tech.confirmReplace = true; setTimeout(function () { tech.confirmReplace = false; }, 5000);
    return toast('Feed-ul are ' + fmtNum(cur) + ' coduri. Apasă din nou în 5 secunde ca să le înlocuiești cu cele ' + fmtNum(codes.length) + ' din căsuță.');
  }
  tech.confirmReplace = false;
  saveFeedCodes(codes, 'Lista feed-ului a fost înlocuită.');
});
$('tech-feed-load').addEventListener('click', function () {
  loadTech().then(function () {
    $('tech-codes').value = (tech.feedCodes || []).join('\n');
    toast(fmtNum((tech.feedCodes || []).length) + ' coduri încărcate din lista salvată');
  });
});
function techTable() {
  var m = Object.assign({}, tech.mapping, { productCategories: tech.productCategories || {} });
  return BAPP.buildImportTable(techCodes(), tech.data, m, BAPP.translateValue, tech.meta.columns);
}
/** Categoria propusă pentru o familie Braytron: corectura ta din Mapare, altfel cea învățată. */
function proposedCategory(family) {
  if (!family) return '';
  var own = (tech.mapping.categories || {})[family];
  if (own) return own;
  var c = tech.data && tech.data.categories && tech.data.categories[family];
  return (c && c.category) || '';
}
function saveProductCategories() {
  return api('PUT', 'bapp-product-categories', { categories: tech.productCategories || {} }).then(function (res) {
    tech.catDirty = false; updateCatState();
    return res;
  });
}
function updateCatState() {
  var e = $('tech-cat-state'); if (!e) return;
  e.textContent = tech.catDirty ? 'Categorii modificate, nesalvate' : '';
}
$('tech-clear').addEventListener('click', function () { $('tech-codes').value = ''; clear($('tech-result')); });
$('tech-all').addEventListener('click', function () {
  loadTech().then(function () {
    if (!tech.data) return;
    $('tech-codes').value = Object.keys(tech.data.index).sort().join('\n');
    toast(fmtNum(Object.keys(tech.data.index).length) + ' coduri adăugate');
  });
});
$('tech-preview').addEventListener('click', function () {
  loadTech().then(function () {
    if (!tech.data) return toast('Nu există date de la producător.');
    var codes = techCodes();
    if (!codes.length) return toast('Pune cel puțin un cod.');
    var t = techTable(); var root = $('tech-result'); clear(root);
    root.appendChild(el('p', { class: 'small' }, [
      badge([fmtNum(t.perProduct.length) + ' găsite', 'b-ok']), ' ',
      t.missing.length ? badge([fmtNum(t.missing.length) + ' negăsite', 'b-warn']) : null, ' ',
      el('span', { class: 'muted', text: fmtNum(t.rows[0].length) + ' coloane în fișier' })
    ]));
    if (t.missing.length) root.appendChild(el('div', { class: 'alert warn', text: 'Negăsite la producător: ' + t.missing.slice(0, 50).join(', ') + (t.missing.length > 50 ? ' …' : '') }));
    if ((tech.mapping.categoryMode || 'new') !== 'off') {
      var bulk = categorySelect('', '— alege categoria pentru toate produsele noi —', { id: 'tech-bulk-cat', style: 'max-width:420px' });
      var newOnes = t.perProduct.filter(function (p) { return !p.existing; });
      root.appendChild(el('div', { class: 'row', style: 'margin:6px 0 10px' }, [
        bulk,
        el('button', { class: 'btn', type: 'button', text: 'Pune la toate produsele noi (' + fmtNum(newOnes.length) + ')', onclick: function () {
          var v = bulk.value.trim(); if (!v) return toast('Alege o categorie din listă.');
          newOnes.forEach(function (p) { tech.productCategories[p.code] = v; });
          tech.catDirty = true; $('tech-preview').click();
        } }),
        el('button', { class: 'btn primary', type: 'button', text: 'Salvează categoriile', onclick: function () {
          saveProductCategories().then(function (r) { renderFeedList(); toast(fmtNum(r.count) + ' categorii salvate. Se aplică în fișier și în feed de la următoarea sincronizare.'); }).catch(function (e) { toast('Eroare: ' + e.message); });
        } }),
        el('span', { id: 'tech-cat-state', class: 'small', style: 'color:var(--warn)' })
      ]));
    }
    var tb = el('tbody');
    t.perProduct.slice(0, 200).forEach(function (p) {
      var prod = tech.data.products[p.supplierCode]; var img = prod && prod.p && prod.p[0];
      tb.appendChild(el('tr', null, [
        el('td', { class: 'thumb-cell', 'data-label': 'Poză' }, [img ? el('a', { href: img, target: '_blank', rel: 'noopener noreferrer' }, [el('img', { class: 'thumb', loading: 'lazy', alt: '', referrerpolicy: 'no-referrer', src: img })]) : missingBox('fără poză')]),
        el('td', { class: 'code', 'data-label': 'Cod', text: p.code }),
        el('td', { class: 'code small', 'data-label': 'Cod producător', text: p.supplierCode }),
        el('td', { 'data-label': 'Nume', text: (prod && prod.n) || '' }),
        el('td', { class: 'num', 'data-label': 'Valori', text: fmtNum(p.values) }),
        el('td', { class: 'num', 'data-label': 'Poze', text: fmtNum(p.photos) }),
        el('td', { 'data-label': 'Categorie' }, [categoryInput(p)])
      ]));
    });
    root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'cards' }, [
      el('thead', null, [el('tr', null, [el('th', { text: 'Poză' }), el('th', { text: 'Cod' }), el('th', { text: 'Cod producător' }), el('th', { text: 'Nume' }), el('th', { class: 'num', text: 'Valori tehnice' }), el('th', { class: 'num', text: 'Poze' }), el('th', { text: 'Categorie' })])]),
      tb
    ])]));
    if (t.perProduct.length > 200) root.appendChild(el('p', { class: 'small muted', text: 'Afișez primele 200. Fișierul le conține pe toate.' }));
    updateCatState();
  });
});
$('tech-download').addEventListener('click', function () {
  loadTech().then(function () {
    if (!tech.data) return toast('Nu există date de la producător.');
    if (!techCodes().length) return toast('Pune cel puțin un cod.');
    var t = techTable();
    if (!t.perProduct.length) return toast('Niciun cod nu a fost găsit la producător.');
    var bytes = BAPP.buildXlsx(t.rows, 'Content');
    var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var d = new Date(); var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var a = el('a', { href: URL.createObjectURL(blob), download: 'import-date-tehnice-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.xlsx' });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Fișier generat: ' + fmtNum(t.perProduct.length) + ' produse' + (t.missing.length ? ', ' + fmtNum(t.missing.length) + ' negăsite' : ''));
  });
});

/**
 * Listă de selecție cu categoriile site-ului (din feed-ul Teamshare), grupate după primul nivel,
 * cu calea completă afișată (ex. „Iluminat exterior › Corp LED Hibay”).
 * firstLabel = textul opțiunii goale (ex. „Propusă: …”). O valoare care nu mai e pe site rămâne vizibilă.
 */
function categorySelect(value, firstLabel, attrs) {
  var cats = (tech.data && tech.data.siteCategories) || [];
  var sel = el('select', attrs || {});
  sel.appendChild(el('option', { value: '', text: firstLabel }));
  if (value && cats.indexOf(value) < 0) sel.appendChild(el('option', { value: value, text: value + ' (nu există pe site)' }));
  var groups = {}; var order = [];
  cats.forEach(function (c) {
    var top = c.split('/')[0];
    if (!groups[top]) { groups[top] = []; order.push(top); }
    groups[top].push(c);
  });
  order.forEach(function (top) {
    var g = el('optgroup', { label: top });
    groups[top].forEach(function (c) {
      g.appendChild(el('option', { value: c, text: c.replace(/\//g, ' › ') }));
    });
    sel.appendChild(g);
  });
  sel.value = value || '';
  return sel;
}

/**
 * Căsuță de căutare pentru categoria unui produs: scrii o parte din nume (fără diacritice, oricâte
 * cuvinte, în orice ordine) și alegi din categoriile site-ului. Gol = propunerea / categoria actuală.
 * onPick(valoare) se apelează doar cu o categorie din listă sau cu '' (golire).
 */
function categoryPicker(value, emptyLabel, onPick) {
  var cats = (tech.data && tech.data.siteCategories) || [];
  var label = function (c) { return c.replace(/\//g, ' › '); };
  var wrap = el('div', { class: 'cat-pick' });
  var input = el('input', { type: 'text', class: 'prod-cat', autocomplete: 'off', spellcheck: 'false', placeholder: emptyLabel.replace(/\//g, ' › ') + ' (scrie ca să cauți)', 'aria-label': 'Caută categoria' });
  input.value = value ? label(value) : '';
  var list = el('ul', { class: 'hidden', role: 'listbox' });
  var clearBtn = el('button', { class: 'clear', type: 'button', title: 'Golește (revine la: ' + emptyLabel + ')', text: '×' });
  if (!value) clearBtn.classList.add('hidden');
  var items = [], active = -1;
  function matches(q) {
    var words = normalize(q).split(/[\s›\/]+/).filter(Boolean);
    if (!words.length) return cats.slice(0, 60);
    return cats.filter(function (c) { var n = normalize(c); return words.every(function (w) { return n.indexOf(w) >= 0; }); }).slice(0, 60);
  }
  function show() {
    clear(list); items = matches(input.value === (value ? label(value) : '') ? '' : input.value); active = items.length ? 0 : -1;
    if (!items.length) list.appendChild(el('li', { class: 'empty', text: 'Nicio categorie nu conține textul scris' }));
    items.forEach(function (c, i) {
      var parts = c.split('/'); var last = parts.pop();
      var li = el('li', { role: 'option', class: i === active ? 'active' : '' }, [
        parts.length ? el('span', { class: 'top', text: parts.join(' › ') + ' › ' }) : null, last
      ]);
      // mousedown, nu click: altfel câmpul pierde focusul și lista dispare înainte de alegere
      li.addEventListener('mousedown', function (e) { e.preventDefault(); pick(c); });
      list.appendChild(li);
    });
    list.classList.remove('hidden');
  }
  function hide() { list.classList.add('hidden'); }
  function pick(c) { hide(); if (c === value) { input.value = label(value); return; } onPick(c); }
  function highlight() { Array.prototype.forEach.call(list.children, function (li, i) { li.classList.toggle('active', i === active); if (i === active) li.scrollIntoView({ block: 'nearest' }); }); }
  input.addEventListener('focus', function () { input.select(); show(); });
  input.addEventListener('input', show);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); active = Math.min(active + 1, items.length - 1); highlight(); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); active = Math.max(active - 1, 0); highlight(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (active >= 0 && items[active]) pick(items[active]); }
    else if (e.key === 'Escape') { input.value = value ? label(value) : ''; hide(); input.blur(); }
  });
  // La ieșire fără alegere, textul revine la categoria salvată (nu rămâne o categorie inventată).
  input.addEventListener('blur', function () { hide(); input.value = value ? label(value) : ''; });
  clearBtn.addEventListener('click', function () { hide(); if (value) onPick(''); });
  wrap.appendChild(input); wrap.appendChild(clearBtn); wrap.appendChild(list);
  return wrap;
}

function categoryInput(p, opts) {
  var mode = tech.mapping.categoryMode || 'new';
  var box = el('div', { class: 'small' });
  if (mode === 'off') { box.appendChild(badge(['categoria nu se exportă', 'b-muted'])); return box; }
  var chosen = (tech.productCategories || {})[p.code] || '';
  var proposed = p.suggested || proposedCategory(p.family);
  var placeholder = p.existing && mode === 'new' ? 'rămâne cea actuală' : (proposed || 'alege categoria');
  var first = p.existing && mode === 'new' ? 'Rămâne cea actuală' : (proposed ? 'Propusă: ' + proposed : '— alege categoria —');
  void placeholder;
  box.appendChild(categoryPicker(chosen, first, function (v) {
    if (v) tech.productCategories[p.code] = v; else delete tech.productCategories[p.code];
    tech.catDirty = true; updateCatState(); renderFeedList(); renderFeedPending();
  }));
  var marks = el('div', { class: 'row', style: 'gap:4px;margin-top:3px' });
  if (!p.existing && !(opts && opts.inFeedList)) marks.appendChild(badge(['produs nou', 'b-info'])); // în listă apare deja lângă cod
  if (chosen) marks.appendChild(badge(['aleasă de tine', 'b-ok']));
  else if (!p.existing || mode === 'all') marks.appendChild(proposed ? badge(['propusă', 'b-muted']) : badge(['fără categorie', 'b-warn']));
  box.appendChild(marks);
  if (p.family) box.appendChild(el('div', { class: 'muted', style: 'margin-top:2px', text: 'Braytron: ' + p.family }));
  return box;
}

function categoryInfo(p) {
  var mode = tech.mapping.categoryMode || 'new';
  var box = el('div', { class: 'small' });
  if (p.category) box.appendChild(document.createTextNode(p.category));
  else if (mode === 'off') box.appendChild(badge(['nu se exportă', 'b-muted']));
  else if (p.existing && mode === 'new') box.appendChild(badge(['rămâne cea actuală', 'b-muted']));
  else box.appendChild(badge(['fără categorie: alege-o la Mapare', 'b-warn']));
  if (!p.existing) box.appendChild(el('div', null, [badge(['produs nou', 'b-info'])]));
  if (p.family) box.appendChild(el('div', { class: 'muted', style: 'margin-top:2px', text: 'Braytron: ' + p.family }));
  return box;
}

function familyProposal(c) {
  var box = el('div', { class: 'small' });
  if (c.source === 'rules') {
    box.appendChild(badge(['după numele produsului', 'b-info']));
    box.appendChild(el('div', { class: 'muted', style: 'margin-top:2px', text: 'Familia are produse în mai multe categorii pe site; fiecare produs primește categoria potrivită după tipul din nume. Vezi categoria fiecăruia la „Verifică codurile”.' }));
    return box;
  }
  if (!c.category) {
    box.appendChild(badge(['fără categorie pe site', 'b-warn']));
    if (c.suggestNew) box.appendChild(el('div', { style: 'margin-top:2px', text: 'Propunere: creează în Teamshare categoria „' + c.suggestNew + '”, apoi sincronizează și alege-o aici.' }));
    return box;
  }
  box.appendChild(document.createTextNode(c.category + ' '));
  if (c.source === 'manual') {
    box.appendChild(badge(['aleasă de Claude', 'b-info']));
    if (c.learned) box.appendChild(el('div', { class: 'muted', style: 'margin-top:2px', text: 'Pe site, majoritatea erau în: ' + c.learned }));
  } else {
    box.appendChild(badge([c.share + '% pe site', c.share >= 90 ? 'b-ok' : 'b-warn']));
  }
  return box;
}

function renderCategories(root) {
  var m = tech.mapping, d = tech.data;
  var cats = (d && d.categories) || {};
  var fams = Object.keys(cats).sort(function (a, b) { return cats[b].total - cats[a].total; });
  root.appendChild(el('h3', { style: 'margin-top:20px', text: 'Categorii (familie Braytron → categoria de pe site)' }));
  var mode = el('select', { id: 'map-catmode', style: 'max-width:420px' }, [
    el('option', { value: 'new', text: 'Doar la produsele noi (recomandat): cele existente își păstrează categoria' }),
    el('option', { value: 'all', text: 'La toate produsele: suprascrie și categoria celor existente' }),
    el('option', { value: 'off', text: 'Nu exporta categoria' })
  ]);
  mode.value = m.categoryMode || 'new';
  root.appendChild(el('div', null, [el('label', { for: 'map-catmode', text: 'Când se pune categoria în fișier și în feed' }), mode]));
  if (!fams.length) { root.appendChild(el('p', { class: 'small muted', text: 'Corespondența apare după prima sincronizare cu versiunea nouă.' })); return; }
  var none = fams.filter(function (f) { return !cats[f].category && !(m.categories || {})[f]; }).length;
  root.appendChild(el('p', { class: 'small muted', text: 'Categoria propusă e cea mai des folosită pe site la produsele tale din aceeași familie Braytron (procentul arată cât de des). Alege din listă altă categorie ca s-o înlocuiești; „Propusă” = cea propusă. Lista conține categoriile site-ului care au cel puțin un produs. ' + (none ? fmtNum(none) + ' familii nu au categorie propusă (doar produse noi): alege-le tu.' : '') }));
  var dl = el('datalist', { id: 'site-cats' });
  ((d && d.siteCategories) || []).forEach(function (c) { dl.appendChild(el('option', { value: c })); });
  root.appendChild(dl);
  var tb = el('tbody');
  fams.forEach(function (f) {
    var c = cats[f]; var own = (m.categories || {})[f] || '';
    tb.appendChild(el('tr', { 'data-family': f }, [
      el('td', { 'data-label': 'Familie Braytron', text: f }),
      el('td', { class: 'num', 'data-label': 'Produse', text: fmtNum(c.total) + (c.total > c.linked ? ' (' + fmtNum(c.total - c.linked) + ' noi)' : '') }),
      el('td', { 'data-label': 'Propusă' }, [familyProposal(c)]),
      el('td', { 'data-label': 'Categoria ta' }, [categorySelect(own, c.source === 'rules' ? 'Propusă: după nume' : (c.category ? 'Propusă: ' + c.category : '— alege categoria —'), { class: 'map-cat', style: 'max-width:340px' })])
    ]));
  });
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'cards' }, [
    el('thead', null, [el('tr', null, [el('th', { text: 'Familie Braytron' }), el('th', { class: 'num', text: 'Produse' }), el('th', { text: 'Categoria propusă' }), el('th', { text: 'Categoria ta' })])]),
    tb
  ])]));
}

function renderMapping() {
  var root = $('tech-mapping'); clear(root);
  var m = tech.mapping, meta = tech.meta, d = tech.data;
  var attrs = (d && d.attributes) || {};
  var slugs = Object.keys(m.rules);
  Object.keys(attrs).forEach(function (s) { if (slugs.indexOf(s) < 0) slugs.push(s); });
  slugs.sort(function (a, b) { return ((attrs[b] && attrs[b].count) || 0) - ((attrs[a] && attrs[a].count) || 0); });
  var dl = el('datalist', { id: 'tech-cols' });
  meta.columns.forEach(function (c) { dl.appendChild(el('option', { value: c })); });
  root.appendChild(dl);
  root.appendChild(el('p', { class: 'small muted', text: 'Alege coloana Teamshare pentru fiecare atribut (gol = nu se exportă). Unitatea se adaugă doar la valorile care sunt numai număr (ex. 16 → 16 w). „De verificat” = atribute pentru care șablonul are mai multe coloane cu același nume.' }));
  var tb = el('tbody');
  slugs.forEach(function (slug) {
    var rule = m.rules[slug] || { column: '' };
    var info = attrs[slug];
    tb.appendChild(el('tr', { 'data-slug': slug }, [
      el('td', { class: 'code small', 'data-label': 'Atribut', text: slug }),
      el('td', { 'data-label': 'Denumire', text: info ? info.title : '-' }),
      el('td', { class: 'num', 'data-label': 'Produse', text: info ? fmtNum(info.count) : '0' }),
      el('td', { 'data-label': 'Coloană' }, [
        el('input', { class: 'map-col', list: 'tech-cols', value: rule.column || '', placeholder: '(nu se exportă)' }),
        meta.uncertain.indexOf(slug) >= 0 ? el('span', { class: 'badge b-warn', style: 'margin-top:4px', text: 'de verificat' }) : null
      ]),
      el('td', { 'data-label': 'Unitate' }, [el('input', { class: 'map-unit', value: rule.unit || '', maxlength: '12', style: 'max-width:90px' })])
    ]));
  });
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'cards' }, [
    el('thead', null, [el('tr', null, [el('th', { text: 'Atribut' }), el('th', { text: 'Denumire la producător' }), el('th', { class: 'num', text: 'Produse' }), el('th', { text: 'Coloană Teamshare' }), el('th', { text: 'Unitate' })])]),
    tb
  ])]));
  var tr = Object.keys(m.translations).map(function (k) { return k + ' = ' + m.translations[k]; }).join('\n');
  var trBox = el('textarea', { id: 'map-tr', rows: '10', spellcheck: 'false' }); trBox.value = tr;
  var tChk = el('input', { type: 'checkbox', id: 'map-translate', style: 'width:auto' }); tChk.checked = m.translate !== false;
  root.appendChild(el('div', { class: 'form-grid', style: 'margin-top:16px' }, [
    el('div', null, [el('label', { for: 'map-tr', text: 'Traduceri (o regulă pe rând: englez = română)' }), trBox,
      el('div', { class: 'help', text: 'Întâi se caută valoarea întreagă (ex. „Black-Golden”), apoi se înlocuiesc cuvintele (Black → Negru). Cele mai lungi expresii au prioritate.' })]),
    el('div', null, [
      el('label', null, [tChk, ' Traduce valorile în română']),
      el('label', { for: 'map-sep', style: 'margin-top:12px', text: 'Separator pentru pozele din AddImages' }),
      el('input', { id: 'map-sep', value: m.imageSeparator, maxlength: '5', style: 'max-width:90px' }),
      el('label', { for: 'map-prefix', style: 'margin-top:12px', text: 'Prefixul codurilor tale față de codurile producătorului' }),
      el('input', { id: 'map-prefix', value: m.codePrefix, maxlength: '20', style: 'max-width:140px' }),
      el('div', { class: 'help', text: 'Ex.: BR- (codul tău BR-BG38-12581 = codul Braytron BG38-12581).' }),
      el('label', { for: 'map-brand', style: 'margin-top:12px', text: 'Producător (coloana BrandName)' }),
      el('input', { id: 'map-brand', value: m.brandName == null ? 'Braytron' : m.brandName, maxlength: '100', style: 'max-width:220px' }),
      el('div', { class: 'help', text: 'Se pune la toate produsele din fișier și din feed. Gol = nu se exportă.' })
    ])
  ]));
  renderCategories(root);
  root.appendChild(el('div', { class: 'row', style: 'margin-top:14px' }, [
    el('button', { class: 'btn primary', type: 'button', text: 'Salvează maparea', onclick: saveMapping }),
    el('button', { class: 'btn danger', type: 'button', text: 'Revino la maparea propusă', onclick: resetMapping }),
    el('span', { class: 'small muted' }, ['Sursa: ', badge([meta.saved ? 'salvată de tine' : 'propusă', meta.saved ? 'b-info' : 'b-muted'])])
  ]));
}
function collectMapping() {
  var rules = {};
  Array.prototype.forEach.call(document.querySelectorAll('#tech-mapping tr[data-slug]'), function (tr) {
    var col = tr.querySelector('.map-col').value.trim(); var unit = tr.querySelector('.map-unit').value;
    rules[tr.getAttribute('data-slug')] = unit ? { column: col, unit: unit } : { column: col };
  });
  var translations = {};
  $('map-tr').value.split('\n').forEach(function (line) {
    var i = line.indexOf('=');
    if (i <= 0) return;
    var k = line.slice(0, i).trim(); var v = line.slice(i + 1).trim();
    if (k) translations[k] = v;
  });
  var categories = {};
  Array.prototype.forEach.call(document.querySelectorAll('#tech-mapping tr[data-family]'), function (tr) {
    var v = tr.querySelector('.map-cat').value.trim();
    if (v) categories[tr.getAttribute('data-family')] = v;
  });
  return { rules: rules, translate: $('map-translate').checked, translations: translations, imageSeparator: $('map-sep').value || '#', codePrefix: $('map-prefix').value.trim(),
    categoryMode: $('map-catmode') ? $('map-catmode').value : 'new', categories: categories, brandName: $('map-brand').value.trim(),
    // Fișele în feed sunt oprite deocamdată: păstrăm setările salvate, fără să le arătăm.
    datasheetMode: tech.mapping.datasheetMode || 'missing', datasheetUrl: tech.mapping.datasheetUrl == null ? FEED_ORIGIN + '/fise/' : tech.mapping.datasheetUrl };
}
function saveMapping() {
  api('PUT', 'bapp-mapping', collectMapping()).then(function (res) {
    tech.mapping = res.mapping; tech.meta.saved = true; renderMapping(); toast('Maparea a fost salvată.');
  }).catch(function (e) { toast('Eroare: ' + e.message); });
}
function resetMapping() {
  api('DELETE', 'bapp-mapping').then(function () {
    tech.mapping = tech.meta.defaults; tech.meta.saved = false; renderMapping(); toast('Revenit la maparea propusă.');
  }).catch(function (e) { toast('Eroare: ' + e.message); });
}

// ---------- Tab „Feed Metalico” ----------
// Pozele vin de pe workers.dev: găzduirea domeniului propriu nu trimite /poze/ mai departe la Worker.
var PHOTO_BASE = 'https://feed-produse.catalincherciu90.workers.dev/poze/metalico/';
var met = { data: null, loading: null, settings: null, dirty: false, limit: 100 };
function metCode(c) { return (met.settings.prefix || '') + String(c).trim().replace(/\s+/g, ' '); }
function loadMetalico(force) {
  if (!state.token) return Promise.resolve();
  if (met.loading) return met.loading;
  if (met.data && !force) { renderMetalico(); return Promise.resolve(); }
  $('met-info').textContent = 'Se încarcă produsele Metalico…';
  // categoriile site-ului vin cu datele Braytron (tab-ul Date tehnice); fără ele, căsuța de categorie e goală
  met.loading = Promise.all([api('GET', 'metalico'), loadTech().catch(function () {})]).then(function (res) {
    met.data = res[0];
    met.settings = JSON.parse(JSON.stringify(res[0].settings));
    met.dirty = false;
    var fams = {}; met.data.products.forEach(function (p) { fams[p.f] = (fams[p.f] || 0) + 1; });
    met.families = Object.keys(fams).sort(function (a, b) { return fams[b] - fams[a]; }).map(function (f) { return { name: f, count: fams[f] }; });
    var sel = $('met-fam'); clear(sel);
    sel.appendChild(el('option', { value: '', text: 'Toate (' + fmtNum(met.data.products.length) + ')' }));
    met.families.forEach(function (f) { sel.appendChild(el('option', { value: f.name, text: f.name + ' (' + fmtNum(f.count) + ')' })); });
    renderMetalico();
  }).catch(function (e) { $('met-info').textContent = 'Eroare: ' + e.message; })
    .then(function () { met.loading = null; });
  return met.loading;
}
function metExcluded() { var s = {}; (met.settings.excluded || []).forEach(function (c) { s[c] = true; }); return s; }
function metSetDirty() {
  met.dirty = true;
  var d = $('met-dirty'); d.textContent = 'Modificări nesalvate'; d.style.color = 'var(--warn)';
  renderMetInfo();
}
function renderMetInfo() {
  if (!met.data) return;
  var root = $('met-info'); clear(root);
  var total = met.data.products.length, out = (met.settings.excluded || []).length;
  var noCat = met.families.filter(function (f) { return !met.settings.categories[f.name]; }).length;
  root.appendChild(badge(met.settings.enabled ? ['pornit', 'b-ok'] : ['oprit', 'b-muted']));
  root.appendChild(document.createTextNode(' ' + fmtNum(total) + ' produse Metalico · ' + (met.settings.enabled ? fmtNum(total - out) + ' intră în feed' : 'niciunul în feed cât timp e oprit (' + fmtNum(total - out) + ' bifate)') + (out ? ', ' + fmtNum(out) + ' scoase' : '') +
    ' · ' + fmtNum(met.data.products.filter(function (p) { return p.p && p.p.length; }).length) + ' cu poze · ' + (noCat ? noCat + ' familii fără categorie' : 'toate familiile au categorie') + ' · Link: '));
  root.appendChild(el('a', { href: FEED_ORIGIN + '/date-tehnice.xml', target: '_blank', rel: 'noopener', text: FEED_ORIGIN + '/date-tehnice.xml' }));
  var st = state.overview && state.overview.status && state.overview.status.techFeed;
  if (st) root.appendChild(document.createTextNode(' · la ultima sincronizare: ' + fmtNum(st.metalico || 0) + ' produse Metalico în feed'));
  $('met-example').textContent = 'Exemplu: ' + met.data.products[0].c + ' → ' + metCode(met.data.products[0].c);
}
function renderMetalico() {
  if (!met.data) return;
  $('met-enabled').checked = !!met.settings.enabled;
  $('met-prefix').value = met.settings.prefix || '';
  renderMetInfo(); renderMetCats(); renderMetList();
}
function renderMetCats() {
  var root = $('met-cats'); clear(root);
  var rows = met.families.map(function (f) {
    var cur = met.settings.categories[f.name] || '';
    var pick = categoryPicker(cur, 'alege categoria', function (v) {
      if (v) met.settings.categories[f.name] = v; else delete met.settings.categories[f.name];
      metSetDirty(); renderMetCats();
    });
    return el('tr', null, [
      el('td', { 'data-label': 'Familie' }, [el('strong', { text: f.name })]),
      el('td', { class: 'num', 'data-label': 'Produse' }, [fmtNum(f.count)]),
      el('td', { 'data-label': 'Categorie pe site', style: 'min-width:260px' }, [pick, cur ? null : el('div', { style: 'margin-top:3px' }, [badge(['fără categorie', 'b-warn'])])])
    ]);
  });
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'cards' }, [
    el('thead', null, [el('tr', null, [el('th', { text: 'Familie' }), el('th', { class: 'num', text: 'Produse' }), el('th', { text: 'Categorie pe site' })])]),
    el('tbody', null, rows)
  ])]));
}
function metSpecs(p) {
  var v = p.v || {}, parts = [];
  var add = function (k, f) { if (v[k]) parts.push(f(v[k])); };
  add('Înălțime laterală', function (x) { return x; });
  add('Lățime (mm)', function (x) { return 'lățime ' + x + ' mm'; });
  add('Lungime (mm)', function (x) { return 'lungime ' + x + ' mm'; });
  add('Grosime (mm)', function (x) { return 'grosime ' + x + ' mm'; });
  add('Diametru (mm)', function (x) { return 'Ø ' + x + ' mm'; });
  add('Filet', function (x) { return 'filet ' + x; });
  add('Material / finisaj', function (x) { return x; });
  add('Greutate (kg)', function (x) { return x + ' kg'; });
  add('Buc./ambalaj', function (x) { return x + ' buc/ambalaj'; });
  return parts.join(' · ');
}
function metFiltered() {
  var fam = $('met-fam').value, show = $('met-show').value, ex = metExcluded();
  var pool = met.data.products.filter(function (p) {
    if (fam && p.f !== fam) return false;
    if (show === 'in' && ex[p.c]) return false;
    if (show === 'out' && !ex[p.c]) return false;
    if (show === 'photo' && !(p.p && p.p.length)) return false;
    if (show === 'nophoto' && p.p && p.p.length) return false;
    return true;
  });
  var st = searchTerms($('met-q').value);
  if (!st.terms.length) return { hits: pool, missing: [], multi: false };
  var res = multiSearch(pool, function (p) { return [p.c, metCode(p.c)]; }, function (p) { return normalize(p.c + ' ' + metCode(p.c) + ' ' + p.n + ' ' + p.t); }, st.terms);
  return { hits: res.hits, missing: res.missing, multi: st.multi };
}
function metToggle(codes, include) {
  var ex = metExcluded();
  codes.forEach(function (c) { if (include) delete ex[c]; else ex[c] = true; });
  met.settings.excluded = met.data.products.map(function (p) { return p.c; }).filter(function (c) { return ex[c]; });
  metSetDirty(); renderMetList();
}
function renderMetList() {
  var root = $('met-list'); clear(root);
  var info = $('met-list-info'); clear(info);
  var r = metFiltered(), hits = r.hits, ex = metExcluded();
  info.appendChild(document.createTextNode(fmtNum(hits.length) + ' produse' + (hits.length > met.limit ? ' · afișez primele ' + fmtNum(met.limit) : '')));
  if (r.missing.length) info.appendChild(el('span', { style: 'color:var(--bad);margin-left:8px', text: 'Negăsite: ' + r.missing.join(', ') }));
  if (hits.length) {
    var codes = hits.map(function (p) { return p.c; });
    info.appendChild(el('button', { class: 'link small', type: 'button', style: 'margin-left:10px', text: 'Scoate din feed toate cele ' + fmtNum(hits.length), onclick: function () { metToggle(codes, false); } }));
    info.appendChild(el('button', { class: 'link small', type: 'button', style: 'margin-left:10px', text: 'Pune în feed toate cele ' + fmtNum(hits.length), onclick: function () { metToggle(codes, true); } }));
  }
  var rows = hits.slice(0, met.limit).map(function (p) {
    var inFeed = !ex[p.c];
    var cb = el('input', { type: 'checkbox', 'aria-label': 'În feed: ' + p.c, style: 'width:auto;margin:0' });
    cb.checked = inFeed;
    cb.addEventListener('change', function () { metToggle([p.c], cb.checked); });
    var cat = met.settings.categories[p.f];
    return el('tr', { style: inFeed ? null : 'opacity:.55' }, [
      el('td', { 'data-label': 'În feed' }, [cb]),
      el('td', { 'data-label': 'Poză', class: 'thumb-cell' }, [p.p && p.p.length
        ? el('a', { href: PHOTO_BASE + p.p[0], target: '_blank', rel: 'noopener', title: p.p.length + (p.p.length === 1 ? ' poză' : ' poze') }, [
            el('img', { class: 'thumb', loading: 'lazy', alt: p.c, src: PHOTO_BASE + p.p[0] }),
            p.p.length > 1 ? el('div', { class: 'small muted', text: '+' + (p.p.length - 1) }) : null])
        : el('span', { class: 'small muted', text: 'fără poză' })]),
      el('td', { class: 'code', 'data-label': 'Cod pe site' }, [metCode(p.c)]),
      el('td', { class: 'code', 'data-label': 'Cod Metalico' }, [p.c]),
      el('td', { 'data-label': 'Denumire' }, [el('div', { text: p.n }), el('div', { class: 'small muted', text: metSpecs(p) })]),
      el('td', { 'data-label': 'Categorie', class: 'small' }, [el('div', { text: p.f }), cat ? el('div', { class: 'muted', text: '→ ' + cat.replace(/\//g, ' › ') }) : badge(['fără categorie', 'b-warn'])])
    ]);
  });
  if (!rows.length) { root.appendChild(el('p', { class: 'muted small', text: 'Niciun produs pentru filtrul ales.' })); return; }
  root.appendChild(el('div', { class: 'table-wrap' }, [el('table', { class: 'cards' }, [
    el('thead', null, [el('tr', null, ['În feed', 'Poză', 'Cod pe site', 'Cod Metalico', 'Denumire și caracteristici', 'Familie / categorie'].map(function (t) { return el('th', { text: t }); }))]),
    el('tbody', null, rows)
  ])]));
  if (hits.length > met.limit) root.appendChild(el('button', { class: 'btn', type: 'button', style: 'margin-top:10px', text: 'Arată încă 100', onclick: function () { met.limit += 100; renderMetList(); } }));
}
// Coduri scrise altfel în lista de prețuri decât în catalog
var MET_ALIASES = { 'DKL 40 PG': 'DKL 400 PG', 'DKL 50 PG': 'DKL 500 PG', 'DKL 60 PG': 'DKL 600 PG' };
$('met-only-apply').addEventListener('click', function () {
  if (!met.data) return;
  var norm = function (s) { return String(s).toUpperCase().replace(/\s+/g, ' ').trim(); };
  var byCode = {}, pre = norm(met.settings.prefix || '');
  met.data.products.forEach(function (p) { byCode[norm(p.c)] = p.c; });
  var keep = {}, missing = [];
  // un cod pe rând (codurile Metalico au spații), sau separate prin virgulă / punct și virgulă / tab
  $('met-only').value.split(/[\n\r,;\t]+/).map(norm).filter(Boolean).forEach(function (c) {
    if (pre && c.indexOf(pre) === 0 && !byCode[c]) c = norm(c.slice(pre.length));
    if (MET_ALIASES[c]) c = MET_ALIASES[c];
    if (byCode[c]) keep[byCode[c]] = true; else if (missing.indexOf(c) < 0) missing.push(c);
  });
  var n = Object.keys(keep).length, info = $('met-only-info'); clear(info);
  if (!n) { info.textContent = 'Niciun cod recunoscut.'; info.style.color = 'var(--bad)'; return; }
  met.settings.excluded = met.data.products.map(function (p) { return p.c; }).filter(function (c) { return !keep[c]; });
  info.style.color = '';
  info.appendChild(el('span', { style: 'color:var(--ok)', text: fmtNum(n) + ' produse rămân în feed. ' }));
  if (missing.length) info.appendChild(el('span', { style: 'color:var(--bad)', text: 'Negăsite în catalog: ' + missing.join(', ') + '. ' }));
  info.appendChild(document.createTextNode('Apasă „Salvează și sincronizează”.'));
  $('met-show').value = 'in'; met.limit = 100;
  metSetDirty(); renderMetList();
});
$('met-enabled').addEventListener('change', function () { if (!met.settings) return; met.settings.enabled = $('met-enabled').checked; metSetDirty(); });
$('met-prefix').addEventListener('input', function () {
  if (!met.settings) return;
  met.settings.prefix = $('met-prefix').value.trim(); metSetDirty(); clearTimeout(met.pt); met.pt = setTimeout(renderMetList, 300);
});
$('met-q').addEventListener('input', function () { clearTimeout(met.t); met.limit = 100; met.t = setTimeout(renderMetList, 200); });
$('met-fam').addEventListener('change', function () { met.limit = 100; renderMetList(); });
$('met-show').addEventListener('change', function () { met.limit = 100; renderMetList(); });
$('met-save').addEventListener('click', function () {
  if (!met.settings) return;
  if (!/^[A-Za-z0-9-]{0,10}$/.test(met.settings.prefix || '')) { toast('Prefixul poate avea cel mult 10 litere, cifre sau „-”.'); return; }
  var s = met.settings;
  if (s.enabled && !met.data.settings.enabled) {
    var noCat = met.families.filter(function (f) { return !s.categories[f.name]; }).length;
    var n = met.data.products.length - (s.excluded || []).length;
    if (!confirm('Pornești feed-ul Metalico: ' + n + ' produse intră în /date-tehnice.xml' + (noCat ? ', iar ' + noCat + ' familii nu au categorie' : '') + '. La următorul import în Teamshare apar pe site. Continui?')) return;
  }
  var btn = $('met-save'); btn.disabled = true;
  var prev = state.overview && state.overview.status ? state.overview.status.startedAt : null;
  api('PUT', 'metalico', { enabled: s.enabled, prefix: s.prefix, excluded: s.excluded, categories: s.categories, sync: true }).then(function (r) {
    met.data.settings = r.settings; met.settings = JSON.parse(JSON.stringify(r.settings)); met.dirty = false;
    var d = $('met-dirty'); d.textContent = 'Salvat'; d.style.color = 'var(--ok)';
    if (r.dispatched) { toast('Salvat. Sincronizarea a pornit; feed-ul se actualizează în câteva minute.'); watchSync(prev); }
    else toast('Salvat, dar sincronizarea nu a pornit' + (r.dispatchError ? ': ' + r.dispatchError : '') + '. Apasă „Sincronizează acum”.');
    renderMetalico();
  }).catch(function (e) { toast('Eroare: ' + e.message); }).then(function () { btn.disabled = false; });
});
window.addEventListener('beforeunload', function (e) { if (met.dirty) { e.preventDefault(); e.returnValue = ''; } });

// ---------- start ----------
var initial = (location.hash || '').replace('#', '');
if (['status', 'products', 'settings', 'overrides', 'tech', 'media', 'site', 'metalico'].indexOf(initial) >= 0) showTab(initial);
state.token = store(true);
if (state.token) load(false).catch(function () {}); else showLogin();
})();
`;
