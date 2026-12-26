// DOMino Inmobiliaria · documentos en PDF (A4, fondo claro): recibo, liquidación y tasación. Se arman en el dispositivo.
let lib;
const cargar = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'libs/pdf-lib.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('no se pudo cargar el armado de PDF; revise la conexión')); }; document.head.appendChild(s); }));

export async function armarPDF(d) {
  await cargar();
  const { PDFDocument, StandardFonts, rgb } = PDFLib, doc = await PDFDocument.create();
  const [n, b, t] = await Promise.all([StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.TimesRomanBold].map(f => doc.embedFont(f)));
  const tinta = rgb(.04, .04, .04), gris = rgb(.36, .34, .3), oro = rgb(.48, .37, .05), linea = rgb(.83, .69, .22), M = 56, W = 595.28, H = 841.89;
  const letras = new Set(n.getCharacterSet());
  const limpio = (x) => [...String(x == null ? '' : x).replace(/\s+/g, ' ')].filter(c => letras.has(c.codePointAt(0))).join('').trim(); // los emojis no entran en la letra del PDF
  let pg, y;
  const pie = () => pg.drawText(limpio('Desarrollado por The DOM Studio Web · WhatsApp 261-3431216 · thedomstudioweb@gmail.com'), { x: M, y: 34, size: 7.5, font: n, color: gris });
  const hoja = () => { pg = doc.addPage([W, H]); y = H - M; pie(); };
  const lugar = (h) => { if (y - h < 64) hoja(); };
  // Corta el texto en renglones (y las palabras larguísimas, si hiciera falta).
  const renglones = (txt, f, s, ancho) => {
    const r = []; let a = '';
    limpio(txt).split(' ').forEach(w => {
      while (f.widthOfTextAtSize(w, s) > ancho) { let k = w.length; while (f.widthOfTextAtSize(w.slice(0, k), s) > ancho) k--; if (a) { r.push(a); a = ''; } r.push(w.slice(0, k)); w = w.slice(k); }
      const p = a ? a + ' ' + w : w; if (f.widthOfTextAtSize(p, s) > ancho) { r.push(a); a = w; } else a = p;
    });
    if (a) r.push(a); return r;
  };
  const texto = (txt, x, f, s, c, ancho) => { renglones(txt, f, s, ancho).forEach(l => { lugar(s * 1.45); pg.drawText(l, { x, y: y - s, size: s, font: f, color: c }); y -= s * 1.45; }); };
  const der = (txt, f, s, c) => { const l = limpio(txt); pg.drawText(l, { x: W - M - f.widthOfTextAtSize(l, s), y: y - s, size: s, font: f, color: c }); };
  const filete = (c, g) => { pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: g, color: c }); };

  hoja();
  texto(d.inmobiliaria, M, t, 20, tinta, W - 2 * M);
  if (d.contacto) texto(d.contacto, M, n, 9.5, gris, W - 2 * M);
  y -= 10; filete(linea, 1.4); y -= 26;
  der('N.º ' + d.numero, n, 9.5, gris); texto(d.titulo, M, b, 16, tinta, 340); y -= 12;
  d.datos.forEach(([k, v]) => {
    const l = renglones(v, n, 11, W - 2 * M - 150); lugar(l.length * 16 + 4);
    pg.drawText(limpio(k), { x: M, y: y - 11, size: 10, font: n, color: gris });
    l.forEach(x => { pg.drawText(x, { x: M + 150, y: y - 11, size: 11, font: n, color: tinta }); y -= 16; }); y -= 4;
  });
  (d.tablas || []).filter(x => x.filas.length).forEach(x => {
    y -= 16; lugar(60); texto(x.titulo, M, b, 11, oro, 300); y -= 4;
    x.filas.forEach(f => {
      const l = renglones(f[1], n, 10.5, W - 2 * M - 205), alto = Math.max(1, l.length) * 15 + 9; lugar(alto);
      filete(rgb(.87, .85, .79), .6); y -= 7;
      pg.drawText(limpio(f[0]), { x: M, y: y - 10, size: 9.5, font: n, color: gris }); der(f[2], n, 10.5, tinta);
      l.forEach((z, i) => pg.drawText(z, { x: M + 80, y: y - 10 - i * 15, size: 10.5, font: n, color: tinta })); y -= alto - 7;
    });
  });
  y -= 18; lugar(46); filete(linea, 1.4); y -= 12; der(d.total[1], b, 17, tinta); pg.drawText(limpio(d.total[0]), { x: M, y: y - 15, size: 12, font: b, color: tinta }); y -= 40;
  (d.notas || []).filter(Boolean).forEach(x => { texto(x, M, n, 9.5, gris, W - 2 * M); y -= 4; });
  lugar(100); y -= 70; pg.drawLine({ start: { x: M, y }, end: { x: M + 220, y }, thickness: .8, color: tinta }); y -= 6; texto(d.firma, M, n, 10, tinta, W - 2 * M);
  doc.setTitle(limpio(d.titulo + ' · ' + d.inmobiliaria));
  return doc.save();
}
// En el celular abre «Compartir» (WhatsApp, correo…); en la PC, o si no se puede compartir, descarga el archivo.
export async function entregarPDF(d) {
  const nombre = d.archivo.replace(/[\\/:*?"<>|]+/g, '-') + '.pdf', f = new File([await armarPDF(d)], nombre, { type: 'application/pdf' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title: d.titulo }); return 'compartido'; } catch (e) { if (e.name === 'AbortError') return 'cancelado'; }
  }
  const url = URL.createObjectURL(f), a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'descargado';
}
