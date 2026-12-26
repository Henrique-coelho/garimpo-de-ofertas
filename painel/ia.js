const nomes={formato:'Formato',abertura:'Primeiros segundos',textoVisivel:'Texto lido na tela',publico:'Público provável',promessa:'Promessa',mecanismo:'Como funciona',prova:'Evidência apresentada',objecao:'Objeção',chamada:'Chamada para ação',coerencia:'Anúncio e página',risco:'Por que pode falhar',hipotese:'Hipótese de teste',ganchoA:'Abertura A',ganchoB:'Abertura B',roteiro:'Roteiro sugerido'};
const tempo=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const $=s=>document.querySelector(s);

export function estudio({api,esc,avisar,ir,teste}) {
  const marcados=new Set();
  let confronto='', base, atual='', busca='', filtro='Tudo', pagina=30, relogio, analise, voz=true, adaptar=false;
  const bt=(k,n,v='',cl='neutro')=>`<button type="button" class="bt ${cl}" data-ia="${k}" data-id="${esc(v)}">${n}</button>`;
  const link=x=>'/midia/'+encodeURIComponent(x);
  function status(s) {
    return `<div class="linha entre"><b>${esc(s.etapa)} ${s.total?' · '+s.feitos+'/'+s.total:''}</b>
      ${s.ativo?bt('parar','Cancelar'):''}</div>
      ${s.ativo?`<progress max="${s.total||1}" value="${s.feitos}"></progress>`:''}
      ${s.falhas.length?`<p class="neg" role="alert">${esc(s.falhas.slice(0,4).join(' · '))}</p>`:''}`;
  }
  function acompanhar() {
    clearTimeout(relogio);
    relogio=setTimeout(async()=>{
      if(!$('#ia-status')) return;
      try {
        const s=await api('iaEstado');
        if(!$('#ia-status')) return;
        $('#ia-status').innerHTML=status(s);
        if(s.ativo) acompanhar();
        else { confronto=''; marcados.clear(); await ir('radar',1); }
      } catch(e) { avisar(e.message); }
    },5000);
  }
  function grade() {
    const l=base.itens.filter(x=>[x.pagina,x.titulo,x.id].join(' ').toLowerCase().includes(busca.toLowerCase())&&
      (filtro==='Tudo'||(filtro==='Vídeos'&&x.filme)||(filtro==='Imagens'&&!x.filme)||(filtro==='Analisados'&&x.em)||
       (filtro==='Sem análise'&&!x.em)||(filtro==='Semelhantes'&&x.repeticoes>1)||(filtro==='Selecionados'&&marcados.has(x.id))));
    if(filtro==='Semelhantes') l.sort((a,b)=>b.repeticoes-a.repeticoes||a.grupo.localeCompare(b.grupo));
    return `<div class="linha entre"><b>${l.length} peças</b><div class="linha">${bt('comparar','Comparar relatórios')}${bt('lote','Analisar seleção ('+marcados.size+'/10)','','sec')}</div></div><div id="confronto">${confronto}</div>
    <div class="vitrine">${l.slice(0,pagina).map(x=>`<article class="grupo">
      <button data-ia="abrir" data-id="${esc(x.id)}" class="capa">
      ${x.foto?`<img loading="lazy" src="${link(x.foto)}" alt="">`:''}
      <span>${x.filme?'▶ '+(x.duracao?tempo(x.duracao):'Vídeo'):'Imagem'}</span>
      <b class="uma">${esc(x.pagina)}</b></button>
      <div class="ia-legenda"><small class="corta">${esc(x.titulo)}</small>
      <small>${x.variacoes} var. ${x.repeticoes>1?' · '+x.repeticoes+' parecidos':''}</small>
      <label><input type="checkbox" data-marcar="${esc(x.id)}" ${marcados.has(x.id)?'checked':''}> ${x.em?x.desatualizado?'Revisar análise':'Analisado':'Selecionar'}</label></div>
    </article>`).join('')}</div>${pagina<l.length?bt('mais','Mostrar mais'):''}`;
  }
  function ficha(x) {
    if(!x) return '';
    const a=analise, info=a?.info;
    const similares=base.itens.filter(y=>y.id!==x.id && y.grupo && y.grupo===x.grupo);
    return `<article class="grupo pad pilha" id="ficha-ia">
      <div class="linha entre"><h2>${esc(x.pagina)}</h2>${bt('voltar','Voltar à biblioteca')}</div>
      <div class="ia-corpo"><div>${x.filme?`<video controls preload="metadata" src="${link(x.filme)}"></video>`:`<img alt="Criativo selecionado" src="${link(x.foto)}">`}</div>
      <div class="pilha"><h3>${esc(x.titulo)}</h3><small>ID ${esc(x.id)} · ${x.variacoes} variações</small>
      ${x.desatualizado?'<b class="neg">O material mudou desde a última análise.</b>':''}
      ${info?`<p>${info.largura} × ${info.altura} px ${info.duracao?' · '+tempo(info.duracao)+' · '+info.cortes.length+' mudanças visuais estimadas':''}</p>
      <p class="fraco">${esc(a.modelo)} · ${new Date(a.em).toLocaleString('pt-BR')} ${a.produto?' · '+esc(a.produto):''}</p>`:''}
      <div class="linha">${bt('uma',a?'Refazer análise':'Analisar com IA',x.id,'sec')}
      ${a?bt('exportar','Baixar relatório'):''}
      ${x.chave?`<button class="bt neutro" data-oferta="${esc(x.chave)}">Ver oferta</button>`:''}</div>
      ${similares.length?`<h3>Possíveis variações visuais</h3><div class="linha">${similares.slice(0,12).map(y=>bt('abrir',esc(y.pagina)+' · '+y.id.slice(-5),y.id)).join('')}</div>`:''}</div></div>
      ${a?`${info.duracao?`<h3>Quadros analisados</h3><div class="quadros">${info.quadros.map(q=>`<button data-ia="tempo" data-id="${q.t}"><img src="data:image/jpeg;base64,${q.jpg}" alt="">${q.t}s</button>`).join('')}</div>
      <details><summary>Transcrição e ritmo</summary><p>${esc(info.aviso)||(info.fala?.length?'':info.fala?'Nenhuma fala detectada.':info.audio?'Transcrição desativada.':'Sem faixa de áudio.')}</p>
      ${(info.fala||[]).map(s=>`<p>${bt('tempo',tempo(s.t),s.t,'nu')} ${esc(s.texto)}</p>`).join('')}
      <p>Mudanças de cena estimadas por contraste entre amostras. Movimento ou flashes podem gerar marcações.</p><div class="linha">${info.cortes.slice(0,35).map(t=>bt('tempo',t+'s',t)).join('')}</div></details>`:''}
      <h2>Leitura estratégica</h2><p class="fraco">Confira as hipóteses nos quadros e na fala. O modelo pode confundir os quadros reunidos para análise com a edição original e errar texto, tempo ou contexto. Não há dados de venda do anunciante.</p>
      <div class="parecer">${Object.entries(nomes).map(([k,n])=>`<section><h3>${n}</h3><p>${esc(a.leitura[k])}</p></section>`).join('')}</div>
      <div class="linha">${bt('teste','Registrar variante A','A','sec')}${bt('teste','Registrar variante B','B','sec')}</div>`:''}
    </article>`;
  }
  async function abrir() {
    base=await api('iaBiblioteca');
    const x=base.itens.find(i=>i.id===atual);
    analise=x?.em?await api('iaLaudo?id='+encodeURIComponent(x.id)):null;
    if(base.tarefa.ativo) acompanhar();
    return `<div id="estudio" class="pilha"><div class="grupo pad pilha"><div class="linha entre"><h2>Estúdio de criativos</h2>
      <b>${base.online?'● IA local disponível':'IA local indisponível'} · ${esc(base.modelo)}</b></div>
      <p>${base.itens.filter(x=>x.indice).length}/${base.itens.length} indexados · ${base.itens.filter(x=>x.em).length} analisados · ${new Set(base.itens.filter(x=>x.repeticoes>1).map(x=>x.grupo)).size} grupos semelhantes</p>
      <p class="fraco">A IA usa o texto e a página salvos, a imagem ou até cinco quadros e a fala opcional dos primeiros 120 s. O processamento fica neste computador.</p>
      <div class="linha"><label><input type="checkbox" id="ia-voz" ${voz?'checked':''}> Transcrever em português</label>
      <label><input type="checkbox" id="ia-adaptar" ${adaptar?'checked':''}> Adaptar ideias ao meu produto</label>
      ${bt('indice','Indexar pendentes')}${bt('atualizar','Atualizar')}</div>
      <div id="ia-status" role="status">${status(base.tarefa)}</div></div>
      ${x?ficha(x):`<div class="linha"><input id="ia-busca" class="campo cresce" placeholder="Pesquisar marca, anúncio ou ID" aria-label="Buscar criativo" value="${esc(busca)}">
      <select id="ia-filtro" class="campo" aria-label="Tipo de criativo">${['Tudo','Vídeos','Imagens','Analisados','Sem análise','Semelhantes','Selecionados'].map(f=>`<option ${f===filtro?'selected':''}>${f}</option>`).join('')}</select></div>
      <div class="pilha" id="grade-ia">${base.itens.length?grade():'Sem mídias guardadas. As peças aparecem após a coleta.'}</div>`}</div>`;
  }
  document.addEventListener('input',e=>{
    const x=e.target;
    if(x.id==='ia-voz') voz=x.checked;
    if(x.id==='ia-adaptar') adaptar=x.checked;
    if(x.id==='ia-busca'||x.id==='ia-filtro'){
      busca=$('#ia-busca').value; filtro=$('#ia-filtro').value; pagina=30; $('#grade-ia').innerHTML=grade();
    }
    if(x.dataset.marcar){
      confronto=''; $('#confronto').innerHTML='';
      if(x.checked && marcados.size>=10){x.checked=false;return avisar('Escolha até 10 anúncios');}
      if(x.checked) marcados.add(x.dataset.marcar); else marcados.delete(x.dataset.marcar);
      $('[data-ia=lote]').textContent='Analisar seleção ('+marcados.size+'/10)';
    }
  });
  async function acao(b) {
    const {ia,id}=b.dataset;
    if(ia==='comparar'){
      const ids=[...marcados].filter(id=>base.itens.some(x=>x.id===id&&x.em));
      if(ids.length<2||ids.length>4||ids.length!==marcados.size) return avisar('Marque de 2 a 4 peças já analisadas.');
      const rel=await Promise.all(ids.map(id=>api('iaLaudo?id='+encodeURIComponent(id))));
      confronto=`<div class="rolar"><table><thead><tr><th>Comparação</th>${ids.map(id=>`<th>${bt('abrir',esc(base.itens.find(x=>x.id===id).pagina)+' · '+id.slice(-5),id)}</th>`).join('')}</tr></thead><tbody>
      ${['formato','abertura','publico','promessa','prova','chamada','risco','hipotese'].map(k=>`<tr><th>${nomes[k]}</th>${rel.map(r=>`<td>${esc(r.leitura[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      $('#confronto').innerHTML=confronto;
      return;
    }
    if(ia==='tempo'){const v=$('#ficha-ia video'); v.currentTime=Number(id); v.scrollIntoView({block:'center'});return;}
    if(ia==='mais'){pagina+=30;$('#grade-ia').innerHTML=grade();return;}
    if(ia==='teste') return teste(analise.leitura.hipotese,id+' · '+analise.leitura['gancho'+id],atual);
    if(ia==='exportar'){
      const a=document.createElement('a');
      const txt=['Criativo '+atual,analise.em,analise.modelo,...Object.entries(nomes).map(([k,n])=>n+'\n'+analise.leitura[k]),...(analise.info.fala||[]).map(x=>tempo(x.t)+' '+x.texto)].join('\n\n');
      a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'})); a.download='criativo-'+atual+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return;
    }
    if(ia==='abrir') { atual=id; $('#folha').close(); }
    if(ia==='voltar') atual='';
    if(ia==='parar') await api('iaParar',{});
    if(['indice','lote','uma'].includes(ia)) {
      if(ia==='lote'&&!marcados.size) return avisar('Selecione as peças primeiro.');
      await api('iaIniciar',{indexar:ia==='indice',ids:ia==='uma'?[id]:[...marcados],voz,adaptar});
    }
    await ir('radar',1);
    if(ia==='abrir'||ia==='voltar') scrollTo(0,0);
  }
  return {abrir,acao};
}
