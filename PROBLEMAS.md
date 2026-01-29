## Configuração de ORM Obsoleta (Dialect vs Driver)

- **Localização:** `drizzle.config.ts`.
- **Problema:** O arquivo de configuração utilizava a sintaxe `driver`, que foi depreciada em favor de `dialect` nas versões recentes do Drizzle Kit.
- **Por que é um problema:** O uso da propriedade incorreta impede que comandos como `drizzle-kit push` ou `generate` funcionem, resultando em erros de "unknown property" e bloqueando a sincronização do schema com o banco de dados.
- **Impacto potencial:** Impossibilidade de realizar migrações de banco de dados e atraso no desenvolvimento por falha nas ferramentas de automação.

## Falha de Inicialização em Scripts de Seed e Migração

- **Localização:** `src/db/migrate.ts` e `src/db/seed.ts`.
- **Problema:** Ausência do carregamento explícito das variáveis de ambiente (`dotenv`) nestes arquivos.
- **Por que é um problema:** Diferente da API principal, scripts executados via `npx ts-node` ou `tsx` rodam em isolamento. Sem o `import 'dotenv/config'`, a variável `process.env.DATABASE_URL` retorna `undefined`, causando falhas imediatas de conexão que são difíceis de diagnosticar para quem não conhece o fluxo de execução do Node.js.
- **Impacto potencial:** Falha ao popular o banco de dados (seed) ou ao aplicar alterações de estrutura (migrate) em ambientes de produção ou novos setups locais.

### Solução Implementada

1. **Refatoração do Config:** Atualizada a definição para o padrão `dialect: 'postgresql'`, garantindo compatibilidade com as versões mais estáveis do ecossistema Drizzle.
2. **Injeção de Variáveis:** Adicionado o `import 'dotenv/config'` como primeira linha nos scripts de infraestrutura, garantindo que o banco de dados seja acessível independentemente da forma como o script é invocado.

## Exposição de Dados Sensíveis em Erros

- **Localização:** `src/middlewares/errorHandler.ts` (ou o arquivo equivalente onde estava o middleware original).
- **Problema:** O middleware de erro original retornava a mensagem bruta do erro (`err.message`) e o `stack trace` diretamente para o cliente, independentemente do tipo de erro ou do ambiente de execução.
- **Por que é um problema:** Erros não tratados (como falhas na conexão com o banco de dados ou erros de sintaxe de código) frequentemente contêm informações internas. O `stack trace` revela a estrutura de pastas do servidor, nomes de funções e dependências utilizadas.
- **Por que é um problema:** Erros não tratados (como falhas na conexão com o banco de dados ou erros de sintaxe de código) frequentemente contêm informações internas. O `stack trace` revela a estrutura de pastas do servidor, nomes de funções e dependências utilizadas.
- **Impacto potencial:** * **Vazamento de Informação:** Atacantes podem usar o `stack trace` para mapear a arquitetura do seu servidor e encontrar vulnerabilidades em versões específicas de bibliotecas.
    - **Exposição de Dados:** Mensagens de erro de bancos de dados podem revelar nomes de colunas, tabelas e até fragmentos de dados sensíveis.
    - **Má Experiência do Usuário:** O usuário final recebe mensagens técnicas incompreensíveis em vez de orientações úteis.

---

## Falta de Padronização nas Respostas de Erro

- **Localização:** Global (em todos os pontos que utilizam `res.status().json()`).
- **Problema:** Sem um tratamento centralizado e tipado, cada rota poderia retornar erros em formatos diferentes (ex: uma retorna `{ msg: "" }`, outra `{ error: "" }`).
- **Por que é um problema:** Dificulta o consumo da API por parte do Front-end ou de outros serviços, que precisam lidar com múltiplos formatos de resposta negativa.
- **Impacto potencial:** Aumento da complexidade de manutenção e maior probabilidade de bugs no cliente (front-end) ao tentar ler propriedades que não existem no objeto de erro.

---

### Solução Aplicada

Foi implementado um **Middleware de Erro Global** que:

1. Filtra mensagens de erros internos (500) para exibir apenas "Internal server error" em produção.
2. Permite o envio de mensagens customizadas apenas quando o desenvolvedor define um `statusCode` específico no erro.
3. Utiliza variáveis de ambiente (`NODE_ENV`) para decidir se deve ou não exibir detalhes técnicos para facilitar o debug em desenvolvimento.

---

## Feedback Insuficiente em Erros de Validação (Opaque Validation Errors)

