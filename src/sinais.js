const DIA = 86400000;
const VALIDADE = 14;
function idade(a, agora = Date.now()) {
  const visto = Date.parse(a.visto_em);
  const atraso = Math.floor((agora - visto) / DIA);
  if (!Number.isFinite(atraso) || atraso < 0 || atraso > VALIDADE || !a.inicio) return 0;
  return Math.max(0, Math.floor((visto - a.inicio * 1000) / DIA));
}

// Preserva caminhos e identificadores de produto, descarta parâmetros de campanha.
function destino(link) {
  try {
    const u = new URL(link);
    const rota = u.pathname.replace(/\/+$/, '').replace(/\/index\.html?$/i, '');
    const ids = new URLSearchParams();
    for (const k of ['id','p','pid','product','produto','product_id','sku','item','offer']) {
      if (u.searchParams.get(k)) ids.set(k, u.searchParams.get(k));
    }
    return rota + (ids.size ? '?' + ids : '');
  } catch { return ''; }
}
function familia(t) {
  return String(t || '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/https?:\/\/\S+/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function frequencia(n, usam) {
  if (n < 15) return 'inconclusivo';
  if (usam / n >= 0.3) return 'saturado';
  return usam / n < 0.1 ? 'livre' : 'normal';
}
function diagnostico(o) {
  const riscos = [];
  if (o.rodadas < 2) riscos.push('Só um dia de observação. Confirme se os anúncios continuam aparecendo.');
  if (o.atraso > 7 || o.atraso == null) riscos.push('Atualize a coleta antes de tomar uma decisão.');
  if (!o.preco) riscos.push('Preço desconhecido. Confira o checkout antes de estimar margem.');
  if (!o.lidaOk) riscos.push('Página sem leitura completa. Verifique a entrega e as condições da oferta.');
  if (o.familias < 2) riscos.push('Pouca variedade de texto. Muitas versões podem repetir a mesma ideia.');
  if (o.paginas > 1) riscos.push('Mais de um anunciante aponta para este destino. Confira afiliados.');
  const pontos = (o.atraso == null || o.atraso > VALIDADE ? 0 : o.atraso <= 3 ? 30 : 15)
    + Math.min(o.rodadas, 3) * 10 + (o.lidaOk ? 20 : 0) + (o.preco ? 10 : 0) + (o.familias >= 2 ? 10 : 0);
  return { riscos, confianca: Math.min(pontos, o.rodadas < 2 ? 55 : 100) };
}
module.exports = { idade, destino, familia, frequencia, diagnostico, DIA, VALIDADE };
