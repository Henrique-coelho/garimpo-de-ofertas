// Lê a Biblioteca de Anúncios da Meta (pública, sem login), um termo por vez, com pausa entre eles.
// Uma abertura por busca. O orçamento persiste no SQLite.
const { abrir, espera } = require('./navegador.js');
const { db, lote } = require('./banco.js');
const diag=require('./diagnostico.js');
const DIAS = 21; const ritmo = require('./ritmo.js');
const agora = () => new Date().toISOString();

function acha(o, k, r = []) { if (o && typeof o === 'object') { if (k in o) r.push(o); for (const x of Object.values(o)) acha(x, k, r); } return r; }
const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
function anuncio(a) {
  const s = a.snapshot || {}; const c = s.cards?.[0] || {}; const v = s.videos?.[0] || s.cards?.find((x) => x.video_sd_url || x.video_hd_url) || {}; const i = s.images?.[0] || c;
  const modelo = (t) => (t && !/^\{\{.*\}\}$/.test(t.trim()) ? t : ''); const link = s.link_url || c.link_url || '';
  return [String(a.ad_archive_id), String(a.page_id || s.page_id || ''), s.page_name || a.page_name || '', (s.page_categories || []).join(', '), s.page_like_count ?? null, s.page_profile_picture_url || '',
    a.start_date || null, a.collation_count || 1, s.display_format || '', modelo(s.title) || c.title || '', (modelo(s.body?.text) || c.body || '').slice(0, 6000), s.link_description || c.link_description || '',
    s.cta_text || c.cta_text || '', link, dominio(link), v.video_preview_image_url || i.resized_image_url || i.original_image_url || '', v.video_sd_url || v.video_hd_url || '', agora()];
}
const COLS = 'id,page_id,pagina,categoria,curtidas,avatar,inicio,variacoes,formato,titulo,texto,descricao,botao,link,dominio,img,video,visto_em'.split(',');
const insAd = db.prepare(`INSERT INTO ads(${COLS}) VALUES(${COLS.map(() => '?')}) ON CONFLICT(id) DO UPDATE SET variacoes=excluded.variacoes, titulo=excluded.titulo, texto=excluded.texto, link=excluded.link, dominio=excluded.dominio, img=excluded.img, video=excluded.video, avatar=excluded.avatar, visto_em=excluded.visto_em`);
const insT = db.prepare('INSERT OR IGNORE INTO ad_termo(ad,termo) VALUES(?,?)');
function guardar(lista, termo) {
  const linhas = lista.map(anuncio);
  lote(() => {
    for (const l of linhas) { insAd.run(...l); insT.run(l[0], termo); }
    require('./historico.js').registrar(termo, linhas);
  });
}

