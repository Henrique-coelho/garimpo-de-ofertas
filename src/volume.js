const {db}=require('./banco.js');
const {familia,destino,DIA}=require('./sinais.js');
const {createHash}=require('node:crypto');
const hash=t=>createHash('sha256').update(t).digest('hex').slice(0,24);
db.exec(`CREATE TABLE IF NOT EXISTS amostras(
 rodada INTEGER,ad TEXT,pagina TEXT,alvo TEXT,copy TEXT,inicio INTEGER,
 PRIMARY KEY(rodada,ad)) WITHOUT ROWID;
 CREATE TABLE IF NOT EXISTS volume(chave TEXT PRIMARY KEY,apta INTEGER,formato TEXT,esforco TEXT,tema TEXT,epoca TEXT);
 CREATE INDEX IF NOT EXISTS amostras_alvo ON amostras(pagina,alvo);`);

// Congela o destino e o texto de cada rodada. O cadastro atual do anúncio é mutável.
function registrar(id,linhas){
  const ins=db.prepare('INSERT OR IGNORE INTO amostras VALUES(?,?,?,?,?,?)');
  for(const a of linhas) {
    const t=familia(a[10]||a[9]);
    if(a[1]&&a[14]) ins.run(id,a[0],a[1],(a[14]||'')+destino(a[13]),t?hash(t):'',a[6]||0);
  }
}
function avaliarSerie(l,agora=Date.now()){
  const [a,b,c]=l;
  const basico={n:a.ids.size,em:a.em,termo:a.termo,dias:l.length,serie:l.slice(0,8).map(x=>x.ids.size).reverse()};
  if(!b) return {...basico,estado:'Primeira leitura'};
  const novos=[...a.ids].filter(id=>!b.ids.has(id));
  const lancados=novos.filter(id=>a.inicios.get(id)*1000>Date.parse(b.em)&&a.inicios.get(id)*1000<=Date.parse(a.em)).length;
  const mantidos=a.ids.size-novos.length;
  const textosNovos=[...a.copys].filter(t=>!b.copys.has(t)).length;
  const delta=a.ids.size-b.ids.size;
  const sinal=delta>=2 && a.ids.size>=1.3*b.ids.size && mantidos>=Math.ceil(b.ids.size/2);
  const forte=sinal && c && b.ids.size>c.ids.size && a.ids.size>=5 && lancados>0 && textosNovos>0 &&
    [...c.ids].some(id=>b.ids.has(id)) && Date.parse(a.em)-Date.parse(c.em)<=30*DIA;
  const velho=agora-Date.parse(a.em)>7*DIA || Date.parse(a.em)-Date.parse(b.em)>14*DIA;
  const estado=velho?'Rever datas':forte?'Expansão sustentada':sinal?'Expansão observada':
    delta<0?'Menos IDs na amostra':delta>0?'Alta inconclusiva':'Sem alta';
  return {...basico,estado,antes:b.ids.size,desde:b.em,mantidos,novos:novos.length,lancados,textosNovos,
    ausentes:b.ids.size-mantidos,delta,percentual:Math.round(delta*100/b.ids.size),textos:a.copys.size};
}
function tendencias(){
  const grupos=new Map(),ultimas=new Map(),ordem=new Map(),anterior=new Map();
  const sql=`SELECT a.*,r.termo,r.em FROM amostras a JOIN rodadas r ON r.id=a.rodada
    WHERE julianday('now')-julianday(r.em)<=60 ORDER BY r.em DESC,a.rodada DESC`;
  for(const x of db.prepare(sql).iterate()){
    if(!ultimas.has(x.termo)) ultimas.set(x.termo,x.rodada);
    if(anterior.get(x.termo)!==x.rodada){
      ordem.set(x.termo,(ordem.get(x.termo)||0)+1);
      anterior.set(x.termo,x.rodada);
    }
    const k=JSON.stringify([x.termo,x.pagina,x.alvo]);
    if(!grupos.has(k)) grupos.set(k,[]);
    const l=grupos.get(k);
    if(l.at(-1)?.rodada!==x.rodada){
      const pos=ordem.get(x.termo);
      if(l.length && pos>l.pos+1) continue;
      l.pos=pos;
      if(l.length && Date.parse(l.at(-1).em)-Date.parse(x.em)<20*3600000) continue;
      l.push({...x,ids:new Set(),copys:new Set(),inicios:new Map()});
    }
    const a=l.at(-1);
    a.ids.add(x.ad);a.inicios.set(x.ad,x.inicio);if(x.copy) a.copys.add(x.copy);
  }
  const chaves=new Map(db.prepare('SELECT ad,chave FROM oferta_ad').all().map(x=>[x.ad,x.chave]));
  const saida=new Map();
  for(const l of grupos.values()){
    const a=l[0];
    if(a.rodada!==ultimas.get(a.termo)) continue;
    const destinos=new Set([...a.ids].map(id=>chaves.get(id)).filter(Boolean));
    if(destinos.size!==1) continue;
    const [chave]=destinos;
    const e=avaliarSerie(l);
    e.pagina=a.pagina;
    // Busca por página não tem o corte móvel de 21 dias das palavras-chave.
    e.direta=a.termo==='pagina:'+a.pagina;
    if(!e.direta && e.estado==='Expansão sustentada') e.estado='Expansão observada';
    const anterior=saida.get(chave);
    const peso=x=>(x.antes?100:0)+(x.direta?50:0)+Math.min(x.dias,10);
    if(!anterior || peso(e)>peso(anterior)) saida.set(chave,e);
  }
  return saida;
}
const temas=[
 ['Papelaria e festa',/papelaria|chaveiro|topos? de bolo|bloquinhos|caixinhas|embalagens|kits? festa|etiquetas escolares|calendario.*(magnetico|foto)/],
 ['Convites',/convites?/],['Educação',/professora|aluno|escolar|turma|pedagog|alfabetiza/],
 ['Concursos',/concurso|edital|questoes|concurseir/],['Precificação',/precifica|quanto cobrar|custo de cada/],
 ['Vendas e conteúdo',/clientes|whatsapp|instagram|carrosseis|postagens|roteiros/],
 ['Artesanato',/artesan|croche|costura|resina|bordado/],['Finanças',/financeir|fluxo de caixa/],
 ['Cozinha',/receitas|confeitaria|cardapio/],['Infantil',/infantil|criancas/]
];
function classificar(o){
  const t=familia([o.titulo,o.texto].join(' '));
  const tema=temas.find(([,re])=>re.test(t))?.[0]||'Outros';
  const epoca=t.match(/volta as aulas|natal|pascoa|dia das maes|dia dos namorados|dia dos pais|calendarios? 20\d\d|carnaval|black friday/)?.[0]||'';
  const arquivo=/atividades para imprimir|material didatico|kit pedagogico|sequencia didatica|catalogo editavel|posts prontos|legendas prontas|carrosseis prontos|calendario de conteudo|kit de divulgacao|convite animado|album digital|cartao digital|presente digital|arquivos para imprimir|prompts de ia|planners?|flashcards?|mapas mentais|arquivos? de corte|adesivos digitais|jogos? (para imprimir|de investigacao)|presets? para|cartoes de estudo|fichas de leitura|banco de prompts|prompts? para|roteiros prontos|scripts de vendas|cadernos? de atividades|jogos? em pdf|convites? digitais|\beditave|pront[oa]s? para imprimir|moldes|gabaritos|\bcanva\b|arquivos digitais|mensagens prontas|kits? digitais|modelos prontos|pack de (artes|posts|figurinhas|arquivos|templates?|imagens)|templates|prontos para usar/.test(t);
  const guia=/revista digital|caderno de revisao|questoes comentadas|livro digital|\b(pdf|e ?books?|apostilas?|checklist|guia pratico|manual pratico|livro digital|livros digitais|simulados? com gabarito|guias? digitais|caderno digital|livro de receitas)\b/.test(t);
  const auto=/(video|retrato|foto|historia|livro infantil|convite) (com ia|personalizad[oa])|foto em desenho|gerador de (historias|curriculos|videos|avatares|musicas|livros)|calculadora|simulador|gerador de (convites|etiquetas|pdf|certificados|imagens|orcamento)|gere (sua|seu)|transforme (sua|seu).* (foto|video|imagem)/.test(t);
  const planilha=/planilha/.test(t);
  const formato=planilha?'Planilha':arquivo?'Kit editável':guia?'PDF ou guia':auto?'Ferramenta pontual':'Revisar';
  let esforco=auto&&!arquivo?'Validar automação':planilha?'Conferir fórmulas':'Entrega simples';
  const complexo=/envio pelos correios|produto fisico|entrega em domicilio|enviamos para todo|feito sob encomenda|atendimento individual|sem canva|injetora de bancada|impressao 3d|publica seus posts|curso completo|aulas ao vivo|turma aberta|mentoria|pos graduacao|formacao completa|consultoria|agende (sua|uma)|software de gestao|assinatura mensal|instale (o|nosso) app|teste gratis|teste gratuito|frete gratis|gerador de energia|gerador a diesel|grupo vip|comunidade exclusiva|servico de|certificado reconhecido|aulas gravadas/.test(t);
  const risco=/pacientes?|psicolog|clinic[oa]|anamnese|contrato de locacao|leilao de imovel|terapeut|suicid|tributari|eletric[ao]|engenharia|engenheir|impressora 3d|espiritismo|encarnacao|laudo|atestado|prontuario|documentos psicologicos|prescricao|tratamento|advocacia|direito tributario|declaracao de imposto|normas tecnicas|instalacoes eletricas/.test(t);
  if(formato==='Revisar') esforco='Sem entrega clara';
  if(complexo || o.recorrente) esforco='Operação contínua ou complexa';
  if(risco) esforco='Exige revisão especializada';
  if(/gratuit[ao]|de graca/.test(t)&&!o.preco&&!/canva gratuito|frete gratuito/.test(t)) esforco='Verificar se é isca gratuita';
  return {formato,tema,epoca,esforco,apta:['Entrega simples','Conferir fórmulas','Validar automação'].includes(esforco)};
}
function nota(o,f,s,perfil){
  const simples=f.formato==='Kit editável'||f.formato==='PDF ou guia';
  const preco=o.preco==null?0.5:o.preco>=19&&o.preco<=67?1:0.3;
  const escala=s?.estado==='Expansão sustentada'?1:s?.estado==='Expansão observada'?0.55:0;
  const repeticao=s?.antes&&s.estado!=='Rever datas'?s.mantidos/s.antes:0;
  const n= (simples?3:f.formato==='Planilha'?2.3:1.5)+preco+
    Math.min(1,o.dias/90)+Math.min(1,Math.log2(o.anuncios+1)/3)+
    Math.min(1,o.forca/8)+2*escala+repeticao;
  const fora=perfil.tipos&&!perfil.tipos.includes(f.formato==='Ferramenta pontual'?'app':'arquivo');
  return Math.max(0,Math.round(10*(n-(f.apta?0:5)-(fora?2:0)))/10);
}
module.exports={registrar,avaliarSerie,tendencias,classificar,nota};
