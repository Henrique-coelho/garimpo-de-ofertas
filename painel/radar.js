import { estudio } from './ia.js';
const destino = o => { try { const u = new URL(o.link); return u.hostname+u.pathname; } catch { return o.chave; } };
const dia = em => em ? new Date(em).toLocaleDateString('pt-BR') : 'Sem leitura';
const numero = n => n == null ? '—' : n.toLocaleString('pt-BR',{maximumFractionDigits:2});
const campos = {preco:'Ticket (R$)',cpm:'CPM (R$)',ctr:'CTR de link (%)',conversao:'Clique → compra (%)',verba:'Verba com tributos (R$)',anuncio:'Tributo da mídia (%)',taxa:'Pagamento (%)',imposto:'Imposto da venda (%)',estorno:'Estornos (%)',entrega:'Entrega por ciclo (R$)',extra:'Upsell médio inicial (R$)',fixo:'Custos fixos totais (R$)',meses:'Ciclos (1 a 36)',churn:'Cancelamento por ciclo (%)'};
const reais = {impressoes:'Impressões', cliques:'Cliques', vendas:'Compras', gasto:'Mídia total (R$)', receita:'Receita bruta (R$)', custos:'Outros custos e estornos (R$)'};
const botao = (acao,titulo,valor='',classe='neutro') => `<button type="button" class="bt ${classe}" data-lab="${acao}" data-valor="${valor}">${titulo}</button>`;
const tabela = (titulos,linhas) => `<div class="rolar"><table><thead><tr>${titulos.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${linhas.map(l=>`<tr>${l.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const numeros = (nomes,dados={}) => Object.entries(nomes).map(([k,n])=>`<label>${n}<input class="campo" name="${k}" type="number" min="${k==='meses'?1:0}" step="${['meses','impressoes','cliques','vendas'].includes(k)?1:'any'}" required value="${dados[k]??''}"></label>`).join('');
const baixar = (nome,dados) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dados,null,2)],{type:'application/json'}));
  a.download = nome+'.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
export function auditoria(o,esc,grana,exemplo) {
  const { familias, checks, versoes } = o.auditoria;
  const paginas = new Map(o.ads.filter(a=>/^\d+$/.test(a.page_id)).map(a=>[a.page_id,a.pagina]));
  return `<div class="linha">${botao('preco','Simular margem',o.preco||'','sec')}${botao('adicionar','Comparar',esc(o.chave))}
  ${exemplo?'':[...paginas].map(([id,nome])=>botao('seguir','Enfileirar anunciante · '+esc(nome),id)).join('')}</div>
    <details class="grupo pad aud"><summary>Textos, página e preços anteriores</summary>
    <p>${esc(destino(o))}</p>
    <h3>Textos mais repetidos</h3>${familias.map(g=>`<p><b>${g.n} anúncios · ${g.videos} com vídeo</b><br>${esc(g.resumo)}</p>`).join('')||'Sem texto disponível.'}
    <h3>Sinais na página</h3><p class="fraco">Busca por palavras no texto coletado. Confira o contexto.</p>
    ${checks.map(c=>`<p><b>${c.nome}</b> · ${esc(c.trecho)||'Não localizado'}</p>`).join('')||'Texto insuficiente.'}
    <h3>Versões observadas</h3>${versoes.map(v=>`<p>${dia(v.em)} · ${grana(v.preco)} · ${esc(v.titulo)}</p>`).join('')||'Aguardando nova visita.'}</details>`;
}

