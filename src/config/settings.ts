function text(name: string, fallback?: string): string {
  const value = process.env[name] || fallback
  if (!value) throw new Error(`Missing environment variable: ${name}`)
  return value
}

function integer(name: string, fallback: number): number {
  const value = Number(process.env[name] || fallback)
  if (!Number.isInteger(value)) throw new Error(`${name} must be a whole number`)
  return value
}

export function loadDatabaseSettings() {
  return { url: text('DATABASE_URL') }
}

export function loadAnalystSettings() {
  return {
    name: text('ANALYST_NAME', 'Analyst'),
    email: text('ANALYST_EMAIL'),
    password: text('ANALYST_PASSWORD'),
  }
}

export function loadCreditEngineSettings() {
  return { port: integer('CREDIT_ENGINE_PORT', 3001) }
}

export function loadSettings() {
  return {
    port: integer('PORT', 3000),
    production: process.env.NODE_ENV === 'production',
    secureCookies: text('SECURE_COOKIES', 'false') === 'true',
    accessTokenSecret: text('ACCESS_TOKEN_SECRET'),
    database: loadDatabaseSettings(),
    redisUrl: text('REDIS_URL'),
    mongoUrl: text('MONGO_URL'),
    creditEngineUrl: text('CREDIT_ENGINE_URL'),
    storage: {
      endpoint: text('STORAGE_ENDPOINT'),
      region: text('STORAGE_REGION', 'garage'),
      bucket: text('STORAGE_BUCKET'),
      accessKey: text('STORAGE_ACCESS_KEY'),
      secretKey: text('STORAGE_SECRET_KEY'),
    },
  }
}

export type Settings = ReturnType<typeof loadSettings>

export const SETTINGS = Symbol('settings')
