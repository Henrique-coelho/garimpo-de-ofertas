# Usar o Radar

Abra Radar depois de guardar o perfil. O modo de exemplo usa dados fictícios em um banco separado por padrão. Se definir DADOS manualmente, use pastas diferentes para demonstração e produção. Faça um backup consistente do SQLite antes de atualizar uma instalação existente. O servidor cria tabelas adicionais e reconstrói as ofertas na inicialização.

## Investigar uma oportunidade

Em **Explorar**, busque por marca ou domínio e selecione até quatro ofertas. **Para devs** destaca apps e arquivos como candidatos à automação. A comparação inclui funil, argumentos, preço e pontos a conferir. O arquivo JSON exportado contém dados locais, inclusive links de origem. Revise antes de compartilhar.

- O agrupamento usa caminho e identificadores de produto. Ignora parâmetros de campanha. URLs diferentes podem representar o mesmo produto e uma URL pode vender vários produtos. Ao atualizar, a chave antiga fica com a rota do link representativo anterior. Confira suas anotações.
- A idade é o intervalo entre o início informado e a última leitura, sem pressupor observação contínua. Após 14 dias completos de tolerância, registros sem confirmação recente deixam de pontuar na seleção principal. Eles continuam disponíveis no filtro Rever, quando a oferta inteira está desatualizada.
- A nota de evidência tem até 30 pontos por recência, 30 por dias distintos com observação, 20 por página lida, 10 por preço e 10 por diversidade de texto. Um único dia limita a nota a 55. Essa heurística mede cobertura. A nota pessoal usa os pesos do perfil.
- O mercado só classifica frequências a partir de 15 ofertas. Verde indica menos de 10% e laranja pelo menos 30%. Esses cortes são heurísticos. A amostra depende das pesquisas e filtros usados.
- Abra uma oferta para conferir trechos de página, versões e textos agrupados por normalização de caixa, acentos, pontuação e links. A presença de uma palavra como “garantia” exige leitura do contexto. Duas peças com texto igual podem ter vídeos diferentes.

## Observar um anunciante

Na oferta, enfileire o anunciante. Em Buscas, confira a fila antes de ligar a coleta manual, pois ela processa também as demais buscas pendentes. Em **Histórico** escolha repetição manual, diária, a cada 3, 7 ou 14 dias. Salve o intervalo. A repetição automática só vale para buscas selecionadas já lidas e exige o servidor em execução. Para cancelar, selecione Manual e salve. Pause em Buscas se houver uma coleta em andamento.

Cada rodada com resultados guarda IDs e páginas observados. O gráfico usa a última rodada com resultados por dia UTC, até 30 dias observados. A tabela compara até 30 anunciantes das duas últimas datas na mesma busca. Uma ausência pode decorrer da cobertura ou da janela de busca. Resultados vazios não confirmam encerramento. As versões de título e preço aparecem nas revisitas bem-sucedidas a páginas elegíveis, com intervalo mínimo de sete dias. Nenhum histórico anterior é inventado.

A coleta acessa sites externos. Desmarque visitas e downloads automáticos e salve antes de iniciar se quiser consultar apenas a biblioteca. O navegador pode carregar recursos dos anúncios durante a navegação. Mantenha espaço livre para o banco e as mídias. A coleta pode ser limitada pela plataforma.

## Testar viabilidade

Em **Simulador**, informe taxas em percentual. CTR de 1,5% corresponde a 1,5 no campo. Use um ciclo para compra única. Para assinaturas, escolha até 36 ciclos com cancelamento constante. O valor dos custos fixos cobre todo o horizonte. As hipóteses permanecem locais ao salvar.

- CPC = CPM / (10 × CTR em pontos percentuais).
- CPA = CPC × 100 / conversão em pontos percentuais. O CAC apresentado soma o tributo de mídia ao CPA.
- Margem por ciclo = ticket bruto menos impostos, taxas, estornos e entrega. O upsell médio inicial recebe os mesmos descontos percentuais uma vez.
- A margem acumulada pondera os ciclos pela retenção. O saldo por cliente desconta a mídia. O resultado esperado multiplica o saldo pela verba dividida pelo CAC e subtrai os custos fixos.
- Os cenários variam CPM, CTR e conversão juntos. São simulações de sensibilidade. As métricas dos concorrentes não revelam vendas ou rentabilidade.

Em **Testes**, cadastre seu produto em Criar e abra a matriz A/B. Compare os dois ganchos do mesmo par mantendo as demais variáveis comparáveis. Registre métricas agregadas de cada variante, incluindo impostos, entrega e estornos nos custos sem duplicar mídia. O diário pressupõe no máximo uma compra por clique. Confira volume e incerteza antes de concluir que há um vencedor. Exporte os resultados em JSON para análise.

## Validação

Execute `node --test testes/*.test.js` com Node 22.13 ou superior e Chrome, Edge ou Brave. A suíte usa bancos temporários e dados fictícios, sem rodar buscas reais na Meta.
