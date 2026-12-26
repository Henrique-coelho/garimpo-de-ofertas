// Cada linha associa entregas digitais a públicos que podem usá-las.
// Alterna temas e formatos para diversificar já no começo da fila.
const grupos=[
 ['atividades|jogos para imprimir|caderno de exercícios|cartazes|fichas|material didático|apostila|kit pedagógico|sequência didática|atividades em PDF',
  'alfabetização|matemática|educação infantil|inglês infantil|leitura|coordenação motora|caligrafia|educação especial|ensino fundamental|geografia|ciências|tabuada|português|primeiro ano|segundo ano|terceiro ano|quarto ano|quinto ano|berçário|pré escola'],
 ['planilha|calculadora de preço|kit digital|catálogo editável|posts prontos|templates para Instagram|mensagens prontas|agenda digital|controle financeiro|modelos de orçamento',
  'confeiteira|manicure|barbeiro|cabeleireira|fotógrafo|artesã|designer de sobrancelhas|maquiadora|lash designer|costureira|floricultura|loja de roupas|doceria|salão de beleza|tatuador|decoradora|marcenaria|estamparia|personalizados|crocheteira'],
 ['arquivos para imprimir|moldes|arte editável|kit festa|convite digital|lembrancinhas|papelaria personalizada|tags para imprimir|topo de bolo|arquivos de corte',
  'aniversário infantil|batizado|casamento|formatura|chá de bebê|chá revelação|festa junina|dia das mães|páscoa|natal|ano novo|dia dos professores|dia dos pais|dia dos namorados|festa tropical|safari|fazendinha|dinossauros|futebol|jardim encantado'],
 ['ebook|receitas em PDF|livro digital|fichas técnicas|caderno de receitas|guia prático|apostila|receitas fáceis|kit de receitas|receituário digital',
  'marmitas|air fryer|panificação|pães caseiros|massas|biscoitos|brigadeiros|bolo de pote|doces para festas|sobremesas|salgados|pizza|comida congelada|doces gourmet|chocolates|comida vegetariana|lancheira infantil|sorvetes|bolos caseiros|caldos'],
 ['flashcards|mapas mentais|questões comentadas|resumos|simulados|material em PDF|apostila digital|caderno de revisão|fichas de estudo|exercícios com gabarito',
  'ENEM|vestibular|concurso público|inglês|espanhol|informática|raciocínio lógico|redação|gramática|literatura|história|biologia|física|química|francês|italiano|alemão|estatística|programação|excel'],
 ['planner|checklist|organizador digital|planilha|modelo notion|guia em PDF|lista para imprimir|diário digital|kit de organização|template',
  'viagem internacional|mudança|reforma da casa|rotina doméstica|enxoval de bebê|planejamento semanal|rotina de estudos|casamento|organização financeira|metas pessoais|limpeza da casa|produtividade|faculdade|rotina escolar|leitura|planejamento anual|controle de hábitos|compras do mês|orçamento familiar|planejamento de festas'],
 ['pack de artes|prompts de IA|roteiros prontos|legendas prontas|calendário de conteúdo|carrosséis prontos|templates Canva|ideias de posts|scripts de vendas|kit de divulgação',
  'loja de acessórios|loja de calçados|loja infantil|delivery|hamburgueria|pizzaria|cafeteria|restaurante|pet shop|banho e tosa|corretor de imóveis|pousada|agência de viagens|ótica|loja de cosméticos|brechó|roupas fitness|semijoias|academia|loja de presentes'],
 ['projetos em PDF|modelos para imprimir|guia para iniciantes|apostila digital|passo a passo PDF|coleção de moldes|kit de arquivos|revista digital|ebook|desenhos para imprimir',
  'crochê|amigurumi|bordado|ponto cruz|feltro|costura criativa|patchwork|resina|macramê|biscuit|sublimação|papelaria criativa|encadernação|artesanato em EVA|artesanato em MDF|pintura em tecido|aquarela|origami|scrapbook|bonecas de pano'],
 ['vídeo personalizado|mensagem personalizada|foto com IA|cartão digital|ilustração personalizada|livro personalizado|história personalizada|presente digital|álbum digital|convite animado',
  'bebê|criança|casal|noivos|família|cachorro|gato|melhor amiga|namorado|namorada|avós|pai|mãe|professora|aniversariante|filho|filha|pet|padrinhos|formandos']
];
function ampliar(){
  const listas=grupos.map(([formatos,temas])=>{
    const f=formatos.split('|'),n=temas.split('|');
    return f.flatMap((_,j)=>n.map((t,i)=>f[(i+j)%f.length]+' '+t));
  });
  return listas[0].flatMap((_,i)=>listas.map(l=>l[i]));
}
// Os itens chegam por nota. Exige mais de um ID e variedade de texto ou
// longevidade. Sem série, esses sinais só orientam a investigação.
function selecionar(itens,max=15,porTema=3){
  const paginas=new Set(),temas=new Map(),lista=[];
  for(const o of itens){
    if(!o.apta||!o.recentes||!o.paginaId||paginas.has(o.paginaId))continue;
    if(o.anuncios<2||(o.familias<2&&o.dias<30))continue;
    const n=temas.get(o.tema)||0;
    if(n>=porTema)continue;
    temas.set(o.tema,n+1);paginas.add(o.paginaId);lista.push(o);
    if(lista.length>=max)break;
  }
  return lista;
}
module.exports={ampliar,selecionar};
