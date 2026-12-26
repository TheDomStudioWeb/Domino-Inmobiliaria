// DOMino Inmobiliaria · cuentas del alquiler: cobros, gastos, liquidaciones y documentos (recibo, liquidación, tasación).
// Todo se guarda dentro de la propiedad, en mapas «campo.id»: dos personas pueden cargar a la vez sin pisarse y no hacen falta reglas nuevas.
import { dinero } from './alquiler.js';

export const hoyIso = () => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
export const nuevoId = (l) => l + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const mesLargo = (ym) => { const p = String(ym).split('-'); return (MESES[+p[1] - 1] || '') + ' de ' + p[0]; };
export const sumarMes = (ym, n) => { const p = String(ym).split('-'), t = +p[0] * 12 + +p[1] - 1 + n; return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2); };
// Mapa guardado en la propiedad -> lista ordenada por fecha, cada elemento con su id.
export const lista = (p, campo) => Object.entries(p[campo] || {}).filter(x => x[1]).map(([id, v]) => Object.assign({}, v, { id })).sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')) || a.id.localeCompare(b.id));
const suma = (l) => l.reduce((a, x) => a + (Number(x.monto) || 0), 0);

export const CONCEPTOS = ['Alquiler', 'Expensas', 'Intereses por mora', 'Otro', 'Bonificación'];
export const MEDIOS = ['Transferencia', 'Efectivo', 'Mercado Pago', 'Cheque', 'Otro'];

// Mes desde el que se lleva la cuenta: el elegido o, si no hay, el mes actual (o el del inicio, si el contrato todavía no empezó).
export function cuentaDesde(p) {
  if (p.cobros_desde) return p.cobros_desde;
  const hoy = hoyIso().slice(0, 7), ini = String(p.contrato_inicio || '').slice(0, 7);
  return ini > hoy ? ini : hoy;
}
// Alquileres que se cobran: con inquilino y monto, salvo que la operación esté cerrada y el contrato ya no rija.
export function enCobro(DI, p) {
  if (p.operacion !== 'Alquiler' || !p.inquilino_id || !p.alq_monto) return false;
  return DI.base(p) !== 'Cerrada' || (p.contrato_vence || '') >= hoyIso();
}
// Alquiler que correspondía en un mes: parte del valor actual y retrocede por los ajustes posteriores a ese mes.
export function montoDe(p, ym) {
  let m = Number(p.alq_monto) || 0;
  (p.alq_historial || []).slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).forEach(h => { if (ym < String(h.fecha).slice(0, 7)) m = Number(h.desde) || m; });
  return m;
}
// Lo pagado de un mes: alquiler cobrado más bonificaciones.
export const pagadoDe = (p, ym) => suma(lista(p, 'cobros').filter(c => !c.anulado && c.periodo === ym && (c.concepto === 'Alquiler' || c.concepto === 'Bonificación')));
export function mesDe(p, ym) { const monto = montoDe(p, ym), pagado = pagadoDe(p, ym); return { ym, monto, pagado, saldo: Math.max(0, monto - pagado) }; }
// Todos los meses de la cuenta, hasta el actual (más «extra» meses, para cobrar por adelantado).
export function meses(p, extra) {
  const l = [], fin = sumarMes(hoyIso().slice(0, 7), extra || 0);
  for (let m = cuentaDesde(p); m <= fin && l.length < 240; m = sumarMes(m, 1)) l.push(mesDe(p, m));
  return l;
}
export function deuda(DI, p) {
  if (!enCobro(DI, p)) return { meses: [], total: 0, atrasada: false };
  const l = meses(p).filter(m => m.saldo > 0), hoy = hoyIso(), dia = Number(p.alq_dia) || 10;
  return { meses: l, total: l.reduce((a, m) => a + m.saldo, 0), atrasada: l.some(m => m.ym < hoy.slice(0, 7) || +hoy.slice(8) > dia) };
}

// Cobros y gastos que todavía no se rindieron al propietario. La comisión se calcula solo sobre el alquiler cobrado.
export function porLiquidar(p) {
  const cobros = lista(p, 'cobros').filter(c => !c.anulado && !c.liq && c.concepto !== 'Bonificación'), gastos = lista(p, 'gastos').filter(g => !g.liq);
  const pct = Number(p.alq_comision) || 0, cobrado = suma(cobros), gastado = suma(gastos);
  const comision = Math.round(suma(cobros.filter(c => c.concepto === 'Alquiler')) * pct / 100);
  return { cobros, gastos, cobrado, gastado, pct, comision, neto: cobrado - gastado - comision };
}
export const etqCobro = (c) => (c.concepto === 'Otro' && c.nota ? c.nota : c.concepto) + ' · ' + mesLargo(c.periodo);

// ── Documentos ─────────────────────────────────────────────────
const contacto = (ctx) => [ctx.config.direccion, ctx.config.telefono ? 'WhatsApp ' + String(ctx.config.telefono).replace(/^549/, '') : ''].filter(Boolean).join(' · ');
const nombreInmo = (ctx) => ctx.demo ? 'Inmobiliaria de ejemplo' : ctx.nombre;
const codigo = (id) => String(id).slice(1).toUpperCase();

