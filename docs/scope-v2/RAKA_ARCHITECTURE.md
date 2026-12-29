# Arquitetura proposta
Separar núcleo de simulação, sistemas de domínio, renderização e ferramentas. Usar contratos versionados, eventos tipados, relógio de passo fixo quando apropriado e estado serializável. Evitar dependências circulares. Validar compatibilidade com o código existente antes de alterar interfaces.

## Contratos lógicos
- Núcleo: relógio, identidade, eventos, ciclo de vida, serialização e serviços comuns.
- Mundo: dados geográficos, físicos e ambientais, com consultas por região/chunk.
- Domínios: urbanismo, mobilidade, sociedade, economia e gameplay.
- Apresentação: renderização, animação, áudio, UI e câmera consomem estados/snapshots; não possuem autoridade sobre a simulação.
- Ferramentas: editores, testes e playgrounds usam os mesmos contratos públicos do runtime. Evitar regras paralelas de simulação nos demos.
- Dependências do catálogo são relações de trabalho e integração, não uma declaração de grafo de imports. Separar consulta de eventos, evitar ciclos de atualização e estabelecer propriedade única para cada estado.
- Definir unidades (metros, segundos, massa, energia), sistema de coordenadas, versão de esquema e ordem de atualização. Validar números finitos, limites, IDs e mudanças de estado.
- Módulos opcionais devem declarar capacidades e fallback; mundo e comportamento continuam coerentes ao desativar recursos opcionais. Usar adaptadores para integrar componentes existentes em vez de apagar código útil.
- Fixar sementes para cenários reproduzíveis e especificar tolerâncias numéricas. Separar tempo real, tempo de simulação e interpolação visual.
