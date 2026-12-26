const {ler,gravar,lote}=require('./banco.js');
const DIA=86400000;
const regras={midia:[30000,36],pagina:[60000,12]};
function situacao(tipo, agora=Date.now()) {
  if(tipo==='busca'){
    const trava=ler('retryServidor',0);
    const ate=Math.max(trava,ler('proximaBusca',0));
    return {trava,ate,espera:Math.max(0,ate-agora)};
  }
  const [intervalo,max]=regras[tipo];
  const registros=ler('ritmo:'+tipo,[]).filter(t=>t>agora-DIA);
  const trava=ler('retryServidor',0);
  const ate=Math.max(trava,(registros.at(-1)||0)+intervalo,registros.length>=max?registros[0]+DIA:0);
  return {registros,restam:Math.max(0,max-registros.length),ate,espera:Math.max(0,ate-agora),trava};
}
function reservar(tipo, agora=Date.now()) {
  return lote(()=>{
    const s=situacao(tipo,agora);
    if(!s.espera && tipo==='busca') gravar('proximaBusca',agora+60000);
    else if(!s.espera) gravar('ritmo:'+tipo,[...s.registros,agora]);
    return s;
  });
}
function concluirBusca(agora=Date.now()) {
  gravar('proximaBusca',agora+60000);
}
function suspender(segundos=0) {
  if(Number.isFinite(segundos)&&segundos>0) {
    gravar('retryServidor',Math.max(ler('retryServidor',0),Date.now()+segundos*1000));
  }
  gravar('continuo',false);
  gravar('agendaPausada',true);
}
module.exports={concluirBusca,situacao,reservar,suspender};
