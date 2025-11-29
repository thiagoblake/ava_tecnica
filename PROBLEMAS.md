# Documentação de Problemas Identificados

Este arquivo deve ser preenchido pelo candidato com todos os problemas encontrados no código.

## Formato de Documentação

Para cada problema identificado, documente seguindo o formato abaixo:

```markdown
## Problema #X: [Título do Problema]

**Localização**: `caminho/do/arquivo.ts:linha`

**Categoria**: [Segurança / Performance / Lógica de Negócio / Tratamento de Erros / Validação / Integridade]

**Descrição**: 
Descrição detalhada do problema encontrado.

**Por que é um problema**: 
Explicação do porquê este código representa um problema.

**Impacto**: 
Qual o impacto potencial deste problema na aplicação.

**Solução aplicada**: 
Como você corrigiu o problema (após a correção).
```

---

## Exemplo

## Problema #1: Falta de validação de email duplicado

**Localização**: `src/services/user.service.ts:25`

**Categoria**: Validação / Lógica de Negócio

**Descrição**: 
O método `createUser` não verifica se já existe um usuário com o email fornecido antes de criar um novo registro.

**Por que é um problema**: 
Isso pode resultar em emails duplicados no banco de dados, violando a constraint de unicidade e causando erros ou inconsistências.

**Impacto**: 
- Erro ao tentar criar usuário com email duplicado
- Possível inconsistência de dados
- Má experiência do usuário

**Solução aplicada**: 
Adicionada verificação antes de criar o usuário, retornando erro apropriado se o email já existir.

---

## Problemas Identificados

*Preencha abaixo com os problemas que você encontrou...*
## Problema #1: Configuração do generate do drizzle

**Localização**: `package.json:10`

**Categoria**: Configuração

**Descrição**: 
A atualização atual do generate json implica na em uma nova nomeclatura, de generate para generate:pg

**Por que é um problema**: 
Dificulta a inicialização ao banco de dados
**Impacto**: 
Impede de rodar a dependência
**Solução aplicada**: 
Trocando a config no package.json de "db:generate": "drizzle-kit generate" para "db:generate": "drizzle-kit generate:pg"

## Problema #2: Faltando a conexão abrir o .env

**Localização**: `src/database/connections.ts:4`

**Categoria**: Validação

**Descrição**: 
Logo iniciando o projeto, ao tentar buscar os usuarios, não faz a conexão correta. Para que seja aberto o arquivo .env devemos importar a biblioteca responsável dotenv

**Por que é um problema**: 
Porque o .env é uma variavel de ambiente especial que necessita dessa biblioteca

**Impacto**: 
Sem GET na API

**Solução aplicada**: 
Fiz o importe da biblioteca dotenv e isntanciei o config com dotenv.config();.

## Formato de Documentação

Para cada problema identificado, documente seguindo o formato abaixo:


## Problema #3: Pouca integridade nos dados

**Localização**: `src/database/schema:25-36`

**Categoria**: Integridade

**Descrição**: 
A tabela user_group permite "dados" e duplicidade
defino um OnDelete para dados dependente
ausencia de id em colunas como nome e groupID
**Por que é um problema**: 
Deixa a aplicação mais lenta, devido duplicidades, excesso de operação
**Impacto**: 
Integridade e lentidao
**Solução aplicada**: 
Adicionando Not null, on delete cascade, Unique index

## Problema #4: Vulnerabilidade de SQL Injection

**Localização**: `src\repositories\product.repository.ts`

**Categoria**: Segurança 

**Descrição**: 
Nesse caso, o problema está voltado ao template string raw, que permite realizar um SQL Injection ao formar uma string a partir da query. Isto é, não há nenhum bloqueio.

**Por que é um problema**: 
Porque quando o raw irá permitir que algum usuário mal itnencionado faça algum comando que afeta negativamente o banco de dados

**Impacto**: 
Risco até de perda total

**Solução aplicada**: 
Com o uso do Drizzle, pode ser parametrizado esse caso, consultando diretamente o texto apenas com o .where e like

## Problema #5: Problema de perfomace de query

**Localização**: `src\repositories\group.repository.ts`

**Categoria**: Performance 

**Descrição**: 
A função primeiro ela coleta todos os ID do grupo com o drizzle e coloca em uma lista, depois ela verifica ID por ID dentro do banco, em loop.

**Por que é um problema**: 
Porque gera conexões excessivas com o banco, em um grupo grande fará diversas queries.

