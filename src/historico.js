const { db, lote } = require('./banco.js');
const { diagnostico, DIA } = require('./sinais.js');

// Cada leitura bem-sucedida guarda o conjunto observado, sem inferir encerramentos.
function registrar(termo, linhas, em = new Date().toISOString()) {
  if (!linhas.length) return;
  const id = db.prepare('INSERT INTO rodadas(termo,em) VALUES(?,?)').run(termo, em).lastInsertRowid;
  const inserir = db.prepare('INSERT OR IGNORE INTO vistos VALUES(?,?,?,?)');
  for (const a of linhas) inserir.run(id, a[0], a[1], a[7]);
}
function anunciantes(agora, antes) {
  if (!antes) return [];
  return db.prepare(`SELECT v.pagina, max(a.pagina) nome,
    sum(v.rodada=?) atual, sum(v.rodada=?) anterior,
    count(*)-count(distinct v.ad) repetidos
    FROM vistos v JOIN ads a ON a.id=v.ad
    WHERE rodada IN (?,?) AND v.pagina<>''
    GROUP BY v.pagina ORDER BY atual DESC,anterior DESC LIMIT 30`)
    .all(agora,antes,agora,antes);
}
function evolucao() {
  const dados = db.prepare('SELECT id,termo,em,count(*) n,count(distinct nullif(pagina,\'\')) paginas FROM rodadas JOIN vistos ON rodada=id GROUP BY id ORDER BY id DESC').all();
  const grupos = new Map();
  for (const d of dados) {
    if (!grupos.has(d.termo)) grupos.set(d.termo, []);
    const l = grupos.get(d.termo);
    if (l.length < 30 && !l.some(x => x.em.slice(0,10) === d.em.slice(0,10))) l.push(d);
  }
  return [...grupos.values()].map(l => ({ ...l[0], anunciantes: anunciantes(l[0].id,l[1]?.id), anterior: l[1]?.n ?? null, serie: l.reverse() }));
}
function repetir(termo) {
  return db.prepare("UPDATE termos SET estado='pendente', ordem=(SELECT coalesce(min(ordem),0)-1 FROM termos) WHERE termo=? AND estado<>'pendente'").run(termo).changes;
}
function agendar() {
  return lote(() => {
    const lista = db.prepare("SELECT termo FROM agenda JOIN termos USING(termo) WHERE estado IN ('lido','vazio') AND julianday('now')-julianday(lido_em)>=dias").all();
    for (const t of lista) repetir(t.termo);
    return lista.length;
  });
}
function radar() {
  const sql = "SELECT o.chave,o.link,o.nome,o.titulo,o.dominio,o.tipo,o.dias,o.variacoes,o.anuncios,o.videos,o.preco,o.recorrente,o.paginas,o.novos30,o.forca,e.sua,e.gancho,e.area,e.funil,e.angulos,m.status,s.*,p.estado='ok' lidaOk FROM ofertas o JOIN extra e USING(chave) JOIN sinais s USING(chave) LEFT JOIN paginas p USING(chave) LEFT JOIN meus m USING(chave) WHERE coalesce(m.status,'')<>'descartada' ORDER BY e.sua DESC";
  const itens = db.prepare(sql).all().map(o => {
    o.atraso = o.ultimo ? Math.floor((Date.now()-Date.parse(o.ultimo))/DIA) : null;
    return { ...o, ...diagnostico(o) };
  });
  return { itens, buscas: db.prepare('SELECT termo,estado,lidos,lido_em,dias FROM termos LEFT JOIN agenda USING(termo) ORDER BY dias IS NULL, lido_em DESC').all(), series: evolucao() };
}
module.exports = { registrar, evolucao, agendar, repetir, radar };
