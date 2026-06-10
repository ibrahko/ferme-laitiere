import { getDb } from './schema';

export interface Aliment {
  id?: number;
  nom: string;
  type?: string;
  quantite_stock: number;
  unite: string;
  seuil_alerte: number;
  prix_unitaire?: number;
}

export interface MouvementStock {
  id?: number;
  aliment_id: number;
  type_mvt: 'entree' | 'sortie';
  quantite: number;
  motif?: string;
  date?: string;
  nom_aliment?: string;
}

export const getAllAliments = (): Aliment[] => {
  return getDb().getAllSync('SELECT * FROM aliments ORDER BY nom') as Aliment[];
};

export const getRecentMouvements = (limit: number = 20): MouvementStock[] => {
  return getDb().getAllSync(`
    SELECT m.*, a.nom as nom_aliment, a.unite
    FROM mouvements_stock m
    JOIN aliments a ON m.aliment_id = a.id
    ORDER BY m.created_at DESC
    LIMIT ${limit}
  `) as MouvementStock[];
};

export const getAlimentsEnAlerte = (): Aliment[] => {
  return getDb().getAllSync(
    'SELECT * FROM aliments WHERE quantite_stock <= seuil_alerte ORDER BY nom'
  ) as Aliment[];
};

export const insertAliment = (a: Aliment): number => {
  const result = getDb().runSync(
    'INSERT INTO aliments (nom, type, quantite_stock, unite, seuil_alerte, prix_unitaire) VALUES (?, ?, ?, ?, ?, ?)',
    [a.nom, a.type ?? null, a.quantite_stock, a.unite, a.seuil_alerte, a.prix_unitaire ?? 0]
  );
  return result.lastInsertRowId;
};

export const enregistrerMouvement = (mvt: MouvementStock): void => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    db.runSync(
      'INSERT INTO mouvements_stock (aliment_id, type_mvt, quantite, motif) VALUES (?, ?, ?, ?)',
      [mvt.aliment_id, mvt.type_mvt, mvt.quantite, mvt.motif ?? null]
    );
    if (mvt.type_mvt === 'entree') {
      db.runSync(
        'UPDATE aliments SET quantite_stock = quantite_stock + ? WHERE id = ?',
        [mvt.quantite, mvt.aliment_id]
      );
    } else {
      db.runSync(
        'UPDATE aliments SET quantite_stock = MAX(0, quantite_stock - ?) WHERE id = ?',
        [mvt.quantite, mvt.aliment_id]
      );
    }
    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};

export const getMouvementsRecents = (limit: number = 30): MouvementStock[] => {
  return getDb().getAllSync(`
    SELECT m.*, a.nom as nom_aliment, a.unite
    FROM mouvements_stock m
    JOIN aliments a ON m.aliment_id = a.id
    ORDER BY m.created_at DESC LIMIT ?
  `, [limit]) as MouvementStock[];
};

/** Détecte les aliments nouvellement sous le seuil pour les notifications push. */
export const syncStockAlertFlags = (): {
  newlyInAlert: Aliment[];
  clearedFromAlert: number[];
} => {
  const db = getDb();
  const newlyInAlert: Aliment[] = [];
  const clearedFromAlert: number[] = [];

  for (const a of getAllAliments()) {
    if (!a.id) continue;

    const isLow = a.quantite_stock <= a.seuil_alerte;
    const row = db.getFirstSync(
      'SELECT en_alerte FROM stock_notif_flags WHERE aliment_id = ?',
      [a.id]
    ) as { en_alerte: number } | null;
    const wasLow = row?.en_alerte === 1;

    if (isLow && !wasLow) {
      newlyInAlert.push(a);
      db.runSync(
        `INSERT INTO stock_notif_flags (aliment_id, en_alerte) VALUES (?, 1)
         ON CONFLICT(aliment_id) DO UPDATE SET en_alerte = 1`,
        [a.id]
      );
    } else if (!isLow && wasLow) {
      clearedFromAlert.push(a.id);
      db.runSync(
        `INSERT INTO stock_notif_flags (aliment_id, en_alerte) VALUES (?, 0)
         ON CONFLICT(aliment_id) DO UPDATE SET en_alerte = 0`,
        [a.id]
      );
    } else if (!row) {
      db.runSync(
        'INSERT OR IGNORE INTO stock_notif_flags (aliment_id, en_alerte) VALUES (?, ?)',
        [a.id, isLow ? 1 : 0]
      );
    }
  }

  return { newlyInAlert, clearedFromAlert };
};