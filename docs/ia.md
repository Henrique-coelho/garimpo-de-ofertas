# Estúdio de criativos

Em **Radar → Criativos IA**, indexe as mídias já salvas, filtre por vídeo ou imagem, abra uma peça e escolha **Analisar com IA**. A indexação não usa o modelo de linguagem. A análise lê a imagem ou uma prancha de até cinco quadros, o texto do anúncio, o trecho de página disponível e a transcrição opcional em português. Marque a adaptação para incluir o nome, público, problema, resultado e mecanismo cadastrados em Criar.

- **Lote** processa até dez IDs locais em série. Cancelar preserva os relatórios concluídos. Um novo relatório válido substitui o anterior. O SQLite guarda as imagens reduzidas e as falas junto à análise.
- **Semelhantes** reúne assinaturas próximas por dHash, cor e contraste. Vídeos exigem pelo menos três quadros correspondentes e duração próxima. Confira manualmente as famílias. Uma abertura semelhante pode aparecer em anúncios diferentes.
- **Analisados** permite marcar duas a quatro peças para comparar argumentos lado a lado. Clique nos tempos de um vídeo para conferir a cena. A duração vem do arquivo. As mudanças visuais são estimativas por diferença de luminância. O trecho analisado cobre até 120 segundos.
- **Registrar variante** abre o diário de campanhas com hipótese, abertura e referência ao anúncio. Informe os resultados medidos antes de salvar. O relatório também pode ser baixado como texto.

A IA pode ler palavras incorretamente, confundir a prancha de amostras com o formato do vídeo ou inferir promessas indevidas. Valide textos, falas e tempos no material original. O sistema não conhece o faturamento do anunciante. A ausência de mídia ou de uma página não dispara uma coleta automática pela análise.

## Dependências opcionais

O painel básico continua funcionando só com Node. Para o estúdio, use Python 3.12 com Pillow, PyAV e, para voz, faster-whisper e NumPy. O ambiente validado usa Pillow 10.4, av 16.1 e faster-whisper 1.2.1. Os pesos do Whisper precisam estar disponíveis localmente. O programa usa CPU int8 para voz e um Ollama local para visão. Configure as variáveis no processo que inicia o painel.

| Variável | Padrão |
|---|---|
| GARIMPO_PYTHON | python |
| GARIMPO_PORTA_IA | 11434 em 127.0.0.1 |
| GARIMPO_MODELO | qwen3-vl:4b-instruct-q4_K_M |
| GARIMPO_WHISPER | mobiuslabsgmbh/faster-whisper-large-v3-turbo ou pasta local do modelo |
| HF_HOME e HF_HUB_CACHE | Cache do Hugging Face |

Instale previamente o modelo visual no Ollama local. Use apenas modelos locais e deixe OLLAMA_NO_CLOUD=1 no serviço. O servidor não recebe endereços remotos nem chaves na interface. Não há download automático de pesos pelo painel. O primeiro carregamento pode demorar.

## Ritmo da coleta

A análise do acervo usa serviços locais. A coleta da biblioteca é separada. O fork limita o início de buscas a uma a cada cinco minutos e no máximo doze por janela móvel de 24 horas por banco, incluindo buscas agendadas e tentativas com erro. Cada abertura de página pode gerar várias requisições do navegador. Não há rolagem automatizada. O orçamento registra cada tentativa antes da abertura e permanece após reiniciar.

Ao detectar limitação, bloqueio ou dois resultados vazios consecutivos, o coletor interrompe a fila e suspende o agendamento. Aguarde pelo menos 24 horas ou o prazo maior indicado pelo servidor e retome manualmente. Não mantenha dois coletores em bancos diferentes ativos ao mesmo tempo.

Visitas externas e downloads automáticos ficam desligados por padrão em instalações novas. Quando ativados, há até uma página e uma tentativa de mídia por busca, em sequência. A reserva de página é limitada a 12 por dia e a de mídia a 36 por dia com intervalo mínimo de 30 segundos. O acesso a terceiros pode estar sujeito a outras restrições. Essas escolhas reduzem a cobertura da amostra.
