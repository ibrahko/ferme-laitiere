import { getDb } from './schema';

export interface Traitement {
  id?: number;
  animal_id: number;
  veterinaire?: string;
  date_intervention: string;
  type_traitement?: string;
  rapport?: string;
  prochain_rappel?: string;
  cout?: number;
  created_at?: string;
  // Jointure
  id_identification?: string;
  nom?: string;
}

export const getAllTraitements = (): Traitement[] => {
  const db = getDb();
  return db.getAllSync(`
    SELECT t.*, a.id_identification, a.nom
    FROM traitements t
    JOIN animaux a ON t.animal_id = a.id
    ORDER BY t.date_intervention DESC
  `) as Traitement[];
};

export const getTraitementsByAnimal = (animalId: number): Traitement[] => {
  const db = getDb();
  return db.getAllSync(
    'SELECT * FROM traitements WHERE animal_id = ? ORDER BY date_intervention DESC',
    [animalId]
  ) as Traitement[];
};

export const getRappelsAVenir = (jours: number = 7): Traitement[] => {
  const db = getDb();
  return db.getAllSync(`
    SELECT t.*, a.id_identification, a.nom
    FROM traitements t
    JOIN animaux a ON t.animal_id = a.id
    WHERE t.prochain_rappel IS NOT NULL
      AND t.prochain_rappel <= date('now', '+${jours} days')
      AND t.prochain_rappel >= date('now')
    ORDER BY t.prochain_rappel ASC
  `) as Traitement[];
};

export const getRappelsEnRetard = (): Traitement[] => {
    return getDb().getAllSync(`
      SELECT t.*, a.id_identification, a.nom
      FROM traitements t
      JOIN animaux a ON t.animal_id = a.id
      WHERE t.prochain_rappel IS NOT NULL
        AND t.prochain_rappel < date('now')
      ORDER BY t.prochain_rappel ASC
    `) as Traitement[];
  };

export const insertTraitement = (t: Traitement): number => {
  const db = getDb();
  const result = db.runSync(
    `INSERT INTO traitements
      (animal_id, veterinaire, date_intervention, type_traitement, rapport, prochain_rappel, cout)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [t.animal_id, t.veterinaire ?? null, t.date_intervention,
     t.type_traitement ?? null, t.rapport ?? null, t.prochain_rappel ?? null, t.cout ?? null]
  );
  return result.lastInsertRowId;
};

export const deleteTraitement = (id: number): void => {
  getDb().runSync('DELETE FROM traitements WHERE id = ?', [id]);
};