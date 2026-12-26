const { db, gravar, ler } = require('./banco.js');
const { padrao, limpar, cenarios } = require('./economia.js');
const { radar, repetir } = require('./historico.js');
const { familia } = require('./sinais.js');

function painel(perfil) {
  return { ...radar(), coleta:ler('coleta',{paginas:false,midia:false}), premissas:ler('premissas',{...padrao,...perfil.custos,verba:Number(perfil.verba)||500}), testes:ler('experimentos',[]) };
}
function simular({ valores, salvar }) {
  const v = limpar(valores);
  if (salvar) gravar('premissas',v);
  return cenarios(v);
}
function monitorar({ termo, dias, agora }) {
  if (!db.prepare('SELECT 1 FROM termos WHERE termo=?').get(termo)) throw Error('Busca inexistente');
  if (agora) return { alteradas:repetir(termo) };
  if (![0,1,3,7,14].includes(dias)) throw Error('Intervalo inválido');
  if (dias) db.prepare('INSERT OR REPLACE INTO agenda VALUES(?,?)').run(termo,dias);
  else db.prepare('DELETE FROM agenda WHERE termo=?').run(termo);
  return { dias };
}
function experimento(b) {
  const lista = ler('experimentos',[]);
  if (b.remover) {
    const resto = lista.filter(x=>x.id!==b.remover);
    gravar('experimentos',resto);
    return resto;
  }
  const nome = String(b.nome||'').trim().slice(0,150);
  if (!nome) throw Error('Informe a hipótese');
  const dados = {};
  for (const k of ['gasto','impressoes','cliques','vendas','receita','custos']) {
    const n = Number(b[k]);
    if (!Number.isFinite(n) || n<0 || n>1e10 || (['impressoes','cliques','vendas'].includes(k) && !Number.isInteger(n))) throw Error('Número inválido');
    dados[k] = n;
  }
  if (dados.cliques>dados.impressoes || dados.vendas>dados.cliques) throw Error('Revise a sequência de impressões, cliques e compras.');
  if (lista.length>=1000) throw Error('Limite de 1.000 testes. Exporte antes de remover testes antigos.');
  if (b.criativo && /^\d+$/.test(b.criativo) && db.prepare('SELECT 1 FROM laudos WHERE ad=?').get(b.criativo)) dados.criativo=b.criativo;
  lista.unshift({ id:require('node:crypto').randomUUID(), em:new Date().toISOString(), nome, variante:String(b.variante||'').slice(0,80), ...dados });
  gravar('experimentos',lista);
  return lista;
}
function auditar(chave) {
  const p = db.prepare('SELECT * FROM paginas WHERE chave=?').get(chave);
  const versoes = db.prepare('SELECT * FROM versoes WHERE chave=? ORDER BY em DESC LIMIT 8').all(chave);
  const ads = db.prepare('SELECT a.texto,a.titulo,a.video,a.visto_em FROM ads a JOIN oferta_ad oa ON a.id=oa.ad WHERE chave=? ORDER BY a.visto_em DESC').all(chave);
  const grupos = new Map();
  for (const a of ads) {
    const texto = a.texto || a.titulo;
    const k = familia(texto);
    if (!k) continue;
    if (!grupos.has(k)) grupos.set(k,{ resumo:texto.slice(0,120), n:0, videos:0 });
    const g = grupos.get(k);
    g.n++; if (a.video) g.videos++;
  }
  const familias = [...grupos.values()].sort((a,b)=>b.n-a.n).slice(0,5);
  const verificacoes = {
    'Preço':/R\$\s*\d/i, 'Garantia':/garantia|reembolso/i, 'Chamada para ação':/quero |comprar|começar|assinar|inscreva|adquirir/i,
    'Perguntas frequentes':/dúvidas frequentes|perguntas frequentes|FAQ\b/i, 'Descrição do que recebe':/receb|inclui|acesso a|módulos/i,
    'Depoimentos':/depoimentos|avaliações|quem já|clientes dizem/i
  };
  const checks = p?.texto?.trim().length>=200 ? Object.entries(verificacoes).map(([nome,re])=>{
    const i = p.texto.search(re);
    return { nome, trecho:i<0 ? '' : p.texto.slice(Math.max(0,i-24),i+55) };
  }) : [];
  return { familias, checks, versoes };
}
module.exports = { painel, simular, monitorar, experimento, auditar };
