import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  Alert, StyleSheet, Modal, TextInput, KeyboardAvoidingView, Platform,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getAnimalById, updateEtatAnimal, deleteAnimal, Animal,
} from '../../../data';
import {
  getTraitementsByAnimal, insertTraitement, deleteTraitement, Traitement,
} from '../../../data';
import { getProductionParAnimal, getLactationPeriodesByAnimal, LactationPeriode } from '../../../data';
import { getGestationsByAnimal, insertGestation, terminerGestation, signalerAvortement, Gestation } from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';
import { format, addMonths } from 'date-fns';

type LigneProduction = { date: string; periode: 'matin' | 'soir'; quantite_litres: number };
type Tab = 'infos' | 'production' | 'sante' | 'gestations';

const ETATS: { key: Animal['etat']; label: string; color: string }[] = [
  { key: 'vide',      label: 'Actif / Vide', color: Colors.primary   },
  { key: 'lactation', label: 'Lactation',    color: Colors.success   },
  { key: 'gestation', label: 'Gestation',    color: Colors.accent    },
  { key: 'tarie',     label: 'Tarie',        color: Colors.textMuted },
  { key: 'vendu',     label: 'Vendu(e)',     color: Colors.info      },
  { key: 'mort',      label: 'Décédé(e)',    color: Colors.error     },
];

const TYPES_TRAITEMENT = ['Vaccination', 'Déparasitage', 'Antibiotique', 'Soin', 'Consultation', 'Autre'];

