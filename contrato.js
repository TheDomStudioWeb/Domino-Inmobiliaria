// DOMino Inmobiliaria · panel «Contrato e inquilino» de una propiedad (o solo «Propietario» si no es un alquiler).
// Al renovar o terminar un contrato, el anterior queda guardado en el historial.
import { dinero, aMonto } from './alquiler.js';
import { hoyIso, nuevoId, deuda, lista, cuentaDesde } from './cobranza.js';

// «debe»: solo si el inquilino se va; en una renovación la cuenta sigue corriendo.
const archivo = (DI, p, fx, debe) => ({ fecha: p.contrato_inicio || '', vence: p.contrato_vence || '', monto: p.alq_monto || 0, indice: p.alq_indice || '', cada: p.alq_ajuste_meses || 0, inquilino: (fx[p.inquilino_id] || {}).nombre || '', deuda: debe ? deuda(DI, p).total : 0, cerrado: hoyIso() });

export function panelContrato({ DI, ctx, p, fichas, fx, alTerminar }) {
  const esc = DI.esc, alq = p.operacion === 'Alquiler'; // el contrato, el inquilino y el alquiler solo valen para operaciones de alquiler
  const inqs = fichas.filter(x => x.tipo === 'inquilino'), pros = fichas.filter(x => x.tipo === 'propietario'), previos = lista(p, 'contratos').reverse();
  const op = (l, sel) => l.map(x => '<option value="' + esc(x.id) + '"' + (x.id === sel ? ' selected' : '') + '>' + esc(x.nombre) + '</option>').join('');
  const det = document.createElement('details'); det.className = 'contrato';
  det.innerHTML = '<summary>' + (alq ? 'Contrato e inquilino' : 'Propietario') + '</summary>'
    + (alq ? '<div class="field"><label>Inquilino</label><select class="c-inq"><option value="">Sin inquilino</option>' + op(inqs, p.inquilino_id) + '</select></div>' : '')
    + '<div class="field"><label>Propietario</label><select class="c-pro"><option value="">Sin ficha</option>' + op(pros, p.propietario_id) + '</select></div>'
    + (!alq ? '' : '<div class="field"><label>Inicio del contrato</label><input class="c-ini" type="date" value="' + esc(p.contrato_inicio || '') + '"></div>'
    + '<div class="field"><label>Vence el</label><input class="c-ven" type="date" value="' + esc(p.contrato_vence || '') + '"></div>'
    + '<div class="field"><label>Alquiler actual ($)</label><input class="c-monto" inputmode="numeric" autocomplete="off" placeholder="Ej.: 420000" value="' + esc(p.alq_monto || '') + '"></div>'
    + '<div class="field"><label>Ajuste cada</label><select class="c-per">' + [[0, 'Sin ajuste'], [3, '3 meses'], [4, '4 meses'], [6, '6 meses'], [12, '12 meses']].map(x => '<option value="' + x[0] + '"' + (Number(p.alq_ajuste_meses || 0) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>'
    + '<div class="field"><label>Índice acordado</label><select class="c-idx">' + ['IPC', 'Porcentaje fijo', 'Otro'].map(x => '<option' + ((p.alq_indice || 'IPC') === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>')
    + (fichas.length ? '' : '<p class="meta">Primero cargue al inquilino y al propietario en <a href="personas.html" style="color:var(--gold)">Personas</a>.</p>')
    + (alq && p.contrato_vence ? '<p class="meta">Para renovar, cambie las fechas y el alquiler, y guarde: el contrato anterior queda en el historial.</p>' : '')
    + '<div class="fila-btn"><button class="btn sm c-go" type="button">' + (alq ? 'Guardar contrato' : 'Guardar') + '</button>' + (alq && p.inquilino_id ? '<button class="btn line sm c-fin" type="button">Terminar contrato</button>' : '') + '</div><p class="msg c-m" role="status"></p>'
    + (previos.length ? '<p class="meta"><b>Contratos anteriores</b></p>' + previos.map(c => '<p class="meta">' + esc(c.inquilino || 'Sin inquilino') + ' · ' + (DI.fecha(c.fecha) || '—') + ' al ' + (DI.fecha(c.vence) || '—') + (c.monto ? ' · último alquiler ' + dinero(c.monto) : '') + (c.deuda ? ' · quedó debiendo ' + dinero(c.deuda) : '') + '</p>').join('') : '');
  const val = (s) => { const e = det.querySelector(s); return e ? e.value : ''; }, m = det.querySelector('.c-m'), go = det.querySelector('.c-go'), fin = det.querySelector('.c-fin');
  const error = (t) => { m.className = 'msg er c-m'; m.textContent = t; };
  const guardar = async (campos) => { go.disabled = true; try { await ctx.actualizarProp(p.id, campos); alTerminar(); } catch (err) { go.disabled = false; error('No se pudo guardar (' + (err.code || err.message) + ').'); } };
  go.onclick = () => {
    const ini = val('.c-ini'), ven = val('.c-ven'), pid = val('.c-pro'), iid = val('.c-inq'), mt = val('.c-monto').trim(), monto = aMonto(mt);
    if (alq && !iid && (ini || ven || mt)) return error(p.inquilino_id ? 'Si el inquilino se fue, use «Terminar contrato».' : 'Para cargar un contrato primero elija al inquilino. Si todavía no está, cárguelo en Personas.');
    if (ini && ven && ven < ini) return error('El vencimiento no puede ser anterior al inicio.');
    if (mt && !monto) return error('Revise el alquiler: solo números.');
    const campos = alq ? { inquilino_id: iid, propietario_id: pid, contrato_inicio: ini, contrato_vence: ven, alq_monto: monto || '', alq_ajuste_meses: Number(val('.c-per')) || 0, alq_indice: val('.c-idx') || 'IPC' } : { propietario_id: pid };
    if (pid && fx[pid]) { campos.propietario = fx[pid].nombre; campos.propietario_tel = fx[pid].telefono || ''; }
    if (alq && iid) {
      const hoy = hoyIso(), otro = !!p.inquilino_id && iid !== p.inquilino_id;
      // Contrato nuevo: empieza cerca del vencimiento del anterior (o después), o es otro inquilino con otra fecha de inicio. Lo demás es una corrección.
      const nuevo = p.contrato_inicio && ini > p.contrato_inicio && (otro || (p.contrato_vence && ini >= DI.sumarMeses(p.contrato_vence, -3)));
      if (nuevo) {
        campos['contratos.' + nuevoId('k')] = archivo(DI, p, fx, otro); campos.alq_ultimo_ajuste = '';
        if (p.alq_monto && monto && monto !== p.alq_monto) campos.alq_historial = (p.alq_historial || []).concat([{ fecha: ini, desde: p.alq_monto, hasta: monto, pct: (monto / p.alq_monto - 1) * 100, nota: 'Contrato nuevo' }]);
        if (otro) campos.cobros_desde = ini.slice(0, 7);
      }
      if (!p.cobros_desde && !campos.cobros_desde) campos.cobros_desde = cuentaDesde(Object.assign({}, p, { contrato_inicio: ini }));
      if (monto && ini && ini <= hoy && ven >= hoy && ['Contrato en revisión', 'Cerrada'].indexOf(DI.base(p)) < 0) campos.estado = 'Alquilada';
    }
    guardar(campos);
  };
  if (fin) { let seguro = false; fin.onclick = () => {
    if (!seguro) { seguro = true; fin.textContent = 'Tocar de nuevo para terminar'; const d = deuda(DI, p).total; m.className = 'msg c-m'; m.textContent = 'El contrato pasa al historial y la propiedad queda «En promoción».' + (d ? ' El inquilino todavía debe ' + dinero(d) + '.' : ''); return; }
    guardar({ ['contratos.' + nuevoId('k')]: archivo(DI, p, fx, true), inquilino_id: '', contrato_inicio: '', contrato_vence: '', alq_monto: '', alq_ultimo_ajuste: '', cobros_desde: '', estado: 'En promoción · Alquiler' });
  }; }
  return det;
}
