# API de Reserva de Salas

Projeto de Desenvolvimento de API Backend. Node.js, Express, Prisma 7 e PostgreSQL.

## Banco de dados e execução local

Copie `.env.example` para `.env` e defina uma senha local em `POSTGRES_PASSWORD`. Use a mesma senha nas URLs `DATABASE_URL` e `DATABASE_URL_TEST`. Se alterar `DB_PORT`, atualize também a porta nas duas URLs.

No PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up -d db
docker compose ps
npm install
npm run db:generate
npm run db:migrate:deploy
npm run dev
```

Confirme que o serviço `db` aparece como `healthy` antes de aplicar migrations ou executar a API. `docker compose down` para o container e preserva os dados no volume `postgres_data`. `docker compose down -v` também remove o volume e apaga os dados do banco.

No Prisma 7, `prisma.config.ts` lê `DATABASE_URL` para os comandos da CLI. A aplicação cria um Prisma Client singleton com `@prisma/adapter-pg` e a mesma URL.

Para criar uma nova migration depois de alterar `prisma/schema.prisma`, use `npm run db:migrate:dev -- --name nome_da_migration`. Para aplicar migrations já versionadas, use `npm run db:migrate:deploy`.

Defina `JWT_SECRET` no `.env` com um segredo aleatório de pelo menos 32 caracteres. `JWT_EXPIRES_IN` define a validade do token (padrão: `1h`).

## Autenticação

- `POST /api/auth/register` — recebe `name`, `email` e `password`; cria conta comum.
- `POST /api/auth/login` — recebe `email` e `password`; retorna `{ "token", "user" }`.
- `GET /api/auth/me` — retorna identidade pública; exige `Authorization: Bearer <token>`.

Exemplo de cadastro:

```json
{
  "name": "Ana Silva",
  "email": "ana@example.com",
  "password": "Senha-forte-123"
}
```

O token é JWT. Use-o no cabeçalho `Authorization: Bearer <token>`. Senhas são armazenadas com Argon2id. Cadastro público sempre cria perfil `user`; operações de criação, atualização e exclusão de salas exigem perfil `admin`.

### Administrador local para testes

Crie um administrador de desenvolvimento depois de configurar o `.env`, iniciar o PostgreSQL e aplicar as migrations:

```sh
npm run db:seed:admin
```

Por padrão, o login é `admin@local.test` e a senha é `admin123`. Você pode alterar esses valores por `ADMIN_EMAIL`, `ADMIN_PASSWORD` e `ADMIN_NAME` no `.env`. O comando cria ou promove o usuário desse e-mail para `admin` e redefine sua senha a cada execução. Use apenas no ambiente local; o comando recusa execução quando `NODE_ENV=production`.

Teste: http://localhost:3000/api/health

## Reservas

As rotas de reservas exigem `Authorization: Bearer <token>`.

- `POST /api/reservations`: reserva uma sala para o usuário do token e retorna `201`.
- `GET /api/reservations`: lista somente as reservas do usuário autenticado, ordenadas pelo início.
- `DELETE /api/reservations/:id`: o dono ou um administrador pode cancelar. Retorna `204` e libera o horário.

Exemplo de cadastro (ajuste o ID da sala e escolha datas futuras):

```json
{
  "roomId": 1,
  "start": "2030-04-10T14:00:00-03:00",
  "end": "2030-04-10T15:00:00-03:00",
  "reason": "Reunião de equipe"
}
```

Informe o fuso horário no início e no fim. O fim deve ser posterior ao início e o início não pode estar no passado. A resposta usa UTC. Reservas sobrepostas na mesma sala retornam `409`; períodos consecutivos são permitidos. Uma reserva cancelada deixa de aparecer na lista.

## Testes

Os testes usam o banco PostgreSQL `api_reservas_test`, separado do banco de desenvolvimento. O Compose cria essa base na primeira inicialização do volume. Com o serviço `db` saudável e `DATABASE_URL_TEST` apontando para ela, execute:

```sh
npm test
```

O setup do Jest aplica migrations usando exclusivamente `DATABASE_URL_TEST`; os testes não usam `DATABASE_URL`.

## Pastas

- `src/routes/` associa caminhos, middlewares e controllers
- `src/controllers/` traduz requisições HTTP em chamadas da aplicação e respostas
- `src/services/` regras de negócio sem dependência do transporte HTTP
- `src/models/` consultas Prisma
- `src/validators/` schemas Zod de entrada e adaptadores de erros para `AppError`
- `src/views/` representação JSON pública quando os dados precisam ser transformados
- `src/middleware/` autenticação, autorização e erros HTTP
- `prisma/` schema e migrations; `src/prisma.js` cria o Client singleton
- `src/app.js` configura Express; `src/server.js` inicia o servidor
- `tests/` testes com Jest e Supertest

Ao adicionar rota, mantenha o arquivo em `src/routes/` declarativo. Declare validações de entrada como schemas em `src/validators/`; mantenha controllers sem regras manuais duplicadas. A camada de validação converte issues Zod em `AppError` e preserva o corpo `{ "status": 400, "message": "...", "errors": [{ "field": "...", "message": "..." }] }`. Coloque acesso ao banco em `models/`, regras reutilizáveis em `services/` e status/respostas HTTP em `controllers/`. Crie uma view somente quando precisar filtrar ou transformar os campos de saída.

## Formato de erro

```
{ "status": 409, "message": "A sala já está reservada nesse horário." }
```

Para lançar um erro: `throw new AppError(409, 'mensagem')`.

## Git

Uma branch por funcionalidade e pull request revisado por outro integrante antes de ir para a main.
