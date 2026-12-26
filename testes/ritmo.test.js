const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
process.env.DADOS=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'ritmo-'));
const {reservar,situacao,suspender}=require('../src/ritmo.js');
const {ler}=require('../src/banco.js');
test('intervalo original sobrevive a reinício e permite mais de 12 buscas',()=>{
  let t=Date.now();
  for(let i=0;i<30;i++) {
    assert.equal(reservar('busca',t).espera,0);
    require('../src/ritmo.js').concluirBusca(t+8000);
    delete require.cache[require.resolve('../src/ritmo.js')];
    const proxima=require('../src/ritmo.js').situacao('busca',t+8000);
    assert.ok(proxima.espera>=25000 && proxima.espera<=45000);
    assert.ok(reservar('busca',proxima.ate-1).espera>0);
    t=proxima.ate;
  }
});
test('limite de mídia e pausa global respeitam espera maior pedida pelo servidor',()=>{
  const agora=Date.now();
  assert.equal(reservar('midia',agora).espera,0);
  assert.equal(reservar('midia',agora+1000).espera,29000);
  suspender(90000);
  for (const tipo of ['busca','pagina','midia']) assert.ok(situacao(tipo,agora).espera>=90000000);
  assert.ok(ler('agendaPausada'));
});