- **Localização:** `src/middlewares/validate.ts`
- **Problema:** O middleware de validação utilizava um bloco `try-catch` que capturava erros do Zod, mas retornava uma mensagem estática (`Validation error`) sem especificar quais campos ou regras foram violados.
- **Por que é um problema:** Viola a usabilidade da API. O cliente (Front-end ou integração externa) não consegue identificar programaticamente qual parte do payload enviado está incorreta, gerando tentativas e erros desnecessários.
- **Impacto potencial:**
    - **Aumento do esforço de integração:** Desenvolvedores que consomem a API perdem tempo depurando payloads para descobrir campos obrigatórios ou formatos esperados.
    - **Acoplamento de lógica:** O tratamento de erro estava disperso no middleware de validação, em vez de ser delegado ao handler centralizado.

### Solução Implementada

O middleware foi refatorado para identificar instâncias de `ZodError`. Agora, o erro é formatado em um array de objetos contendo o caminho do campo (`path`) e a causa da falha (`message`), sendo então encaminhado via `next(err)` para o tratamento global. Isso garante que a resposta HTTP 400 seja rica em detalhes úteis para o chamador.

## Falha na Validação de Parâmetros de Query (Missing Input Validation)

- **Localização:** `src/controllers/ProductController.ts` (Método `searchProducts`).
- **Problema:** O endpoint de busca aceitava requisições sem validar a presença ou o formato do parâmetro `searchTerm`. Além disso, o tratamento de erro era feito localmente com `try-catch`, ignorando o middleware global.
- **Por que é um problema:** * **Inconsistência de Dados:** Se o serviço de busca receber um valor indefinido, ele pode executar uma query custosa no banco de dados (ex: `SELECT *`) ou retornar um erro interno inesperado.
    - **Violação do Fluxo Global:** O `res.status(500).json({ error: error.message })` no controller anula a proteção de privacidade que implementamos no `errorHandler`, expondo mensagens de erro internas novamente.
- **Impacto potencial:**
    - **Degradação de Performance:** Consultas vazias em bases de dados grandes podem causar picos de latência e consumo excessivo de memória (DoS não intencional).
    - **Exposição de Erros:** Qualquer falha na camada de serviço seria exposta diretamente ao cliente via `error.message`.

### Solução Implementada

1. **Validação Preventiva:** Implementada verificação obrigatória do parâmetro `searchTerm` antes da chamada ao serviço, retornando `HTTP 400 (Bad Request)` caso ausente.
2. **Unificação do Tratamento de Erros:** Removido o bloco `try-catch` local, permitindo que exceções da camada de serviço sejam propagadas para o `errorHandler` global. Isso garante que erros de banco de dados sejam mascarados por "Internal server error" em produção, mantendo a segurança da aplicação.

## Problema de Consulta N+1 (N+1 Query Problem)

- **Localização:** `src/services/GroupService.ts` (ou arquivo de serviço de grupos).
- **Problema:** O método realizava uma consulta para obter a lista de IDs de usuários de um grupo e, em seguida, executava uma nova consulta ao banco de dados dentro de um laço de repetição (`for`) para cada usuário individualmente.
- **Por que é um problema:** Se um grupo tiver 100 usuários, a aplicação fará 101 consultas ao banco de dados (1 para listar os IDs e 100 para buscar os detalhes). Isso gera um overhead desnecessário de rede e processamento, latência alta e pode levar o banco de dados à exaustão de conexões.
- **Impacto potencial:**
    - **Degradação Exponencial de Performance:** Conforme a base de dados cresce, o tempo de resposta do endpoint aumenta linearmente.
    - **Instabilidade do Banco de Dados:** O alto volume de IOPS (operações de entrada/saída) pode afetar outras partes do sistema que compartilham o mesmo banco.

### Solução Implementada

A lógica de busca foi refatorada para utilizar um **Inner Join**. Dessa forma, o banco de dados realiza a junção das tabelas `users` e `userGroups` internamente, retornando todos os dados necessários em uma **única consulta**. Isso reduz a complexidade de tempo de execução e otimiza drasticamente o uso de recursos de infraestrutura.

## Tratamento Inadequado de Recursos Inexistentes e Erros Semânticos

