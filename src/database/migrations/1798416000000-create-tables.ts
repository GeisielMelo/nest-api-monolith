import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateTables1798416000000 implements MigrationInterface {
  name = 'CreateTables1798416000000'

  async up(runner: QueryRunner) {
    await runner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY,
        name text NOT NULL,
        email text NOT NULL UNIQUE,
        password_hash text NOT NULL,
        role text NOT NULL CHECK (role IN ('customer', 'analyst')),
        created_at timestamptz NOT NULL
      )
    `)
    await runner.query(`
      CREATE TABLE sessions (
        id uuid PRIMARY KEY,
        user_id uuid NOT NULL,
        refresh_hash text NOT NULL,
        expires_at timestamptz NOT NULL
      )
    `)
    await runner.query('CREATE INDEX sessions_user ON sessions (user_id)')
    await runner.query(`
      CREATE TABLE credit_requests (
        id uuid PRIMARY KEY,
        customer_id uuid NOT NULL,
        amount_cents integer NOT NULL CHECK (amount_cents > 0),
        installments integer NOT NULL CHECK (installments > 0),
        monthly_income_cents integer NOT NULL CHECK (monthly_income_cents > 0),
        status text NOT NULL CHECK (
          status IN ('waiting_document', 'in_analysis', 'manual_review', 'approved', 'denied', 'cancelled')
        ),
        reason text,
        document_key text,
        document_type text,
        decided_by uuid,
        version integer NOT NULL,
        created_at timestamptz NOT NULL,
        updated_at timestamptz NOT NULL
      )
    `)
    await runner.query(
      'CREATE INDEX credit_requests_customer ON credit_requests (customer_id, created_at DESC)',
    )
    await runner.query(`
      CREATE UNIQUE INDEX credit_requests_one_open ON credit_requests (customer_id)
      WHERE status IN ('waiting_document', 'in_analysis', 'manual_review')
    `)
    await runner.query(`
      CREATE TABLE outbox_messages (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        name text NOT NULL,
        payload jsonb NOT NULL,
        request_id text
      )
    `)
  }

  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE outbox_messages, credit_requests, sessions, users')
  }
}
