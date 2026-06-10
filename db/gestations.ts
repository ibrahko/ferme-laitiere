import { getDb } from './schema';
import { addMonths, format } from 'date-fns';

export interface Gestation {
  id?: number;
  animal_id: number;
  date_fouille: string;
  mois_estimatifs: number;
  date_mise_bas_estimee?: string;
  date_mise_bas_reelle?: string;
  statut: 'en_cours' | 'terminee' | 'avortement'; // ✅ avortement ajouté
  notes?: string;
  created_at?: string;
  id_identification?: string;
  nom?: string;
}

export const getGestationsEnCours = (): Gestation[] => {
  return getDb().getAllSync(`
    SELECT g.*, a.id_identification, a.nom
    FROM gestations g
    JOIN animaux a ON g.animal_id = a.id
    WHERE g.statut = 'en_cours'
    ORDER BY g.date_mise_bas_estimee ASC
  `) as Gestation[];
};

export const getGestationsByAnimal = (animalId: number): Gestation[] => {
  return getDb().getAllSync(
    'SELECT * FROM gestations WHERE animal_id = ? ORDER BY date_fouille DESC',
    [animalId]
  ) as Gestation[];
};

export const insertGestation = (g: Gestation): number => {
  const db = getDb();

  // La vache est enceinte de mois_estimatifs mois
  // Date mise bas = date fouille + (9 - mois_estimatifs) mois restants
  const dateFouille = new Date(g.date_fouille);
  const moisRestants = 9 - Math.min(g.mois_estimatifs, 9);
  const dateMiseBas = format(addMonths(dateFouille, moisRestants), 'yyyy-MM-dd');

  db.execSync('BEGIN TRANSACTION');
  try {
    const result = db.runSync(
      `INSERT INTO gestations
        (animal_id, date_fouille, mois_estimatifs, date_mise_bas_estimee, statut, notes)
       VALUES (?, ?, ?, ?, 'en_cours', ?)`,
      [g.animal_id, g.date_fouille, g.mois_estimatifs, dateMiseBas, g.notes ?? null]
    );

    // Mettre à jour l'état de la femelle
    db.runSync(
      "UPDATE animaux SET etat = 'gestation', updated_at = datetime('now') WHERE id = ?",
      [g.animal_id]
    );

    db.execSync('COMMIT');
    return result.lastInsertRowId;
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};

export const terminerGestation = (
  id: number,
  dateMiseBas: string,
  animalId: number
): void => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    db.runSync(
      "UPDATE gestations SET statut = 'terminee', date_mise_bas_reelle = ? WHERE id = ?",
      [dateMiseBas, id]
    );
    // Après la mise bas → la vache entre en lactation
    db.runSync(
      "UPDATE animaux SET etat = 'lactation', updated_at = datetime('now') WHERE id = ?",
      [animalId]
    );
    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};

export const signalerAvortement = (id: number, animalId: number): void => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    db.runSync(
      "UPDATE gestations SET statut = 'avortement' WHERE id = ?",
      [id]
    );
    db.runSync(
      "UPDATE animaux SET etat = 'vide', updated_at = datetime('now') WHERE id = ?",
      [animalId]
    );
    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};