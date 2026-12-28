# Routes

Every route starts with `/api/v1`. Signing in sets two cookies: `access_token` lasts 15 minutes and `refresh_token`
lasts 7 days.

| Route | What it does | Who |
|---|---|---|
| `POST /auth/sign-up` | Creates a customer and signs in | Anyone |
| `POST /auth/sign-in` | Signs in | Anyone |
| `POST /auth/refresh` | Renews both cookies | Anyone with a session |
| `POST /auth/sign-out` | Ends the session | Anyone with a session |
| `GET /users/me` | Shows the account | Signed in |
| `PATCH /users/me` | Changes `name` or `password` (needs `currentPassword`) | Signed in |
| `DELETE /users/me` | Removes the account, its requests and its files | Customer |
| `POST /credit-requests` | Asks for credit: `amount`, `installments`, `monthlyIncome` | Customer |
| `GET /credit-requests` | Lists the customer's requests (`page`, `perPage`) | Customer |
| `GET /credit-requests/:id` | Shows one request | Customer |
| `DELETE /credit-requests/:id` | Cancels a request that is waiting for the document | Customer |
| `POST /credit-requests/:id/document` | Sends the proof of income in the `document` field, up to 5 MB | Customer |
| `GET /credit-requests/:id/document` | Downloads the proof of income | Customer, analyst |
| `POST /credit-requests/:id/decision` | Decides a request in review: `approved`, `reason` | Analyst |
| `POST /graphql` | Searches customers and requests | Analyst |
| `GET /health` | Tells whether the databases answer | Anyone |

Amounts go from 500 to 50,000, in 3 to 48 installments. Customers get "not found" for requests that are not theirs.

## Status

| Status | Meaning |
|---|---|
| `waiting_document` | Above 10,000 and without the proof of income |
| `in_analysis` | Waiting for the credit service |
| `manual_review` | Waiting for an analyst |
| `approved`, `denied`, `cancelled` | Finished |

## GraphQL

```graphql
query {
  creditRequests(status: manual_review, minAmount: 10000, page: 1) {
    total
    items {
      id
      amount
      installments
      monthlyIncome
      customer {
        name
        email
      }
    }
  }
}
```

`creditRequests` also filters by `customerId` and `maxAmount`. `customers` accepts `search`, which looks in the name and
e-mail.