- **Localização:** `src/controllers/UserController.ts` (Método `deleteUser`).
- **Problema Original:** O método tentava realizar a exclusão de um registro sem validar a existência do ID ou a integridade do parâmetro. Qualquer falha (ID inexistente ou erro de banco) resultava em um `HTTP 500` genérico, expondo detalhes técnicos via `error.message`.
- **Por que era um problema:** * **Ambiguidade de Erro:** O cliente recebia a mesma resposta (500) para um erro de digitação no ID ou para uma queda real do servidor de banco de dados.
    - **Falta de Sanitização:** O uso de `try-catch` local com retorno de `error.message` ignorava a política de privacidade de dados implementada no `errorHandler` global.
- **Impacto potencial:** Dificuldade extrema em monitorar erros reais de infraestrutura, já que os logs ficavam saturados com exceções causadas por parâmetros de cliente inválidos (erros 4xx mascarados como 500).

### Solução Implementada (Refatoração)

A lógica foi segmentada em três camadas de proteção antes da execução do comando destrutivo:

1. **Validação de Tipo (Fail-Fast):** Implementada a verificação `isNaN(id)` para interromper a requisição imediatamente caso o parâmetro de URL seja inválido, retornando `HTTP 400`.
2. **Verificação de Existência (Eager Loading):** Introduzida uma consulta prévia via `getUserById`. Caso o registro não seja encontrado, a API responde com `HTTP 404`, respeitando a semântica RESTful.
3. **Delegação ao Tratamento Global:** Removido o bloco `try-catch` local. Agora, ao utilizar `throw error`, o fluxo é capturado pelo middleware global de erros, garantindo que o cliente receba uma resposta padronizada e que logs detalhados fiquem restritos ao ambiente de desenvolvimento.

## Vulnerabilidade de Injeção de SQL (SQL Injection)

- **Localização:** `src/services/ProductService.ts` (Método `searchByName`).
- **Problema:** O método utilizava interpolação de strings direta para construir uma consulta SQL e a executava através de `sql.raw()`. Não havia sanitização ou parametrização dos dados de entrada.
- **Por que é um problema:** Atacantes podem inserir comandos SQL dentro do parâmetro `searchTerm`. Por exemplo, se o usuário enviar `' OR '1'='1`, a query executada será `SELECT * FROM products WHERE name LIKE '%%' OR '1'='1%'`, expondo todos os registros da tabela. Em casos graves, pode-se utilizar o caractere `;` para encerrar a query e iniciar outra, como `DROP TABLE users;`.
- **Impacto potencial:**
    - **Exposição Total da Base de Dados:** Acesso não autorizado a informações confidenciais de clientes e da empresa.
    - **Manipulação de Dados:** Alteração indevida de preços, estoques ou permissões de usuários.
    - **Perda de Integridade:** Possibilidade de deleção de tabelas ou destruição de esquemas de banco de dados.

### Solução Implementada

A construção manual da query via `sql.raw` foi substituída pelo **Query Builder** do Drizzle ORM utilizando o operador `like()`. Esta abordagem utiliza internamente **Prepared Statements**, onde o motor do banco de dados recebe a estrutura da query e o parâmetro do usuário separadamente. Isso impede que qualquer código malicioso enviado pelo cliente seja interpretado como parte da lógica de execução do SQL.

## Falha de Verificação em Operações de Desvinculação

- **Localização:** `src/services/GroupService.ts` (Método `removeUserFromGroup`).
- **Problema:** O método executava a remoção de um vínculo entre usuário e grupo sem validar se essa relação existia previamente. A função não retornava feedback sobre o sucesso da operação.
- **Por que é um problema:** * **Feedback Inexistente:** O sistema retorna um status de sucesso (geralmente 204 ou 200) mesmo que a requisição seja semanticamente inválida (ex: tentar remover um usuário de um grupo onde ele não está).
    - **Dificuldade de Debug:** Sem uma validação de retorno, o cliente da API não consegue saber se a ação que ele solicitou teve algum efeito real no estado do banco de dados.
- **Impacto potencial:**
    - **Inconsistência na Experiência do Usuário:** O Front-end pode exibir uma mensagem de "Usuário removido" para uma ação que não alterou nada, gerando confusão.
    - **Mascaramento de Bugs:** Se houver um erro na lógica de envio do `userId` ou `groupId`, o sistema continuará respondendo "sucesso", dificultando a detecção do erro.

### Solução Implementada

A lógica de deleção foi aprimorada para utilizar o retorno da query do banco de dados. Agora, o sistema verifica a propriedade `rowCount` (ou equivalente do driver de banco). Caso nenhuma linha seja afetada pela cláusula `WHERE`, a aplicação dispara uma exceção com `statusCode: 404`, informando explicitamente que o vínculo solicitado para remoção não foi encontrado.

