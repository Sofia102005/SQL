import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('UniversityDB');

export const initDB = () => {
  db.execSync(`
    PRAGMA foreign_keys = ON;
    
    CREATE TABLE IF NOT EXISTS programs (
      code TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK(length(name) <= 50)
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      program_code TEXT,
      FOREIGN KEY(program_code) REFERENCES programs(code) ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);
};