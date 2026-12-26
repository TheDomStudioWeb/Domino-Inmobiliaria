// DOMino Inmobiliaria · capa de datos. Las pantallas piden propiedades y leads sin saber de dónde vienen:
//  · modo demostración → el propio teléfono (localStorage, vía app.js)
//  · modo real         → Firestore, bajo negocios/{id}/…  (solo el equipo de esa inmobiliaria lo ve)
import { db, abrirSesion, salirConAviso, doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, collection, getDocs, addDoc, serverTimestamp, query, where } from './fb.js';

const MODO = 'domino_inmo_modo';
export const esDemo = () => { try { return sessionStorage.getItem(MODO) === 'demo'; } catch (e) { return false; } };
export function entrarDemo() { try { sessionStorage.setItem(MODO, 'demo'); } catch (e) {} location.href = 'dashboard.html'; }
export function salirDemo() { try { sessionStorage.removeItem(MODO); } catch (e) {} }

const iniciales = (t) => String(t || '').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'AG';
const hoy = () => Date.now();

// Los cambios pueden apuntar adentro de un mapa («cobros.abc»): así cada cobro o reclamo se guarda solo, sin reescribir los demás. null = quitar.
const conBorrados = (campos) => Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, v === null ? deleteField() : v]));
function aplicar(obj, campos) {
  Object.entries(campos).forEach(([k, v]) => {
    const r = k.split('.'), fin = r.pop(); let o = obj; r.forEach(x => { o = o[x] = o[x] || {}; });
    if (v === null) delete o[fin]; else o[fin] = v;
  });
}

