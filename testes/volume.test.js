const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
process.env.DADOS=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'tracao-'));
const {db,ler,gravar}=require('../src/banco');
const V=require('../src/volume'),D=require('../src/diagnostico'),R=require('../src/ritmo'),P=require('../src/perfil');
const {registrar}=require('../src/historico');
const dia=86400000, agora=Date.now();
const linha=(id,tempo,link='site.com')=>{
  const a=[];a[0]=String(id);a[1]='12345678';a[6]=Math.floor(tempo/1000);a[7]=100;a[10]='arte '+id;a[13]='https://'+link;a[14]=link;return a;
};
test('expansão requer repetição com retenção, lançamentos e textos distintos',()=>{
  const termo='pagina:12345678';
  for(let i=1;i<=8;i++) db.prepare('INSERT INTO oferta_ad VALUES(?,?)').run('oferta',String(i));
  function rodada(d,ids,alvo){
    const em=agora-d*dia;
    registrar(termo,ids.map(id=>linha(id,em-10000,alvo)),new Date(em).toISOString());
    return V.tendencias().get('oferta');
  }
  assert.equal(rodada(6,[1,2]).estado,'Primeira leitura');
  assert.equal(rodada(5.9,[1,2,3,4]).estado,'Primeira leitura');
  assert.equal(rodada(4,[1,2,3,4,5,6]).estado,'Expansão observada');
  const e=rodada(3,[1,2,3,4,5,6,7,8]);
  assert.equal(e.estado,'Expansão sustentada');assert.equal(e.mantidos,6);assert.equal(e.lancados,2);
  rodada(2,[9],'outro.com');
  assert.equal(rodada(1,[1,2]).estado,'Primeira leitura');
  assert.equal(rodada(0,[3,4,5,6]).estado,'Alta inconclusiva');
});
test('distingue zero explícito, falha de leitura, login e recusa HTTP',()=>{
  assert.equal(D.classificar('0 resultados',0).codigo,'vazio');
  assert.equal(D.classificar('1.000 resultados',0).codigo,'incerto');
  assert.equal(D.classificar('fazer login para continuar',0).codigo,'login');
  assert.equal(D.classificar('temporariamente bloqueado',3).codigo,'ok');
  assert.equal(D.resposta({url:'https://fakefacebook.com/graphql',status:429}),null);
  const http=D.resposta({url:'https://www.facebook.com/api/graphql/',status:429,headers:{'Retry-After':'180'}});
  assert.equal(D.classificar('0 resultados',2,http).codigo,429);
  const falha=D.resposta({url:'https://www.facebook.com/ads/library/?q=privado',status:403},'Document');
  assert.equal(falha.etapa,'Documento · Página da Biblioteca');
  D.registrar({...falha,n:30});
  assert.equal(ler('diagnosticos')[0].parcial,true);
  assert.equal(JSON.stringify(ler('diagnosticos')).includes('privado'),false);
  gravar('trava',agora+dia);assert.equal(R.situacao('busca').espera,0);
  D.registrar({codigo:'incerto'});assert.equal(R.situacao('busca').trava,0);
  D.registrar(http);assert.ok(R.situacao('busca').trava>=agora+180000);
  assert.equal(ler('agendaPausada'),true);
});
test('aceita só a substituição automática confirmada pelo documento final e pelos IDs visíveis',()=>{
  const frame={id:'principal',loaderId:'novo'},tela='IDs 12345678 e 98765432',ids=['12345678','98765432'];
  const url='https://www.facebook.com/ads/library/?q=kit';
  const a={url,tipo:'Document',quadro:frame.id,loader:'velho',codigo:403,erro:D.resposta({url,status:403},'Document')};
  const b={url,tipo:'Document',quadro:frame.id,loader:'novo',codigo:200};
  const codigo=(l,t=tela)=>D.conferir(l,frame,t,ids).codigo;
  assert.equal(codigo([a,b]),'ok');
  for(const l of [[a],[a,{...b,url:url+'2'}],[a,{...b,quadro:'outro'}],[a,{...b,loader:'errado'}],[a,b,a],[a,b,{...a,tipo:'XHR'}],[{...a,erro:{codigo:403,retry:60}},b]])assert.equal(codigo(l),403);
  assert.deepEqual(D.conferir([a,b],frame,'12345678',ids).confirmados,['12345678']);
  assert.equal(codigo([a,b],'87654321'),403);
  assert.equal(D.conferir([a,b],frame,'0 resultados',[]).codigo,'vazio');
  assert.equal(D.conferir([a,b],frame,'',[]).codigo,403);
  assert.equal(codigo([a,b],'temporariamente bloqueado '+tela),403);
  assert.equal(codigo([a,b,{erro:{codigo:429,retry:10}}]),429);
});
test('prioriza página, kits e planilhas e exclui suporte e risco técnico',()=>{
  const p=P.limpar({objetivo:'volume',concorrentes:'12345678',tamanho:'400'});
  const termos=P.termos(p).map(x=>x[0]);
  assert.equal(termos[0],'pagina:12345678');assert.equal(new Set(termos).size,400);
  for(const texto of ['PDF para pacientes','mentoria com ebook','modelos prontos de anamnese','sem Canva'])assert.equal(V.classificar({texto}).apta,false);
  for(const texto of ['planilha de preço','guia em PDF','convites editáveis'])assert.equal(V.classificar({texto}).apta,true);
});
