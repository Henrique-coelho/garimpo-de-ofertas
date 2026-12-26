const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
process.env.DADOS=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ia-teste-'));
const {db}=require('../src/banco.js');
const {parecidos,agruparVisuais,local}=require('../src/visao.js');
const ia=require('../src/inteligencia.js');
const q={contraste:21,rgb:[80,90,100],hash:'0000ffff0000ffff'};
const foto={quadros:[q]};
test('a biblioteca só aceita nomes locais gerados pelo coletor',()=>{
  assert.equal(local('../1.jpg'),null);
  assert.equal(local('https://site/1.jpg'),null);
  assert.equal(local('1.png'),null);
  assert.throws(()=>ia.iniciar({ids:['../../teste']}));
  assert.throws(()=>ia.iniciar({ids:Array(11).fill('1')}));
  assert.throws(()=>ia.laudo('nao existe'));
});
test('agrupa variações próximas e rejeita telas lisas e cores distintas',()=>{
  const l=[q,{...q,hash:'0000ffff0000fffd'},{...q,contraste:1},{...q,rgb:[220,220,220]}].map((v,i)=>({id:String(i),info:{quadros:[v]}}));
  agruparVisuais(l);
  assert.deepEqual(l.map(x=>x.repeticoes),[2,2,1,1]);
});
test('um vídeo exige duração próxima e três quadros correspondentes',()=>{
  const a={duracao:20,quadros:[q,q,q,q]};
  assert.ok(parecidos(a,{...a,duracao:21}));
  assert.ok(!parecidos(a,{...a,duracao:30}));
  assert.ok(!parecidos(a,{...a,quadros:[q,q]}));
  assert.ok(!parecidos(a,foto));
});
test('saída truncada não passa e falhas preservam o último relatório',()=>{
  assert.throws(()=>ia.validar({formato:'teste'}));
  db.prepare("insert into laudos values('1','v','hoje',?)").run(JSON.stringify({modelo:'teste'}));
  assert.equal(ia.laudo('1').modelo,'teste');
});
