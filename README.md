# Sistema de Processamento Financeiro

API demonstrativa para contas e lançamentos financeiros, com PostgreSQL, TypeScript, Express e Prisma. Este scaffold inclui criação de contas, entradas/saídas atômicas e idempotência por chave.

## Stack

**Implementado:** Node.js 22+, TypeScript, Express 5, Prisma, PostgreSQL e Zod para validação de payloads.

**Próximas tecnologias:** Vitest para testes unitários, Testcontainers para testar contra PostgreSQL real e OpenTelemetry para traces/métricas. Redis pode ser avaliado para rate limiting ou cache, mas não será fonte de verdade de saldos nem requisito do processamento transacional.

## Funcionalidades implementadas

- `GET /health` e `GET /health/ready`.
- `POST /accounts` e `GET /accounts`.
- `POST /entries` para registrar `INCOME` ou `EXPENSE`.
- Valores em centavos inteiros (`amountCents`), evitando ponto flutuante.
- Débito condicionado ao saldo disponível e execução dentro de transação serializável.
- Header `Idempotency-Key` obrigatório em criação de lançamentos.
- Repetição da mesma chave e do mesmo payload retorna a movimentação existente; reutilização com payload diferente retorna `409 Conflict`.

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

## Próximos passos detalhados

### Curto prazo
1. Trocar `prisma db push` por migrations Prisma versionadas e ambientes de desenvolvimento/teste.
2. Implementar testes Vitest para validação, idempotência e contornos de saldo.
3. Adicionar testes HTTP para replay idempotente e conflito quando os parâmetros diferirem.
4. Executar testes de concorrência e serialização contra PostgreSQL real usando Testcontainers.
5. Criar autorização por conta e usuário sem confiar em IDs fornecidos pelo cliente.

### Médio prazo
1. Adicionar transferências entre contas com uma única transação e registro de ambas as partes.
2. Implementar estornos reversíveis, categorias, conciliação e extratos paginados.
3. Introduzir um modelo de fluxo de estado para lançamentos pendentes, confirmados e cancelados.
4. Publicar eventos internos por outbox se integrações assíncronas forem adicionadas.
5. Adicionar observabilidade OpenTelemetry e alertas para erros de saldo e transações lentas.

### Critérios antes de considerar produção
- Controle de dupla entrada e reconciliação diária.
- Auditoria imutável de alterações financeiras.
- Proteção contra replay, permissões granulares e isolamento entre tenants.
- Testes de falha no meio de transações e política de retenção documentada.

## Aviso

Projeto de portfólio, não adequado para movimentar dinheiro real. Ainda não possui autenticação nem controles necessários para uso financeiro em produção. Credenciais do Compose são somente locais; não use os valores de exemplo em produção.

## Publicar como repositório independente

Esta pasta é a raiz do repositório. Crie um repositório vazio no GitHub e conecte-o como remoto antes do primeiro push.