## Ausência de Validação de Unicidade

- **Localização:** `src/services/GroupService.ts` (Método `createGroup`).
- **Problema:** O sistema permitia a criação de múltiplos grupos com nomes idênticos, pois não realizava uma consulta de verificação prévia no banco de dados antes da operação de inserção.
- **Por que é um problema:** A duplicidade de nomes em entidades organizacionais (como grupos ou categorias) gera ambiguidade no sistema. Isso dificulta a busca de registros, compromete a integridade dos dados e pode causar comportamentos inesperados em rotas que dependem do nome para identificação.
- **Impacto potencial:**
    - **Corrupção Lógica:** Usuários podem ser associados ao grupo errado devido à existência de homônimos.
    - **Inconsistência na UI:** O front-end pode exibir listas repetitivas, confundindo o usuário final.
    - **Falha de Integridade:** Se o banco de dados tiver uma restrição de unicidade (Unique Key) e o código não tratar isso, a aplicação sofrerá um crash (erro 500) em vez de retornar uma resposta amigável.

### Solução Implementada

1. **Verificação Preventiva:** Implementada uma consulta ao repositório para validar a existência do nome antes da persistência. Para isso foi criado um novo método.
2. **Tratamento Semântico:** Caso o registro já exista, a API agora retorna um erro `HTTP 409 (Conflict)`, informando claramente ao usuário o motivo da falha.
3. **Reforço na Camada de Dados:** (Recomendado) Aplicação de uma `UNIQUE constraint` na coluna `name` da tabela de grupos como última linha de defesa contra condições de corrida.

## Violação de Integridade Referencial

- **Localização:** `src/services/GroupService.ts` (Método `deleteGroup`).
- **Problema:** O método permitia a exclusão de um grupo sem verificar a existência de dependências em outras tabelas (no caso, a tabela de Produtos).
- **Por que é um problema:** Registros no banco de dados costumam ser interligados. Se um grupo é deletado enquanto produtos ainda apontam para o seu ID:
    1. O banco de dados pode lançar uma exceção de *Foreign Key Constraint*, resultando em Erro 500 para o usuário.
    2. Caso a restrição não exista no banco, o sistema gerará "registros órfãos", causando erros de leitura e inconsistência na interface (UI tentando exibir dados de um grupo que não existe mais).
- **Impacto potencial:**
    - **Inconsistência de Dados:** Quebra da lógica relacional do sistema.
    - **Instabilidade da API:** Erros inesperados ao tentar listar produtos cujos grupos foram removidos.
    - **Má Experiência do Usuário:** Mensagens de erro genéricas de sistema em vez de uma explicação clara sobre a dependência dos dados.

### Solução Implementada

1. **Validação de Dependência:** Foi introduzida uma contagem de registros vinculados antes da execução do comando `DELETE`.
2. **Bloqueio de Operação:** A API agora impede a remoção caso o grupo possua produtos associados, retornando `HTTP 400 (Bad Request)` com uma mensagem explicativa.
3. **Fluxo de Segurança:** Isso força o usuário a realizar o "cleanup" (limpeza ou reatribuição) dos produtos antes de remover a categoria principal, garantindo a saúde do banco de dados.

## Falha de Integridade Referencial e Validação de Domínio

- **Localização:** `src/services/ProductService.ts` (Método `createProduct`).
- **Problema:** O método criava novos produtos sem validar se o `groupId` fornecido existia na tabela de grupos e sem verificar se valores monetários (`price`) ou de inventário (`stock`) eram semanticamente válidos (não negativos).
- **Por que é um problema:** * **Orfandade de Dados:** Criar um produto vinculado a um `groupId` inexistente causa erros de *Foreign Key* no banco de dados (levando a um erro 500) ou, se não houver restrição no banco, cria registros incoerentes que não aparecerão em filtragens por grupo.
    - **Inconsistência Financeira:** Aceitar preços negativos quebra a lógica comercial da aplicação e pode causar erros de cálculo em relatórios ou processos de checkout.
- **Impacto potencial:**
    - **Erros de Runtime:** Exceções não tratadas do banco de dados expondo a estrutura interna da query.
    - **Corrupção de Dados de Negócio:** Estoque e valores financeiros inconsistentes, gerando prejuízos ou falhas operacionais na gestão do inventário.

### Solução Implementada