export function recibo(ctx, DI, p, c) {
  const resta = c.concepto === 'Alquiler' ? mesDe(p, c.periodo).saldo : 0;
  const cierre = c.concepto !== 'Alquiler' ? '' : (resta > 0 ? 'Pago a cuenta. Saldo pendiente de ' + mesLargo(c.periodo) + ': ' + dinero(resta) + '.' : 'El alquiler de ' + mesLargo(c.periodo) + ' queda saldado.');
  return {
    texto: 'Hola' + (c.inquilino ? ' ' + c.inquilino : '') + ', te escribo desde ' + nombreInmo(ctx) + '. Recibimos tu pago de ' + dinero(c.monto) + ' por «' + p.titulo + '» (' + etqCobro(c) + '), el ' + DI.fecha(c.fecha) + '.' + (cierre ? ' ' + cierre : '') + ' ¡Gracias!' + (ctx.firma ? '\n— ' + ctx.firma : ''),
    pdf: {
      archivo: 'Recibo ' + p.titulo + ' ' + c.periodo, titulo: 'Recibo de pago', numero: codigo(c.id), inmobiliaria: nombreInmo(ctx), contacto: contacto(ctx),
      datos: [['Fecha', DI.fecha(c.fecha)], ['Recibimos de', c.inquilino || '—'], ['Propiedad', p.titulo], ['Concepto', etqCobro(c)], ['Medio de pago', c.medio || '—']].concat(c.nota && c.concepto !== 'Otro' ? [['Detalle', c.nota]] : []),
      total: ['Total recibido', dinero(c.monto)], notas: [cierre, 'Comprobante interno de la inmobiliaria. No es una factura ni un documento fiscal.'], firma: nombreInmo(ctx)
    }
  };
}
export function liquidacion(ctx, DI, p, l) {
  const cierre = l.neto >= 0 ? ['A transferir al propietario', dinero(l.neto)] : ['A reintegrar a la inmobiliaria', dinero(-l.neto)], pct = String(l.pct).replace('.', ',') + ' %';
  return {
    texto: 'Hola' + (l.propietario ? ' ' + l.propietario : '') + ', te escribo desde ' + nombreInmo(ctx) + '. Liquidación de «' + p.titulo + '» al ' + DI.fecha(l.fecha) + ':\n'
      + l.cobros.map(x => '• ' + x.t + ': ' + dinero(x.monto)).concat(l.gastos.map(x => '• ' + x.t + ': − ' + dinero(x.monto)), l.comision ? ['• Comisión (' + pct + ' del alquiler): − ' + dinero(l.comision)] : []).join('\n')
      + '\n' + cierre[0] + ': ' + cierre[1] + (ctx.firma ? '\n— ' + ctx.firma : ''),
    pdf: {
      archivo: 'Liquidación ' + p.titulo + ' ' + l.fecha, titulo: 'Liquidación al propietario', numero: codigo(l.id), inmobiliaria: nombreInmo(ctx), contacto: contacto(ctx),
      datos: [['Fecha', DI.fecha(l.fecha)], ['Propietario', l.propietario || '—'], ['Propiedad', p.titulo]],
      tablas: [{ titulo: 'Cobrado', filas: l.cobros.map(x => [DI.fecha(x.fecha), x.t, dinero(x.monto)]) }, { titulo: 'Descuentos', filas: l.gastos.map(x => [DI.fecha(x.fecha), x.t, '- ' + dinero(x.monto)]).concat(l.comision ? [['', 'Comisión (' + pct + ' del alquiler)', '- ' + dinero(l.comision)]] : []) }],
      total: cierre, notas: ['Comprobante interno de la inmobiliaria. No es una factura ni un documento fiscal.'], firma: nombreInmo(ctx)
    }
  };
}
export const plata = (n, mon) => (mon === 'U$S' ? 'U$S ' : '$ ') + Math.round(Number(n) || 0).toLocaleString('es-AR');
// Valor de referencia: promedio del precio por m² de los comparables, por los m² de la propiedad.
export function referencia(comparables, m2) {
  const v = comparables.filter(c => c.m2 > 0 && c.precio > 0).map(c => c.precio / c.m2); if (!v.length) return null;
  const pm = v.reduce((a, x) => a + x, 0) / v.length; return { pm, valor: m2 > 0 ? pm * m2 : null, n: v.length };
}
export function tasacion(ctx, DI, p, t) {
  const r = referencia(t.comparables || [], t.m2);
  return {
    texto: 'Hola' + (p.propietario ? ' ' + p.propietario : '') + ', te escribo desde ' + nombreInmo(ctx) + '. La tasación de «' + p.titulo + '» al ' + DI.fecha(t.fecha) + ' es de ' + plata(t.valor, t.moneda) + '.' + (ctx.firma ? '\n— ' + ctx.firma : ''),
    pdf: {
      archivo: 'Tasación ' + p.titulo + ' ' + t.fecha, titulo: 'Tasación de propiedad', numero: codigo(t.id), inmobiliaria: nombreInmo(ctx), contacto: contacto(ctx),
      datos: [['Fecha', DI.fecha(t.fecha)], ['Propiedad', p.titulo]].concat(p.propietario ? [['Propietario', p.propietario]] : [], t.m2 ? [['Superficie considerada', t.m2 + ' m²']] : [], p.sup_terreno ? [['Terreno', p.sup_terreno + ' m²']] : [], p.dormitorios ? [['Dormitorios', String(p.dormitorios)]] : [], p.banos ? [['Baños', String(p.banos)]] : []),
      tablas: [{ titulo: 'Propiedades comparables', filas: (t.comparables || []).map(c => [c.m2 ? c.m2 + ' m²' : '', c.detalle, plata(c.precio, t.moneda)]) }],
      total: ['Valor de tasación', plata(t.valor, t.moneda)],
      notas: [r ? 'Precio promedio por m² de los comparables: ' + plata(r.pm, t.moneda) + '.' : '', t.nota || '', 'El valor surge del criterio del profesional que firma y puede variar con el mercado.'],
      firma: [t.firmante, t.matricula ? 'Matrícula ' + t.matricula : ''].filter(Boolean).join(' · ') || 'Firma y matrícula'
    }
  };
}
