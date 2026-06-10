import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;
let _initialized = false;

function applySchema(db: SQLite.SQLiteDatabase): void {
  db.execSync('PRAGMA journal_mode = WAL;');
  db.execSync('PRAGMA foreign_keys = ON;');

  const migrations = [
    "ALTER TABLE animaux ADD COLUMN date_acquisition TEXT",
    "ALTER TABLE animaux ADD COLUMN poids REAL",
    "ALTER TABLE animaux ADD COLUMN prix_acquisition REAL",
  ];
  for (const sql of migrations) {
    try { db.execSync(sql); } catch (_) { /* colonne déjà existante */ }
  }

  db.execSync(`
CREATE TABLE IF NOT EXISTS animaux (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_identification TEXT UNIQUE NOT NULL,
  nom TEXT,
  sexe TEXT CHECK(sexe IN ('M','F')) NOT NULL,
  date_naissance TEXT,
  date_acquisition TEXT,
  poids REAL,
  prix_acquisition REAL,
  race TEXT,
  pedigree REAL DEFAULT 0,
  id_geniteur INTEGER REFERENCES animaux(id),
  id_genitrice INTEGER REFERENCES animaux(id),
  photo_identite TEXT,
  etat TEXT CHECK(etat IN ('lactation','gestation','vide','tarie','vendu','mort')),
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS animal_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animaux(id) ON DELETE CASCADE,
  chemin_photo TEXT NOT NULL,
  description TEXT,
  date_prise TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campagnes_traite (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  periode TEXT CHECK(periode IN ('matin','soir')) NOT NULL,
  total_litres REAL DEFAULT 0,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(date, periode)
);

CREATE TABLE IF NOT EXISTS traites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campagne_id INTEGER NOT NULL REFERENCES campagnes_traite(id) ON DELETE CASCADE,
  animal_id INTEGER NOT NULL REFERENCES animaux(id),
  quantite_litres REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS traitements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animaux(id),
  veterinaire TEXT,
  date_intervention TEXT NOT NULL,
  type_traitement TEXT,
  rapport TEXT,
  prochain_rappel TEXT,
  cout REAL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS aliments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL UNIQUE,
  type TEXT,
  quantite_stock REAL DEFAULT 0,
  unite TEXT DEFAULT 'kg',
  seuil_alerte REAL DEFAULT 10,
  prix_unitaire REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mouvements_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  aliment_id INTEGER NOT NULL REFERENCES aliments(id),
  type_mvt TEXT CHECK(type_mvt IN ('entree','sortie')) NOT NULL,
  quantite REAL NOT NULL,
  motif TEXT,
  date TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gestations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animaux(id),
  date_fouille TEXT NOT NULL,
  mois_estimatifs INTEGER DEFAULT 1,
  date_mise_bas_estimee TEXT,
  date_mise_bas_reelle TEXT,
  statut TEXT CHECK(statut IN ('en_cours','terminee','avortement')) DEFAULT 'en_cours',
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_animaux_etat ON animaux(etat);
CREATE INDEX IF NOT EXISTS idx_animaux_sexe ON animaux(sexe);
CREATE INDEX IF NOT EXISTS idx_traites_campagne ON traites(campagne_id);
CREATE INDEX IF NOT EXISTS idx_traites_animal ON traites(animal_id);
CREATE INDEX IF NOT EXISTS idx_campagnes_date ON campagnes_traite(date);
CREATE INDEX IF NOT EXISTS idx_traitements_animal ON traitements(animal_id);
CREATE INDEX IF NOT EXISTS idx_gestations_animal ON gestations(animal_id);

CREATE TABLE IF NOT EXISTS stock_notif_flags (
  aliment_id INTEGER PRIMARY KEY REFERENCES aliments(id) ON DELETE CASCADE,
  en_alerte INTEGER NOT NULL DEFAULT 0
);
  `);
}

function ensureLatestSchema(db: SQLite.SQLiteDatabase): void {
  db.execSync(`
CREATE TABLE IF NOT EXISTS stock_notif_flags (
  aliment_id INTEGER PRIMARY KEY REFERENCES aliments(id) ON DELETE CASCADE,
  en_alerte INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sync_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  synced_at TEXT
);
CREATE TABLE IF NOT EXISTS sync_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
  `);
}

export const getDb = (): SQLite.SQLiteDatabase => {
  if (!_db) {
    _db = SQLite.openDatabaseSync('ferme_laitiere.db');
  }
  if (!_initialized) {
    applySchema(_db);
    _initialized = true;
  }
  ensureLatestSchema(_db);
  return _db;
};

/** @deprecated Préférer getDb() qui initialise automatiquement le schéma */
export const initDatabase = (): void => {
  getDb();
};