1. **Sanitização de Valores Numéricos:** Adicionada uma verificação de sanidade para impedir que `price` e `stock` recebam valores menores que zero, retornando `HTTP 400`.
2. **Validação de Chave Estrangeira em Camada de Aplicação:** Antes da inserção, o sistema agora consulta a existência do grupo pai. Caso o `groupId` seja inválido, a operação é abortada com `HTTP 404`.
3. **Garantia de Consistência:** Essas checagens garantem que cada produto no banco de dados esteja corretamente categorizado e possua valores comercialmente viáveis.

## Persistência de Dados Inválidos em Atualizações Parciais

- **Localização:** `src/services/ProductService.ts` (Método `updateProduct`).
- **Problema:** O método de atualização não replicava as validações de regra de negócio aplicadas na criação. Isso permitia que campos sensíveis, como `stock` e `price`, fossem atualizados para valores negativos através de objetos parciais.
- **Por que é um problema:** Em sistemas de e-commerce ou gestão de inventário, um estoque negativo é um erro de estado lógico. Se a validação ocorre apenas na criação (`POST`), mas é ignorada na atualização (`PATCH/PUT`), a integridade da base de dados é facilmente comprometida.
- **Impacto potencial:**
    - **Falhas em Regras de Negócio:** Processos de venda que dependem da verificação de "estoque > 0" podem se comportar de forma imprevisível.
    - **Inconsistência de Inventário:** Relatórios gerenciais apresentarão dados matematicamente impossíveis, prejudicando a tomada de decisão.
    - **Erros de Integração:** Outros serviços que consomem esta API podem falhar ao processar valores negativos inesperados.

### Solução Implementada

1. **Validação Condicional:** Implementada lógica para detectar a presença de campos numéricos no payload de atualização. Caso existam, são submetidos à mesma rigorosa validação de valores não negativos aplicada no fluxo de criação.
2. **Verificação de Vínculo:** Adicionada validação para o campo `groupId`, garantindo que qualquer tentativa de reatribuição de categoria aponte para um grupo existente, preservando a integridade referencial.
3. **Padronização de Erros:** O método agora utiliza o sistema de erros centralizado para retornar `HTTP 400` em casos de violação de regra e `HTTP 404` para recursos inexistentes.

## Propagação de Vulnerabilidade Crítica

- **Localização:** `src/services/ProductService.ts` (Método `searchProducts`).
- **Problema:** O método atuava como uma ponte direta entre a entrada do usuário e um método de repositório (`searchByName`) que utilizava interpolação de strings em SQL puro.
- **Por que é um problema:** Em uma arquitetura em camadas, o `Service` deveria atuar como o guardião das regras de negócio e da segurança dos dados. Ao repassar um `searchTerm` não sanitizado para uma query vulnerável, o serviço viabiliza ataques de injeção de SQL que podem comprometer todo o servidor.
- **Impacto potencial:**
    - **Exfiltração de Dados:** Atacantes podem usar comandos como `UNION SELECT` para extrair dados de outras tabelas (como senhas e e-mails de usuários) através da rota de busca de produtos.
    - **Escalação de Privilégios:** Dependendo das permissões do usuário do banco de dados, o atacante poderia criar novos usuários administrativos.
    - **Execução de Código Remoto (RCE):** Em configurações específicas de banco de dados, injeções de SQL podem ser escaladas para execução de comandos no sistema operacional.

### Solução Implementada

1. **Refatoração do Repositório:** O método `searchByName` foi completamente reescrito para abandonar o uso de `sql.raw` e adotar o Query Builder parametrizado do Drizzle ORM.
2. **Sanitização no Service:** Adicionada lógica de limpeza de strings (`trim`) e validação de conteúdo mínimo no `ProductService` antes de atingir a camada de dados.
3. **Segurança por Design:** A aplicação agora segue o princípio de que **nenhuma entrada do usuário é confiável**, garantindo que todos os dados sejam tratados como literais (parâmetros) e nunca como parte do executável SQL.

## Ausência de Validação de Unicidade de Identificador

- **Localização:** `src/services/UserService.ts` (Método `createUser`).
- **Problema:** O sistema permitia a criação de múltiplos usuários com o mesmo endereço de e-mail, pois não realizava uma verificação de existência prévia no banco de dados.
- **Por que é um problema:** O e-mail é o principal identificador único em sistemas de autenticação. Permitir duplicidade causa:
    - **Colisão de Identidade:** O sistema de login pode retornar o usuário errado ou falhar ao encontrar múltiplos registros para uma única credencial.
    - **Inconsistência de Conta:** O usuário pode ter múltiplas contas sem saber, dificultando a recuperação de senha e gestão de perfil.
    - **Erro de Banco de Dados:** Se o banco possuir uma restrição `UNIQUE`, a aplicação sofreria um crash (Erro 500) por não tratar a exceção vinda do driver de banco.
