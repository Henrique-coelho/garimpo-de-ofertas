// Abre o painel de exemplo num navegador de verdade e passa pelas telas. Não acessa a Meta.
const test = require('node:test'); const assert = require('node:assert'); const os = require('node:os'); const path = require('node:path'); const fs = require('node:fs'); const { spawn } = require('node:child_process');
const { abrir, espera } = require('../src/navegador.js');
test('o painel abre no navegador e todas as telas aparecem sem erro', { timeout: 90000 }, async () => {
  const porta = 40000 + Math.floor(Math.random() * 9000); const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'garimpo-teste-'));
  const p = spawn(process.execPath, ['--no-warnings', path.join(__dirname, '../src/servidor.js'), '--exemplo'], { env: { ...process.env, DADOS: dados, PORT: String(porta) }, stdio: ['ignore', 'pipe', 'inherit'] }); let nav;
  try {
    await new Promise((ok, nao) => { p.stdout.once('data', ok); p.once('exit', () => nao(new Error('o servidor não abriu'))); });
    nav = await abrir(); const aba = await nav.aba({ largura: 390, altura: 844, movel: true }); const erros = []; aba.ouvir((d) => { if (d.method === 'Runtime.exceptionThrown') erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); });
    const h1 = async (tela, texto) => { await aba.cmd('Page.navigate', { url: `http://localhost:${porta}/#${tela}` }); for (let i = 0; i < 60; i++) { const t = await aba.avaliar("document.querySelector('main h1')?.textContent"); if (t === texto) return; await espera(150); } assert.fail(`a tela ${tela} não abriu`); };
    for (const [t, n] of [['voce', 'Pra você'], ['ofertas', 'Ofertas'], ['anuncios', 'Anúncios'], ['mercado', 'Mercado'], ['criar', 'Criar'], ['buscas', 'Buscas']]) { await h1(t, n); assert.equal(await aba.avaliar('document.documentElement.scrollWidth<=innerWidth'), true, `${n} rola pro lado no celular`); }
    await h1('radar','Radar');
    async function clicar(seletor, alvo) {
      assert.ok(await aba.avaliar('!!document.querySelector('+JSON.stringify(seletor)+')'), seletor);
      await aba.avaliar('document.querySelector('+JSON.stringify(seletor)+').click()');
      for (let i=0; i<50; i++) {
        if (await aba.avaliar('!!document.querySelector('+JSON.stringify(alvo)+')')) return;
        await espera(100);
      }
      assert.fail(alvo);
    }
    const cabe = async () => assert.equal(await aba.avaliar('document.documentElement.scrollWidth<=innerWidth'),true,'Radar excedeu a tela');
    await cabe();
    await clicar('[data-valor="Tração"]','#tracao');
    await cabe();
    await clicar('[data-valor=Afiliados]','#afiliados');
    await clicar('[data-lab=afiliado]','#retorno-af h2');
    assert.ok(await aba.avaliar("document.querySelector('#retorno-af').innerText.includes('0,81')"));
    await cabe();
    await clicar('[data-valor="Criativos IA"]','#estudio');
    await cabe();
    await clicar('[data-valor=Explorar]','#achados');
    await clicar('[data-lab=alternar]','#achados .leitura .sec');
    await clicar('#achados [data-valor=Comparar]','#lab table');
    await cabe();
    await clicar('#lab td [data-lab=preco]','#contas');
    await cabe();
    await clicar('#contas button','#saldo table');
    await clicar('[data-valor=Histórico]','#lab [data-lab=buscas]');
    await cabe();
    await clicar('[data-valor=Testes]','#experimento');
    await aba.avaliar("document.querySelectorAll('#experimento input').forEach(x=>x.value='1')");
    await aba.avaliar("document.querySelector('[data-lab=preencher]').click()");
    assert.ok(await aba.avaliar("document.querySelector('[name=variante]').value.startsWith('A')"));
    await clicar('#experimento button','[data-lab=excluir]');
    await cabe();
    await clicar('[data-valor=Explorar]','#achados');
    await clicar('#achados [data-oferta]','dialog[open] .aud');
    await clicar('[data-lab=adicionar]','#lab table');
    // a foto escolhida no formulário encolhe, fica guardada e entra na página
    await h1('criar', 'Criar'); const { result: { root } } = await aba.cmd('DOM.getDocument'); const { result: { nodeId } } = await aba.cmd('DOM.querySelector', { nodeId: root.nodeId, selector: '#p-foto' });
    await aba.cmd('DOM.setFileInputFiles', { nodeId, files: [path.join(__dirname, '../modelos/gente/cartaz.webp')] }); let guardou = false;
    for (let i = 0; i < 60 && !guardou; i++) { await espera(150); guardou = await aba.avaliar("Boolean(document.querySelector('.sua-foto')?.naturalWidth)"); } assert.ok(guardou, 'a foto não apareceu no formulário');
    assert.equal(await aba.avaliar("fetch('/previa?modelo=historia').then((r) => r.text()).then((t) => t.includes('data:image/jpeg') && !t.includes('data:image/webp'))"), true);
    assert.deepEqual(erros, []);
  } finally { nav?.fechar(); p.kill(); }
});
