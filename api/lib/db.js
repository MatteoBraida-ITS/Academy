import pg from "pg";

const { Pool } = pg;

pg.types.setTypeParser(pg.types.builtins.DATE, (valore) => valore);

pg.types.setTypeParser(pg.types.builtins.NUMERIC, (valore) => Number(valore));

pg.types.setTypeParser(pg.types.builtins.INT8, (valore) => Number(valore));

if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL non è impostata. Copia .env.example in .env e compila i valori.",
  );
  process.exit(1);
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
