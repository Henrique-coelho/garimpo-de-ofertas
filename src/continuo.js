const {db,ler,gravar,lote}=require('./banco.js');
const P=require('./perfil.js');
const {situacao}=require('./ritmo.js');
const DIA=86400000;

function ativo(){
  return ler('continuo',false)===true&&!ler('agendaPausada',false);
}
function pausar(){
  lote(()=>{gravar('continuo',false);gravar('agendaPausada',true);});
}
function ativar(){
  if(situacao('busca').trava>Date.now()) throw Error('Aguarde o prazo indicado pelo servidor.');
  lote(()=>{gravar('agendaPausada',false);gravar('continuo',true);});
}
// Só volta a consultar termos do perfil atual ou com agenda explícita.
// Reaproveita as linhas da fila. Buscas avulsas e removidas não são recriadas.
function plano(){
  const termos=new Set(P.termos(P.limpar(ler('perfil',{}))).map(([t])=>t));
  const linhas=db.prepare(`SELECT termo,grupo,lido_em,dias FROM termos LEFT JOIN agenda USING(termo)
    WHERE estado IN ('lido','vazio') AND lido_em IS NOT NULL`).all();
  return linhas.filter(x=>x.dias||(x.grupo!=='à mão'&&termos.has(x.termo)))
    .map(x=>({...x,em:Date.parse(x.lido_em)+DIA*(x.dias||1)}))
    .filter(x=>Number.isFinite(x.em)).sort((a,b)=>a.em-b.em);
}
function proxima(){
  if(!ativo()||db.prepare("SELECT 1 FROM termos WHERE estado='pendente' LIMIT 1").get()) return null;
  return plano()[0]?.em||null;
}
function preparar(agora=Date.now()){
  if(!ativo()) return false;
  return lote(()=>{
    if(!ativo()) return false;
    const pendente=db.prepare("SELECT 1 FROM termos WHERE estado='pendente' LIMIT 1").get();
    const vencidas=plano().filter(x=>x.em<=agora);
    // Prioriza as páginas de acompanhamento e a agenda sem duplicar buscas.
    const primeiro=db.prepare("SELECT coalesce(min(ordem),0) n FROM termos").get().n;
    const ultimo=db.prepare("SELECT coalesce(max(ordem),0) n FROM termos").get().n;
    const marca=db.prepare("UPDATE termos SET estado='pendente',ordem=? WHERE termo=?");
    for(const [i,x] of vencidas.entries()){
      const prioridade=x.dias||x.termo.startsWith('pagina:');
      marca.run(prioridade?primeiro-vencidas.length+i:ultimo+i+1,x.termo);
    }
    return Boolean(pendente||vencidas.length);
  });
}
module.exports={ativo,ativar,pausar,preparar,proxima};