- **Impacto potencial:**
    - **Comprometimento da Autenticação:** Fragilidade no fluxo de login e segurança da conta.
    - **Má Experiência do Usuário:** Mensagens de erro genéricas caso o banco de dados rejeite a inserção, em vez de um feedback claro de que o e-mail já está em uso.

### Solução Implementada

1. **Checagem Prévia de Unicidade:** Implementada consulta ao repositório para verificar se o e-mail já consta na base de dados antes de qualquer processamento pesado.
2. **Eficiência de Recursos:** O processo de *hashing* com `bcrypt` agora só é executado se o e-mail for válido e único, economizando recursos de CPU do servidor.
3. **Resposta Semântica:** Em caso de duplicidade, a API interrompe o fluxo e retorna `HTTP 409 (Conflict)`, seguindo as melhores práticas de design de APIs REST.

## Gestão Insegura de Credenciais em Fluxos de Atualização

- **Localização:** `src/services/UserService.ts` (Método `updateUser`).
- **Problema:** O método original permitia a atualização do campo `password` sem garantir que o novo valor fosse processado por um algoritmo de hash (como Bcrypt). Além disso, não validava a unicidade do e-mail em caso de alteração.
- **Por que é um problema:** * **Armazenamento de Senhas em Texto Plano:** Se uma senha é salva sem hash por erro na lógica de `update`, qualquer vazamento do banco de dados expõe as credenciais reais dos usuários.
    - **Inconsistência de Login:** Senhas em texto plano não coincidirão com a lógica de comparação do `bcrypt.compare` usada no login, bloqueando o acesso do usuário.
- **Impacto potencial:**
    - **Vulnerabilidade Crítica de Segurança:** Exposição de senhas e violação de conformidades de proteção de dados (LGPD/GDPR).
    - **Sequestro de Contas:** Se a validação de e-mail for ignorada no update, um usuário poderia "assumir" o e-mail de outro, causando conflitos críticos na autenticação.

### Solução Implementada

1. **Interceptação Obrigatória:** Adicionada lógica que detecta a presença do campo `password` no payload de atualização e força a execução do `bcrypt.hash` antes da persistência.
2. **Validação de Identidade:** Implementada verificação de colisão de e-mail específica para o fluxo de atualização, impedindo que um usuário altere seu e-mail para um que já pertença a outra conta.
3. **Higiene de Dados:** Reforçada a política de que segredos nunca devem transitar em texto limpo entre a camada de serviço e a camada de dados.

## Execução de Deleção sem Validação de Estado

- **Localização:** `src/services/UserService.ts` (Método `deleteUser`).
- **Problema Original:** O método disparava o comando de exclusão diretamente para o repositório sem verificar se o ID fornecido correspondia a um registro existente.
- **Por que é um problema:** * **Feedback Semântico:** Sem a busca prévia, a API falha em distinguir entre "Sucesso na Deleção" e "Erro: Recurso Não Encontrado", frequentemente retornando um status de sucesso para uma operação que não alterou o banco de dados.
    - **Previsibilidade:** Em sistemas complexos, validar a existência antes de deletar permite que a camada de serviço decida se a exclusão é permitida com base em outros metadados do objeto (ex: usuários administradores ou com pendências).
- **Impacto potencial:** Respostas HTTP 204 (No Content) para recursos inexistentes, o que prejudica a depuração por parte do cliente e a integridade da comunicação RESTful.

### Solução Implementada

A lógica foi refatorada para seguir o padrão de **Verificação Prévia**:

1. **Consulta de Integridade:** O serviço agora invoca `findById` antes da operação destrutiva.
2. **Tratamento de Exceção:** Caso o retorno seja nulo, o fluxo é interrompido com um erro de `statusCode: 404`, capturado pelo middleware global.
3. **Execução Segura:** A chamada ao repositório `delete` só ocorre após a confirmação de que o recurso é válido, garantindo que a API seja determinística e semanticamente correta.

## Falha de Integridade em Tabelas Associativas