// Devuelve el contexto de la pantalla o null si no puede entrar (ya redirigió).
export async function iniciar() {
  const ctx = await abrirContexto();
  if (ctx && window.DI.menu) window.DI.menu(ctx); // menú lateral de la PC: completa los enlaces según el nivel
  return ctx;
}
async function abrirContexto() {
  if (esDemo()) {
    const DI = window.DI;
    return {
      demo: true, nombre: 'Demostración', iniciales: 'AG', rol: 'semisenior', esSenior: false, esSuperadmin: false, vence: null, mail: 'demo', equipo: async () => [], config: {}, firma: '',
      actualizarProp: async (id, campos) => { const d = DI.load(); const p = d.props.find(x => x.id === id); if (p) aplicar(p, campos); if (!DI.save(d)) throw new Error('no hay lugar en este teléfono'); },
      prop: async (id) => DI.load().props.find(x => x.id === id) || null,
      borrarProp: async (id) => { const d = DI.load(); d.props = d.props.filter(x => x.id !== id); DI.save(d); },
      props: async () => DI.load().props, leads: async () => DI.load().leads,
      agregarProp: async (p) => { const d = DI.load(); d.props.unshift(Object.assign({ id: 'n' + hoy() }, p)); if (!DI.save(d)) { d.props[0].img = ''; if (!DI.save(d)) throw new Error('No se pudo guardar en este teléfono.'); } },
      fotos: async (id) => { const p = DI.load().props.find(x => x.id === id); return (p && p.extras) || []; },
      agregarFoto: async (id, img) => { const d = DI.load(); const p = d.props.find(x => x.id === id); if (!p) return; p.extras = (p.extras || []).concat([{ id: 'x' + hoy(), img }]); if (!DI.save(d)) throw new Error('No hay lugar en este teléfono.'); },
      borrarFoto: async (id, fid) => { const d = DI.load(); const p = d.props.find(x => x.id === id); if (p) p.extras = (p.extras || []).filter(x => x.id !== fid); DI.save(d); },
      actualizarLead: async (id, campos) => { const d = DI.load(); const x = d.leads.find(y => y.id === id); if (x) Object.assign(x, campos); DI.save(d); },
      fichas: async () => DI.load().fichas,
      agregarFicha: async (f) => { const d = DI.load(); const id = 'f' + hoy(); d.fichas.unshift(Object.assign({ id }, f)); DI.save(d); return { id }; },
      actualizarFicha: async (id, campos) => { const d = DI.load(); const f = d.fichas.find(x => x.id === id); if (f) Object.assign(f, campos); DI.save(d); },
      borrarFicha: async (id) => { const d = DI.load(); d.fichas = d.fichas.filter(x => x.id !== id); d.props.forEach(p => { if (p.propietario_id === id) delete p.propietario_id; if (p.inquilino_id === id) delete p.inquilino_id; }); DI.save(d); },
      agregarLead: async (l) => { const d = DI.load(); d.leads.unshift(Object.assign({ id: 'l' + hoy() }, l)); DI.save(d); },
      reiniciar: async () => DI.reset(),
      salir: async () => { salirDemo(); location.href = 'index.html'; }
    };
  }
  const s = await abrirSesion();
  if (!s) return null;
  const base = ['negocios', s.negocioId];
  const DI = window.DI;
  let config = {};
  try { const c = await getDoc(doc(db, ...base, 'config', 'general')); if (c.exists()) config = c.data(); } catch (e) {}
  const nombreCom = config.nombre_comercial || s.negocio.nombre || 'Inmobiliaria';
  // Firma de los mensajes de WhatsApp: nombre comercial y, si está cargado, el WhatsApp de la inmobiliaria.
  const firma = nombreCom + (config.telefono ? ' · WhatsApp ' + config.telefono.replace(/^549/, '') : '');
  const senior = s.perfil.rol_jerarquia === 'senior';
  const ms = (c) => (c && c.toMillis ? c.toMillis() : 0);
  // La Dirección lee todo; Corredor y Gestor, solo lo que captaron o se les asignó (dos consultas, sin índices compuestos).
  const leer = async (col) => {
    const ref = collection(db, ...base, col), mapa = new Map();
    const juntar = (r) => r.forEach(d => mapa.set(d.id, Object.assign({ id: d.id }, d.data())));
    if (senior) juntar(await getDocs(ref));
    else { juntar(await getDocs(query(ref, where('creado_por', '==', s.mail)))); juntar(await getDocs(query(ref, where('asignado', '==', s.mail)))); }
    return [...mapa.values()].sort((x, y) => ms(y.creado) - ms(x.creado));
  };
  const nuevo = (extra) => Object.assign({}, extra, { creado: serverTimestamp(), creado_por: s.mail, asignado: (senior && extra.asignado) || s.mail });
  return {
    demo: false, nombre: nombreCom, config, firma, iniciales: iniciales(s.perfil.nombre_display), rol: s.perfil.rol_jerarquia, mail: s.mail, esSenior: senior,
    esSuperadmin: s.esSuperadmin, vence: s.negocio.estado === 'prueba' ? s.negocio.vence : null, sesion: s,
    props: () => leer('props'), leads: () => leer('leads'),
    agregarProp: (p) => addDoc(collection(db, ...base, 'props'), nuevo(p)),
    actualizarProp: (id, campos) => updateDoc(doc(db, ...base, 'props', id), conBorrados(campos)),
    prop: async (id) => { const d = await getDoc(doc(db, ...base, 'props', id)); return d.exists() ? Object.assign({ id }, d.data()) : null; },
    // Borra la propiedad con todo lo suyo: fotos, plano y link público del plano. Las reglas solo se lo permiten a la Dirección.
    borrarProp: async (id) => {
      const fs = await getDocs(collection(db, ...base, 'props', id, 'fotos')), quitar = []; fs.forEach(d => quitar.push(deleteDoc(d.ref))); await Promise.all(quitar);
      const rp = doc(db, ...base, 'planos', id), pl = await getDoc(rp);
      if (pl.exists()) { if (pl.data().token) await deleteDoc(doc(db, 'planos_publicos', pl.data().token)); await deleteDoc(rp); }
      await deleteDoc(doc(db, ...base, 'props', id));
    },
    equipo: async () => { const r = await getDocs(query(collection(db, 'users'), where('negocio_id', '==', s.negocioId))), f = []; r.forEach(d => { const u = d.data(); if (u.activo !== false) f.push({ email: d.id, nombre: u.nombre_display || d.id, rol: u.rol_jerarquia }); }); return f; },
    agregarLead: (l) => addDoc(collection(db, ...base, 'leads'), nuevo(l)),
    // Fichas de propietarios e inquilinos (colección «personas»; el equipo de la inmobiliaria usa «personas» para otra cosa en pantalla, por eso acá se llaman fichas).
    fichas: () => leer('personas'),
    agregarFicha: async (f) => { const r = await addDoc(collection(db, ...base, 'personas'), nuevo(f)); return { id: r.id }; },
    actualizarFicha: (id, campos) => updateDoc(doc(db, ...base, 'personas', id), campos),
    borrarFicha: (id) => deleteDoc(doc(db, ...base, 'personas', id)),
    actualizarLead: (id, campos) => updateDoc(doc(db, ...base, 'leads', id), campos),
    fotos: async (id) => { const r = await getDocs(collection(db, ...base, 'props', id, 'fotos')), f = []; r.forEach(d => f.push({ id: d.id, img: d.data().img, t: ms(d.data().creado) })); return f.sort((a, b) => a.t - b.t); },
    agregarFoto: (id, img) => addDoc(collection(db, ...base, 'props', id, 'fotos'), { img, creado: serverTimestamp(), creado_por: s.mail }),
    borrarFoto: (id, fid) => deleteDoc(doc(db, ...base, 'props', id, 'fotos', fid)),
    guardarConfig: async (c) => { await setDoc(doc(db, ...base, 'config', 'general'), c, { merge: true }); config = Object.assign({}, config, c); },
    reiniciar: async () => {},
    salir: async () => { await salirConAviso(''); }
  };
}
