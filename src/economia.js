// Valores por pedido aprovado. Todos os custos de mídia aqui partem do gasto sem imposto.
const padrao = { preco:97, cpm:25, ctr:1.5, conversao:2, taxa:2.4, imposto:6, anuncio:13.9,
  estorno:0, extra:0, entrega:0, fixo:0, verba:500, meses:1, churn:10 };
function limpar(entrada = {}) {
  const r = {};
  for (const [k,v] of Object.entries(padrao)) {
    const n = Number(entrada[k] ?? v);
    const max = ['ctr','conversao','taxa','imposto','anuncio','estorno','churn'].includes(k) ? 100 : k === 'meses' ? 36 : 1e8;
    if (!Number.isFinite(n) || n < 0 || n > max || (['preco','cpm','ctr','conversao','meses'].includes(k) && n <= 0)) throw Error('Revise o campo '+k);
    r[k] = k === 'meses' ? Math.floor(n) : n;
  }
  return r;
}
function calcular(entrada) {
  const v = limpar(entrada);
  const cpc = v.cpm / (10 * v.ctr);
  const cpa = cpc * 100 / v.conversao;
  const cac = cpa * (1 + v.anuncio/100);
  const receita = p => p * (1 - (v.estorno + v.imposto + v.taxa)/100);
  const margem = receita(v.preco) - v.entrega;
  let ltv = receita(v.extra), retorno = null;
  for (let m=1; m<=v.meses; m++) {
    ltv += margem * (1-v.churn/100)**(m-1);
    if (ltv + 1e-9 >= cac && retorno == null) retorno = m;
  }
  const clientes = v.verba / cac;
  return { cpc, cpa, cac, retorno, ltv, clientes, empate:Math.max(0,ltv/(1+v.anuncio/100)),
    primeira:margem+receita(v.extra)-cac, saldo:ltv-cac, resultado:clientes*(ltv-cac)-v.fixo,
    equilibrio:ltv>0 ? cpc*(1+v.anuncio/100)*100/ltv : null };
}
function cenarios(entrada) {
  const v = limpar(entrada);
  return [0.75,1,1.25].map(f => calcular({ ...v, cpm:v.cpm*(2-f), ctr:Math.min(100,v.ctr*f), conversao:Math.min(100,v.conversao*f) }));
}
module.exports = { padrao, limpar, calcular, cenarios };
