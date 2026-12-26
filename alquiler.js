// DOMino Inmobiliaria · alquileres: valor, ajuste periódico por IPC (traído o a mano) e historial.
// El IPC se pide a la API de series de tiempo del Estado (datos.gob.ar, datos del INDEC). El código de la serie está acá arriba para poder
// cambiarlo; la pantalla siempre muestra qué serie es y cuál es el último mes disponible, y el porcentaje se puede escribir a mano.
export const IPC_SERIE = '148.3_INIVELNAL_DICI_M_26'; // IPC nacional, nivel general, base dic 2016 (la de GBA quedó cortada en julio de 2020)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const mesTexto = (ym) => { const p = String(ym).split('-'); return (MESES[+p[1] - 1] || p[1]) + ' ' + p[0]; };
export const dinero = (n) => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-AR');
// «1.250.000» o «1250000,50» -> número. Vacío o inválido -> null.
export const aMonto = (t) => { const s = String(t == null ? '' : t).replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.'); const n = parseFloat(s); return isFinite(n) && n > 0 ? n : null; };
// «3,2» o «3.2» -> 3.2 (admite negativos). Vacío o inválido -> null.
export const aPorc = (t) => { const s = String(t == null ? '' : t).trim().replace(',', '.'); if (!/^-?\d+(\.\d+)?$/.test(s)) return null; return parseFloat(s); };
// Variación acumulada de varios meses: se multiplican, no se suman.
export const acumular = (pcts) => (pcts.reduce((a, x) => a * (1 + x / 100), 1) - 1) * 100;

export async function traerIPC(serie, cant) {
  const url = 'https://apis.datos.gob.ar/series/api/series/?ids=' + (serie || IPC_SERIE) + ':percent_change&limit=' + (cant || 36) + '&sort=desc&format=json';
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    const meses = (j.data || []).map(x => ({ mes: String(x[0]).slice(0, 7), pct: x[1] * 100 })).filter(x => isFinite(x.pct));
    if (!meses.length) throw new Error('sin datos');
    const f = j.meta && j.meta[1] && j.meta[1].field;
    return { meses, desc: (f && f.description) || '' };
  } finally { clearTimeout(t); }
}

// Meses: «2026-09» -> número corrido (para restar y sumar meses) y al revés.
const aNum = (ym) => { const p = String(ym).split('-'); return +p[0] * 12 + +p[1] - 1; };
const aYm = (n) => Math.floor(n / 12) + '-' + ('0' + (n % 12 + 1)).slice(-2);
// Último mes con IPC publicado a una fecha AAAA-MM-DD: el INDEC publica cada mes hacia mediados del siguiente.
export const ultimoPublicado = (iso) => aYm(aNum(iso) - (+String(iso).slice(8, 10) >= 15 ? 1 : 2));

// Lista de meses para elegir, del más nuevo al más viejo: { mes, pct (null = falta, se escribe a mano), marcado }.
// Marca tantos meses como el plazo del contrato, hasta el último publicado a la fecha del ajuste (o a hoy, si el ajuste todavía no llegó).
export function mesesDelAjuste(meses, plazo, prox, hoy) {
  const n = Number(plazo) || 3, val = {}; meses.forEach(m => { val[m.mes] = m.pct; });
  const ultimo = aNum(meses[0].mes), alDia = Math.max(ultimo, aNum(ultimoPublicado(hoy)));
  const fin = prox && prox < hoy ? Math.min(alDia, aNum(ultimoPublicado(prox))) : alDia, lista = [];
  for (let i = alDia; i > Math.min(fin - n, alDia - 6); i--) { const mes = aYm(i); lista.push({ mes, pct: mes in val ? val[mes] : null, marcado: i <= fin && i > fin - n }); }
  return { lista, atraso: alDia - ultimo };
}

// Estado del próximo ajuste (para chips y avisos).
export function chipAjuste(DI, iso) {
  const n = DI.dias(iso); if (n === null) return null;
  if (n < 0) return { t: 'Ajuste atrasado ' + (-n) + (n === -1 ? ' día' : ' días'), k: 'er', n };
  if (n === 0) return { t: 'Ajuste hoy', k: 'er', n };
  if (n <= 30) return { t: 'Ajuste en ' + n + (n === 1 ? ' día' : ' días'), k: 'warn', n };
  return { t: 'Próximo ajuste el ' + DI.fecha(iso), k: 'ok', n };
}

