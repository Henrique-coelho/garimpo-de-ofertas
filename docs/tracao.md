# Leitura do Radar

Em Perfil, escolha Ofertas de baixo esforço. A triagem lê título e texto de anúncio. Confira manualmente se há suporte, direitos de uso, custos de IA e entrega automática. O recorte Baixo esforço inclui sinais recentes antes dos mínimos da régua de dias e variações.

Em Tração, enfileire a página e ligue em Buscas. Em Histórico, repita a mesma busca depois de um dia e de três dias. O agendamento é opcional. Páginas e palavras são séries diferentes. A coleta observa a primeira tela. A ausência pode resultar de mudança de ordem. A idade usa a data de início informada no anúncio.

O Radar agrupa IDs distintos por busca, página e destino com caminho e identificadores de produto. O texto normalizado indica variedade de copy. Não há comparação visual nessa métrica. O sistema começa a registrar a série com a primeira leitura bem-sucedida que contenha anúncios identificáveis. Ignora repetições com menos de 20 horas. Uma alta exige crescimento de pelo menos 30%, dois IDs líquidos a mais e metade dos IDs anteriores presentes. A leitura mais recente precisa ter até sete dias e o intervalo final até 14 dias.

Para expansão sustentada, a busca deve ser por página, com duas altas em até 30 dias, alguma retenção na primeira, cinco ou mais IDs na última, lançamento e texto novo. Não se infere orçamento. Várias páginas podem pertencer ao mesmo operador.

## Afiliados

Use a aba Afiliados para comparar a comissão líquida esperada com o custo de uma compra bruta. Atribuição e aprovação entram juntas, depois vêm os estornos. Se o seu relatório já considera um desconto, não o aplique duas vezes. O exemplo é hipotético. Confirme as permissões do produtor e a atribuição do link antes de testar. Compare as comissões liberadas com o gasto total da campanha.

## Coleta contínua

Em Buscas, **Rodar uma vez** termina ao esvaziar a fila. **Ativar coleta contínua** também funciona durante uma rodada. O servidor mantém a escolha no banco e volta a verificar a fila ao ser reaberto. O computador precisa estar ligado e acordado.

Cada termo do perfil atual volta a ficar disponível 24 horas depois da última leitura. Páginas e buscas com intervalo definido em Histórico ganham prioridade. O intervalo do Histórico prevalece para aquela busca. Termos avulsos só se repetem se agendados. Se nada estiver disponível, o painel mostra quando haverá nova leitura e o servidor espera sem consultar a Biblioteca.

**Pausar coleta** desliga o modo contínuo e suspende o agendamento. Falhas de leitura também interrompem a coleta e exigem retomada manual.

Na régua Descoberta ampla, o perfil de baixo esforço aceita uma oferta recente desde o primeiro anúncio. A opção Amplo gera até 720 buscas incluindo consultas por lançamentos e por anúncios mais antigos. Os critérios de expansão continuam separados.

## Descoberta em volume

Em Ofertas de baixo esforço, o tamanho Volume gera até 3.600 buscas únicas, alternando públicos e entregas digitais. As consultas por palavra se dividem entre anúncios dos últimos 21 dias e anúncios mais antigos. A primeira passagem por uma fila cheia leva no mínimo 60 horas, além do carregamento, processamento e eventuais revisitas prioritárias. As 24 horas representam o tempo mínimo antes de recolocar uma busca na fila. O intervalo efetivo pode ser maior.

O contador de buscas inclui o histórico da base. Cada busca pode encontrar zero, uma ou várias ofertas. Anúncios que levam ao mesmo destino podem ser agrupados. As candidatas são ofertas que passaram pelo filtro. Os números não medem vendas.

Em Radar → Tração, a seleção para investigar mostra até 15 candidatas por nota, com uma por página principal e até três por tema. Exige pelo menos dois anúncios e, além disso, dois textos diferentes ou 30 dias de atividade. Ofertas com expansão observada ficam na seção própria. Para ver todas as candidatas, use Explorar → Baixo esforço.

## Pausas

Buscas registra até 100 eventos locais. Erros preservam o termo pendente para revisão manual. Um HTTP 429 informa limitação naquela requisição. Um pedido de login, texto de aviso, erro técnico ou resposta vazia não comprovam suspensão da conta. Se uma única abertura de página retornar um documento 403 e o próprio navegador receber um documento 200 na mesma URL e no mesmo quadro, o coletor confere se o segundo documento é o final e grava apenas anúncios cujos IDs aparecem na tela. Sem nenhuma correspondência, só aceita uma busca vazia se não houver anúncios extraídos e a tela informar zero resultados. Essa recuperação fica registrada em Buscas. Uma falha adicional, um prazo de espera ou um documento final não confirmado interrompe a rodada. O coletor respeita Retry-After e espera um minuto após cada consulta. Os limites próprios de mídia e leitura de páginas permanecem separados.