**Impacto**: 
Lentidão extrema no sistema, e até mesmo um time out se for um grupo muito grande.
**Solução aplicada**: 
O ideal é consultar vários usuarios em apenas uma consulta. Utilizando o drizzle para otimizar essa perfomace em consultas, pode-se utilizar a função inArray para consultar varios em apenas uma consulta com o where id in. Também na opção de não ter usuarios, nem precise consultar.

## Problema #6: Exposição de dados indevidos

**Localização**: `src\repositories\user.repository.ts`

**Categoria**: Segurança 

**Descrição**: 
os métodos utilizados para buscar, findAll e findById, estão retornando dados avulsos e indevidos, como a senha por exemplo, e não será usado.

**Por que é um problema**: 
Expõe dados sensiveis e torna o sistema vulnerável

**Impacto**: 
Vazamento de informações e falha de segurança
**Solução aplicada**: 
Implementar uma função com a seleção de consultas expondo quais campos será consultado. A ideia é retornar apenas dados publicos, excluindo dados como Senha.

## Problema #7: Falta de validação em regra de negocio

**Localização**: `src/services/user.service.ts:24`

**Categoria**: Lógica de Negócio

**Descrição**: 
O método createUser não verificava se o email já estava em uso.

**Por que é um problema**: 
Revela uma possibilidade de gravar dados de emails dubplicados
**Impacto**: 
Experiência ruim do usuário e o banco passa a ter erros

**Solução aplicada**: 
Ddicionada verificações dos emails antes que seja escrito o registro

## Problema #8: Email duplicado após atualizar

**Localização**: `src\services\user.service.ts:44`

**Categoria**: Validação 

**Descrição**: 
Sem uma validação, causará repetição ao enviar dados ao banco de dados, atualizando-o.

**Por que é um problema**: 
Explicação do porquê este código representa um problema.

**Impacto**: 
Gera erro ao banco de dados, e qualidade de dados baixa
**Solução aplicada**: 
Adição de validação encontrado usuario por email e validando se existe

## Problema #9: Verificação de existencia do usuário

**Localização**: `src\services\user.service.ts:70`

**Categoria**: Validação 

**Descrição**: 
É necessárioa a validação se o usuário existe ao tentar deletar, causando falso erro 200 ao realizar a ação, podendo causar confusão operacionalmente.
**Por que é um problema**: 
Se ficar sem checar, não saberemso o que a aplicação está retornando e se é positivou ou não.
**Impacto**: 
Podendo causar lixo digital. 

**Solução aplicada**: 
Verificar a existencia antes de deletar com a função findbyID e depois deletar caso encontrar.

## Problema #10: 

**Localização**: `src\services\user.service.ts:83`

**Categoria**: Validação 

**Descrição**: 
Não é verificado que o dado existe antes de consultar no banco
**Por que é um problema**: 
Se for adicionado um grupo a um usuario que não existe, gerará um dado avulso, um dado lixo.

**Impacto**: 
Possível erro de banco de dados
**Solução aplicada**: 
A ideia é vincular duas coisas se elas existirem. Para isso, foi necessário verificar se o usuario existe e se o grupo existe, com findbyId, ja é adicionado ao usuario o grupo, utilizando a função addUserToGroup. Para isso, foi necessário a injeção de dependencia, para que o serviço utilize a consulta atravás de repositorios.

## Problema #11: Falta de validações em regra de negocio

**Localização**: `src\services\product.service.ts`

**Categoria**: Performance / Validação 

**Descrição**: 
O sistema permitia a criação e atualização de produtos com preço e estoque negativos. E era possivel vincular um produto a um grupoId que não existe 
**Por que é um problema**: 
Quebra de integridade nos dados, e pode contar com perdas financeira.
**Impacto**: 
Prejuizo financeiro em potencial

**Solução aplicada**: 
Adicionei algumas validações condicionais if price < 0 e verificação de existência do grupo via GroupRepository antes de salvar.

## Problema #12: Tratamento de erro generico

**Localização**: `src/middleware/error.middleware.ts`

**Categoria**: Segurança / Tratamento de Erros 

**Descrição**: 
O middleware retornava status 500 para todos os erros, confundindo o cliente da api. tinham ensagens de erro  expostas, podendo revelar detalhes internos em produção.

**Por que é um problema**: 
Dificuldade de integração para o frontend e risco de vazamento de informações.
**Impacto**: 
Qual o impacto potencial deste problema na aplicação.

**Solução aplicada**: 
Implementada lógica de mapeamento de mensagens de erro para Status Codes corretos, os 404, 409, 400 e "limpeza" da mensagem de erro 500 em ambiente de produção.

