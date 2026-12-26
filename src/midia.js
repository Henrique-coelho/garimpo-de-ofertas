// Guarda no seu computador a imagem e o vídeo dos anúncios das ofertas boas, porque o link da Meta vence em poucos dias.
// É material de estudo dos donos dos anúncios. Não republique.
const fs = require('node:fs'); const path = require('node:path');
const { db, PASTA } = require('./banco.js'); const { candidata } = require('./agrupar.js');
const DIR = path.join(PASTA, 'midia');
async function baixar(url, nome, limite) {
  if (!/^https:\/\/[a-z0-9.-]+\.(fbcdn\.net|facebook\.com|cdninstagram\.com)\//i.test(url || '')) return '';
  const ritmo=require('./ritmo.js');
  if(ritmo.reservar('midia').espera) throw Error('Intervalo entre downloads ativo');
  const r = await fetch(url, { redirect:'error', signal: AbortSignal.timeout(30000) }); if (r.status===429) {
    const diag=require('./diagnostico.js');
    diag.registrar({codigo:429,origem:'Mídia',retry:diag.prazo(r.headers.get('retry-after'))});
  } if (!r.ok || Number(r.headers.get('content-length') || 0) > limite) return '';
  const partes = [];
  let total = 0;
  for await (const parte of r.body) {
    total += parte.length;
    if (total > limite) return '';
    partes.push(parte);
  }
  if (total < 500) return '';
  const b = Buffer.concat(partes);
  fs.writeFileSync(path.join(DIR, nome), b); return nome;
}
const grava = db.prepare("INSERT INTO midia(ad,img,video) VALUES(?,?,?) ON CONFLICT(ad) DO UPDATE SET img=CASE WHEN excluded.img<>'' THEN excluded.img ELSE img END, video=CASE WHEN excluded.video<>'' THEN excluded.video ELSE video END");
async function guardarAd(a, comVideo) {
  const nome = String(a.id).replace(/\D/g, ''); const tem = db.prepare('SELECT * FROM midia WHERE ad=?').get(a.id) || {};
  let img=tem.img||'',video=tem.video||'';
  if(!video && comVideo && a.video) video=await baixar(a.video,nome+'.mp4',25e6);
  else if(!img) img=await baixar(a.img,nome+'.jpg',6e6);
  if(!img&&!video) return {img,video};
  grava.run(a.id, img, video || ''); return { img, video: video || '' };
}
async function guardarMidia(quantos = 1) {
  const L = db.prepare(`SELECT * FROM (SELECT a.*, o.forca f, row_number() OVER (PARTITION BY o.chave ORDER BY a.variacoes DESC, a.inicio) k FROM ofertas o JOIN oferta_ad oa ON oa.chave=o.chave JOIN ads a ON a.id=oa.ad WHERE ${candidata(undefined, 'o.')})
    WHERE k<=8 AND id NOT IN (SELECT ad FROM midia) ORDER BY f DESC LIMIT ?`).all(quantos);
  let n=0;
  for (const a of L) {
    const r=await guardarAd(a,a.forca>=5 && a.k<=2).catch(()=>null);
    if(r?.img||r?.video) n++;
  }
  return n;
}
module.exports = { guardarAd, guardarMidia, DIR };
