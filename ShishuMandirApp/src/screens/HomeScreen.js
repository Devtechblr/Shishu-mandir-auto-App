// Home: My Earnings (month filter + all time) and Daily Entry (km, earnings, meter photo)
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { addEntry, listEntries, loadProfile } from '../backend';
import { useApp } from '../AppContext';
import { Icon } from '../art';
import { C } from '../theme';
import { Btn, Card, Field, LinkText, Msg, Stepper } from '../ui';
import { localDate, money, num, prettyDate, prettyMonth, shiftDate, shiftMonth, thisMonth } from '../utils';
import EntryList from './EntryList';

const PHOTO_OPTIONS = { mediaType: 'photo', maxWidth: 1280, maxHeight: 1280, quality: 0.75, saveToPhotos: false };

export default function HomeScreen({ goHistory, dataVersion, onSubmitted }) {
  const { me, setMe, toast, confirm } = useApp();
  const today = localDate();

  // ---- month data (cached per month) ----
  const cache = useRef({});
  const [month, setMonth] = useState(thisMonth());
  const [monthEntries, setMonthEntries] = useState([]);
  const [todayEntries, setTodayEntries] = useState([]); // entries of the month of the chosen date
  const [refreshing, setRefreshing] = useState(false);

  const getMonth = useCallback(async (m) => {
    if (!cache.current[m]) cache.current[m] = (await listEntries(m)).entries;
    return cache.current[m];
  }, []);

  // ---- entry form ----
  const [date, setDate] = useState(today);
  const [km, setKm] = useState('');
  const [earnings, setEarnings] = useState('');
  const [photo, setPhoto] = useState(null); // { uri, data }
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null); // photo upload 0..1

  const load = useCallback(async () => {
    try {
      const [m, d] = await Promise.all([getMonth(month), getMonth(date.slice(0, 7))]);
      setMonthEntries(m);
      setTodayEntries(d);
    } catch (e) {
      toast(e.message);
    }
  }, [getMonth, month, date, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    cache.current = {};
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataVersion]);

  const refresh = async () => {
    setRefreshing(true);
    cache.current = {};
    try {
      setMe(await loadProfile());
    } catch {}
    await load();
    setRefreshing(false);
  };

  const sum = monthEntries.reduce((t, e) => ({ km: t.km + e.km, earnings: t.earnings + e.earnings }), { km: 0, earnings: 0 });
  const todayDone = (date.slice(0, 7) === today.slice(0, 7) ? todayEntries : []).find((e) => e.date === today);
  const alreadyForDate = todayEntries.find((e) => e.date === date);

  const pickPhoto = async (fromGallery) => {
    setMsg({ text: '' });
    try {
      const r = await (fromGallery ? launchImageLibrary : launchCamera)(PHOTO_OPTIONS);
      if (r.didCancel) return;
      if (r.errorCode) {
        if (r.errorCode === 'camera_unavailable') return setMsg({ text: 'Camera not available. Choose a photo from the gallery.' });
        if (r.errorCode === 'permission') return setMsg({ text: 'Please allow camera access in your phone settings.' });
        return setMsg({ text: r.errorMessage || 'Could not take the photo. Please try again.' });
      }
      const a = r.assets?.[0];
      if (!a?.uri) return setMsg({ text: 'Could not read this photo. Please try again.' });
      setPhoto({ uri: a.uri });
    } catch (e) {
      setMsg({ text: 'Could not open the camera. Please try again.' });
    }
  };

  const submit = async () => {
    const k = Number(km);
    const amt = Number(earnings);
    if (km === '' || isNaN(k) || k < 0) return setMsg({ text: 'Enter the kilometers you ran' });
    if (k > 1000) return setMsg({ text: 'Kilometers look too high. Please check.' });
    if (earnings === '' || isNaN(amt) || amt < 0) return setMsg({ text: 'Enter how much you earned' });
    if (!photo) return setMsg({ text: 'Please take a photo of the km meter' });
    const ok = await confirm({
      title: 'Submit this entry?',
      text: `${prettyDate(date)}\n${num(k)} km  ·  ${money(amt)}\n\nYou cannot change it later.`,
      yes: 'Submit',
    });
    if (!ok) return;
    setBusy(true);
    try {
      setProgress(0);
      await addEntry({ date, km: k, earnings: amt, photoUri: photo.uri, onProgress: setProgress });
      toast('Entry submitted ✓');
      setKm('');
      setEarnings('');
      setPhoto(null);
      setMsg({ text: '' });
      setDate(today);
      setMe(await loadProfile());
      onSubmitted();
    } catch (e) {
      setMsg({ text: e.message });
    }
    setBusy(false);
    setProgress(null);
  };

  return (
    <ScrollView
      contentContainerStyle={st.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[C.green]} tintColor={C.green} />}>
      {/* ---------- My Earnings ---------- */}
      <Card style={{ padding: 14 }}>
        <View style={st.head}>
          <Text style={st.headTitle}>My Earnings</Text>
          <Stepper label={prettyMonth(month)} onPrev={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} nextDisabled={month >= thisMonth()} />
        </View>
        <View style={st.stats}>
          <Stat value={money(sum.earnings)} label="Earned" />
          <Stat value={num(sum.km)} label="Kilometers" divider />
          <Stat value={String(monthEntries.length)} label="Days worked" divider />
        </View>
        <View style={st.overall}>
          <View style={{ flexShrink: 1 }}>
            <Text style={st.overallLabel}>Overall earned (all time)</Text>
            <Text style={st.overallNum} adjustsFontSizeToFit numberOfLines={1}>
              {money(me.totals.earnings)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={st.side}>
              <Text style={st.sideB}>{num(me.totals.km)}</Text> km
            </Text>
            <Text style={st.side}>
              <Text style={st.sideB}>{me.totals.days}</Text> days
            </Text>
          </View>
        </View>
      </Card>

      {/* ---------- Daily Entry ---------- */}
      <Card style={{ marginTop: 16, gap: 12 }}>
        <View style={st.head}>
          <Text style={st.headTitle}>Daily Entry</Text>
          <View style={st.pill}>
            <Text style={st.pillText}>{date === today ? 'Today' : prettyDate(date)}</Text>
          </View>
        </View>

        {todayDone && (
          <View style={st.done}>
            <View style={st.doneIcon}>
              <Icon name="check" color={C.white} size={18} strokeWidth={3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.doneTitle}>Today's entry submitted</Text>
              <Text style={st.doneSub}>
                {num(todayDone.km)} km · {money(todayDone.earnings)}
              </Text>
            </View>
          </View>
        )}

        <View style={{ gap: 6 }}>
          <Text style={st.label}>Date</Text>
          <Stepper label={prettyDate(date)} onPrev={() => setDate(shiftDate(date, -1))} onNext={() => setDate(shiftDate(date, 1))} nextDisabled={date >= today} style={{ justifyContent: 'space-between', paddingVertical: 4 }} />
        </View>

        <View style={st.two}>
          <Field style={{ flex: 1 }} label="Kilometers run" value={km} onChangeText={(v) => setKm(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" suffix="km" maxLength={6} />
          <Field style={{ flex: 1 }} label="Earned today" prefix="₹" value={earnings} onChangeText={(v) => setEarnings(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" maxLength={8} />
        </View>

        <View style={{ gap: 6 }}>
          <Text style={st.label}>Photo of km meter</Text>
          <Pressable style={st.photoBox} onPress={() => pickPhoto(false)}>
            {photo ? (
              <Image source={{ uri: photo.uri }} style={st.photo} />
            ) : (
              <View style={st.photoEmpty}>
                <Icon name="camera" size={34} strokeWidth={1.8} />
                <Text style={st.photoText}>Tap to take photo</Text>
              </View>
            )}
          </Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {photo ? <LinkText title="Retake photo" onPress={() => pickPhoto(false)} style={{ fontSize: 13 }} /> : <View />}
            <LinkText title="Choose from gallery" onPress={() => pickPhoto(true)} style={{ fontSize: 13 }} />
          </View>
        </View>

        <Msg {...msg} />
        {busy && progress !== null && <Text style={st.uploading}>Uploading photo… {Math.round(progress * 100)}%</Text>}
        <Btn title={alreadyForDate ? 'Already submitted for this date' : 'Submit Entry'} onPress={submit} loading={busy} disabled={!!alreadyForDate} />
      </Card>

      {/* ---------- Recent ---------- */}
      <View style={st.sectionHead}>
        <Text style={st.sectionTitle}>Recent entries</Text>
        <LinkText title="See all" onPress={goHistory} />
      </View>
      <EntryList entries={monthEntries.slice(0, 5)} emptyText={`No entries in ${prettyMonth(month)} yet`} />
    </ScrollView>
  );
}

function Stat({ value, label, divider }) {
  return (
    <View style={[st.stat, divider && st.statDivider]}>
      <Text style={st.statNum} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </Text>
      <Text style={st.statLabel}>{label}</Text>
    </View>
  );
}

export const st = StyleSheet.create({
  page: { paddingHorizontal: 14, paddingBottom: 24 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  headTitle: { fontSize: 17, fontWeight: '700', color: C.greenDeep },
  stats: { flexDirection: 'row', backgroundColor: C.greenDeep, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 4 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.2)' },
  statNum: { color: C.white, fontSize: 17, fontWeight: '800' },
  statLabel: { color: C.white, opacity: 0.85, fontSize: 11, marginTop: 2 },
  overall: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingHorizontal: 4, gap: 10 },
  overallLabel: { fontSize: 12, color: C.muted, fontWeight: '600' },
  overallNum: { fontSize: 24, fontWeight: '800', color: C.greenDark },
  side: { fontSize: 13, color: C.muted },
  sideB: { color: C.greenDeep, fontWeight: '700' },
  pill: { backgroundColor: C.greenLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  pillText: { color: C.greenDark, fontSize: 12, fontWeight: '700' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.greenLight, borderRadius: 14, padding: 12 },
  doneIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontWeight: '700', fontSize: 14, color: C.greenDeep },
  doneSub: { fontSize: 13, color: C.muted },
  label: { fontSize: 13, fontWeight: '600', color: C.greenDeep },
  two: { flexDirection: 'row', gap: 10 },
  photoBox: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#b9dfc9', borderRadius: 14, backgroundColor: C.greenLight, minHeight: 130, overflow: 'hidden' },
  photo: { width: '100%', height: 220 },
  photoEmpty: { flex: 1, minHeight: 126, alignItems: 'center', justifyContent: 'center', gap: 6 },
  photoText: { fontSize: 13, fontWeight: '600', color: C.greenDark },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 12 },
  uploading: { textAlign: 'center', color: C.greenDark, fontSize: 13, fontWeight: '600' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.greenDeep },
});

