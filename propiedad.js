// DOMino Inmobiliaria · ficha de una propiedad: datos, cobros, liquidación, garantías y servicios, reclamos y tasación.
import { iniciar } from './datos.js';
import { dinero, aMonto, aPorc, panelAjuste } from './alquiler.js';
import { panelContrato } from './contrato.js';
import { panelFotos } from './fotos.js';
import { CONCEPTOS, MEDIOS, hoyIso, nuevoId, mesLargo, sumarMes, lista, cuentaDesde, enCobro, meses, mesDe, deuda, porLiquidar, etqCobro, recibo, liquidacion, tasacion, referencia, plata } from './cobranza.js';
import { entregarPDF } from './papel.js';

const DI = window.DI, esc = DI.esc, $ = (id) => document.getElementById(id), pid = new URLSearchParams(location.search).get('p');
let ctx, p, fichas = [], fx = {}, leads = [], aviso = null; // aviso: lo que se muestra arriba después de guardar { texto, doc, tel }

// ── Piezas comunes ─────────────────────────────────────────────
const campo = (et, html, clase) => '<div class="field' + (clase ? ' ' + clase : '') + '"><label>' + et + '</label>' + html + '</div>';
const inp = (n, v, extra) => '<input data-c="' + n + '" autocomplete="off" value="' + esc(v == null ? '' : v) + '" ' + (extra || '') + '>';
const num = (n, v, ej) => inp(n, v, 'inputmode="numeric"' + (ej ? ' placeholder="' + ej + '"' : ''));
const sel = (n, ops, v) => '<select data-c="' + n + '">' + ops.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
const vacio = (t) => '<p class="meta">' + t + '</p>';
const nombreInq = () => (fx[p.inquilino_id] || {}).nombre || '';
const telInq = () => (fx[p.inquilino_id] || {}).telefono || '';
const telPro = () => (fx[p.propietario_id] || {}).telefono || p.propietario_tel || '';
const wa = (texto, tel) => DI.wa(texto, ctx.demo ? undefined : (tel || ''));
const enteroOVacio = (t) => { const s = String(t).trim(); if (!s) return ''; return /^\d{1,7}$/.test(s) ? Number(s) : null; };

// Un bloque con título. «html» va adentro; devuelve el elemento.
function bloque(titulo, html, clase) {
  const b = document.createElement('section'); b.className = 'bloque' + (clase ? ' ' + clase : '');
  b.innerHTML = (titulo ? '<h4>' + titulo + '</h4>' : '') + html; $('cuerpo').appendChild(b); return b;
}
// Bloque con formulario: alGuardar recibe los valores y devuelve un texto de error o { campos, aviso }.
function formulario(titulo, html, boton, alGuardar, clase) {
  const b = bloque(titulo, '<form novalidate><div class="campos">' + html + '</div><button class="btn" type="submit">' + boton + '</button><p class="msg" role="status"></p></form>', clase);
  const f = b.querySelector('form'), m = f.querySelector('.msg'), go = f.querySelector('button[type=submit]');
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const v = {}; f.querySelectorAll('[data-c]').forEach(x => { v[x.dataset.c] = x.value.trim(); });
    const r = alGuardar(v);
    if (typeof r === 'string') { m.className = 'msg er'; m.textContent = r; return; }
    go.disabled = true; m.className = 'msg'; m.textContent = 'Guardando…';
    if (!await guardar(r.campos, r.aviso, m)) go.disabled = false;
  });
  return b;
}
async function guardar(campos, av, m) {
  try { await ctx.actualizarProp(p.id, campos); }
  catch (e) { const t = 'No se pudo guardar (' + (e.code || e.message) + ').'; if (m) { m.className = 'msg er'; m.textContent = t; } else alert(t); return false; }
  await cargar(typeof av === 'function' ? av : (av ? () => ({ texto: av }) : null)); return true;
}
// Botones de un documento: mensaje de WhatsApp ya escrito y PDF.
function botonesDoc(doc, tel) {
  const c = document.createElement('div'); c.className = 'fila-btn';
  const w = document.createElement('a'); w.className = 'btn ok sm'; w.target = '_blank'; w.rel = 'noopener'; w.textContent = 'WhatsApp'; w.href = wa(doc.texto, tel);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn line sm'; b.textContent = 'PDF';
  b.onclick = async () => { b.disabled = true; b.textContent = 'Armando…'; try { await entregarPDF(doc.pdf); } catch (e) { alert('No se pudo armar el PDF (' + (e.message || e) + ').'); } b.disabled = false; b.textContent = 'PDF'; };
  c.append(w, b); return c;
}
// Botón que pide un segundo toque antes de actuar.
function botonSeguro(texto, confirma, accion, clase) {
  const b = document.createElement('button'); b.type = 'button'; b.className = clase || 'btn line sm'; b.textContent = texto; let ok = false;
  b.onclick = async () => { if (!ok) { ok = true; b.textContent = confirma; setTimeout(() => { ok = false; b.textContent = texto; }, 5000); return; } b.disabled = true; await accion(); b.disabled = false; };
  return b;
}
function renglon(dest, izq, der, nota, clase) {
  const r = document.createElement('div'); r.className = 'renglon' + (clase ? ' ' + clase : '');
  r.innerHTML = '<b>' + izq + '</b><span class="n">' + (der || '') + '</span>' + (nota ? '<p class="meta">' + nota + '</p>' : ''); dest.appendChild(r); return r;
}

