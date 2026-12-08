# API de Reserva de Salas

API REST para reservar salas e laboratórios sem sobrepor horários. Usuários autenticados podem criar e consultar as próprias reservas; o dono ou um administrador pode cancelar.

**Node.js · Express · PostgreSQL · Prisma · Zod · JWT**

[Instalação](#instalação) · [Rotas](#rotas) · [Demonstração](#demonstração-no-postman-ou-insomnia) · [Testes](#testes)

## Instalação

**Pré-requisitos:** Git, Docker com Compose e Node.js 22.12+ da linha 22 ou Node.js 24+. Os comandos abaixo assumem PowerShell e devem ser executados na raiz do repositório.

1. Crie o arquivo local com `Copy-Item .env.example .env` se ele ainda não existir.
2. Edite o `.env`: use o mesmo usuário, senha e porta nas duas URLs do banco e no Compose. Se a senha tiver caracteres especiais, codifique-os nas URLs. Configure um `JWT_SECRET` aleatório com pelo menos 32 caracteres. Não versionar o `.env`.
3. Instale e inicie:

```powershell
npm ci
docker compose up -d --wait db
npm run db:generate
npm run db:migrate:deploy
npm run dev
```

Confirme `GET http://localhost:3000/api/health` → `200`. A porta muda se você alterar `PORT` no `.env`.

Para criar o administrador **só no ambiente local**, execute `npm run db:seed:admin` em outro terminal. O comando usa `ADMIN_EMAIL`, `ADMIN_NAME` e `ADMIN_PASSWORD` do `.env` e redefine a senha da conta de demonstração a cada execução. Use `docker compose stop db` para parar o banco sem apagar os dados.

## Rotas

O prefixo é `/api`. Para rotas protegidas, envie `Authorization: Bearer <token>`.

| Método e rota | Acesso | Resultado |
| --- | --- | --- |
| `GET /health` | Público | Verifica que a API está no ar |
| `POST /auth/register` | Público | Cadastra uma conta comum |
| `POST /auth/login` | Público | Retorna o JWT e os dados públicos da conta |
| `GET /auth/me` | Autenticado | Consulta a conta atual |
| `GET /rooms`, `GET /rooms/:id` | Público | Consulta salas |
| `POST /rooms`, `PUT /rooms/:id`, `DELETE /rooms/:id` | Admin | Gerencia salas |
| `POST /reservations` | Autenticado | Cria uma reserva |
| `GET /reservations` | Autenticado | Lista as próprias reservas |
| `DELETE /reservations/:id` | Dono ou admin | Cancela a reserva e libera o horário |

Exemplo de `POST /api/reservations` (use o ID da sala criada e horários futuros):

```json
{
  "roomId": 1,
  "start": "2030-04-10T14:00:00-03:00",
  "end": "2030-04-10T15:00:00-03:00",
  "reason": "Reunião de equipe"
}
```

As datas precisam de fuso explícito; a resposta usa UTC. Horários consecutivos são permitidos. Horários que se cruzam para a mesma sala retornam `409`, inclusive quando as requisições chegam juntas. Entradas inválidas retornam `400`; falta de autenticação, `401`; falta de permissão, `403`.

## Demonstração no Postman ou Insomnia

Importe a [coleção da API](./api-reservas.postman_collection.json). Use `baseUrl` apontando para a API local e os dados do administrador que você criou com o seed.

1. Cadastre e faça login com um usuário comum. Faça também o login de administrador.
2. Como admin, crie uma sala com nome novo. Como usuário comum, reserve essa sala num horário futuro. O cadastro retorna `201`.
3. Envie de novo o mesmo cadastro, sem mudar sala, data ou horário. A API responde `409`, sem criar uma segunda reserva.
4. Liste as reservas do usuário, cancele a reserva que você criou e liste de novo. O cancelamento retorna `204` e libera o horário.

No Postman, a coleção salva tokens e IDs. Se os dois campos de horário estiverem vazios, o primeiro cadastro gera um intervalo futuro. Para repetir a demo em outro horário, limpe os dois campos antes de cadastrar. No Insomnia, se os scripts da coleção não forem executados após a importação, copie o JWT de cada login para `token` ou `adminToken`, e os IDs para `roomId` e `reservationId`. Escolha um nome de sala que ainda não existe, um e-mail de teste novo e preencha `reservationStart` e `reservationEnd` com horários futuros.

## Testes

Com o PostgreSQL no ar e `DATABASE_URL_TEST` apontando para `api_reservas_test`:

```powershell
npm test
```

A suíte Jest/Supertest aplica migrations no banco de testes separado. O Compose cria essa base na primeira inicialização do volume. Se a máquina estiver lenta e o teste do seed atingir o limite do Jest, tente `npm test -- --testTimeout=20000`.

## Organização

As rotas Express chamam controllers; os serviços concentram as regras de negócio, os validadores tratam a entrada e os models acessam o PostgreSQL via Prisma. Senhas são armazenadas com hash Argon2id. O histórico do Git usa branches por funcionalidade e pull request revisado antes de integrar à `main`.