- **Localização:** `src/services/GroupService.ts` (ou `UserService.ts`) no método `addUserToGroup`.
- **Problema:** O método tentava realizar um vínculo em uma tabela de junção (*join table*) sem validar se as entidades relacionadas (`User` e `Group`) eram válidas e existentes.
- **Por que é um problema:** Operações em tabelas pivô dependem estritamente da existência dos registros nas tabelas principais. Tentar vincular IDs inexistentes força o banco de dados a rejeitar a transação, disparando erros de restrição (FK Violations) que, se não tratados na aplicação, resultam em respostas `HTTP 500`.
- **Impacto potencial:**
    - **Instabilidade da API:** Erros de banco de dados expostos diretamente ao usuário.
    - **Dados Inconsistentes:** Se o banco de dados não tiver restrições de Chave Estrangeira configuradas, o sistema criará vínculos com "IDs fantasmas", causando falhas graves em relatórios e listagens.

### Solução Implementada

1. **Validação de Dependências:** Implementada uma checagem dupla de existência antes da inserção na tabela associativa.
2. **Tratamento de Conflito:** Adicionada lógica para prevenir a duplicidade de vínculos (evitando que o mesmo usuário seja adicionado duas vezes ao mesmo grupo), retornando `HTTP 409`.
3. **Respostas Semânticas:** A API agora diferencia qual entidade não foi encontrada (Usuário ou Grupo), retornando `HTTP 404` com a mensagem específica, melhorando a experiência de quem consome a API.

## Ineficiência Operacional, Inconsistência de Tipagem e Exposição de Dados no Fluxo de Atualização

- **Localização:** `src/repositories/UserRepository.ts` (Método `update`).
- **Problema:** O método original sofria de três falhas críticas simultâneas:
    1. **Exposição de Dados Sensíveis:** O uso de `.returning()` sem filtros retornava o hash da senha (`password`) do banco de dados para as camadas superiores.
    2. **Incompatibilidade de Tipos (TS2345):** O parâmetro de entrada aceitava `string` genérica para o campo `role`, enquanto o banco exige tipos estritos (`"admin" | "user" | "viewer"`), gerando erro de compilação.
    3. **Ineficiência de I/O:** Sem o uso correto do `.returning()` projetado, o sistema muitas vezes exige um segundo `SELECT` para recuperar os dados após o update.
- **Por que é um problema:**
    - **Segurança:** Trafegar hashes de senha desnecessariamente aumenta a superfície de ataque caso os logs ou a resposta da API sejam interceptados.
    - **Integridade:** Tipos genéricos permitem que valores inválidos tentem ser gravados, resultando em erros de "Constraint Violation" apenas em tempo de execução.
- **Impacto potencial:** Vazamento de credenciais, falha no deploy por erro de tipagem e queda de performance por queries redundantes.

### Solução Implementada (Refatoração Integral)

A solução unificou segurança, performance e tipagem em um único fluxo:

1. **Sincronização com o Schema:** O tipo do parâmetro `data` foi alterado para `Partial<typeof users.$inferInsert>`, forçando o TypeScript a validar os valores de `role` contra as definições reais do banco de dados (Sincronia Single Source of Truth).
2. **Otimização com `.returning()` Seletivo:** Implementada a projeção de campos dentro do método de atualização. Isso garante que o banco retorne apenas os dados necessários em uma única operação atômica (Single Round-trip).
3. **Sanitização na Origem:** O campo `password` foi explicitamente excluído do objeto de retorno no repositório, garantindo que nenhum segredo do usuário seja exposto acidentalmente.

## Fragilidade na Gestão de Ambiente e Diagnóstico de Infraestrutura

- **Localização:** `src/database/index.ts` (ou arquivo de configuração do banco).
- **Problema:** A refatoração removeu a inicialização explícita do `dotenv` e o feedback visual de conectividade do banco de dados.
- **Por que é um problema:** 1. **Silenciamento de Falhas:** Sem o log de erro no `.connect()` ou um listener no `pool`, se a `DATABASE_URL` estiver incorreta ou o banco estiver offline, a aplicação pode iniciar sem erros visíveis no console, falhando apenas quando a primeira query for executada ("Late Failure").
2. **Dependência de Ambiente:** Remover o `dotenv.config()` exige que as variáveis sejam injetadas externamente (via CLI ou SO). Em ambientes de desenvolvimento local, isso frequentemente causa erros onde `process.env.DATABASE_URL` retorna `undefined`.
- **Impacto potencial:** Aumento do tempo de depuração (debug) em ambientes de desenvolvimento e falta de alertas imediatos em produção caso a instância do banco de dados sofra instabilidades.

### Solução Implementada

