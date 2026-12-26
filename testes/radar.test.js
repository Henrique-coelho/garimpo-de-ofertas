const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
process.env.DADOS = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'radar-'));
const { db } = require('../src/banco.js');
const { destino, idade, frequencia, familia, DIA } = require('../src/sinais.js');
const { calcular, cenarios } = require('../src/economia.js');
const { registrar, evolucao, agendar } = require('../src/historico.js');
const { monitorar, experimento, auditar } = require('../src/laboratorio.js');
const { agrupar } = require('../src/agrupar.js');
const hoje=Date.now(), data=d=>new Date(hoje-d*DIA).toISOString();

test('idade para na última leitura e dados antigos saem da régua',()=>{
  const a={inicio:(hoje-DIA*120)/1000,visto_em:data(117)};
  assert.equal(idade(a,hoje),0);
  assert.equal(idade({...a,visto_em:data(7)},hoje),113);
  assert.equal(idade({inicio:a.inicio}),0);
});
test('uma busca vazia ou pequena não indica espaço de mercado',()=>{
  assert.equal(frequencia(0,0),'inconclusivo');
  assert.equal(frequencia(14,14),'inconclusivo');
  assert.equal(frequencia(20,1),'livre');
  assert.equal(frequencia(20,6),'saturado');
});
test('separa rotas, ignora rastreamento e consolida textos semelhantes',()=>{
  assert.equal(destino('https://site.test/a/?fbclid=x&sku=07&utm_source=y#x'),'/a?sku=07');
  assert.equal(familia('AÇÃO! https://x.com/42'),'acao');
  const inserir=db.prepare('INSERT INTO ads(id,page_id,pagina,inicio,variacoes,titulo,texto,descricao,link,dominio,video,img,avatar,categoria,visto_em) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  for(const [id,rota,t] of [['1','kit','Kit R$ 47'],['2','curso','Curso R$ 497'],['3','kit?utm_source=x','Kit R$ 47']]){
    inserir.run(id,'p','Marca',Math.floor(hoje/1000)-90*86400,6,t,t,'','https://site.test/'+rota,'site.test','','','','',data(0));
  }
  for(let i=0;i<2;i++) assert.deepEqual(agrupar(),{anuncios:3,ofertas:2});
  assert.deepEqual(db.prepare('select preco,anuncios from ofertas order by preco').all().map(x=>[x.preco,x.anuncios]),[[47,2],[497,1]]);
  assert.equal(auditar('site.test/kit').familias[0].n,2);
});
test('histórico compara o último conjunto de cada dia por termo',()=>{
  const l=id=>[id,'p',null,null,null,null,null,5];
  registrar('kit',[l('1')],data(3));
  registrar('kit',[l('1')],data(0));
  registrar('kit',[l('1'),l('3')],data(0));
  const [e]=evolucao();
  assert.equal(e.anunciantes[0].repetidos,1); assert.equal(e.n,2); assert.equal(e.anterior,1); assert.equal(e.serie.length,2);
  agrupar();
  assert.equal(db.prepare('select rodadas from sinais where chave=?').get('site.test/kit').rodadas,2);
});
test('apenas buscas escolhidas vencidas voltam à fila',()=>{
  db.prepare("insert into termos values('kit','teste',1,'lido','',2,?)").run(data(5));
  assert.equal(agendar(),0);
  monitorar({termo:'kit',dias:3});
  assert.equal(agendar(),1); assert.equal(agendar(),0);
  assert.throws(()=>monitorar({termo:'kit',dias:2}));
});
test('CAC, receita incremental, retenção, custos e perdas',()=>{
  const c=calcular({preco:100,cpm:20,ctr:2,conversao:1,taxa:0,imposto:0,anuncio:10,extra:20,entrega:10,churn:50,meses:2,verba:110,fixo:5});
  assert.equal(c.cpa,100); assert.equal(c.ltv,155); assert.ok(Math.abs(c.resultado-40)<1e-8);
  assert.throws(()=>calcular({ctr:0})); assert.throws(()=>calcular({churn:101}));
  const [ruim,base,bom]=cenarios({preco:47});
  assert.ok(ruim.cpa>base.cpa && bom.cpa<base.cpa && base.saldo<0);
});
test('testes validam contagens e permitem excluir um registro',()=>{
  const t={nome:'A',impressoes:10,cliques:3,vendas:0,receita:0,custos:0,gasto:10};
  assert.throws(()=>experimento({...t,vendas:4}));
  const [r]=experimento(t);
  assert.deepEqual(experimento({remover:r.id}),[]);
});
