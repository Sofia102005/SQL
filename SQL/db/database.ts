import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('academia.db');

export const setupDatabase = () => {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS programs (
      codigo TEXT PRIMARY KEY NOT NULL,
      nombre TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS students (
      codigo TEXT PRIMARY KEY NOT NULL,
      nombre TEXT NOT NULL,
      correo TEXT NOT NULL,
      codigo_programa TEXT,
      FOREIGN KEY (codigo_programa) REFERENCES programs (codigo) ON DELETE CASCADE
    );
  `);
};