export default function AnimalDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [animal, setAnimal]             = useState<Animal | null>(null);
  const [tab, setTab]                   = useState<Tab>('infos');
  const [traitements, setTraitements]   = useState<Traitement[]>([]);
  const [productions, setProductions]   = useState<LigneProduction[]>([]);
  const [gestations, setGestations]     = useState<Gestation[]>([]);
  const [showEtatMenu, setShowEtatMenu] = useState(false);

  // ── Modal traitement ──
  const [showModal, setShowModal]         = useState(false);
  const [tDateIntervention, setTDate]     = useState(format(new Date(), 'yyyy-MM-dd'));
  const [tType, setTType]                 = useState('');
  const [tVeterinaire, setTVeterinaire]   = useState('');
  const [tRapport, setTRapport]           = useState('');
  const [tRappel, setTRappel]             = useState('');
  const [tCout, setTCout]                 = useState('');
  const [tSaving, setTSaving]             = useState(false);
  const [lactPeriodes, setLactPeriodes] = useState<LactationPeriode[]>([]);

  // ── States gestations ──
  const [showGestModal, setShowGestModal]         = useState(false);
  const [showTerminerModal, setShowTerminerModal] = useState(false);
  const [selectedGestation, setSelectedGestation] = useState<Gestation | null>(null);
  const [gDateFouille, setGDateFouille]           = useState(format(new Date(), 'yyyy-MM-dd'));
  const [gMoisEstimatifs, setGMoisEstimatifs]     = useState('3');
  const [gNotes, setGNotes]                       = useState('');
  const [gDateMiseBas, setGDateMiseBas]           = useState(format(new Date(), 'yyyy-MM-dd'));
  const [gSaving, setGSaving]                     = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    const a = await getAnimalById(Number(id));
    if (!a) { router.back(); return; }
    setAnimal(a);
    setTraitements(await getTraitementsByAnimal(Number(id)));
    setProductions(await getProductionParAnimal(Number(id)) as LigneProduction[]);
    setGestations(await getGestationsByAnimal(Number(id)));
    setLactPeriodes(await getLactationPeriodesByAnimal(Number(id)));
  }, [id]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const resetModal = () => {
    setTDate(format(new Date(), 'yyyy-MM-dd'));
    setTType('');
    setTVeterinaire('');
    setTRapport('');
    setTRappel('');
    setTCout('');
  };

  const handleSaveTraitement = async () => {
    if (!tDateIntervention.trim())
      return Alert.alert('Erreur', 'La date est obligatoire.');
    setTSaving(true);
    try {
      await insertTraitement({
        animal_id:         Number(id),
        date_intervention: tDateIntervention.trim(),
        type_traitement:   tType.trim()        || undefined,
        veterinaire:       tVeterinaire.trim() || undefined,
        rapport:           tRapport.trim()     || undefined,
        prochain_rappel:   tRappel.trim()      || undefined,
        cout:              tCout ? parseFloat(tCout) : undefined,
      });
      setShowModal(false);
      resetModal();
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Une erreur est survenue.');
    } finally {
      setTSaving(false);
    }
  };

  const handleDeleteTraitement = (traitementId: number) => {
    Alert.alert('Supprimer', 'Supprimer ce traitement ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: () => { deleteTraitement(traitementId).then(loadData); },
      },
    ]);
  };

  const handleChangeEtat = (etat: Animal['etat']) => {
    if (!animal) return;
    Alert.alert(
      "Changer l'état",
      `Passer ${animal.id_identification} à "${ETATS.find(e => e.key === etat)?.label}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: () => { updateEtatAnimal(animal.id!, etat).then(() => { setShowEtatMenu(false); loadData(); }); } },
      ]
    );
  };

  const resetGestModal = () => {
    setGDateFouille(format(new Date(), 'yyyy-MM-dd'));
    setGMoisEstimatifs('3');
    setGNotes('');
  };

  const handleSaveGestation = async () => {
    const mois = parseInt(gMoisEstimatifs);
    if (!gDateFouille.trim()) return Alert.alert('Erreur', 'La date de fouille est obligatoire.');
    if (isNaN(mois) || mois < 1 || mois > 9)
      return Alert.alert('Erreur', 'Les mois estimatifs doivent être entre 1 et 9.');
    setGSaving(true);
    try {
      await insertGestation({
        animal_id:       Number(id),
        date_fouille:    gDateFouille.trim(),
        mois_estimatifs: mois,
        statut:          'en_cours',
        notes:           gNotes.trim() || undefined,
      });
      setShowGestModal(false);
      resetGestModal();
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Une erreur est survenue.');
    } finally {
      setGSaving(false);
    }
  };

  const handleTerminer = async () => {
    if (!selectedGestation) return;
    if (!gDateMiseBas.trim()) return Alert.alert('Erreur', 'La date de mise bas est obligatoire.');
    setGSaving(true);
    try {
      await terminerGestation(selectedGestation.id!, gDateMiseBas.trim(), Number(id));
      setShowTerminerModal(false);
      setSelectedGestation(null);
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Une erreur est survenue.');
    } finally {
      setGSaving(false);
    }
  };

  const handleAvortement = (g: Gestation) => {
    Alert.alert(
      '⚠️ Signaler un avortement',
      `Confirmer l'avortement de cette gestation ?\nL'état de l'animal repassera à "Vide".`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer', style: 'destructive',
          onPress: () => { signalerAvortement(g.id!, Number(id)).then(loadData); },
        },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert('Supprimer', `Supprimer définitivement ${animal?.id_identification} ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => { deleteAnimal(animal!.id!).then(() => router.back()); } },
    ]);
  };

  if (!animal) return null;

  const etatInfo = ETATS.find(e => e.key === (animal.etat ?? 'vide')) ?? ETATS[0];
  const TABS: { key: Tab; label: string; icon: string }[] = [
    { key: 'infos',      label: 'Infos',      icon: '📋' },
    { key: 'production', label: 'Production', icon: '🥛' },
    { key: 'sante',      label: 'Santé',      icon: '💉' },
    { key: 'gestations', label: 'Gestations', icon: '🤰' },
  ];

  return (
    <View style={styles.container}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{animal.id_identification}</Text>
          {animal.nom && <Text style={styles.headerSub}>{animal.nom}</Text>}
        </View>
        <TouchableOpacity
          style={styles.photosBtn}
          onPress={() => router.push(`/(tabs)/animaux/photos/${animal.id}`)}
        >
          <Ionicons name="camera-outline" size={17} color={Colors.primary} />
          <Text style={styles.photosBtnText}>Photos</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push(`/(tabs)/animaux/nouveau?id=${animal.id}`)}
        >
          <Ionicons name="pencil" size={18} color={Colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={18} color={Colors.error} />
        </TouchableOpacity>
      </View>

      {/* ── Fiche identité ── */}
      <View style={styles.identCard}>

        {/* ✅ Avatar avec vraie photo */}
        <TouchableOpacity
          style={[styles.avatarLarge, { backgroundColor: `${etatInfo.color}18` }]}
          onPress={() => router.push(`/(tabs)/animaux/photos/${animal.id}`)}
          activeOpacity={0.85}
        >
          {animal.photo_identite ? (
            <Image
              source={{ uri: animal.photo_identite }}
              style={styles.avatarLargeImg}
              resizeMode="cover"
            />
          ) : (
            <Text style={{ fontSize: 40 }}>{animal.sexe === 'M' ? '🐂' : '🐄'}</Text>
          )}
          <View style={styles.avatarCameraBadge}>
            <Ionicons name="camera" size={11} color="#fff" />
          </View>
        </TouchableOpacity>

        <View style={{ flex: 1, gap: 4 }}>
          <TouchableOpacity
            style={[styles.etatBadge, { backgroundColor: `${etatInfo.color}18` }]}
            onPress={() => setShowEtatMenu(!showEtatMenu)}
          >
            <Text style={[styles.etatText, { color: etatInfo.color }]}>{etatInfo.label}</Text>
            <Ionicons name="chevron-down" size={12} color={etatInfo.color} />
          </TouchableOpacity>
          <Text style={styles.identEspece}>{animal.race ?? '—'}</Text>
          {animal.date_naissance && (
            <Text style={styles.identAge}>🎂 {animal.date_naissance} · {calcAge(animal.date_naissance)}</Text>
          )}
        </View>
      </View>

      {/* ── Menu état ── */}
      {showEtatMenu && (
        <View style={[styles.etatMenu, Shadows.md]}>
          {ETATS.map(e => (
            <TouchableOpacity key={e.key}
              style={[styles.etatMenuItem, animal.etat === e.key && { backgroundColor: `${e.color}12` }]}
              onPress={() => handleChangeEtat(e.key)}>
              <View style={[styles.etatDot, { backgroundColor: e.color }]} />
              <Text style={[styles.etatMenuText, { color: e.color }]}>{e.label}</Text>
              {animal.etat === e.key && <Ionicons name="checkmark" size={14} color={e.color} />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ── Onglets ── */}
      <View style={styles.tabBar}>
        {TABS.map(t => (
          <TouchableOpacity key={t.key}
            style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            onPress={() => setTab(t.key)}>
            <Text style={styles.tabIcon}>{t.icon}</Text>
            <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>

        {/* ── INFOS ── */}
        {tab === 'infos' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Identification</Text>
            {[
              { label: 'ID identification', val: animal.id_identification },
              { label: 'Nom',               val: animal.nom   ?? '—' },
              { label: 'Race',              val: animal.race  ?? '—' },
              { label: 'Sexe',              val: animal.sexe === 'M' ? '♂ Mâle' : '♀ Femelle' },
              { label: 'État',              val: etatInfo.label },
            ].map(r => <InfoRow key={r.label} label={r.label} val={String(r.val)} />)}

            <Text style={[styles.sectionTitle, { marginTop: Spacing.md }]}>Naissance & Morphologie</Text>
            {[
              { label: 'Date de naissance', val: animal.date_naissance ?? '—' },
              { label: 'Poids',             val: animal.poids != null ? `${animal.poids} kg` : '—' },
              { label: 'Pedigree',          val: animal.pedigree != null && animal.pedigree > 0 ? String(animal.pedigree) : '—' },
            ].map(r => <InfoRow key={r.label} label={r.label} val={r.val} />)}

            <Text style={[styles.sectionTitle, { marginTop: Spacing.md }]}>Acquisition</Text>
            {[
              { label: "Date d'acquisition", val: animal.date_acquisition ?? '—' },
              { label: 'Prix acquisition',   val: animal.prix_acquisition != null ? `${animal.prix_acquisition} FCFA` : '—' },
            ].map(r => <InfoRow key={r.label} label={r.label} val={r.val} />)}

            <Text style={[styles.sectionTitle, { marginTop: Spacing.md }]}>Généalogie</Text>
            {[
              { label: 'Géniteur (père)',   val: animal.nom_geniteur  ? `${animal.nom_geniteur} (${animal.id_geniteur_code})` : (animal.id_geniteur_code ?? '—') },
              { label: 'Génitrice (mère)',  val: animal.nom_genitrice ? `${animal.nom_genitrice} (${animal.id_genitrice_code})` : (animal.id_genitrice_code ?? '—') },
            ].map(r => <InfoRow key={r.label} label={r.label} val={r.val} />)}

            {animal.notes && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: Spacing.md }]}>Notes</Text>
                <View style={styles.notesCard}>
                  <Text style={styles.notesText}>{animal.notes}</Text>
                </View>
              </>
            )}
          </View>
        )}

        {/* ── PRODUCTION ── */}
        {tab === 'production' && (
          <View style={styles.section}>
            {productions.length === 0 ? (
              <EmptyState icon="🥛" text="Aucune production enregistrée" />
            ) : (
              <>
                {/* ── Résumé global ── */}
                <View style={styles.prodStats}>
                  <View style={styles.prodStatItem}>
                    <Text style={[styles.prodStatVal, { color: Colors.primary }]}>
                      {productions.reduce((s, p) => s + p.quantite_litres, 0).toFixed(1)} L
                    </Text>
                    <Text style={styles.prodStatLabel}>Total cumulé</Text>
                  </View>
                  <View style={styles.prodStatItem}>
                    <Text style={[styles.prodStatVal, { color: Colors.success }]}>
                      {(productions.reduce((s, p) => s + p.quantite_litres, 0) / productions.length).toFixed(1)} L
                    </Text>
                    <Text style={styles.prodStatLabel}>Moyenne/séance</Text>
                  </View>
                  <View style={styles.prodStatItem}>
                    <Text style={[styles.prodStatVal, { color: Colors.accent }]}>
                      {lactPeriodes.length}
                    </Text>
                    <Text style={styles.prodStatLabel}>Lactation{lactPeriodes.length > 1 ? 's' : ''}</Text>
                  </View>
                </View>

                {/* ── Comparaison multi-périodes ── */}
                {lactPeriodes.length > 0 && (
                  <View style={styles.lactSection}>
                    <Text style={styles.lactSectionTitle}>
                      📊 Comparaison des lactations
                    </Text>

                    {/* Barre de comparaison visuelle */}
                    {lactPeriodes.length > 1 && (() => {
                      const maxTotal = Math.max(...lactPeriodes.map(p => p.totalLitres));
                      return (
                        <View style={[styles.lactCompareCard, Shadows.sm]}>
                          {lactPeriodes.map((p, idx) => {
                            const colors = [Colors.primary, Colors.success, Colors.accent, Colors.info];
                            const color  = colors[idx % colors.length];
                            const pct    = (p.totalLitres / maxTotal) * 100;
                            return (
                              <View key={p.numero} style={styles.lactCompareRow}>
                                <View style={[styles.lactNumBadge, { backgroundColor: `${color}18` }]}>
                                  <Text style={[styles.lactNumText, { color }]}>L{p.numero}</Text>
                                </View>
                                <View style={styles.lactBarWrap}>
                                  <View style={[styles.lactBar, { width: `${pct}%`, backgroundColor: color }]} />
                                </View>
                                <Text style={[styles.lactBarVal, { color }]}>
                                  {p.totalLitres.toFixed(0)} L
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      );
                    })()}

                    {/* Cartes détail par lactation */}
                    {lactPeriodes.map((p, idx) => {
                      const colors = [Colors.primary, Colors.success, Colors.accent, Colors.info];
                      const color  = colors[idx % colors.length];
                      return (
                        <LactationCard key={p.numero} periode={p} color={color} />
                      );
                    })}
                  </View>
                )}

                {/* ── Traites individuelles ── */}
                <Text style={[styles.sectionTitle, { marginTop: Spacing.md }]}>
                  Détail des séances
                </Text>
                {productions.map((p, i) => (
                  <View key={i} style={styles.prodRow}>
                    <Text style={styles.prodDate}>{p.date}</Text>
                    <View style={[styles.prodPeriodeBadge, {
                      backgroundColor: p.periode === 'matin' ? '#FFF8E1' : '#E8EAF6',
                    }]}>
                      <Text style={{ fontSize: 10, fontFamily: 'Inter-Medium',
                        color: p.periode === 'matin' ? '#F57F17' : '#3949AB' }}>
                        {p.periode === 'matin' ? '🌅' : '🌆'} {p.periode}
                      </Text>
                    </View>
                    <Text style={[styles.prodLitres, { color: Colors.primary }]}>
                      {p.quantite_litres.toFixed(1)} L
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {/* ── SANTÉ ── */}
        {tab === 'sante' && (
          <View style={styles.section}>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
              <Ionicons name="add-circle" size={20} color="#fff" />
              <Text style={styles.addBtnText}>Nouveau traitement</Text>
            </TouchableOpacity>

            {traitements.length === 0 ? (
              <EmptyState icon="💉" text="Aucun soin enregistré" />
            ) : (
              traitements.map(t => (
                <View key={t.id} style={[styles.traitCard, Shadows.sm]}>
                  <View style={styles.traitHeader}>
                    <Text style={styles.traitDate}>{t.date_intervention}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                      {t.type_traitement && (
                        <View style={[styles.typeBadge, { backgroundColor: Colors.primaryLight }]}>
                          <Text style={[styles.typeText, { color: Colors.primary }]}>{t.type_traitement}</Text>
                        </View>
                      )}
                      <TouchableOpacity onPress={() => handleDeleteTraitement(t.id!)}>
                        <Ionicons name="trash-outline" size={16} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {t.veterinaire && <Text style={styles.traitVet}>🩺 {t.veterinaire}</Text>}
                  {t.rapport && <Text style={styles.traitRapport} numberOfLines={3}>{t.rapport}</Text>}
                  {t.prochain_rappel && (
                    <View style={styles.rappelRow}>
                      <Ionicons name="calendar" size={12} color={Colors.accent} />
                      <Text style={styles.rappelText}>Rappel : {t.prochain_rappel}</Text>
                    </View>
                  )}
                  {t.cout != null && <Text style={styles.traitCout}>💰 {t.cout} FCFA</Text>}
                </View>
              ))
            )}
          </View>
        )}

        {/* ── GESTATIONS ── */}
        {tab === 'gestations' && (
          <View style={styles.section}>
            {animal.sexe === 'F' && (
              <TouchableOpacity style={styles.addBtn} onPress={() => setShowGestModal(true)}>
                <Ionicons name="add-circle" size={20} color="#fff" />
                <Text style={styles.addBtnText}>Nouvelle gestation</Text>
              </TouchableOpacity>
            )}

            {gestations.length === 0 ? (
              <EmptyState icon="🤰" text="Aucune gestation enregistrée" />
            ) : (
              gestations.map(g => {
                const enCours = g.statut === 'en_cours';
                const statutColor =
                  g.statut === 'en_cours'  ? Colors.accent  :
                  g.statut === 'terminee'  ? Colors.success :
                  Colors.error;
                const statutBg =
                  g.statut === 'en_cours'  ? Colors.accentLight  :
                  g.statut === 'terminee'  ? Colors.successLight :
                  Colors.errorLight;
                const statutLabel =
                  g.statut === 'en_cours'  ? '🤰 En cours'  :
                  g.statut === 'terminee'  ? '🐣 Terminée'  :
                  '❌ Avortement';

                return (
                  <View key={g.id} style={[styles.gestCard, Shadows.sm]}>
                    <View style={styles.gestHeader}>
                      <Text style={styles.gestDate}>📅 Fouille : {g.date_fouille}</Text>
                      <View style={[styles.gestStatut, { backgroundColor: statutBg }]}>
                        <Text style={{ fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: statutColor }}>
                          {statutLabel}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.gestDetails}>
                      <View style={styles.gestDetailItem}>
                        <Text style={styles.gestDetailLabel}>Avancement</Text>
                        <Text style={[styles.gestDetailVal, { color: Colors.accent }]}>
                          {g.mois_estimatifs} mois
                        </Text>
                      </View>
                      {g.date_mise_bas_estimee && (
                        <View style={styles.gestDetailItem}>
                          <Text style={styles.gestDetailLabel}>Mise bas estimée</Text>
                          <Text style={styles.gestDetailVal}>{g.date_mise_bas_estimee}</Text>
                        </View>
                      )}
                      {g.date_mise_bas_reelle && (
                        <View style={styles.gestDetailItem}>
                          <Text style={styles.gestDetailLabel}>Mise bas réelle</Text>
                          <Text style={[styles.gestDetailVal, { color: Colors.success }]}>
                            {g.date_mise_bas_reelle}
                          </Text>
                        </View>
                      )}
                    </View>

                    {g.notes && <Text style={styles.gestNotes}>📝 {g.notes}</Text>}

                    {enCours && (
                      <View style={styles.gestActions}>
                        <TouchableOpacity
                          style={[styles.gestActionBtn, { backgroundColor: Colors.successLight }]}
                          onPress={() => {
                            setSelectedGestation(g);
                            setGDateMiseBas(format(new Date(), 'yyyy-MM-dd'));
                            setShowTerminerModal(true);
                          }}
                        >
                          <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                          <Text style={[styles.gestActionText, { color: Colors.success }]}>Mise bas</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.gestActionBtn, { backgroundColor: Colors.errorLight }]}
                          onPress={() => handleAvortement(g)}
                        >
                          <Ionicons name="close-circle" size={16} color={Colors.error} />
                          <Text style={[styles.gestActionText, { color: Colors.error }]}>Avortement</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Modal Nouveau Traitement ── */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => { setShowModal(false); resetModal(); }}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Nouveau traitement</Text>
              <TouchableOpacity
                style={[styles.saveBtn, tSaving && { opacity: 0.5 }]}
                onPress={handleSaveTraitement}
                disabled={tSaving}
              >
                <Text style={styles.saveBtnText}>{tSaving ? '...' : 'Enregistrer'}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.modalLabel}>Type de traitement</Text>
              <View style={styles.chipsRow}>
                {TYPES_TRAITEMENT.map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.chip, tType === type && styles.chipActive]}
                    onPress={() => setTType(tType === type ? '' : type)}
                  >
                    <Text style={[styles.chipText, tType === type && styles.chipTextActive]}>{type}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ModalField label="Date d'intervention *" value={tDateIntervention} onChange={setTDate}
                placeholder="AAAA-MM-JJ" keyboardType="numbers-and-punctuation" />
              <ModalField label="Vétérinaire" value={tVeterinaire} onChange={setTVeterinaire}
                placeholder="Nom du vétérinaire" />
              <ModalField label="Date prochain rappel" value={tRappel} onChange={setTRappel}
                placeholder="AAAA-MM-JJ" keyboardType="numbers-and-punctuation" />
              <ModalField label="Coût (FCFA)" value={tCout} onChange={setTCout}
                placeholder="0" keyboardType="decimal-pad" />

              <Text style={styles.modalLabel}>Rapport / Observations</Text>
              <TextInput
                style={styles.modalTextArea}
                value={tRapport}
                onChangeText={setTRapport}
                placeholder="Diagnostic, médicaments administrés, doses..."
                placeholderTextColor={Colors.textFaint}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal Nouvelle Gestation ── */}
      <Modal visible={showGestModal} animationType="slide" transparent onRequestClose={() => setShowGestModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => { setShowGestModal(false); resetGestModal(); }}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Nouvelle gestation</Text>
              <TouchableOpacity
                style={[styles.saveBtn, gSaving && { opacity: 0.5 }]}
                onPress={handleSaveGestation}
                disabled={gSaving}
              >
                <Text style={styles.saveBtnText}>{gSaving ? '...' : 'Enregistrer'}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={16} color={Colors.info} />
                <Text style={styles.infoBoxText}>
                  La date de mise bas estimée est calculée automatiquement :
                  date fouille + (9 − mois estimatifs) mois restants.
                </Text>
              </View>

              <ModalField
                label="Date de fouille *"
                value={gDateFouille}
                onChange={setGDateFouille}
                placeholder="AAAA-MM-JJ"
                keyboardType="numbers-and-punctuation"
              />

              <Text style={styles.modalLabel}>
                Mois de gestation estimatifs * — {gMoisEstimatifs} mois
              </Text>
              <View style={styles.moisChipsRow}>
                {['1','2','3','4','5','6','7','8','9'].map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.moisChip, gMoisEstimatifs === m && styles.moisChipActive]}
                    onPress={() => setGMoisEstimatifs(m)}
                  >
                    <Text style={[styles.moisChipText, gMoisEstimatifs === m && styles.moisChipTextActive]}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {gDateFouille && gMoisEstimatifs && (() => {
                try {
                  const moisRestants = 9 - Math.min(parseInt(gMoisEstimatifs), 9);
                  const dateMiseBas = format(addMonths(new Date(gDateFouille), moisRestants), 'yyyy-MM-dd');
                  return (
                    <View style={[styles.infoBox, { backgroundColor: Colors.accentLight }]}>
                      <Ionicons name="calendar" size={16} color={Colors.accent} />
                      <Text style={[styles.infoBoxText, { color: Colors.accent }]}>
                        Mise bas estimée : <Text style={{ fontFamily: 'Inter-Bold' }}>{dateMiseBas}</Text>
                        {' '}({moisRestants} mois restants)
                      </Text>
                    </View>
                  );
                } catch { return null; }
              })()}

              <Text style={styles.modalLabel}>Notes (optionnel)</Text>
              <TextInput
                style={styles.modalTextArea}
                value={gNotes}
                onChangeText={setGNotes}
                placeholder="Observations, numéro de taureau reproducteur..."
                placeholderTextColor={Colors.textFaint}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal Terminer (mise bas réelle) ── */}
      <Modal visible={showTerminerModal} animationType="slide" transparent onRequestClose={() => setShowTerminerModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalSheet, { maxHeight: '50%' }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowTerminerModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>🐣 Enregistrer la mise bas</Text>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: Colors.success }, gSaving && { opacity: 0.5 }]}
                onPress={handleTerminer}
                disabled={gSaving}
              >
                <Text style={styles.saveBtnText}>{gSaving ? '...' : 'Confirmer'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={[styles.infoBox, { backgroundColor: Colors.successLight }]}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                <Text style={[styles.infoBoxText, { color: Colors.success }]}>
                  L'état de l'animal passera automatiquement en <Text style={{ fontFamily: 'Inter-Bold' }}>Lactation</Text>.
                </Text>
              </View>
              <ModalField
                label="Date de mise bas réelle *"
                value={gDateMiseBas}
                onChange={setGDateMiseBas}
                placeholder="AAAA-MM-JJ"
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

// ── Sous-composants ──────────────────────────────────────
function LactationCard({ periode, color }: { periode: LactationPeriode; color: string }) {
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.lactCard, Shadows.sm]}>
      <TouchableOpacity style={styles.lactCardHeader} onPress={() => setOpen(v => !v)}>
        <View style={[styles.lactNumBadge, { backgroundColor: `${color}18` }]}>
          <Text style={[styles.lactNumText, { color }]}>Lactation {periode.numero}</Text>
        </View>
        <Text style={styles.lactCardDate}>
          {periode.dateDebut} → {periode.dateFin}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.textMuted} />
      </TouchableOpacity>

      <View style={styles.lactCardStats}>
        <View style={styles.lactCardStat}>
          <Text style={[styles.lactCardStatVal, { color }]}>{periode.totalLitres.toFixed(1)} L</Text>
          <Text style={styles.lactCardStatLabel}>Total</Text>
        </View>
        <View style={styles.lactCardStat}>
          <Text style={[styles.lactCardStatVal, { color: Colors.textMuted }]}>{periode.nbJours}j</Text>
          <Text style={styles.lactCardStatLabel}>Durée</Text>
        </View>
        <View style={styles.lactCardStat}>
          <Text style={[styles.lactCardStatVal, { color: Colors.success }]}>
            {periode.moyenneParJour.toFixed(1)} L
          </Text>
          <Text style={styles.lactCardStatLabel}>Moy/jour</Text>
        </View>
      </View>

      {open && (
        <View style={styles.lactCardJours}>
          {periode.jours.map((j, i) => (
            <View key={i} style={styles.lactJourRow}>
              <Text style={styles.lactJourDate}>{j.date}</Text>
              <Text style={[styles.lactJourVal, { color }]}>{j.quantite_litres.toFixed(1)} L</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function InfoRow({ label, val }: { label: string; val: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoVal}>{val}</Text>
    </View>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 40 }}>{icon}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function ModalField({ label, value, onChange, placeholder, keyboardType = 'default' }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; keyboardType?: any;
}) {
  return (
    <View style={{ gap: 5, marginBottom: Spacing.sm }}>
      <Text style={styles.modalLabel}>{label}</Text>
      <TextInput
        style={styles.modalInput}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textFaint}
        keyboardType={keyboardType}
      />
    </View>
  );
}

function calcAge(dateNaissance: string): string {
  const diff = Date.now() - new Date(dateNaissance).getTime();
  const mois = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
  if (mois < 1)  return '< 1 mois';
  if (mois < 12) return `${mois} mois`;
  const ans = Math.floor(mois / 12);
  return `${ans} an${ans > 1 ? 's' : ''}`;
}

// ── Styles ───────────────────────────────────────────────

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn:      { padding: Spacing.xs },
  headerTitle:  { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  headerSub:    { fontSize: Fonts.sizes.xs, color: Colors.primary, fontFamily: 'Inter-Medium' },
  photosBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 7,
    backgroundColor: Colors.primaryLight, borderRadius: Radius.full,
    marginLeft: 'auto',
  },
  photosBtnText: { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.primary },
  editBtn:      { padding: Spacing.xs, backgroundColor: Colors.primaryLight, borderRadius: Radius.sm },
  deleteBtn:    { padding: Spacing.xs, backgroundColor: Colors.errorLight, borderRadius: Radius.sm },
  identCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  avatarLarge: {
    width: 72, height: 72, borderRadius: Radius.full,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative', overflow: 'hidden',
  },
  avatarLargeImg: {
    width: 72, height: 72, borderRadius: Radius.full,
  },
  avatarCameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.surface,
  },
  etatBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full,
  },
  etatText:    { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold' },
  identEspece: { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  identAge:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  etatMenu: {
    position: 'absolute', top: 170, left: Spacing.md, right: Spacing.md, zIndex: 99,
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    overflow: 'hidden', borderWidth: 1, borderColor: Colors.border,
  },
  etatMenuItem: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  etatDot:      { width: 10, height: 10, borderRadius: 5 },
  etatMenuText: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold' },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tabBtn:         { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 2 },
  tabBtnActive:   { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabIcon:        { fontSize: 16 },
  tabLabel:       { fontSize: 10, fontFamily: 'Inter-Medium', color: Colors.textMuted },
  tabLabelActive: { color: Colors.primary, fontFamily: 'Inter-SemiBold' },
  body:           { paddingBottom: 40 },
  section:        { padding: Spacing.md, gap: Spacing.sm },
  sectionTitle: {
    fontSize: Fonts.sizes.xs, fontFamily: 'Nunito-Bold', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2,
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  infoLabel:    { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Regular', flex: 1 },
  infoVal:      { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text, flex: 1, textAlign: 'right' },
  notesCard:    { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  notesText:    { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-Regular', color: Colors.text, lineHeight: 20 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: 12, marginBottom: Spacing.sm,
  },
  addBtnText:   { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.sm },
  traitCard:    { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  traitHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  traitDate:    { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  typeBadge:    { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  typeText:     { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold' },
  traitVet:     { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  traitRapport: { fontSize: Fonts.sizes.xs, color: Colors.text, fontFamily: 'Inter-Regular', lineHeight: 18 },
  rappelRow:    { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rappelText:   { fontSize: Fonts.sizes.xs, color: Colors.accent, fontFamily: 'Inter-SemiBold' },
  traitCout:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  prodStats:    { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  prodStatItem: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, alignItems: 'center', padding: Spacing.sm, gap: 2, ...Shadows.sm },
  prodStatVal:  { fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-ExtraBold' },
  prodStatLabel:{ fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  prodRow:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.surface, padding: Spacing.sm, borderRadius: Radius.md, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  prodDate:     { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-Medium', color: Colors.text, flex: 1 },
  prodPeriodeBadge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: Radius.full },
  prodLitres:   { fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', minWidth: 50, textAlign: 'right' },
  gestCard:     { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  gestHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gestDate:     { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  gestStatut:   { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  gestNotes:    { fontSize: Fonts.sizes.xs, color: Colors.text, fontFamily: 'Inter-Regular', lineHeight: 18 },
  gestDetails: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm,
    backgroundColor: Colors.bg, borderRadius: Radius.md, padding: Spacing.sm,
  },
  gestDetailItem:  { flex: 1, minWidth: 120, gap: 2 },
  gestDetailLabel: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  gestDetailVal:   { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  gestActions: {
    flexDirection: 'row', gap: Spacing.sm, paddingTop: Spacing.sm,
    borderTopWidth: 1, borderTopColor: Colors.divider,
  },
  gestActionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: Radius.md,
  },
  gestActionText:  { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold' },
  empty:           { alignItems: 'center', paddingVertical: Spacing.xl, gap: Spacing.sm },
  emptyText:       { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  chipsRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
  chip:            { paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipActive:      { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  chipText:        { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  chipTextActive:  { color: Colors.primary },
  modalOverlay:    { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: {
    backgroundColor: Colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    maxHeight: '90%', paddingBottom: Platform.OS === 'ios' ? 34 : 0,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle:   { flex: 1, fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  saveBtn:      { backgroundColor: Colors.primary, paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.full },
  saveBtnText:  { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.sm },
  modalBody:    { padding: Spacing.md },
  modalLabel:   { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted, marginBottom: 5 },
  modalInput: {
    height: 46, backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, fontSize: Fonts.sizes.base,
    color: Colors.text, fontFamily: 'Inter-Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
  modalTextArea: {
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm,
    fontSize: Fonts.sizes.base, color: Colors.text, fontFamily: 'Inter-Regular',
    borderWidth: 1, borderColor: Colors.border, minHeight: 100,
  },
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm,
    backgroundColor: Colors.primaryLight, borderRadius: Radius.md,
    padding: Spacing.sm, marginBottom: Spacing.sm,
  },
  infoBoxText: {
    flex: 1, fontSize: Fonts.sizes.xs, fontFamily: 'Inter-Regular',
    color: Colors.info, lineHeight: 16,
  },
  moisChipsRow:      { flexDirection: 'row', gap: 8, marginBottom: Spacing.sm, flexWrap: 'wrap' },
  moisChip: {
    width: 40, height: 40, borderRadius: Radius.full, borderWidth: 1,
    borderColor: Colors.border, backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  moisChipActive:     { backgroundColor: Colors.accentLight, borderColor: Colors.accent },
  moisChipText:       { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  moisChipTextActive: { color: Colors.accent },
  // Lactation comparison
  lactSection:         { gap: Spacing.sm, marginTop: Spacing.sm },
  lactSectionTitle:    { fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', color: Colors.text, marginBottom: 4 },
  lactCompareCard:     { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  lactCompareRow:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  lactNumBadge:        { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full, minWidth: 36, alignItems: 'center' },
  lactNumText:         { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-Bold' },
  lactBarWrap:         { flex: 1, height: 10, backgroundColor: Colors.border, borderRadius: Radius.full, overflow: 'hidden' },
  lactBar:             { height: 10, borderRadius: Radius.full },
  lactBarVal:          { fontSize: Fonts.sizes.xs, fontFamily: 'Nunito-Bold', minWidth: 50, textAlign: 'right' },
  lactCard:            { backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden' },
  lactCardHeader:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  lactCardDate:        { flex: 1, fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  lactCardStats:       { flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.divider },
  lactCardStat:        { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRightWidth: 1, borderRightColor: Colors.divider },
  lactCardStatVal:     { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold' },
  lactCardStatLabel:   { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  lactCardJours:       { borderTopWidth: 1, borderTopColor: Colors.divider, padding: Spacing.sm, gap: 4 },
  lactJourRow:         { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  lactJourDate:        { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  lactJourVal:         { fontSize: Fonts.sizes.xs, fontFamily: 'Nunito-Bold' },

});