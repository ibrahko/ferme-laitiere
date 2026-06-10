import { getDb } from './schema';

export interface Animal {
  id?: number;
  id_identification: string;
  nom?: string;
  sexe: 'M' | 'F';
  date_naissance?: string;
  date_acquisition?: string;
  race?: string;
  pedigree?: number;
  id_geniteur?: number | null;
  id_genitrice?: number | null;
  photo_identite?: string;
  etat?: 'lactation' | 'gestation' | 'vide' | 'tarie' | 'vendu' | 'mort';
  notes?: string;
  created_at?: string;
  updated_at?: string;
  // Champs joints (lecture seule)
  id_geniteur_code?: string;
  id_genitrice_code?: string;
  nom_geniteur?: string;
  nom_genitrice?: string;
  poids?: number;
  prix_acquisition?: number;
}

export interface AnimalPhoto {
  id?: number;
  animal_id: number;
  chemin_photo: string;
  description?: string;
  date_prise?: string;
}

// ─── LECTURE ──────────────────────────────────────────────

export const getAllAnimaux = (): Animal[] => {
  return getDb().getAllSync(`
    SELECT a.*,
      g.id_identification AS id_geniteur_code,
      g.nom               AS nom_geniteur,
      m.id_identification AS id_genitrice_code,
      m.nom               AS nom_genitrice
    FROM animaux a
    LEFT JOIN animaux g ON a.id_geniteur  = g.id
    LEFT JOIN animaux m ON a.id_genitrice = m.id
    ORDER BY a.id_identification ASC
  `) as Animal[];
};

export const getAnimalById = (id: number): Animal | null => {
  return getDb().getFirstSync(`
    SELECT a.*,
      g.id_identification AS id_geniteur_code,
      g.nom               AS nom_geniteur,
      m.id_identification AS id_genitrice_code,
      m.nom               AS nom_genitrice
    FROM animaux a
    LEFT JOIN animaux g ON a.id_geniteur  = g.id
    LEFT JOIN animaux m ON a.id_genitrice = m.id
    WHERE a.id = ?
  `, [id]) as Animal | null;
};

export const getAnimalByIdentification = (code: string): Animal | null => {
  return getDb().getFirstSync(
    'SELECT * FROM animaux WHERE id_identification = ?',
    [code]
  ) as Animal | null;
};

export const getFemellesEnLactation = (): Animal[] => {
  return getDb().getAllSync(
    "SELECT * FROM animaux WHERE sexe = 'F' AND etat = 'lactation' ORDER BY id_identification"
  ) as Animal[];
};

export const getFemellesActives = (): Animal[] => {
  return getDb().getAllSync(
    `SELECT * FROM animaux
     WHERE sexe = 'F'
       AND etat NOT IN ('vendu','mort')
     ORDER BY id_identification`
  ) as Animal[];
};

export const getStatsAnimaux = () => {
  const db = getDb();
  const row = (sql: string, params?: any[]) =>
    (db.getFirstSync(sql, params ?? []) as any);

  return {
    total:        row('SELECT COUNT(*) as c FROM animaux').c,
    males:        row("SELECT COUNT(*) as c FROM animaux WHERE sexe = 'M'").c,
    femelles:     row("SELECT COUNT(*) as c FROM animaux WHERE sexe = 'F'").c,
    enLactation:  row("SELECT COUNT(*) as c FROM animaux WHERE etat = 'lactation'").c,
    enGestation:  row("SELECT COUNT(*) as c FROM animaux WHERE etat = 'gestation'").c,
    vide:         row("SELECT COUNT(*) as c FROM animaux WHERE etat = 'vide'").c,
    taries:       row("SELECT COUNT(*) as c FROM animaux WHERE etat = 'tarie'").c,
  };
};

// ─── PHOTOS ───────────────────────────────────────────────

export const getPhotosAnimal = (animalId: number): AnimalPhoto[] => {
  return getDb().getAllSync(
    'SELECT * FROM animal_photos WHERE animal_id = ? ORDER BY date_prise DESC',
    [animalId]
  ) as AnimalPhoto[];
};

export const addPhotoAnimal = (
  animalId: number,
  chemin: string,
  description?: string
): number => {
  const result = getDb().runSync(
    'INSERT INTO animal_photos (animal_id, chemin_photo, description) VALUES (?, ?, ?)',
    [animalId, chemin, description ?? null]
  );
  return result.lastInsertRowId;
};

export const deletePhotoAnimal = (photoId: number): void => {
  getDb().runSync('DELETE FROM animal_photos WHERE id = ?', [photoId]);
};

// ─── ÉCRITURE ─────────────────────────────────────────────

export const insertAnimal = (a: Animal): number => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    const result = db.runSync(
      `INSERT INTO animaux
        (id_identification, nom, sexe, date_naissance, date_acquisition,
         poids, prix_acquisition, race, pedigree,
         id_geniteur, id_genitrice, photo_identite, etat, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        a.id_identification,
        a.nom            ?? null,
        a.sexe,
        a.date_naissance ?? null,  // ✅ date_naissance
        a.date_acquisition ?? null,
        a.poids            ?? null,
        a.prix_acquisition ?? null,
        a.race           ?? null,  // ✅ race (pas date_naissance en double)
        a.pedigree       ?? 0,
        a.id_geniteur    ?? null,
        a.id_genitrice   ?? null,
        a.photo_identite ?? null,
        a.etat           ?? null,
        a.notes          ?? null,
      ]
    );
    db.execSync('COMMIT');
    return result.lastInsertRowId;
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};

export const updateAnimal = (id: number, a: Partial<Animal>): void => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    db.runSync(
      `UPDATE animaux SET
        id_identification = COALESCE(?, id_identification),
        nom               = ?,
        sexe              = COALESCE(?, sexe),
        date_naissance    = ?,
        date_acquisition  = ?,
        poids             = ?,
        prix_acquisition  = ?,
        race              = ?,
        pedigree          = COALESCE(?, pedigree),
        id_geniteur       = ?,
        id_genitrice      = ?,
        photo_identite    = COALESCE(?, photo_identite),
        etat              = ?,
        notes             = ?,
        updated_at        = datetime('now')
       WHERE id = ?`,
      [
        a.id_identification ?? null,
        a.nom               ?? null,
        a.sexe              ?? null,
        a.date_naissance    ?? null,
        a.date_acquisition  ?? null,
        a.poids             ?? null,
        a.prix_acquisition  ?? null,
        a.race              ?? null,
        a.pedigree          ?? null,
        a.id_geniteur       ?? null,
        a.id_genitrice      ?? null,
        a.photo_identite    ?? null,
        a.etat              ?? null,
        a.notes             ?? null,
        id,
      ]
    );
    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};

export const updateEtatAnimal = (
    id: number,
    etat: Animal['etat']
  ): void => {
    getDb().runSync(
      "UPDATE animaux SET etat = ?, updated_at = datetime('now') WHERE id = ?",
      [etat ?? null, id]  // ← null garanti
    );
  };

export const updatePhotoAnimal = (id: number, chemin: string): void => {
  getDb().runSync(
    "UPDATE animaux SET photo_identite = ?, updated_at = datetime('now') WHERE id = ?",
    [chemin, id]
  );
};

export const deleteAnimal = (id: number): void => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    // Les photos sont supprimées automatiquement (ON DELETE CASCADE)
    db.runSync('DELETE FROM animaux WHERE id = ?', [id]);
    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};