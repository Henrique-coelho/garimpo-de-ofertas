const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../src/perfil'),{selecionar}=require('../src/descoberta');
test('fila de 3600 buscas intercala formatos, períodos e públicos sem duplicatas',()=>{
 const r=P.limpar({objetivo:'volume',tamanho:'3600',concorrentes:'12345678\n12345678',palavras:{categoria:'Kit Digital, KIT digital, kit  digital'}});
 const l=P.termos(r).map(([t])=>t);
 assert.equal(l[0],'pagina:12345678');
 assert.equal(l.length,3600);
 assert.equal(new Set(l.map(t=>t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' '))).size,3600);
 assert.ok(l.includes('novo:atividades alfabetização'));
 assert.ok(l.includes('vídeo personalizado bebê'));
 assert.ok(l.every(x=>x.length<120));
 assert.deepEqual(P.termos(r).map(([t])=>t),l);
});
test('prioridades por nota evitam concentração e sinais insuficientes',()=>{
 const o={apta:1,recentes:1,anuncios:2,familias:2,dias:0,tema:'Educação'};
 const lista=[{...o,anuncios:1,paginaId:'x'},{...o,recentes:0,paginaId:'y'},...['a','a','b','c','d'].map(paginaId=>({...o,paginaId})),{...o,tema:'Festa',familias:1,dias:30,paginaId:'e'}];
 assert.deepEqual(selecionar(lista).map(x=>x.paginaId),['a','b','c','e']);
});
