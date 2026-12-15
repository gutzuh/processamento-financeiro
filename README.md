# Sistema de Processamento Financeiro

API demonstrativa para contas e lançamentos financeiros, com PostgreSQL, TypeScript, Express e Prisma. Este scaffold inclui criação de contas, entradas/saídas atômicas e idempotência por chave.

## Funcionalidades implementadas

- `GET /health` e `GET /health/ready`.
- `POST /accounts` e `GET /accounts`.
- `POST /entries` para registrar `INCOME` ou `EXPENSE`.
- Valores em centavos inteiros (`amountCents`), evitando ponto flutuante.
- Débito condicionado ao saldo disponível e execução dentro de transação serializável.
- Header `Idempotency-Key` obrigatório em criação de lançamentos.

## Executar com Docker

```bash
docker compose up --build
```

A API ficará em `http://localhost:4001`. O PostgreSQL de desenvolvimento é exposto em `localhost:5433`; a API cria as tabelas com `prisma db push` ao iniciar.

## Executar localmente

1. Instale Node.js 22 ou superior e PostgreSQL.
2. Copie `.env.example` para `.env` e ajuste `DATABASE_URL`.
3. Execute `npm install`.
4. Execute `npm run db:generate` e `npm run db:push`.
5. Execute `npm run dev`.

## Exemplo de uso

Crie uma conta com `POST /accounts` e JSON `{"name":"Conta principal"}`. Em seguida envie `POST /entries` com o header `Idempotency-Key: movimentacao-001` e um corpo como `{"accountId":"UUID_DA_CONTA","type":"INCOME","amountCents":"12500","description":"Saldo inicial"}`.

## Estrutura

```text
prisma/schema.prisma  # contas e lançamentos
src/app.ts            # endpoints e transações
src/server.ts         # inicialização HTTP e encerramento gracioso
compose.yaml          # API e PostgreSQL locais
```

## Próximos passos

- Validar que uma chave idempotente repetida representa exatamente a mesma requisição.
- Criar autenticação, transferências, categorias, conciliação e estornos auditáveis.
- Adicionar migrations versionadas e testes de concorrência.
- Adicionar limites de requisição, observabilidade e política de retenção.

## Aviso

Projeto de portfólio, não adequado para movimentar dinheiro real. Ainda não possui autenticação nem controles necessários para uso financeiro em produção. Credenciais do Compose são somente locais; não use os valores de exemplo em produção.

## Publicar como repositório independente

Esta pasta é a raiz do repositório. Crie um repositório vazio no GitHub e conecte-o como remoto antes do primeiro push.
