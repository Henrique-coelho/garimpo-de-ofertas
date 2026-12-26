const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
process.env.DADOS=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'ritmo-'));
const {reservar,situacao,suspender}=require('../src/ritmo.js');
const {ler}=require('../src/banco.js');
test('uma busca a cada cinco minutos e doze por janela móvel, inclusive após reinício',()=>{
  const inicio=Date.now();
  for(let i=0;i<12;i++) {
    const t=inicio+300000*i;
    assert.equal(reservar('busca',t).espera,0);
    assert.ok(reservar('busca',t+299999).espera>0);
  }
  delete require.cache[require.resolve('../src/ritmo.js')];
  const outro=require('../src/ritmo.js');
  assert.equal(outro.situacao('busca',inicio+86399999).restam,0);
  assert.equal(outro.reservar('busca',inicio+86400000).espera,0);
});
test('limite de mídia e pausa global respeitam espera maior pedida pelo servidor',()=>{
  const agora=Date.now();
  assert.equal(reservar('midia',agora).espera,0);
  assert.equal(reservar('midia',agora+1000).espera,29000);
  suspender(90000);
  for (const tipo of ['busca','pagina','midia']) assert.ok(situacao(tipo,agora).espera>=90000000);
  assert.ok(ler('agendaPausada'));
});