function endereco(termo) {
  // "pagina:123" abre os anúncios de um anunciante; "novo:x" traz só os dos últimos 21 dias; sem prefixo, só os que já passaram disso.
  const base = 'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&is_targeted_country=false&media_type=all';
  if (termo.startsWith('pagina:')) return `${base}&search_type=page&view_all_page_id=${encodeURIComponent(termo.slice(7))}`;
  const corte = new Date(Date.now() - DIAS * 864e5).toISOString().slice(0, 10); const novo = termo.startsWith('novo:');
  return `${base}&search_type=keyword_unordered&sort_data[mode]=total_impressions&sort_data[direction]=desc&start_date[min]=${novo ? corte : ''}&start_date[max]=${novo ? '' : corte}&q=${encodeURIComponent(termo.replace(/^novo:/, ''))}`;
}
async function ler(aba, termo, status) {
  const vistos = new Map(); const esperando = new Set(); let http=null; const eventos=[];
  const somar = (txt) => {
    for (const parte of txt.split('\n')) {
      if (!parte.includes('collation_count') && !parte.includes('has_next_page')) continue;
      try {
        const j = JSON.parse(parte.replace(/^for \(;;\);/, ''));
        for (const a of acha(j, 'collation_count')) if (a.ad_archive_id && a.snapshot) vistos.set(a.ad_archive_id, a);
      } catch { /* pedaço que não é JSON */ }
    }
  };
  aba.ouvir(async (d) => {
    if (d.method==='Network.responseReceived') {
      const erro=diag.resposta(d.params.response,d.params.type);
      if(erro||d.params.type==='Document'){
        const {type:tipo,frameId:quadro,loaderId:loader,response}=d.params;
        eventos.push({tipo,quadro,loader,url:response.url,codigo:response.status,erro});
      }
      if(erro) {
        const retry=Math.max(http?.retry||0,erro.retry);
        if(!http || erro.codigo===429) http=erro;
        http.retry=retry; status.http=http;
      }
    }
    if (d.method === 'Network.responseReceived' && /graphql/.test(d.params.response.url)) esperando.add(d.params.requestId);
    if (d.method === 'Network.loadingFinished' && esperando.delete(d.params.requestId)) {
      const b = (await aba.cmd('Network.getResponseBody', { requestId: d.params.requestId })).result?.body || '';
      if (b.includes('collation_count')) { somar(b); }
    }
  });
  const ida = await aba.cmd('Page.navigate', { url: endereco(termo) }); if (ida.error || ida.result?.errorText) throw new Error(ida.error?.message || ida.result.errorText);
  await espera(7500);
  somar(String(await aba.avaliar(`[...document.querySelectorAll('script[type="application/json"]')].map(x=>x.textContent).filter(x=>x.includes('collation_count')||x.includes('has_next_page')).join('\\n')`) || ''));
  const tela = String(await aba.avaliar('document.body.innerText') || '');
  const frame=http?(await aba.cmd('Page.getFrameTree')).result?.frameTree?.frame:null;
  aba.ouvir(() => {});
  http=diag.conferir(eventos,frame,tela,[...vistos.keys()]);
  // O navegador pode antecipar dados de cartões ainda fora da tela.
  const lista=http?.confirmados?http.confirmados.map(id=>vistos.get(id)):[...vistos.values()];
  return { lista, total: /~?([\d.,]+(?:\s*mil)?)\s*resultados?/i.exec(tela)?.[1] || '', diagnostico:diag.classificar(tela,vistos.size,http) };
}


async function coletar({max=Infinity, avisar=()=>{}, apos=async()=>{}}={}) {
  const agenda=process.argv.includes('--agenda');
  const pendente=db.prepare("SELECT termo FROM termos WHERE estado='pendente' AND (?=0 OR termo IN (SELECT termo FROM agenda)) ORDER BY ordem LIMIT 1");
  const marca=db.prepare('UPDATE termos SET estado=?, total=?, lidos=?, lido_em=? WHERE termo=?');
  let feitos=0;
  while(feitos<max) {
    if(process.send && require('./banco.js').ler('agendaPausada',false)) return false;
    if(process.send&&!agenda) require('./continuo.js').preparar();
    const t=pendente.get(agenda?1:0);
    if(!t) break;
    const s=ritmo.reservar('busca');
    if(s.trava>Date.now()) {
      avisar({fase:'limite',ate:s.ate,texto:'Coleta parada. Próxima janela em '+new Date(s.ate).toLocaleString('pt-BR')});
      return false;
    }
    if(s.espera) {
      avisar({fase:'pausa',ate:s.ate,texto:'Intervalo até '+new Date(s.ate).toLocaleTimeString('pt-BR')});
      await espera(s.espera);
      continue;
    }
    avisar({fase:'lendo',termo:t.termo,texto:'Lendo '+t.termo});
    const status={}; let r, nav, etapa='abrir navegador';
    try {
      nav=await abrir(); etapa='ler biblioteca';
      r=await ler(await nav.aba(),t.termo,status);
    } catch {
      const falha=diag.registrar({codigo:'navegador',etapa,...status.http,termo:t.termo});
      avisar({fase:'parou',texto:falha.texto});
      return false;
    } finally { nav?.fechar(); ritmo.concluirBusca(); }
    const evento=diag.registrar({...r.diagnostico,termo:t.termo,n:r.lista.length});
    if(evento.parar) {
      avisar({fase:'parou',texto:evento.texto});
      return false;
    }
    if(r.lista.length) guardar(r.lista,t.termo);
    marca.run(r.lista.length?'lido':'vazio',r.total,r.lista.length,agora(),t.termo);
    feitos++;
    avisar({fase:'leu',texto:r.lista.length+' anúncios observados'});
    await apos();
    if(require('./banco.js').ler('agendaPausada',false) && process.send) { avisar({fase:'parou',texto:'Coleta pausada. Confira o diagnóstico.'}); return false; }
  }
  return true;
}
module.exports = { coletar, endereco, anuncio };