1. **Bootstrap de Configuração:** Reintroduzido o carregamento de variáveis de ambiente via `dotenv` (ou `import 'dotenv/config'`) para garantir que o serviço seja auto-suficiente em qualquer ambiente.
2. **Monitoramento de Saúde (Health Check):** Embora a conexão preguiçosa (Lazy Connection) do Drizzle seja eficiente, foi mantido um listener de erro no `pool` de conexões. Isso garante que qualquer falha na infraestrutura de rede seja logada imediatamente, facilitando a observabilidade e a manutenção proativa.

## Melhoria na Semântica de Resposta (Feedback de Deleção)

- **Localização:** `src/controllers/UserController.ts` ,  `src/controllers/ProdutctController.ts`  , `removeUserFromGroup` e  `src/controllers/GroupController.ts`(Método `deleteUser` , `deleteProduct` , `removeUserFromGroup` e `deleteGroup` ).
- **Problema:** A rota utilizava o status `204 No Content`. Embora tecnicamente correto segundo o padrão REST, esse status impede o envio de qualquer corpo de resposta (body), deixando o cliente sem uma confirmação textual do que foi removido.
- **Por que é um problema:** Em sistemas de gerenciamento (Dashboards/Admin), é uma boa prática retornar metadados do recurso deletado (como o nome ou ID) para que a interface possa exibir um "Toast" ou alerta de confirmação preciso para o usuário final.
- **Impacto potencial:** Dificuldade para o desenvolvedor front-end confirmar se a operação foi concluída com sucesso sem consultar novamente a lista de usuários.

### Solução Implementada

1. **Transição de Status:** Alterado o status de retorno de `204` para `200 OK`.
2. **Mensagem Informativa:** A API agora retorna um objeto JSON contendo uma mensagem de sucesso que inclui detalhes do recurso removido.
3. **Tratamento de Fluxo:** Foi mantida a validação prévia de existência, garantindo que a mensagem de sucesso só seja enviada se a operação de persistência for realmente concluída.

## Busca Ineficiente por Correspondência Exata

- **Localização:** `src/services/ProductService.ts` (Método `searchByName`).
- **Problema:** A busca utilizava o operador `like` padrão, que é sensível a letras maiúsculas/minúsculas e acentuação. Isso forçava o usuário a digitar exatamente como o dado estava no banco (ex: "Violão" não era encontrado ao digitar "vio" ou "viola").
- **Por que é um problema:** Diminui drasticamente a usabilidade do sistema. Usuários esperam que ferramentas de busca sejam tolerantes a variações de caixa (Caps Lock) e erros comuns de digitação/omissão de acentos.
- **Impacto potencial:** Usuários não encontram produtos existentes, levando a uma falsa percepção de falta de estoque ou erro no sistema.

### Solução Implementada

1. **Normalização de Caixa:** Substituído o operador `like` por `ilike`, garantindo que a busca ignore se o termo foi digitado em maiúsculas ou minúsculas.
2. **Correspondência Parcial:** Mantido o uso (`%`) em ambos os lados do termo, garantindo que fragmentos de palavras em qualquer posição do nome resultem em correspondência.

## Rota de Desvinculação Incompleta

- **Localização:** `src/routes/userRoutes.ts` (ou arquivo de rotas equivalente).
- **Problema:** A rota original para remover um usuário de um grupo não previa o parâmetro do identificador do grupo (`groupId`) na URL, tornando a operação tecnicamente impossível ou ambígua.
- **Por que é um problema:** Operações em tabelas associativas (*Many-to-Many*) exigem obrigatoriamente a chave composta (ambos os IDs) para localizar o registro único. Sem o `:groupId` na rota:
    1. O desenvolvedor é forçado a enviar dados via `body` em um método `DELETE` (o que foge dos padrões REST).
    2. A API fica confusa, pois o endpoint não descreve claramente qual recurso está sendo afetado.
- **Impacto potencial:** Erros de execução no servidor, impossibilidade de realizar a remoção e falha na integração com o Front-end.

### Solução Implementada

1. **Refatoração do Endpoint:** A rota foi alterada para `/:id/groups/:groupId`, seguindo as melhores práticas de hierarquia de recursos REST.
2. **Sincronia de Camadas:** O Controller foi ajustado para extrair ambos os parâmetros do `req.params`, garantindo que o Repositório receba os dados necessários para a cláusula `where` composta.
3. **Especificidade da Ação:** Agora a URL identifica de forma única o vínculo que está sendo removido, facilitando o cache, o monitoramento e o log de requisições.