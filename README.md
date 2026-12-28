<p align="center">
  <img alt="" src="docs/icon.svg" width="56" />
</p>
<h1 align="center">Nest API Monolith</h1>
<p align="center">
  The backend of a fictional online lender, split into modules that work on their own.
</p>
<p align="center">
  <a href="https://geisiel.com"><b>Portfolio</b></a>
</p>

```mermaid
flowchart LR
  customer([Customer]) -->|asks for credit| requests[Credit requests]
  customer -->|proof of income| requests
  requests --> storage[(File storage)]
  requests -->|queue| engine[Credit service]
  engine -->|approved or denied| email[E-mail]
  engine -->|in doubt| analyst([Analyst])
  analyst -->|decides| email
```

A customer creates an account and asks for credit. The request is analysed in the background, and an analyst decides
the ones in doubt. No real money or credit bureau is involved.

## How a request is decided

| Installment | Answer |
|---|---|
| Up to 30% of the monthly income | Approved |
| Up to 40% | An analyst decides |
| Above 40% | Denied |

Requests above 10,000 need a proof of income and are never approved automatically: the analyst opens the document
and compares it with the income the customer declared. Each customer can have one open request at a time.

## The modules

| Module | What it does | Where it keeps data |
|---|---|---|
| `auth` | Sign-up, sign-in and sessions | PostgreSQL |
| `users` | The customer's account | PostgreSQL |
| `credit-requests` | Requests, documents and decisions | PostgreSQL and S3 |
| `notifications` | E-mails | Nothing |
| `management` | Searches for the analyst, in GraphQL | Its own copy in MongoDB |
| `credit-engine` | Analyses a request, running as a separate service | Nothing |

No module reads another module's tables. When something happens, such as a new account or a decision, the module saves an
event in the same transaction as the change. The event then goes to a Redis queue for each module that needs it.

## Design patterns

| Pattern | Where it is used |
|---|---|
| Repository | [Business rules](src/modules/credit-requests/domain/credit-requests.repository.ts) do not know the data is in PostgreSQL |
| Adapter | The [file storage](src/common/storage/s3-file-storage.ts), the [credit service](src/modules/credit-requests/analysis/credit-engine.client.ts) and the [e-mail](src/modules/notifications/mailer.ts) can each be replaced in one place |
| State machine | A [credit request](src/modules/credit-requests/domain/credit-request.ts) only accepts the status changes in its table |
| Observer | Modules [react to events](src/modules/notifications/notifications.queue.ts) without the sender knowing them |
| Transactional outbox | Each event is saved with its change and [delivered later](src/common/events/outbox-relay.service.ts) |
| CQRS | The analyst's searches [read a copy](src/modules/management/management-search.service.ts) made for them, separate from the data that changes |

The code follows SOLID. The clearest example is dependency inversion: business rules depend on interfaces, and Nest injects
the PostgreSQL, S3 and HTTP versions. The unit tests use versions in memory instead.

## When something fails

- **The credit service is down:** the job tries three times, then sends the request to an analyst.
- **The API stops halfway:** the event is already in the database, so the work continues when it starts again.
- **Two analysts decide at once:** the first decision stays and the second gets an error.
- **Someone reuses an old session token:** the session is closed.

## What is simulated

E-mails are written to the console instead of being sent. The credit service only applies the rule above. There are no
screens, payments or interest.

## Running it

You need Docker. One command starts both services, the databases and the file storage:

```bash
docker compose up --build
```

The API answers at `http://localhost:3000/api/v1`. Create an account and ask for credit:

```bash
curl -c cookies.txt -H 'content-type: application/json' \
  -d '{"name":"Ana","email":"ana@example.com","password":"long enough"}' \
  http://localhost:3000/api/v1/auth/sign-up

curl -b cookies.txt -H 'content-type: application/json' \
  -d '{"amount":2000,"installments":10,"monthlyIncome":3000}' \
  http://localhost:3000/api/v1/credit-requests
```

The analyst signs in with `analyst@example.com` and `local-analyst`. These and the other passwords are for local use
only. To change them, copy `.env.example` to `.env` before the first start.

With everything running, `npm install` and `npm run test:e2e` test the whole flow. `npm test` runs the unit tests and
does not need Docker. All the routes are in [docs/routes.md](docs/routes.md).

## License

[MIT](LICENSE)
