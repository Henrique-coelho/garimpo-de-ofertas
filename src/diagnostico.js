const {ler,gravar,lote}=require('./banco.js');
const ritmo=require('./ritmo.js');
const rotulos={
  401:'Autenticação exigida',403:'Acesso recusado',429:'Excesso de requisições informado pelo servidor',
  503:'Serviço indisponível',login:'Pedido de login',aviso:'Aviso de acesso temporariamente restrito',
  vazio:'Nenhum resultado confirmado',incerto:'Não foi possível interpretar a página',
  navegador:'Erro de navegação',ok:'Leitura concluída',legado:'Pausa antiga sem causa específica registrada'
};
function prazo(valor,agora=Date.now()){
  if(!valor) return 0;
  const segundos=Number(valor);
  const t=Number.isFinite(segundos)?segundos:(Date.parse(valor)-agora)/1000;
  return Number.isFinite(t)&&t>0?Math.ceil(t):0;
}
function resposta(r,tipo=''){
  let u;
  try {u=new URL(r.url);}catch{return null;}
  if(!/(^|\.)facebook\.com$/i.test(u.hostname)) return null;
  const origem=/\/graphql\b/i.test(u.pathname)?'GraphQL':/\/ads\/library\b/i.test(u.pathname)?'Biblioteca':'';
  if(!origem || ![401,403,429,503].includes(r.status)) return null;
  const header=Object.entries(r.headers||{}).find(([k])=>k.toLowerCase()==='retry-after');
  const recurso=({Document:'Documento',XHR:'Dados (XHR)',Fetch:'Dados (Fetch)',Script:'Script',Image:'Imagem',Stylesheet:'Estilos',Media:'Mídia'})[tipo]||'Outro recurso';
  const rota=/^\/ads\/library\/?$/i.test(u.pathname)?'Página da Biblioteca':origem==='GraphQL'?'Consulta GraphQL':'Rota secundária da Biblioteca';
  return {origem,codigo:r.status,retry:prazo(header?.[1]),etapa:recurso+' · '+rota};
}
// Uma única navegação pode entregar primeiro um documento 403 e depois
// substituí-lo automaticamente. Nunca refazemos a requisição aqui.
function conferir(eventos,frame,tela,ids){
  const falhas=eventos.filter(e=>e.erro);
  if(!falhas.length) return null;
  const falha={...(falhas.find(e=>e.erro.codigo===429)||falhas[0]).erro};
  falha.retry=Math.max(...falhas.map(e=>e.erro.retry||0));
  const docs=eventos.filter(e=>e.tipo==='Document'&&e.quadro===frame?.id);
  const [a,b]=docs;
  if(falhas.length!==1||falha.codigo!==403||falha.retry||docs.length!==2||
    !frame?.id||!frame.loaderId||a!==falhas[0]||a.url!==b.url||b.codigo!==200||
    b.loader!==frame.loaderId||a.loader===b.loader) return falha;
  const u=new URL(b.url);
  if(u.hostname!=='www.facebook.com'||u.pathname!=='/ads/library/') return falha;
  const visiveis=new Set(tela.match(/\b\d{8,}\b/g)||[]);
  const pagina=classificar(tela,0).codigo;
  if(['aviso','login'].includes(pagina)) return falha;
  if(!ids.length&&pagina==='vazio') return {codigo:'vazio',etapa:'Documento 403 → 200 · zero resultados explícito'};
  const confirmados=ids.filter(id=>visiveis.has(String(id)));
  if(!confirmados.length) return falha;
  return {codigo:'ok',confirmados,etapa:'Documento 403 → 200 · '+confirmados.length+' de '+ids.length+' IDs conferidos na tela'};
}
function classificar(tela,n,http){
  if(http) return http;
  if(n) return {codigo:'ok'};
  const t=tela.slice(0,2500);
  if(/fazer login para continuar|log in to continue|entre para continuar/i.test(t)) return {codigo:'login'};
  if(/temporariamente bloquead|temporarily blocked|tente novamente mais tarde|muitas solicitações|too many requests|try again later/i.test(t)) return {codigo:'aviso'};
  if(/^\s*~?0 resultados?\b|nenhum resultado|no results|não encontramos (?:nenhum )?resultado/im.test(t)) return {codigo:'vazio'};
  return {codigo:'incerto'};
}
function registrar({codigo,origem='Biblioteca',termo='',retry=0,n=0,em=Date.now(),etapa=''}){
  const parar=!['ok','vazio','legado'].includes(codigo);
  const texto=rotulos[codigo]||'Erro sem classificação';
  const evento={codigo,origem,termo,em,n,texto,etapa,parcial:parar&&n>0,ate:retry?em+retry*1000:0};
  lote(()=>{
    gravar('diagnosticos',[evento,...ler('diagnosticos',[])].slice(0,100));
    if(parar) ritmo.suspender(retry);
  });
  return {parar,texto: texto+(parar?'. Fila parada para revisão.':'')};
}
module.exports={conferir,prazo,resposta,classificar,registrar};