export function laboratorio({api,esc,grana,avisar,ir,topo,estado}) {
  let dados, secao='Explorar', filtro='', busca='', limite=20, simulacao;
  const escolhidas = new Set();
  const $ = s=>document.querySelector(s);
  const valor = n=>n==null?'—':grana(n);
  const simples=o=>o.apta&&o.recentes;
  const alta=o=>o.movimento?.estado.startsWith('Expansão');
  const padrao=()=>estado().perfil?.objetivo==='volume'?'Baixo esforço':'Recentes';
  const filtros = {
    'Baixo esforço':simples,
    'Prioridades para investigar':o=>o.prioridade,
    'Expansão observada ou sustentada':o=>simples(o)&&alta(o),
    'Expansão sustentada':o=>simples(o)&&o.movimento?.estado==='Expansão sustentada',
    'Sazonais':o=>simples(o)&&o.epoca,
    'Ferramentas pontuais':o=>simples(o)&&o.formato==='Ferramenta pontual',
    'Recentes':o=>o.recentes>0,
    'Novos anúncios':o=>o.novos30>=5,
    'Para devs':o=>['arquivo','app'].includes(o.tipo),
    'Mensal':o=>o.recorrente,
    'Salvas':o=>o.status==='salva',
    'Rever':o=>!o.recentes
  };
  function selecionadas() { return dados.itens.filter(o=>escolhidas.has(o.chave)); }
  function lista() {
    const itens = dados.itens.filter(o=>filtros[filtro||padrao()](o) && [o.nome,o.chave,o.titulo,o.gancho,o.tema,o.formato,o.epoca].join(' ').toLowerCase().includes(busca.toLowerCase()));
    const linhas = itens.slice(0,limite).map(o=>`<article class="leitura">
      <div><button class="nome" data-oferta="${esc(o.chave)}">${esc(o.nome||o.dominio)}</button>
      <p class="fraco">${esc(o.formato)} · ${esc(o.tema)} · ${esc(o.movimento?.estado||'Sem série')}</p><p class="corta">${esc(o.titulo||o.gancho)}</p><small class="fraco">${esc(destino(o))} · ${valor(o.preco)}${o.recorrente?'/mês':''}</small></div>
      <div><b>${o.anuncios}</b><small>Anúncios</small></div><div><b>${o.familias}</b><small>Textos</small></div>
      <div><b>${o.confianca}/100</b><small>Evidência</small><meter min="0" max="100" value="${o.confianca}"></meter></div>
      ${botao('alternar',escolhidas.has(o.chave)?'Remover':'Comparar',esc(o.chave),escolhidas.has(o.chave)?'sec':'neutro')}
      <details><summary>${dia(o.ultimo)} · ${o.rodadas} dia(s) de coleta · ${o.riscos.length} pontos de atenção</summary>
      ${o.riscos.map(t=>`<p>${t}</p>`).join('')}<p>Verifique se o produto depende da audiência da marca e se a margem cobre aquisição e suporte.</p>
      <p>${esc(o.esforco)} · ${esc(o.epoca||'Sem data sazonal detectada')}</p>
      ${estado().perfil?.objetivo!=='volume'&&o.tipo==='arquivo'?'<p>Hipótese para devs · Teste se automatizar uma tarefa recorrente justificaria uma assinatura.</p>':''}
      ${botao('preco','Simular margem',o.preco||'')}</details></article>`).join('');
    return `<div class="linha entre"><b>${itens.length} resultados</b>${botao('aba','Comparar ('+escolhidas.size+'/4)','Comparar','sec')}</div>
    <div class="grupo">${linhas||'<p class="pad">Nenhuma oferta neste recorte. Confira as buscas e os filtros.</p>'}</div>
    ${limite<itens.length?botao('mais','Mostrar mais'):''}`;
  }
  function explorar() {
    const l=dados.itens.filter(o=>o.recentes);
    return `<div class="faixa">${[[l.length,'Ofertas recentes'],[l.filter(x=>x.novos30>=5).length,'Com 5+ anúncios novos'],[l.filter(x=>x.preco).length,'Com preço'],[l.filter(x=>x.rodadas>1).length,'Vistas em dias distintos']].map(([n,t])=>`<div><strong>${numero(n)}</strong>${t}</div>`).join('')}</div>
    <p class="fraco">Ofertas avaliadas, ordenadas pela sua nota. Recentes têm uma leitura nos últimos 14 dias. Evidência mede cobertura de dados. Vendas e gasto dos concorrentes são desconhecidos.</p>
    <div class="linha"><input type="search" id="pesquisa-radar" class="campo cresce" placeholder="Buscar marca, produto ou domínio" aria-label="Buscar oferta" value="${esc(busca)}">
    <select id="recorte" class="campo" aria-label="Filtrar">${Object.keys(filtros).map(k=>`<option ${k===(filtro||padrao())?'selected':''}>${k}</option>`).join('')}</select></div>
    <div id="achados" class="pilha">${lista()}</div>`;
  }
  function comparar() {
    const l = selecionadas();
    if (!l.length) return `<div class="grupo pad">Escolha até quatro ofertas em Explorar para comparar preço, texto e atividade.</div>`;
    const linhas = [
      ['Destino',o=>esc(destino(o))],['Preço',o=>valor(o.preco)+(o.recorrente?' / mês':'')],['Sua nota',o=>numero(o.sua)],['Evidência',o=>o.confianca+'/100'],
      ['Última leitura',o=>dia(o.ultimo)],['Anúncios',o=>o.anuncios],['Inícios em 30 dias',o=>o.novos30],['Vídeos',o=>o.videos],['Textos distintos',o=>o.familias],
      ['Funil',o=>esc(estado().funis[o.funil]||'—')],['Gancho',o=>esc(o.gancho)],['A conferir',o=>o.riscos.join(' ')||'Valide o custo de aquisição.'],
      ['Ações',o=>botao('preco','Simular',o.preco||'')+botao('alternar','Remover',esc(o.chave))]
    ];
    return tabela(['Comparativo',...l.map(o=>`<button class="nome" data-oferta="${esc(o.chave)}">${esc(o.nome)}</button>`)],linhas.map(([n,f])=>[n,...l.map(f)]))+botao('exportar','Exportar comparação em JSON');
  }
  function resultado(l) {
    const linhas = [['CPC','cpc'],['CPA sem tributo','cpa'],['CAC com tributo','cac'],['Margem após mídia no 1º ciclo','primeira'],['Margem acumulada antes da mídia','ltv'],['CPA máximo antes de fixos','empate'],['Saldo por cliente','saldo'],['Conversão de equilíbrio','equilibrio'],['Ciclo de retorno','retorno'],['Compras esperadas','clientes'],['Resultado após fixos','resultado']];
    return tabela(['Métrica','Conservador','Base','Favorável'],linhas.map(([nome,k])=>[nome,...l.map(c=>k==='retorno'?c[k]??'Fora do prazo':k==='clientes'?numero(c[k]):k==='equilibrio'?c[k]==null?'Inviável':numero(c[k])+'%':`<b class="${c[k]<0?'neg':''}">${valor(c[k])}</b>`)]));
  }
  async function simular() {
    simulacao ||= {...dados.premissas};
    const l = await api('simular',{valores:simulacao});
    return `<form id="contas" class="grupo pad pilha"><h2>Quanto cabe na aquisição?</h2>
    <div class="entradas">${numeros(campos,simulacao)}</div><div class="linha"><button class="bt">Calcular e salvar</button>${botao('calcular','Só calcular')}</div></form>
    <p class="fraco">Para uma compra única, use 1 ciclo. O cenário conservador aumenta o CPM em 25% e reduz CTR e conversão em 25%. O favorável faz o inverso. Percentuais incidem sobre a receita bruta. O upsell entra uma vez.</p>
    <div id="saldo" aria-live="polite">${resultado(l)}</div>`;
  }

  let paginaHistorico=0;
  function monitor() {
    const paginas=Math.max(1,Math.ceil(dados.buscas.length/50));
    paginaHistorico=Math.min(paginas-1,Math.max(0,paginaHistorico));
    const series = new Map(dados.series.map(x=>[x.termo,x]));
    return `<div class="grupo pad pilha"><h2>Repetir buscas</h2>
    ${estado().andamento.exemplo?'':`<div class="linha">
    <label><input type="checkbox" id="paginas-auto" ${dados.coleta.paginas?'checked':''}> Visitar páginas de venda</label>
    <label><input type="checkbox" id="midia-auto" ${dados.coleta.midia?'checked':''}> Baixar mídias automaticamente</label>
    ${botao('coleta','Salvar coleta')}</div>`}
    <p>O agendamento usa a data da última leitura e funciona com o servidor aberto. Ao ativá-lo, o coletor consulta a Meta e usa as opções de coleta salvas. Para repetir uma vez, enfileire e ligue o garimpo em Buscas.</p>
    <p class="fraco">Compare a quantidade observada na mesma busca em dias distintos. A biblioteca pode devolver amostras diferentes. Uma queda não confirma que os anúncios foram encerrados.</p>
    ${botao('buscas','Abrir Buscas')}</div>
    <div class="linha">${paginaHistorico?botao('paginar','Anterior',paginaHistorico-1):''}<b>Página ${paginaHistorico+1} de ${paginas}</b>${paginaHistorico+1<paginas?botao('paginar','Próxima',paginaHistorico+1):''}</div>
    ${dados.buscas.slice(paginaHistorico*50,paginaHistorico*50+50).map(t=>{
      const s=series.get(t.termo);
      const delta=s?.anterior!=null?s.n-s.anterior:null;
      const max=Math.max(...(s?.serie||[]).map(p=>p.n),1);
      return `<article class="grupo pad pilha"><div class="linha entre"><h3>${esc(t.termo)}</h3><small>${esc(t.estado)} · ${dia(t.lido_em)}</small></div>
      <p>${numero(t.lidos)} anúncios · ${delta==null?'Sem comparação entre dias':(delta>0?'+':'')+delta+' desde a leitura anterior'}</p>
      ${s?`<div class="barras">${s.serie.map(p=>`<i title="${dia(p.em)} · ${p.n}" style="height:${100*p.n/max}%"></i>`).join('')}</div>
      <details><summary>Histórico diário</summary>${tabela(['Data','Anúncios','Páginas anunciantes'],s.serie.map(p=>[dia(p.em),p.n,p.paginas]))}</details>`:''}
      ${s?.anunciantes.length?`<details><summary>Anunciantes nas duas últimas leituras</summary>
      ${tabela(['Página','Antes','Agora','IDs em comum'],s.anunciantes.map(a=>[esc(a.nome||a.pagina),a.anterior,a.atual,a.repetidos]))}</details>`:''}
      ${estado().andamento.exemplo?'':`<div class="linha"><select class="campo" aria-label="Intervalo de ${esc(t.termo)}">${[0,1,3,7,14].map(n=>`<option value="${n}" ${n===Number(t.dias)?'selected':''}>${n?'A cada '+n+' dia(s)':'Manual'}</option>`).join('')}</select>${botao('agendar','Salvar intervalo',esc(t.termo))}${t.estado!=='pendente'?botao('fila','Enfileirar',esc(t.termo)):''}</div>`}</article>`;
    }).join('')}`;
  }
  async function testes() {
    const ideias=await api('ideias');
    const matriz=ideias.itens.flatMap((x,i)=>[x.gancho,x.outro].map((gancho,j)=>({
      nome:'Teste '+(i+1)+' · '+x.angulo+' · Comparar abertura por CPA',
      variante:(j?'B':'A')+' · '+gancho, formato:x.formato, gancho
    })));
    const plano=matriz.map((m,i)=>[1+Math.floor(i/2)+(i%2?'B':'A'),esc(m.formato),esc(m.gancho),botao('preencher','Usar',esc(JSON.stringify(m)))]);
    return `<form class="grupo pad pilha" id="experimento"><h2>Registrar um teste de campanha</h2>
    <p>Altere um elemento por vez. Mantenha público, período e objetivo comparáveis entre A e B.</p>
    <label>Hipótese<input class="campo" name="nome" maxlength="150" placeholder="Uma demonstração no início reduz o CPA" required></label>
    <label>Variante<input class="campo" name="variante" maxlength="80" placeholder="A · Controle" required></label>
    <div class="entradas">${numeros(reais)}</div><button class="bt">Registrar resultado</button></form>
    <details class="grupo pad"><summary>Matriz A/B · três pares de anúncios</summary>
    <p>${ideias.exemplo?'Exemplo. Cadastre seu produto em Criar.':'Baseada no seu produto.'} Compare A e B do mesmo par mantendo o restante do roteiro igual. Acompanhe o CPA e confira a margem.</p>
    ${tabela(['Par','Formato','Gancho',''],plano)}</details>
    ${dados.testes.length?tabela(['Hipótese','Variante','CTR','Conversão','CPA','ROAS','Saldo',''],dados.testes.map(t=>[esc(t.nome)+'<br>'+dia(t.em)+(t.criativo?'<br><button class="nome" data-ia="abrir" data-id="'+esc(t.criativo)+'">Ver referência</button>':''),esc(t.variante),t.impressoes?numero(100*t.cliques/t.impressoes)+'%':'—',t.cliques?numero(100*t.vendas/t.cliques)+'%':'—',t.vendas?valor(t.gasto/t.vendas):'—',t.gasto?numero(t.receita/t.gasto)+'×':'—',valor(t.receita-t.custos-t.gasto),botao('excluir','Excluir',esc(t.id))]))+botao('exportar','Exportar resultados em JSON'):''}`;
  }
  const studio=estudio({api,esc,avisar,ir,teste:async(nome,variante,origem)=>{
    secao='Testes';
    await ir('radar',1);
    const f=$('#experimento');
    const ad=document.createElement('input');
    ad.type='hidden'; ad.name='criativo'; ad.value=origem; f.append(ad);
    f.elements.nome.value=nome.slice(0,150);
    f.elements.variante.value=variante.slice(0,80);
    f.elements.impressoes.focus();
  }});
  function tracao(){
    const lista=dados.itens.filter(simples);
    const altas=lista.filter(alta).sort((a,b)=>Number(b.movimento.estado.endsWith('sustentada'))-Number(a.movimento.estado.endsWith('sustentada'))||b.movimento.delta-a.movimento.delta);
    const temas=new Map();
    for(const o of lista){
      if(!temas.has(o.tema)) temas.set(o.tema,{paginas:new Set(),altas:new Set(),n:0});
      const t=temas.get(o.tema); t.n++;
      if(o.paginaId){t.paginas.add(o.paginaId);if(alta(o))t.altas.add(o.paginaId);}
    }
    const card=o=>{
      const m=o.movimento;
      return `<article class="grupo pad pilha"><div><button class="nome" data-oferta="${esc(o.chave)}">${esc(o.nome||o.dominio)}</button>
      <p>${esc(o.gancho||o.titulo)}</p></div><p>${esc([o.tema,o.formato,o.epoca,o.esforco].filter(Boolean).join(' · '))} · ${valor(o.preco)}</p>
      <p>${o.anuncios} anúncios na base · ${o.familias} textos · até ${o.dias} dias na última observação</p>
      <b>${esc(m?.estado||'Sem série comparável')} ${m?m.serie.join(' → '):''}</b>
      ${m?`<p>${esc(m.termo)} · ${m.antes?dia(m.desde)+' a ':''}${dia(m.em)}${m.antes?` · ${m.percentual}% · ${m.mantidos} mantidos · ${m.ausentes} ausentes · ${m.novos} novos na amostra, ${m.lancados} iniciados no período · ${m.textosNovos} textos novos`:''}</p>`:''}
      <div class="linha">${!estado().andamento.exemplo&&/^\d+$/.test(o.paginaId)?botao('seguir','Enfileirar página',o.paginaId):''}${botao('preco','Simular margem',o.preco||'')}</div></article>`;
    };
    return `<section id="tracao" class="pilha"><div class="grupo pad pilha"><h2>${altas.length} em expansão entre ${lista.length} candidatas</h2>
    <p>Compare a mesma página e destino na mesma busca, em leituras separadas por pelo menos 20 horas. Repita em Histórico após um e três dias. Enfileirar não inicia a coleta.</p>
    <p>Exigimos pelo menos 2 anúncios a mais, alta de 30% e retenção de metade dos IDs anteriores. Para expansão sustentada, exigimos duas altas, busca por página, 5 IDs ou mais, lançamento e texto novo. A primeira tela varia e não revela gasto, vendas ou lucro.</p></div>
    <details class="grupo pad" open><summary>Temas por páginas distintas</summary>${[...temas].sort((a,b)=>b[1].altas.size-a[1].altas.size||b[1].paginas.size-a[1].paginas.size).map(([k,t])=>`<p>${esc(k)} · ${t.n} ofertas · ${t.paginas.size} páginas · ${t.altas.size} com alta</p>`).join('')}<small>Uma página principal por oferta. Páginas podem ter o mesmo dono.</small></details>
    <h2>Expansão observada</h2>${altas.map(card).join('')||'<p>Nenhuma alta confirmada na amostra por enquanto.</p>'}
    <h2>Prioridades para investigar</h2><p>Até 15 ofertas por nota, uma por página e até três por tema. Cada uma tem ao menos dois anúncios e dois textos diferentes ou pelo menos 30 dias de atividade com dois anúncios. A lista completa fica em Explorar.</p>${lista.filter(o=>o.prioridade).map(card).join('')||'<p>Sem outras candidatas.</p>'}</section>`;
  }
  let premissasAf={comissao:50,credito:90,estorno:10,conversao:2,cpc:0.7,verba:150};
  function afiliados(){
    const camposAf={comissao:'Comissão líquida por venda válida (R$)',credito:'Compras aprovadas e atribuídas (%)',estorno:'Estornos entre as atribuídas (%)',conversao:'Clique → compra bruta (%)',cpc:'CPC com tributos (R$)',verba:'Teste com tributos (R$)'};
    return `<form class="grupo pad pilha" id="afiliados"><h2>Tráfego direto para produto digital</h2>
    <p>Exemplo editável. Antes de anunciar, confirme com o produtor o uso de tráfego pago, marca e criativos. Confira o destino do link, atribuição e acesso ao relatório de vendas.</p>
    <div class="entradas">${numeros(camposAf,premissasAf)}</div>${botao('afiliado','Calcular cenário','','sec')}<div id="retorno-af">${saldoAf()}</div></form>`;
  }
  function saldoAf(){
    const {comissao,credito,estorno,conversao,cpc,verba}=premissasAf;
    if(Math.max(credito,estorno,conversao)>100||!cpc||!conversao)return 'Confira os percentuais e informe CPC e conversão positivos.';
    const teto=comissao*credito/100*(1-estorno/100), clique=teto*conversao/100;
    return `<h2>${valor(clique)} por clique para empatar</h2><p>CPA máximo por compra bruta ${valor(teto)} · CPA projetado ${valor(cpc*100/conversao)}</p><p>Saldo esperado ${valor(verba*(clique/cpc-1))} · Com 25% menos conversão ${valor(verba*(clique*0.75/cpc-1))}</p><p>Use a comissão após custos por venda. O cálculo pressupõe custos fixos zero. O resultado real depende das comissões liberadas.</p>`;
  }
  const abas={Explorar:explorar,'Tração':tracao,Afiliados:afiliados,'Criativos IA':studio.abrir,Comparar:comparar,Simulador:simular,Histórico:monitor,Testes:testes};
  async function abrir() {
    dados = await api('radar');
    for (const k of escolhidas) if (!dados.itens.some(o=>o.chave===k)) escolhidas.delete(k);
    return topo('Radar',estado().andamento.exemplo?'Exemplo com dados fictícios':'Atividade publicitária e resultados das suas campanhas')+
      `<div id="lab" class="pilha"><div class="linha abas">${Object.keys(abas).map(a=>botao('aba',a,a,a===secao?'ativo':'nu')).join('')}</div>${await abas[secao]()}</div>`;
  }
  async function calcular(salvar) {
    const f=$('#contas'); if (!f.reportValidity()) return;
    const valores=Object.fromEntries(new FormData(f));
    const l=await api('simular',{valores,salvar});
    simulacao=valores;
    $('#saldo').innerHTML=resultado(l);
    if (salvar) avisar('Premissas salvas neste banco');
  }
  async function acao(b) {
    const {lab,valor:v}=b.dataset;
    if(lab==='afiliado'){
      const form=$('#afiliados'); if(!form.reportValidity()) return;
      premissasAf=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]));
      $('#retorno-af').innerHTML=saldoAf();return;
    }
    if (lab==='coleta') {
      await api('coleta',{paginas:$('#paginas-auto').checked,midia:$('#midia-auto').checked});
      return avisar('Opções salvas para os próximos lotes');
    }
    if (lab==='seguir') {
      const termo='pagina:'+v;
      const r=await api('termos',{novos:termo});
      if (!r.novos) await api('monitorar',{termo,agora:true});
      $('#folha').close();
      secao='Histórico';
      avisar('Anunciante na fila. Ligue o garimpo em Buscas.');
    }
    if (lab==='preencher') {
      const m=JSON.parse(v);
      const f=$('#experimento');
      f.elements.criativo?.remove();
      f.elements.nome.value=m.nome.slice(0,150);
      f.elements.variante.value=m.variante.slice(0,80);
      f.elements.impressoes.focus();
      return;
    }
    if (lab==='buscas') return ir('buscas');
    if (lab==='exportar') return baixar(secao,secao==='Testes'?dados.testes:selecionadas());
    if(lab==='paginar') paginaHistorico=Number(v);
    if (lab==='aba') secao=v;
    if (lab==='mais') { limite+=20; $('#achados').innerHTML=lista(); return; }
    if (lab==='calcular') return calcular(false);
    if (lab==='preco') {
      simulacao={...(simulacao||(await api('radar')).premissas)};
      if (+v>0) simulacao.preco=+v; else avisar('Sem preço confirmado. Informe o ticket.');
      secao='Simulador'; $('#folha').close();
    }
    if (lab==='alternar'||lab==='adicionar') {
      if (lab==='alternar'&&escolhidas.has(v)) escolhidas.delete(v);
      else if (!escolhidas.has(v)&&escolhidas.size>=4) return avisar('Compare até quatro ofertas');
      else escolhidas.add(v);
      if (lab==='adicionar') { $('#folha').close(); secao='Comparar'; }
      else if (secao==='Explorar') { $('#achados').innerHTML=lista(); return; }
    }
    if (lab==='agendar'||lab==='fila') {
      await api('monitorar',{termo:v,dias:Number(b.parentElement.querySelector('select').value),agora:lab==='fila'});
      avisar(lab==='fila'?'Na fila. Ligue o garimpo em Buscas.':'Intervalo salvo');
    }
    if (lab==='excluir') {
      if (!confirm('Excluir este resultado?')) return;
      await api('experimento',{remover:v});
    }
    await ir('radar',1);
    if (['aba','preco','adicionar'].includes(lab)) scrollTo(0,0);
  }
  document.addEventListener('input',e=>{
    if (e.target.id==='pesquisa-radar'||e.target.id==='recorte') {
      busca=$('#pesquisa-radar').value; filtro=$('#recorte').value; limite=20; $('#achados').innerHTML=lista();
    }
    if(e.target.closest('#afiliados')) $('#retorno-af').textContent='Calcule novamente após alterar os dados.';
    if (e.target.closest('#contas')) $('#saldo').textContent='Premissas alteradas. Calcule para atualizar.';
  });
  document.addEventListener('submit',async e=>{
    try {
      if (e.target.id==='contas') await calcular(true);
      if (e.target.id==='experimento') { await api('experimento',Object.fromEntries(new FormData(e.target))); await ir('radar',1); }
    } catch(err) { avisar(err.message); }
  });
  return {abrir,acao,ia:b=>{secao='Criativos IA';return studio.acao(b);}};
}