// ── Partes de la ficha ─────────────────────────────────────────
const PARTES = {
  datos: ['Datos', () => {
    const ops = ['Solo tasación', 'Venta exclusiva', 'Alquiler'];
    formulario('Datos de la propiedad',
      campo('Dirección', inp('titulo', p.titulo), 'todo')
      + campo('Tipo de operación', sel('operacion', p.operacion ? ops : [['', 'Elegir…']].concat(ops), p.operacion || ''), 'todo')
      + campo(p.operacion === 'Alquiler' ? 'Precio pedido' : 'Precio', num('precio', p.precio, 'Ej.: 120000')) + campo('Moneda', sel('moneda', [['U$S', 'Dólares'], ['$', 'Pesos']], p.moneda || (p.operacion === 'Alquiler' ? '$' : 'U$S')))
      + campo('m² cubiertos', num('sup_cubierta', p.sup_cubierta)) + campo('m² de terreno', num('sup_terreno', p.sup_terreno))
      + campo('Dormitorios', num('dormitorios', p.dormitorios)) + campo('Baños', num('banos', p.banos)) + campo('Cocheras', num('cocheras', p.cocheras))
      + campo('Descripción', '<textarea data-c="descripcion" placeholder="Ej.: living amplio, patio con parrilla, a dos cuadras de la plaza">' + esc(p.descripcion || '') + '</textarea>', 'todo'),
      'Guardar datos', (v) => {
        if (v.titulo.length < 3) return 'Escriba la dirección de la propiedad.';
        if (v.titulo.length > 190) return 'La dirección es demasiado larga.';
        const precio = v.precio ? aMonto(v.precio) : ''; if (v.precio && !precio) return 'Revise el precio: solo números.';
        const campos = { titulo: v.titulo, operacion: v.operacion, precio, moneda: v.moneda, descripcion: v.descripcion };
        for (const [k, t] of [['sup_cubierta', 'los m² cubiertos'], ['sup_terreno', 'los m² de terreno'], ['dormitorios', 'los dormitorios'], ['banos', 'los baños'], ['cocheras', 'las cocheras']]) { campos[k] = enteroOVacio(v[k]); if (campos[k] === null) return 'Revise ' + t + ': solo números, sin decimales.'; }
        if (v.operacion !== (p.operacion || '')) {
          if (p.operacion === 'Alquiler' && p.inquilino_id) return 'La propiedad tiene un contrato en curso. Primero use «Terminar contrato».';
          const b = DI.base(p); campos.estado = (b === 'Alquilada' ? 'En promoción' : b || 'Nueva') + (v.operacion ? ' · ' + v.operacion : '');
        }
        return { campos, aviso: 'Datos guardados.' };
      });
    const lado = bloque('Personas y contrato', (p.propietario ? persona('Propietario', p.propietario, telPro()) : vacio('Sin propietario cargado.')) + (p.operacion === 'Alquiler' ? (p.inquilino_id ? persona('Inquilino', nombreInq() || 'Ficha sin acceso', telInq()) : vacio('Sin inquilino.')) : ''));
    lado.appendChild(panelContrato({ DI, ctx, p, fichas, fx, alTerminar: () => cargar(() => ({ texto: 'Contrato guardado.' })) }));
    lado.appendChild(panelFotos({ DI, ctx, p }));
    const port = document.createElement('div'); port.style.marginTop = '12px';
    port.innerHTML = '<label class="btn line sm" style="cursor:pointer">Cambiar la foto de portada<input class="sr" type="file" accept="image/*"></label><p class="msg" role="status"></p>'; lado.appendChild(port);
    port.querySelector('input').onchange = async function () { const f = this.files[0], m = port.querySelector('.msg'); if (!f) return; m.textContent = 'Guardando…'; try { await guardar({ img: await DI.reducir(f) }, 'Foto de portada cambiada.', m); } catch (e) { m.className = 'msg er'; m.textContent = 'No se pudo leer la foto. Pruebe con otra.'; } };
    const cons = leads.filter(l => l.prop_id === p.id), c = bloque('Consultas por esta propiedad', cons.length ? '' : vacio('Todavía no hay consultas unidas a esta propiedad. Se eligen al registrar la consulta, en el panel.'), 'ancho');
    cons.forEach(l => {
      const r = renglon(c, esc(l.nombre), l.cerrado ? 'Cerrada' : 'Activa', esc(l.detalle || ''));
      if (l.telefono) { const a = document.createElement('a'); a.className = 'btn ok sm'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'WhatsApp'; a.href = wa('Hola ' + l.nombre + ', te escribo desde ' + ctx.nombre + ' por tu consulta sobre «' + p.titulo + '».' + (ctx.firma ? '\n— ' + ctx.firma : ''), l.telefono); const d = document.createElement('div'); d.className = 'fila-btn'; d.appendChild(a); r.appendChild(d); }
    });
    if (ctx.esSenior || ctx.demo) {
      const b = bloque('Eliminar la propiedad', vacio('Se borran sus fotos, el plano, los cobros y las liquidaciones. No se puede deshacer. Si la operación terminó, alcanza con pasarla a «Cerrada».'), 'ancho'), z = document.createElement('div'); z.style.marginTop = '12px';
      z.appendChild(botonSeguro('Eliminar propiedad', 'Tocar de nuevo para eliminar', async () => { try { await ctx.borrarProp(p.id); location.replace('dashboard.html'); } catch (e) { alert('No se pudo eliminar (' + (e.code || e.message) + ').'); } }, 'btn dan sm')); b.appendChild(z);
    }
  }],

  cobros: ['Cobros', () => {
    if (enCobro(DI, p)) {
      const adelanto = meses(p, 1), deben = adelanto.filter(m => m.saldo > 0), primero = deben[0] || { ym: sumarMes(adelanto[adelanto.length - 1].ym, 1) };
      if (!deben.length) adelanto.push(mesDe(p, primero.ym));
      const b = formulario('Registrar un cobro',
        campo('Mes', sel('periodo', adelanto.slice().reverse().map(m => [m.ym, mesLargo(m.ym) + (m.saldo > 0 ? ' · debe ' + dinero(m.saldo) : ' · saldado')]), primero.ym), 'todo')
        + campo('Concepto', sel('concepto', CONCEPTOS, 'Alquiler')) + campo('Importe ($)', num('monto', mesDe(p, primero.ym).saldo))
        + campo('Fecha', inp('fecha', hoyIso(), 'type="date"')) + campo('Medio de pago', sel('medio', MEDIOS, 'Transferencia'))
        + campo('Detalle (opcional)', inp('nota', '', 'placeholder="Ej.: transferencia del Banco Nación"'), 'todo'),
        'Registrar cobro', (v) => {
          const monto = Math.round(aMonto(v.monto) || 0); if (!monto) return 'Escriba el importe.';
          if (!v.fecha) return 'Elija la fecha.'; if (v.fecha > hoyIso()) return 'La fecha no puede ser posterior a hoy.';
          const s = mesDe(p, v.periodo).saldo, cuenta = v.concepto === 'Alquiler' || v.concepto === 'Bonificación';
          if (cuenta && monto > s) return s ? 'De ' + mesLargo(v.periodo) + ' se deben ' + dinero(s) + '. Si pagó de más, registre la diferencia en el mes siguiente.' : 'El alquiler de ' + mesLargo(v.periodo) + ' ya está saldado. Elija otro mes.';
          if (v.concepto === 'Otro' && !v.nota) return 'Escriba en «Detalle» qué se cobró.';
          const id = nuevoId('c'), c = { fecha: v.fecha, periodo: v.periodo, concepto: v.concepto, monto, medio: v.concepto === 'Bonificación' ? '' : v.medio, nota: v.nota, inquilino: nombreInq(), por: ctx.mail }, campos = { ['cobros.' + id]: c };
          if (!p.cobros_desde) campos.cobros_desde = cuentaDesde(p);
          return { campos, aviso: () => v.concepto === 'Bonificación' ? { texto: 'Bonificación guardada: ' + dinero(monto) + '.' } : { texto: 'Cobro guardado: ' + dinero(monto) + '. Envíe el recibo:', doc: recibo(ctx, DI, p, Object.assign({ id }, c)), tel: telInq() } };
        });
      const q = (n) => b.querySelector('[data-c=' + n + ']'), sugerir = () => { q('monto').value = q('concepto').value === 'Alquiler' ? (mesDe(p, q('periodo').value).saldo || '') : ''; };
      q('periodo').onchange = q('concepto').onchange = sugerir;

      const d = deuda(DI, p), e = bloque('Estado de cuenta', '<p class="meta">' + (d.total ? 'Debe <b>' + dinero(d.total) + '</b>.' : 'Está al día.') + '</p>');
      meses(p).reverse().slice(0, 12).forEach(m => renglon(e, mesLargo(m.ym), dinero(m.monto), m.saldo ? (m.pagado ? 'Pagó ' + dinero(m.pagado) + ' a cuenta. Debe ' + dinero(m.saldo) + '.' : 'Sin pagar.') : 'Saldado.'));
      ajustesAlquiler(e);
      if (p.alq_ajuste_meses) e.appendChild(panelAjuste(p, { DI, ctx, alTerminar: () => cargar(() => ({ texto: 'Ajuste guardado.' })) }));
    } else {
      const b = bloque('Registrar un cobro', vacio('Para llevar los cobros hace falta un contrato con inquilino y alquiler.'));
      b.appendChild(panelContrato({ DI, ctx, p, fichas, fx, alTerminar: () => cargar(() => ({ texto: 'Contrato guardado.' })) })); b.querySelector('details').open = true;
    }
    const h = lista(p, 'cobros').reverse(), b = bloque('Cobros registrados', h.length ? '' : vacio('Todavía no hay cobros.'), 'ancho');
    h.forEach(c => {
      const r = renglon(b, esc(etqCobro(c)), dinero(c.monto), DI.fecha(c.fecha) + (c.medio ? ' · ' + esc(c.medio) : '') + (c.nota && c.concepto !== 'Otro' ? ' · ' + esc(c.nota) : '') + (c.inquilino ? ' · ' + esc(c.inquilino) : '') + (c.anulado ? ' · ANULADO' : c.liq ? ' · Liquidado' : ''), c.anulado ? 'anulado' : '');
      if (c.anulado) return;
      const f = c.concepto === 'Bonificación' ? document.createElement('div') : botonesDoc(recibo(ctx, DI, p, c), c.inquilino === nombreInq() ? telInq() : ''); f.className = 'fila-btn';
      if (!c.liq) f.appendChild(botonSeguro('Anular', 'Tocar de nuevo para anular', () => guardar({ ['cobros.' + c.id + '.anulado']: true }, 'Cobro anulado.')));
      r.appendChild(f);
    });
  }, true],

  liquidacion: ['Liquidación', () => {
    const l = porLiquidar(p), b = bloque('Para rendir al propietario', l.cobros.length || l.gastos.length ? '' : vacio('No hay cobros ni gastos pendientes de rendir.'));
    if (l.cobros.length || l.gastos.length) {
      l.cobros.forEach(c => renglon(b, esc(etqCobro(c)), dinero(c.monto), 'Cobrado el ' + DI.fecha(c.fecha)));
      l.gastos.forEach(g => { const r = renglon(b, esc(g.detalle), '− ' + dinero(g.monto), 'Gasto del ' + DI.fecha(g.fecha)), f = document.createElement('div'); f.className = 'fila-btn'; f.appendChild(botonSeguro('Quitar', 'Tocar de nuevo para quitar', () => guardar({ ['gastos.' + g.id]: null }, 'Gasto quitado.'))); r.appendChild(f); });
      if (l.comision) renglon(b, 'Comisión', '− ' + dinero(l.comision), String(l.pct).replace('.', ',') + ' % del alquiler cobrado');
      renglon(b, l.neto >= 0 ? 'A transferir' : 'A reintegrar a la inmobiliaria', dinero(Math.abs(l.neto)), '', 'total');
      if (p.alq_comision === undefined || p.alq_comision === '') b.insertAdjacentHTML('beforeend', '<p class="msg er">Falta cargar la comisión, al costado o más abajo. Si no cobra comisión, escriba 0.</p>');
      else {
        const f = document.createElement('div'); f.className = 'fila-btn'; f.style.marginTop = '14px';
        f.appendChild(botonSeguro('Cerrar liquidación', 'Tocar de nuevo para cerrar', () => {
          const id = nuevoId('l'), reg = { fecha: hoyIso(), propietario: p.propietario || '', cobros: l.cobros.map(c => ({ id: c.id, fecha: c.fecha, t: etqCobro(c), monto: c.monto })), gastos: l.gastos.map(g => ({ id: g.id, fecha: g.fecha, t: g.detalle, monto: g.monto })), cobrado: l.cobrado, gastado: l.gastado, pct: l.pct, comision: l.comision, neto: l.neto, por: ctx.mail };
          const campos = { ['liquidaciones.' + id]: reg }; l.cobros.forEach(c => { campos['cobros.' + c.id + '.liq'] = id; }); l.gastos.forEach(g => { campos['gastos.' + g.id + '.liq'] = id; });
          return guardar(campos, () => ({ texto: 'Liquidación cerrada. Envíela al propietario:', doc: liquidacion(ctx, DI, p, Object.assign({ id }, reg)), tel: telPro() }));
        }, 'btn sm')); b.appendChild(f);
      }
    }
    formulario('Agregar un gasto a descontar', campo('Detalle', inp('detalle', '', 'placeholder="Ej.: plomero, impuesto inmobiliario"'), 'todo') + campo('Importe ($)', num('monto', '')) + campo('Fecha', inp('fecha', hoyIso(), 'type="date"')), 'Agregar gasto', (v) => {
      const monto = Math.round(aMonto(v.monto) || 0); if (v.detalle.length < 2) return 'Escriba el detalle del gasto.'; if (!monto) return 'Escriba el importe.'; if (!v.fecha) return 'Elija la fecha.';
      return { campos: { ['gastos.' + nuevoId('g')]: { fecha: v.fecha, detalle: v.detalle, monto, por: ctx.mail } }, aviso: 'Gasto agregado.' };
    });
    formulario('Comisión de la inmobiliaria', campo('Porcentaje sobre el alquiler (%)', inp('com', p.alq_comision == null ? '' : String(p.alq_comision).replace('.', ','), 'inputmode="decimal" placeholder="Ej.: 8"'), 'todo'), 'Guardar comisión', (v) => { const c = aPorc(v.com); return c === null || c < 0 || c > 100 ? 'Escriba un porcentaje entre 0 y 100.' : { campos: { alq_comision: c }, aviso: 'Comisión guardada.' }; });
    const h = lista(p, 'liquidaciones').reverse(), z = bloque('Liquidaciones cerradas', h.length ? '' : vacio('Todavía no hay liquidaciones.'));
    h.forEach((x, i) => {
      const r = renglon(z, DI.fecha(x.fecha), dinero(x.neto), 'Cobrado ' + dinero(x.cobrado) + ' · gastos ' + dinero(x.gastado) + ' · comisión ' + dinero(x.comision)), f = botonesDoc(liquidacion(ctx, DI, p, x), telPro());
      // Solo se reabre la última: las anteriores ya se rindieron.
      if (i === 0) f.appendChild(botonSeguro('Reabrir', 'Tocar de nuevo para reabrir', () => { const campos = { ['liquidaciones.' + x.id]: null }; x.cobros.forEach(c => { campos['cobros.' + c.id + '.liq'] = null; }); x.gastos.forEach(g => { campos['gastos.' + g.id + '.liq'] = null; }); return guardar(campos, 'Liquidación reabierta: los cobros y gastos vuelven a quedar pendientes.'); }));
      r.appendChild(f);
    });
  }, true],

  garantias: ['Garantías y servicios', () => {
    const g = lista(p, 'garantias'), b = bloque('Garantías', g.length ? '' : vacio('Todavía no hay garantías cargadas.'));
    g.forEach(x => {
      const n = DI.dias(x.vence), r = renglon(b, esc(x.tipo), n === null ? '' : '<span class="chip ' + (n < 0 ? 'er">Venció' : n <= 60 ? 'warn">Vence pronto' : 'ok">Vigente') + '</span>', esc(x.detalle) + (x.vence ? ' · vence el ' + DI.fecha(x.vence) : '')), f = document.createElement('div'); f.className = 'fila-btn';
      if (x.telefono) { const a = document.createElement('a'); a.className = 'btn ok sm'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'WhatsApp'; a.href = wa('Hola, te escribo desde ' + ctx.nombre + ' por el alquiler de «' + p.titulo + '».' + (ctx.firma ? '\n— ' + ctx.firma : ''), x.telefono); f.appendChild(a); }
      f.appendChild(botonSeguro('Quitar', 'Tocar de nuevo para quitar', () => guardar({ ['garantias.' + x.id]: null }, 'Garantía quitada.'))); r.appendChild(f);
    });
    const s = lista(p, 'servicios'), c = bloque('Servicios e impuestos', s.length ? '' : vacio('Todavía no hay servicios cargados.'));
    s.forEach(x => {
      const r = renglon(c, esc(x.nombre), x.estado ? '<span class="chip ' + (x.estado === 'Al día' ? 'ok' : 'er') + '">' + esc(x.estado) + '</span>' : '', 'Lo paga: ' + esc(x.paga) + (x.cuenta ? ' · cuenta ' + esc(x.cuenta) : '') + (x.control ? ' · controlado el ' + DI.fecha(x.control) : ' · sin controlar')), f = document.createElement('div'); f.className = 'fila-btn';
      ['Al día', 'Con deuda'].forEach(e => { const k = document.createElement('button'); k.type = 'button'; k.className = 'btn line sm'; k.textContent = e; k.onclick = () => { k.disabled = true; guardar({ ['servicios.' + x.id + '.estado']: e, ['servicios.' + x.id + '.control']: hoyIso() }, esc(x.nombre) + ': ' + e.toLowerCase() + '.'); }; f.appendChild(k); });
      f.appendChild(botonSeguro('Quitar', 'Tocar de nuevo para quitar', () => guardar({ ['servicios.' + x.id]: null }, 'Servicio quitado.'))); r.appendChild(f);
    });
    formulario('Agregar garantía', campo('Tipo', sel('tipo', ['Garante', 'Garantía propietaria', 'Seguro de caución', 'Depósito', 'Otra'], 'Garante'), 'todo') + campo('Detalle', inp('detalle', '', 'placeholder="Nombre del garante, compañía o importe"'), 'todo') + campo('WhatsApp (opcional)', inp('tel', '', 'type="tel" inputmode="tel" placeholder="2615551234"')) + campo('Vence (opcional)', inp('vence', '', 'type="date"')), 'Agregar garantía', (v) => {
      if (v.detalle.length < 2) return 'Escriba el detalle de la garantía.'; if (v.tel && !DI.tel(v.tel)) return 'Revise el WhatsApp: código de área y número, sin 0 ni 15.';
      return { campos: { ['garantias.' + nuevoId('g')]: { tipo: v.tipo, detalle: v.detalle, telefono: v.tel ? DI.tel(v.tel) : '', vence: v.vence, fecha: hoyIso() } }, aviso: 'Garantía agregada.' };
    });
    formulario('Agregar servicio o impuesto', campo('Nombre', inp('nombre', '', 'placeholder="Ej.: luz, gas, agua, municipal"'), 'todo') + campo('N.º de cuenta (opcional)', inp('cuenta', '')) + campo('Lo paga', sel('paga', ['Inquilino', 'Propietario', 'Inmobiliaria'], 'Inquilino')), 'Agregar servicio', (v) => v.nombre.length < 2 ? 'Escriba el nombre del servicio.' : { campos: { ['servicios.' + nuevoId('s')]: { nombre: v.nombre, cuenta: v.cuenta, paga: v.paga, fecha: hoyIso() } }, aviso: 'Servicio agregado.' });
  }, true],

  reclamos: ['Reclamos', () => {
    formulario('Registrar un reclamo', campo('Qué pasó', inp('titulo', '', 'placeholder="Ej.: pierde la canilla de la cocina"'), 'todo') + campo('Fecha', inp('fecha', hoyIso(), 'type="date"')) + campo('Nota (opcional)', inp('nota', '')), 'Registrar reclamo', (v) => v.titulo.length < 3 ? 'Escriba qué pasó.' : !v.fecha ? 'Elija la fecha.' : { campos: { ['reclamos.' + nuevoId('r')]: { titulo: v.titulo, fecha: v.fecha, nota: v.nota, estado: 'Abierto', por: ctx.mail } }, aviso: 'Reclamo registrado.' });
    const todos = lista(p, 'reclamos').reverse(), b = bloque('Reclamos', todos.length ? '' : vacio('Todavía no hay reclamos.'));
    todos.sort((x, y) => (x.estado === 'Resuelto') - (y.estado === 'Resuelto')).forEach(x => {
      const r = renglon(b, esc(x.titulo), '<span class="chip ' + (x.estado === 'Resuelto' ? 'ok' : x.estado === 'Abierto' ? 'er' : 'warn') + '">' + esc(x.estado) + '</span>', 'Desde el ' + DI.fecha(x.fecha) + (x.resuelto ? ' · resuelto el ' + DI.fecha(x.resuelto) : '') + (x.nota ? ' · ' + esc(x.nota) : ''));
      if (x.estado === 'Resuelto') return;
      const f = document.createElement('div'); f.className = 'fila-btn';
      if (x.estado === 'Abierto') { const k = document.createElement('button'); k.type = 'button'; k.className = 'btn line sm'; k.textContent = 'En curso'; k.onclick = () => { k.disabled = true; guardar({ ['reclamos.' + x.id + '.estado']: 'En curso' }, 'Reclamo en curso.'); }; f.appendChild(k); }
      const a = document.createElement('a'); a.className = 'btn ok sm'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Avisar al propietario'; a.href = wa('Hola' + (p.propietario ? ' ' + p.propietario : '') + ', te escribo desde ' + ctx.nombre + '. En «' + p.titulo + '» el inquilino avisó: ' + x.titulo + '. ¿Cómo querés que lo resolvamos?' + (ctx.firma ? '\n— ' + ctx.firma : ''), telPro()); f.appendChild(a);
      const res = document.createElement('details'); res.className = 'contrato'; res.style.gridColumn = '1/-1';
      res.innerHTML = '<summary>Marcar como resuelto</summary>' + campo('Costo a descontar al propietario ($, opcional)', num('costo', '', 'Vacío si no hubo')) + '<button class="btn sm" type="button">Resuelto</button><p class="msg" role="status"></p>';
      res.querySelector('button').onclick = async function () {
        const t = res.querySelector('input').value.trim(), costo = t ? Math.round(aMonto(t) || 0) : 0, m = res.querySelector('.msg'); if (t && !costo) { m.className = 'msg er'; m.textContent = 'Revise el costo: solo números.'; return; }
        const campos = { ['reclamos.' + x.id + '.estado']: 'Resuelto', ['reclamos.' + x.id + '.resuelto']: hoyIso() }; if (costo) campos['gastos.' + nuevoId('g')] = { fecha: hoyIso(), detalle: 'Arreglo: ' + x.titulo, monto: costo, por: ctx.mail };
        this.disabled = true; if (!await guardar(campos, 'Reclamo resuelto.' + (costo ? ' El costo quedó para descontar en la próxima liquidación.' : ''), m)) this.disabled = false;
      };
      r.append(f, res);
    });
  }, true],

  tasacion: ['Tasación', () => {
    const comp = [0, 1, 2, 3].map(i => campo('Comparable ' + (i + 1), inp('d' + i, '', 'placeholder="Ej.: casa en la misma cuadra"'), 'todo') + campo('m²', num('cm' + i, '')) + campo('Precio', num('v' + i, ''))).join('');
    const b = formulario('Nueva tasación',
      campo('m² a considerar', num('m2', p.sup_cubierta || p.sup_terreno || '')) + campo('Moneda', sel('moneda', [['U$S', 'Dólares'], ['$', 'Pesos']], 'U$S')) + comp
      + '<p class="meta todo" id="refe" style="margin-bottom:16px">Con los m² y el precio de los comparables, acá aparece un valor de referencia.</p>'
      + campo('Valor de tasación', num('valor', '', 'Lo define el corredor'), 'todo') + campo('Observaciones (opcional)', '<textarea data-c="nota" placeholder="Estado, ubicación, mejoras…"></textarea>', 'todo')
      + campo('Firma', inp('firmante', ctx.config.corredor || '', 'placeholder="Corredor matriculado"')) + campo('Matrícula', inp('matricula', ctx.config.matricula || '')), 'Guardar tasación', (v) => {
        const comparables = [], valor = Math.round(aMonto(v.valor) || 0); if (!valor) return 'Escriba el valor de tasación.';
        const m2 = enteroOVacio(v.m2); if (m2 === null) return 'Revise los m²: solo números, sin decimales.';
        for (let i = 0; i < 4; i++) { if (!v['d' + i] && !v['cm' + i] && !v['v' + i]) continue; const m = enteroOVacio(v['cm' + i]), pr = aMonto(v['v' + i]); if (!m || !pr) return 'Complete los m² y el precio del comparable ' + (i + 1) + ', o déjelo vacío.'; comparables.push({ detalle: v['d' + i] || 'Comparable ' + (i + 1), m2: m, precio: Math.round(pr) }); }
        const id = nuevoId('t'), t = { fecha: hoyIso(), m2, moneda: v.moneda, valor, comparables, nota: v.nota, firmante: v.firmante, matricula: v.matricula, por: ctx.mail };
        return { campos: { ['tasaciones.' + id]: t }, aviso: () => ({ texto: 'Tasación guardada: ' + plata(valor, v.moneda) + '.', doc: tasacion(ctx, DI, p, Object.assign({ id }, t)), tel: telPro() }) };
      });
    const q = (n) => b.querySelector('[data-c=' + n + ']').value;
    b.addEventListener('input', () => { const r = referencia([0, 1, 2, 3].map(i => ({ m2: enteroOVacio(q('cm' + i)) || 0, precio: aMonto(q('v' + i)) || 0 })), enteroOVacio(q('m2')) || 0), mon = q('moneda'); $('refe').innerHTML = r ? 'Promedio de ' + r.n + (r.n === 1 ? ' comparable: ' : ' comparables: ') + plata(r.pm, mon) + ' por m².' + (r.valor ? ' Valor de referencia: <b>' + plata(r.valor, mon) + '</b>.' : '') : 'Con los m² y el precio de los comparables, acá aparece un valor de referencia.'; });
    const h = lista(p, 'tasaciones').reverse(), z = bloque('Tasaciones guardadas', h.length ? '' : vacio('Todavía no hay tasaciones.'));
    h.forEach(t => { const r = renglon(z, plata(t.valor, t.moneda), DI.fecha(t.fecha), (t.comparables || []).length + ' comparables' + (t.firmante ? ' · ' + esc(t.firmante) : '')), f = botonesDoc(tasacion(ctx, DI, p, t), telPro()); f.appendChild(botonSeguro('Quitar', 'Tocar de nuevo para quitar', () => guardar({ ['tasaciones.' + t.id]: null }, 'Tasación quitada.'))); r.appendChild(f); });
  }]
};
function persona(rol, nombre, tel) { return '<p class="meta" style="margin-bottom:8px">' + rol + ': <b>' + esc(nombre) + '</b>' + (tel ? ' · <a href="tel:+' + esc(tel) + '">' + esc(String(tel).replace(/^549/, '')) + '</a>' : '') + '</p>'; }

