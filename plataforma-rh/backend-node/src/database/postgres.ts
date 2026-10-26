import { Pool } from 'pg'


export const pool = new Pool({

  user: 'postgres',
  host: 'localhost',
  database: 'socrates',
  password: 'PostgreSQL',
  port: 5432

})