// Panel «Ajustar alquiler» de una propiedad. Devuelve un <details>.
export function panelAjuste(p, o) {
  const { DI, ctx, nombreInquilino, telInquilino, alTerminar } = o, esc = DI.esc;
  const prox = DI.proxAjuste(p), det = document.createElement('details'); det.className = 'contrato';
  const hist = (p.alq_historial || []).slice().reverse();
  det.innerHTML = '<summary>Ajustar alquiler</summary>'
    + '<p class="meta">Alquiler actual: <b>' + dinero(p.alq_monto) + '</b>' + (p.alq_ajuste_meses ? ' · ajuste cada ' + p.alq_ajuste_meses + ' meses' : '') + (p.alq_indice ? ' (' + esc(p.alq_indice) + ')' : '') + (prox ? '<br>Ajuste programado: ' + DI.fecha(prox) : '') + '</p>'
    + '<button class="btn line sm a-ipc" type="button">Traer IPC</button><div class="a-lista"></div>'
    + '<div class="field"><label>Variación acumulada (%)</label><input class="a-pct" inputmode="decimal" autocomplete="off" placeholder="Ej.: 6,4"></div>'
    + '<div class="field"><label>Nuevo alquiler ($)</label><input class="a-nuevo" inputmode="numeric" autocomplete="off"></div>'
    + '<div class="field"><label>Rige desde</label><input class="a-fecha" type="date" value="' + esc(prox || '') + '"></div>'
    + '<button class="btn sm a-ok" type="button">Confirmar ajuste</button><p class="msg a-m" role="status"></p>'
    + (hist.length ? '<p class="meta" style="margin-top:8px"><b>Ajustes anteriores</b></p>' + hist.map(h => '<p class="meta">' + DI.fecha(h.fecha) + ' · ' + dinero(h.desde) + ' → ' + dinero(h.hasta) + ' (' + (h.pct >= 0 ? '+' : '') + String(Math.round(h.pct * 100) / 100).replace('.', ',') + '%)</p>').join('') : '');
  const q = c => det.querySelector('.' + c), msg = (t, k) => { q('a-m').className = 'msg a-m ' + (k || ''); q('a-m').textContent = t; };
  let usados = '';
  const recalcular = () => { const v = aPorc(q('a-pct').value); if (v !== null && p.alq_monto) q('a-nuevo').value = Math.round(p.alq_monto * (1 + v / 100)); };
  q('a-pct').addEventListener('input', () => { usados = ''; msg(''); recalcular(); });
  // Acumula los meses marcados. Si a alguno le falta el dato, no calcula nada: avisa cuál hay que completar.
  const desdeLista = () => {
    const marcados = [...det.querySelectorAll('.a-lista input[type=checkbox]:checked')], faltan = [], pcts = [];
    marcados.forEach(x => { const m = x.closest('.a-mes').querySelector('.a-mano'), v = m ? aPorc(m.value) : parseFloat(x.value); if (v === null) faltan.push(x.dataset.mes); else pcts.push(v); });
    usados = '';
    if (faltan.length || !marcados.length) {
      q('a-pct').value = ''; q('a-nuevo').value = '';
      return msg(faltan.length ? 'Falta el IPC de ' + faltan.reverse().join(', ') + '. Complete la lista para calcular el nuevo alquiler.' : 'Marque los meses que corresponden según el contrato.', 'er');
    }
    msg('');
    usados = marcados.map(x => x.dataset.mes).reverse().join(', ');
    q('a-pct').value = String(Math.round(acumular(pcts) * 100) / 100).replace('.', ','); recalcular();
  };
  q('a-ipc').onclick = async () => {
    const b = q('a-ipc'); b.disabled = true; b.textContent = 'Buscando…'; msg('');
    try {
      const r = await traerIPC(), d = new Date(), hoy = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      const { lista, atraso } = mesesDelAjuste(r.meses, p.alq_ajuste_meses, prox, hoy);
      if (atraso > 6) throw new Error('serie atrasada'); // la serie dejó de actualizarse: mejor a mano que con datos viejos
      q('a-lista').innerHTML = '<p class="meta" style="margin:8px 0">Serie: ' + esc((r.desc || IPC_SERIE).replace(/\.$/, '')) + '.<br>Último dato disponible: <b>' + mesTexto(r.meses[0].mes) + '</b>. '
        + (atraso ? 'Los meses que faltan se escriben a mano, con el dato del INDEC. ' : '')
        + 'Quedan marcados ' + (Number(p.alq_ajuste_meses) || 3) + ' meses' + (p.alq_ajuste_meses ? ', según el plazo del contrato' : '') + '. Revise que sean los que corresponden.</p>'
        + lista.map(m => { const t = mesTexto(m.mes);
          return '<div class="a-mes" style="display:flex;gap:10px;align-items:center;min-height:' + (m.pct === null ? 60 : 44) + 'px"><label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-mes="' + t + '" value="' + (m.pct === null ? '' : m.pct) + '"' + (m.marcado ? ' checked' : '') + '> ' + t + ':' + (m.pct === null ? '' : ' ' + String(Math.round(m.pct * 100) / 100).replace('.', ',') + ' %') + '</label>'
            + (m.pct === null ? '<span class="field" style="display:flex;gap:8px;align-items:center;margin:0"><input class="a-mano" inputmode="decimal" autocomplete="off" placeholder="Falta" aria-label="IPC de ' + t + ' en porcentaje" style="width:96px"> %</span>' : '') + '</div>'; }).join('');
      det.querySelectorAll('.a-lista input[type=checkbox]').forEach(x => x.addEventListener('change', desdeLista));
      det.querySelectorAll('.a-mano').forEach(x => x.addEventListener('input', desdeLista)); desdeLista();
    } catch (e) { q('a-lista').innerHTML = ''; msg('No se pudo traer el IPC al día. Cargue el porcentaje a mano.', 'er'); }
    b.disabled = false; b.textContent = 'Traer IPC';
  };
  q('a-ok').onclick = async () => {
    const pct = aPorc(q('a-pct').value), nuevo = aMonto(q('a-nuevo').value), fecha = q('a-fecha').value;
    if (pct === null) return msg('Escriba la variación acumulada en porcentaje (por ejemplo 6,4) o traiga el IPC.', 'er');
    if (!nuevo) return msg('Revise el nuevo alquiler.', 'er');
    if (!fecha) return msg('Elija desde qué fecha rige el nuevo valor.', 'er');
    const reg = { fecha, desde: p.alq_monto, hasta: nuevo, pct, nota: (p.alq_indice || '') + (usados ? ' · ' + usados : '') };
    try { await ctx.actualizarProp(p.id, { alq_monto: nuevo, alq_ultimo_ajuste: fecha, alq_historial: (p.alq_historial || []).concat([reg]) }); }
    catch (err) { return msg('No se pudo guardar (' + (err.code || err.message) + ').', 'er'); }
    alTerminar(reg);
  };
  return det;
}