// Día de pago y mes desde el que se lleva la cuenta.
function ajustesAlquiler(dest) {
  const hoy = hoyIso().slice(0, 7), ops = []; for (let i = 0; i < 24; i++) ops.push(sumarMes(hoy, -i)); const desde = cuentaDesde(p); if (ops.indexOf(desde) < 0) ops.push(desde);
  const d = document.createElement('details'); d.className = 'contrato'; d.style.marginTop = '10px';
  d.innerHTML = '<summary>Día de pago e inicio de la cuenta</summary>' + campo('Paga hasta el día', num('dia', p.alq_dia || 10)) + campo('Llevar la cuenta desde', sel('desde', ops.map(m => [m, mesLargo(m)]), desde)) + '<button class="btn sm" type="button">Guardar</button><p class="msg" role="status"></p>';
  d.querySelector('button').onclick = () => { const m = d.querySelector('.msg'), n = enteroOVacio(d.querySelector('[data-c=dia]').value); if (!n || n > 28) { m.className = 'msg er'; m.textContent = 'Escriba un día entre 1 y 28.'; return; } guardar({ alq_dia: n, cobros_desde: d.querySelector('[data-c=desde]').value }, 'Guardado.', m); };
  dest.appendChild(d);
}

// ── Pantalla ───────────────────────────────────────────────────
const visibles = () => Object.keys(PARTES).filter(k => !PARTES[k][2] || p.operacion === 'Alquiler');
function pintar() {
  const partes = visibles(), parte = partes.indexOf(location.hash.slice(1)) >= 0 ? location.hash.slice(1) : 'datos';
  const medidas = [p.sup_cubierta && p.sup_cubierta + ' m² cubiertos', p.sup_terreno && p.sup_terreno + ' m² de terreno', p.dormitorios && p.dormitorios + (p.dormitorios === 1 ? ' dormitorio' : ' dormitorios')].filter(Boolean).join(' · ');
  $('cab').hidden = $('tabs').hidden = false;
  $('cab').innerHTML = '<div class="img" role="img" aria-label="Foto de la propiedad"></div><div><h3>' + esc(p.titulo) + '</h3><span class="chip">' + esc(p.estado) + '</span>' + (p.operacion === 'Alquiler' && p.alq_monto ? '<p class="meta">Alquiler: ' + dinero(p.alq_monto) + '</p>' : p.precio ? '<p class="meta">' + plata(p.precio, p.moneda) + '</p>' : '') + (medidas ? '<p class="meta">' + medidas + '</p>' : '') + '</div>';
  if (p.img) $('cab').firstChild.style.backgroundImage = 'url("' + p.img.replace(/"/g, '%22') + '")';
  $('tabs').innerHTML = partes.map(k => '<button type="button" data-k="' + k + '" aria-pressed="' + (k === parte) + '">' + PARTES[k][0] + '</button>').join('');
  // Cambiar de parte no suma pasos al «atrás» del teléfono: siempre vuelve al panel.
  $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.k); aviso = null; pintar(); });
  $('cuerpo').innerHTML = '';
  if (aviso) { const b = bloque('', '<p class="msg ok" role="status" style="margin:0 0 10px">' + aviso.texto + '</p>', 'ancho'); if (aviso.doc) b.appendChild(botonesDoc(aviso.doc, aviso.tel)); }
  PARTES[parte][1]();
}
// Vuelve a leer la propiedad y redibuja. «crear» arma el aviso con los datos ya actualizados.
async function cargar(crear) {
  try {
    [p, fichas, leads] = await Promise.all([ctx.prop(pid), ctx.fichas(), ctx.leads()]);
    if (!p) throw new Error('la propiedad no existe');
  } catch (e) { $('aviso').hidden = false; $('aviso').innerHTML = 'No se pudo abrir la propiedad (' + esc(e.code || e.message) + '). <a href="dashboard.html" style="text-decoration:underline">Volver al panel</a>'; $('cuerpo').innerHTML = ''; return; }
  $('aviso').hidden = true; fx = {}; fichas.forEach(x => { fx[x.id] = x; });
  aviso = crear ? crear() : null; pintar(); if (aviso) scrollTo({ top: 0 });
}
(async () => { if (!pid) { location.replace('dashboard.html'); return; } ctx = await iniciar(); if (ctx) await cargar(); })();
