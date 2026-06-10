/** Types partagés mobile (SQLite) + web (IndexedDB) */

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
  quantite_litres: number;
  id_identification?: string;
  nom?: string;
}

export type LigneJour = { date: string; quantite_litres: number };

export type LactationPeriode = {
  numero: number;
  dateDebut: string;
  dateFin: string;
  totalLitres: number;
  nbJours: number;
  moyenneParJour: number;
  jours: LigneJour[];
};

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
  id_identification?: string;
  nom?: string;
}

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
  created_at?: string;
  nom_aliment?: string;
  unite?: string;
}

export interface Gestation {
  id?: number;
  animal_id: number;
  date_fouille: string;
  mois_estimatifs: number;
  date_mise_bas_estimee?: string;
  date_mise_bas_reelle?: string;
  statut: 'en_cours' | 'terminee' | 'avortement';
  notes?: string;
  created_at?: string;
  id_identification?: string;
  nom?: string;
}

export interface SyncOutboxEntry {
  id?: number;
  action: 'insert' | 'update' | 'delete';
  table_name: string;
  record_id: number | string;
  payload: string;
  created_at?: string;
  synced_at?: string | null;
}
