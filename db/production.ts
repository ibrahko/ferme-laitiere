import { getDb } from './schema';

export interface CampagneTraite {
  id?: number;
  date: string;
  periode: 'matin' | 'soir';
  total_litres?: number;
  notes?: string;
  created_at?: string;
}

export interface Traite {
  id?: number;
  campagne_id: number;
  animal_id: number;
  quantite_litres: number;       // ✅ REAL en litres
  id_identification?: string;    // jointure
  nom?: string;                  // jointure
}

export const getCampagnesDuJour = (date: string): CampagneTraite[] => {
  return getDb().getAllSync(
    'SELECT * FROM campagnes_traite WHERE date = ? ORDER BY periode',
    [date]
  ) as CampagneTraite[];
};

export const getCampagneById = (id: number): CampagneTraite | null => {
  return getDb().getFirstSync(
    'SELECT * FROM campagnes_traite WHERE id = ?', [id]
  ) as CampagneTraite | null;
};

export const getTraitesByCampagne = (campagneId: number): Traite[] => {
  return getDb().getAllSync(`
    SELECT t.*, a.id_identification, a.nom
    FROM traites t
    JOIN animaux a ON t.animal_id = a.id
    WHERE t.campagne_id = ?
  `, [campagneId]) as Traite[];
};

export const saveCampagneTraite = (
  date: string,
  periode: 'matin' | 'soir',
  traites: { animal_id: number; quantite_litres: number }[],
  notes?: string
): number => {
  const db = getDb();
  db.execSync('BEGIN TRANSACTION');
  try {
    db.runSync(
      'INSERT OR IGNORE INTO campagnes_traite (date, periode, notes) VALUES (?, ?, ?)',
      [date, periode, notes ?? null]
    );
    const campagne = db.getFirstSync(
      'SELECT id FROM campagnes_traite WHERE date = ? AND periode = ?',
      [date, periode]
    ) as any;

    // Supprimer les traites précédentes (pour mise à jour)
    db.runSync('DELETE FROM traites WHERE campagne_id = ?', [campagne.id]);

    let total = 0;
    for (const t of traites) {
      if (t.quantite_litres > 0) {
        db.runSync(
          'INSERT INTO traites (campagne_id, animal_id, quantite_litres) VALUES (?, ?, ?)',
          [campagne.id, t.animal_id, t.quantite_litres]
        );
        total += t.quantite_litres;
      }
    }

    db.runSync(
      'UPDATE campagnes_traite SET total_litres = ? WHERE id = ?',
      [total, campagne.id]
    );

    db.execSync('COMMIT');
    return campagne.id;
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
};

export const getHistoriqueProduction = (days = 30) => {
  return getDb().getAllSync(`
    SELECT date, SUM(total_litres) as total
    FROM campagnes_traite
    WHERE date >= date('now', '-' || ? || ' days')
    GROUP BY date
    ORDER BY date ASC
  `, [days]) as { date: string; total: number }[];
};

export const getProductionParAnimal = (animalId: number, limit = 30) => {
  return getDb().getAllSync(`
    SELECT c.date, c.periode, t.quantite_litres
    FROM traites t
    JOIN campagnes_traite c ON t.campagne_id = c.id
    WHERE t.animal_id = ?
    ORDER BY c.date DESC, c.periode DESC
    LIMIT ?
  `, [animalId, limit]) as { date: string; periode: string; quantite_litres: number }[];
};

export const getTotalProductionMois = (annee: number, mois: number): number => {
  const moisStr = String(mois).padStart(2, '0');
  const result = getDb().getFirstSync(`
    SELECT COALESCE(SUM(total_litres), 0) as total
    FROM campagnes_traite
    WHERE strftime('%Y-%m', date) = ?
  `, [`${annee}-${moisStr}`]) as any;
  return result.total;
};

/**
 * Retourne les productions d'un animal groupées par période de lactation.
 * Une nouvelle lactation démarre après chaque tarissement (état "tarie" ou "gestation").
 * On détecte les périodes via les gaps > 30 jours sans production.
 */
export function getLactationPeriodesByAnimal(animalId: number): LactationPeriode[] {
  const rows = getDb().getAllSync<{ date: string; quantite_litres: number }>(
    `SELECT t.date, SUM(tr.quantite_litres) as quantite_litres
     FROM campagnes_traite t
     JOIN traites tr ON tr.campagne_id = t.id
     WHERE tr.animal_id = ?
     GROUP BY t.date
     ORDER BY t.date ASC`,
    [animalId]
  );

  if (rows.length === 0) return [];

  const periodes: LactationPeriode[] = [];
  let current: LigneJour[] = [rows[0]];

  for (let i = 1; i < rows.length; i++) {
    const prev = new Date(rows[i - 1].date).getTime();
    const curr = new Date(rows[i].date).getTime();
    const gapJours = (curr - prev) / (1000 * 60 * 60 * 24);

    if (gapJours > 30) {
      // Nouveau cycle détecté
      periodes.push(buildPeriode(periodes.length + 1, current));
      current = [];
    }
    current.push(rows[i]);
  }
  if (current.length > 0) periodes.push(buildPeriode(periodes.length + 1, current));

  return periodes;
}

type LigneJour = { date: string; quantite_litres: number };

export type LactationPeriode = {
  numero: number;          // Lactation 1, 2, 3...
  dateDebut: string;
  dateFin: string;
  totalLitres: number;
  nbJours: number;
  moyenneParJour: number;
  jours: LigneJour[];
};

function buildPeriode(numero: number, jours: LigneJour[]): LactationPeriode {
  const total = jours.reduce((s, j) => s + j.quantite_litres, 0);
  return {
    numero,
    dateDebut: jours[0].date,
    dateFin:   jours[jours.length - 1].date,
    totalLitres: total,
    nbJours: jours.length,
    moyenneParJour: total / jours.length,
    jours,
  };
}