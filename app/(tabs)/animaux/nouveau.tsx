import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TextInput,
  TouchableOpacity, Alert, StyleSheet
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { insertAnimal, updateAnimal, getAnimalById, getAnimalByIdentification, Animal } from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';
import { format } from 'date-fns';

type Espece = 'vache' | 'taureau' | 'veau' | 'genisse';
type Sexe   = 'M' | 'F';
type Etat   = 'lactation' | 'gestation' | 'vide' | 'tarie' | 'vendu' | 'mort';

export default function NouvelAnimalScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [idIdentification, setIdIdentification] = useState('');
  const [nom, setNom]                           = useState('');
  const [espece, setEspece]                     = useState<Espece>('vache');
  const [race, setRace]                         = useState('');
  const [sexe, setSexe]                         = useState<Sexe>('F');
  const [etat, setEtat]                         = useState<Etat>('vide'); // ✅ 'vide' par défaut
  const [dateNaissance, setDateNaissance]       = useState('');
  const [poids, setPoids]                       = useState('');
  const [dateAcquisition, setDateAcquisition]   = useState(format(new Date(), 'yyyy-MM-dd'));
  const [prixAcquisition, setPrixAcquisition]   = useState('');
  const [pedigree, setPedigree]                 = useState(''); // ✅ ajouté
  const [idGeniteur, setIdGeniteur]             = useState(''); // ✅ ajouté (optionnel texte)
  const [idGenitrice, setIdGenitrice]           = useState(''); // ✅ ajouté (optionnel texte)
  const [numeroPuce, setNumeroPuce]             = useState('');
  const [notes, setNotes]                       = useState('');
  const [saving, setSaving]                     = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      const a = await getAnimalById(Number(id));
      if (!a) return;
      setIdIdentification(a.id_identification ?? '');
      setNom(a.nom ?? '');
      setRace(a.race ?? '');
      setSexe(a.sexe ?? 'F');
      setEtat((a.etat as Etat) ?? 'vide');
      setDateNaissance(a.date_naissance ?? '');
      setPoids(a.poids != null ? String(a.poids) : '');
      setDateAcquisition(a.date_acquisition ?? '');
      setPrixAcquisition(a.prix_acquisition != null ? String(a.prix_acquisition) : '');
      setPedigree(a.pedigree != null ? String(a.pedigree) : '');
      setIdGeniteur(a.id_geniteur_code ?? '');
      setIdGenitrice(a.id_genitrice_code ?? '');
      setNotes(a.notes ?? '');
    })();
  }, [id, isEdit]);

  const resolveParentId = async (code: string, label: string): Promise<number | null> => {
    const trimmed = code.trim();
    if (!trimmed) return null;

    const parent = await getAnimalByIdentification(trimmed);
    if (!parent?.id) {
      throw new Error(`${label} « ${trimmed} » introuvable dans le troupeau.`);
    }
    if (isEdit && parent.id === Number(id)) {
      throw new Error(`Un animal ne peut pas être son propre ${label.toLowerCase()}.`);
    }
    return parent.id;
  };

  const handleSubmit = async () => {
    if (!idIdentification.trim())
      return Alert.alert('Erreur', "L'ID d'identification est obligatoire.");

    setSaving(true);

    let idGeniteurFk: number | null;
    let idGenitriceFk: number | null;
    try {
      idGeniteurFk = await resolveParentId(idGeniteur, 'Géniteur');
      idGenitriceFk = await resolveParentId(idGenitrice, 'Génitrice');
    } catch (e: any) {
      setSaving(false);
      return Alert.alert('Erreur', e?.message ?? 'Géniteur ou génitrice invalide.');
    }

    const data: Omit<Animal, 'id'> = {
      id_identification: idIdentification.trim(),
      nom:               nom.trim()            || undefined,
      race:              race.trim()           || undefined,
      sexe,
      etat,
      date_naissance:    dateNaissance         || undefined,
      poids:             poids            ? parseFloat(poids)            : undefined,
      date_acquisition:  dateAcquisition       || undefined,
      prix_acquisition:  prixAcquisition  ? parseFloat(prixAcquisition)  : undefined,
      pedigree:          pedigree         ? parseFloat(pedigree)          : undefined,
      id_geniteur:       idGeniteurFk,
      id_genitrice:      idGenitriceFk,
      notes:             notes.trim()          || undefined,
    };

    try {
      if (isEdit) {
        await updateAnimal(Number(id), data);
        Alert.alert('✅ Mis à jour', `${idIdentification} a été modifié.`);
      } else {
        await insertAnimal(data);
        Alert.alert('✅ Ajouté', `${idIdentification} a été enregistré.`);
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Une erreur est survenue.');
    } finally {
      setSaving(false);
    }
  };

  const ESPECES: Espece[] = ['vache', 'taureau', 'veau', 'genisse'];
  const ETATS: { key: Etat; label: string; color: string }[] = [
    { key: 'vide',      label: 'Vide',      color: Colors.primary   },
    { key: 'lactation', label: 'Lactation', color: Colors.success   },
    { key: 'gestation', label: 'Gestation', color: Colors.accent    },
    { key: 'tarie',     label: 'Tarie',     color: Colors.textMuted },
    { key: 'vendu',     label: 'Vendu(e)',  color: Colors.info      },
    { key: 'mort',      label: 'Décédé(e)', color: Colors.error     },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEdit ? "Modifier l'animal" : 'Nouvel animal'}
        </Text>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? '...' : isEdit ? 'Modifier' : 'Ajouter'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">

        {/* Espèce */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Espèce</Text>
          <View style={styles.chipsRow}>
            {ESPECES.map(e => (
              <TouchableOpacity
                key={e}
                style={[styles.chip, espece === e && styles.chipActive]}
                onPress={() => { setEspece(e); setSexe(e === 'taureau' ? 'M' : 'F'); }}
              >
                <Text style={styles.chipIcon}>{e === 'taureau' ? '🐂' : '🐄'}</Text>
                <Text style={[styles.chipText, espece === e && styles.chipTextActive]}>
                  {e.charAt(0).toUpperCase() + e.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Sexe */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Sexe</Text>
          <View style={styles.chipsRow}>
            {([{ k: 'M', l: '♂ Mâle' }, { k: 'F', l: '♀ Femelle' }] as const).map(s => (
              <TouchableOpacity
                key={s.k}
                style={[styles.chip, sexe === s.k && styles.chipActive]}
                onPress={() => setSexe(s.k)}
              >
                <Text style={[styles.chipText, sexe === s.k && styles.chipTextActive]}>{s.l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* État */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>État</Text>
          <View style={styles.chipsRow}>
            {ETATS.map(e => (
              <TouchableOpacity
                key={e.key}
                style={[styles.chip, etat === e.key && { backgroundColor: `${e.color}18`, borderColor: e.color }]}
                onPress={() => setEtat(e.key)}
              >
                <Text style={[styles.chipText, etat === e.key && { color: e.color, fontFamily: 'Inter-Bold' }]}>
                  {e.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Identité */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Identification</Text>
          <View style={styles.fieldsCard}>
            <Field label="ID identification *" value={idIdentification} onChange={setIdIdentification}
              placeholder="Ex: FR123456, VL-001..." autoCapitalize="characters" />
            <Field label="Nom / Surnom" value={nom} onChange={setNom}
              placeholder="Ex: Bella, Fatou..." />
            <Field label="Race" value={race} onChange={setRace}
              placeholder="Ex: Zébu, Brune des Alpes..." />
            <Field label="Numéro de puce" value={numeroPuce} onChange={setNumeroPuce}
              placeholder="Optionnel" />
          </View>
        </View>

        {/* Naissance & Morphologie */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Naissance & Morphologie</Text>
          <View style={styles.fieldsCard}>
            <Field label="Date de naissance" value={dateNaissance} onChange={setDateNaissance}
              placeholder="AAAA-MM-JJ" keyboardType="numbers-and-punctuation" />
            <Field label="Poids (kg)" value={poids} onChange={setPoids}
              placeholder="Ex: 450" keyboardType="decimal-pad" />
          </View>
        </View>

        {/* Acquisition */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Acquisition</Text>
          <View style={styles.fieldsCard}>
            <Field label="Date d'acquisition" value={dateAcquisition} onChange={setDateAcquisition}
              placeholder="AAAA-MM-JJ" keyboardType="numbers-and-punctuation" />
            <Field label="Prix d'acquisition (FCFA)" value={prixAcquisition} onChange={setPrixAcquisition}
              placeholder="0" keyboardType="decimal-pad" />
          </View>
        </View>

        {/* Généalogie */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Généalogie (optionnel)</Text>
          <View style={styles.fieldsCard}>
            <Field label="Pedigree (score)" value={pedigree} onChange={setPedigree}
              placeholder="Ex: 85" keyboardType="decimal-pad" />
            <Field label="ID Géniteur (père)" value={idGeniteur} onChange={setIdGeniteur}
              placeholder="Code identification du père" autoCapitalize="characters" />
            <Field label="ID Génitrice (mère)" value={idGenitrice} onChange={setIdGenitrice}
              placeholder="Code identification de la mère" autoCapitalize="characters" />
          </View>
        </View>

        {/* Notes */}
        <View style={styles.fieldGroup}>
          <Text style={styles.groupLabel}>Notes / Observations</Text>
          <TextInput
            style={[styles.input, { height: 100, textAlignVertical: 'top', paddingTop: Spacing.sm }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Informations complémentaires..."
            multiline
            placeholderTextColor={Colors.textFaint}
          />
        </View>

        {/* Bouton bas */}
        <TouchableOpacity
          style={[styles.submitBtn, Shadows.md, saving && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={saving}
        >
          <Ionicons name={isEdit ? 'save' : 'add-circle'} size={22} color="#fff" />
          <Text style={styles.submitBtnText}>
            {saving ? 'Enregistrement...' : isEdit ? 'Enregistrer les modifications' : "Ajouter l'animal"}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

function Field({
  label, value, onChange, placeholder,
  keyboardType = 'default', autoCapitalize = 'none',
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; keyboardType?: any; autoCapitalize?: any;
}) {
  return (
    <View style={fieldStyles.wrapper}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TextInput
        style={fieldStyles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textFaint}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrapper: { gap: 5, paddingVertical: Spacing.xs },
  label:   { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  input: {
    height: 46, backgroundColor: Colors.bg, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, fontSize: Fonts.sizes.base,
    color: Colors.text, fontFamily: 'Inter-Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
});

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  closeBtn:    { padding: Spacing.xs },
  headerTitle: { flex: 1, fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  saveBtn:     { backgroundColor: Colors.primary, paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.full },
  saveBtnText: { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.sm },
  body:        { padding: Spacing.md, gap: Spacing.md },
  fieldGroup:  { gap: Spacing.sm },
  groupLabel: {
    fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', color: Colors.text,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  chipsRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: Spacing.md, paddingVertical: 8,
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive:     { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  chipIcon:       { fontSize: 16 },
  chipText:       { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  chipTextActive: { color: Colors.primary },
  fieldsCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderWidth: 1, borderColor: Colors.border,
  },
  input: {
    height: 46, backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, fontSize: Fonts.sizes.base,
    color: Colors.text, fontFamily: 'Inter-Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
  submitBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, paddingVertical: 16, marginTop: Spacing.sm,
  },
  submitBtnText: { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.base },
});