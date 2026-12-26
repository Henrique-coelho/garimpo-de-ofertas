const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { once } = require('node:events');
const path = require('node:path');
const fs = require('node:fs');
const { PASTA } = require('./banco.js');

function local(nome) {
  if (!/^\d+\.(jpg|mp4)$/.test(nome)) return null;
  const arquivo = path.join(PASTA, 'midia', nome);
  const st = fs.lstatSync(arquivo, { throwIfNoEntry: false });
  return st?.isFile() && st.size <= 25e6 ? { arquivo, versao: nome + ':' + st.size + ':' + st.mtimeMs } : null;
}

async function extrair(lista, completo, voz, sinal, receber) {
  if (!lista.length) return;
  const proc = spawn(process.env.GARIMPO_PYTHON || 'python', ['-I',path.join(__dirname,'midia_ia.py')], {
    windowsHide:true, signal:sinal, env:{ ...process.env, HF_HUB_OFFLINE:'1', HF_HUB_DISABLE_TELEMETRY:'1' }
  });
  let erro = '';
  proc.stderr.on('data', d=>{ erro=(erro+d).slice(-500); });
  proc.stdin.on('error',()=>{});
  const fim = once(proc,'close').catch(()=>[-1]);
  const leitor = createInterface({input:proc.stdout});
  let i=0;
  const limite=setTimeout(()=>proc.kill(), completo ? 240000 : 600000);
  try {
    for (const x of lista) proc.stdin.write(JSON.stringify({arquivo:x.arquivo,completo,voz})+'\n');
    proc.stdin.end();
    for await (const linha of leitor) {
      sinal.throwIfAborted();
      const x=lista[i++];
      const info=JSON.parse(linha);
      if (info.erro && completo) throw Error(info.erro);
      await receber(x,info);
    }
    const [codigo]=await fim;
    sinal.throwIfAborted();
    if (codigo || i!==lista.length) throw Error(erro.includes('ModuleNotFoundError')?
      'Instale Pillow e PyAV no Python configurado.' : 'Verifique o Python local, a mídia e o tempo de processamento.');
  } finally { clearTimeout(limite); if (proc.exitCode==null) proc.kill(); }
}

function parecidos(a,b) {
  if (!a || !b || Boolean(a.duracao)!==Boolean(b.duracao)) return false;
  if (a.duracao && Math.abs(a.duracao-b.duracao)>Math.max(2,a.duracao*.15)) return false;
  let iguais=0;
  for (const [i,q] of a.quadros.entries()) {
    const r=b.quadros[i];
    if (!r || q.contraste<8 || r.contraste<8 || q.rgb.some((c,j)=>Math.abs(c-r.rgb[j])>36)) continue;
    let dif=0;
    for(let j=0;j<16;j++) dif+=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4][parseInt(q.hash[j],16)^parseInt(r.hash[j],16)];
    if (dif<=8) iguais++;
  }
  return iguais >= (a.duracao ? 3 : 1);
}
function agruparVisuais(itens) {
  const grupos=[];
  for(const item of itens) {
    if(!item.info) continue;
    const grupo=grupos.find(g=>parecidos(g[0].info,item.info));
    if(grupo) grupo.push(item); else grupos.push([item]);
  }
  for (const g of grupos) for (const x of g) { x.grupo=g[0].id; x.repeticoes=g.length; }
}
module.exports={local,extrair,parecidos,agruparVisuais};
