// Point d'entrée unique du dossier db/
// Importer depuis '@/db' suffit pour tout avoir

export { initDatabase, getDb } from './schema';
export * from './animaux';
export * from './production';
export * from './traitements';
export * from './stock';
export * from './gestations';