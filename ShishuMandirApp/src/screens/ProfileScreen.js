// Profile: details, totals, edit, password, privacy, help, about, logout
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { changePassword, updateName } from '../backend';
import { useApp } from '../AppContext';
import { Icon } from '../art';
import { C, shadow } from '../theme';
import { Btn, Card, Credit, Field, Msg, Sheet } from '../ui';
import { memberSince, money, num } from '../utils';

export default function ProfileScreen() {
  const { me, confirm, logout } = useApp();
  const [open, setOpen] = useState(null); // 'edit' | 'password' | 'privacy' | 'help' | 'about'

  const doLogout = async () => {
    if (await confirm({ title: 'Logout?', text: 'Do you want to logout from Shishu Mandir?', yes: 'Logout', danger: true })) logout();
  };

  const items = [
    { key: 'edit', icon: 'edit', label: 'Edit profile' },
    { key: 'password', icon: 'lock', label: 'Change password' },
    { key: 'privacy', icon: 'shield', label: 'Privacy policy' },
    { key: 'help', icon: 'help', label: 'Help & support' },
    { key: 'about', icon: 'info', label: 'About the app' },
  ];

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 10 }}>
      <Card style={{ alignItems: 'center' }}>
        <View style={st.bigAvatar}>
          <Text style={st.bigAvatarText}>{me.name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={st.name}>{me.name}</Text>
        <Text style={st.muted}>+91 {me.phone}</Text>
        <View style={st.autoNo}>
          <Text style={st.autoNoText}>🛺 {me.autoNumber || 'Auto number not added'}</Text>
        </View>
        <View style={st.stats}>
          <View style={st.stat}>
            <Text style={st.statNum} adjustsFontSizeToFit numberOfLines={1}>
              {money(me.totals.earnings)}
            </Text>
            <Text style={st.statLabel}>Total earned</Text>
          </View>
          <View style={[st.stat, st.statDiv]}>
            <Text style={st.statNum}>{num(me.totals.km)}</Text>
            <Text style={st.statLabel}>Total km</Text>
          </View>
          <View style={[st.stat, st.statDiv]}>
            <Text style={st.statNum}>{me.totals.days}</Text>
            <Text style={st.statLabel}>Days</Text>
          </View>
        </View>
        <Text style={[st.muted, { fontSize: 12 }]}>Member since {memberSince(me.createdAt)}</Text>
      </Card>

      <Card style={{ marginTop: 14, padding: 6 }}>
        {items.map((it, i) => (
          <Pressable key={it.key} onPress={() => setOpen(it.key)} style={({ pressed }) => [st.item, i > 0 && st.itemLine, pressed && { backgroundColor: C.bg }]}>
            <Icon name={it.icon} size={20} />
            <Text style={st.itemText}>{it.label}</Text>
            <Icon name="right" size={18} color={C.muted} />
          </Pressable>
        ))}
        <Pressable onPress={doLogout} style={({ pressed }) => [st.item, st.itemLine, pressed && { backgroundColor: C.bg }]}>
          <Icon name="logout" size={20} color={C.danger} />
          <Text style={[st.itemText, { color: C.danger, fontWeight: '600' }]}>Logout</Text>
        </Pressable>
      </Card>

      <Credit />

      <EditSheet visible={open === 'edit'} onClose={() => setOpen(null)} />
      <PasswordSheet visible={open === 'password'} onClose={() => setOpen(null)} />
      <TextSheet visible={open === 'privacy'} onClose={() => setOpen(null)} title="Privacy Policy" button="I understand" content={PRIVACY} />
      <TextSheet visible={open === 'help'} onClose={() => setOpen(null)} title="Help & support" content={HELP} />
      <AboutSheet visible={open === 'about'} onClose={() => setOpen(null)} />
    </ScrollView>
  );
}

function EditSheet({ visible, onClose }) {
  const { me, setMe, toast } = useApp();
  const [name, setName] = useState(me.name);
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  React.useEffect(() => {
    if (visible) {
      setName(me.name);
      setMsg({ text: '' });
    }
  }, [visible, me.name]);

  const save = async () => {
    if (name.trim().length < 2) return setMsg({ text: 'Enter your full name' });
    setBusy(true);
    try {
      setMe(await updateName(name));
      onClose();
      toast('Profile updated ✓');
    } catch (e) {
      setMsg({ text: e.message });
    }
    setBusy(false);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Edit profile">
      <Field label="Full Name" value={name} onChangeText={setName} maxLength={60} />
      <Field label="Auto Number" hint="(contact office to change)" value={me.autoNumber || '—'} locked />
      <Msg {...msg} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn title="Cancel" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
        <Btn title="Save" onPress={save} loading={busy} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}

function PasswordSheet({ visible, onClose }) {
  const { toast } = useApp();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  React.useEffect(() => {
    if (visible) {
      setCurrent('');
      setNext('');
      setAgain('');
      setMsg({ text: '' });
    }
  }, [visible]);

  const save = async () => {
    if (next.length < 6) return setMsg({ text: 'New password must be at least 6 characters' });
    if (next !== again) return setMsg({ text: 'New passwords do not match' });
    setBusy(true);
    try {
      await changePassword(current, next);
      onClose();
      toast('Password changed ✓');
    } catch (e) {
      setMsg({ text: e.message });
    }
    setBusy(false);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Change password">
      <Field label="Current password" password value={current} onChangeText={setCurrent} />
      <Field label="New password" password value={next} onChangeText={setNext} placeholder="Min 6 characters" />
      <Field label="Confirm new password" password value={again} onChangeText={setAgain} />
      <Msg {...msg} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn title="Cancel" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
        <Btn title="Update" onPress={save} loading={busy} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}

function TextSheet({ visible, onClose, title, content, button = 'Close' }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title} scroll>
      <View style={{ gap: 6 }}>
        {content.map((b, i) =>
          b.h ? (
            <Text key={i} style={st.polH}>
              {b.h}
            </Text>
          ) : (
            <Text key={i} style={st.polP}>
              {b.p}
            </Text>
          ),
        )}
      </View>
      <Btn title={button} onPress={onClose} style={{ marginTop: 14 }} />
    </Sheet>
  );
}

function AboutSheet({ visible, onClose }) {
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <View style={st.aboutLogo}>
          <Image source={require('../assets/logo.png')} style={{ width: '100%', height: '100%', borderRadius: 14, resizeMode: 'contain' }} />
        </View>
        <Text style={st.name}>Shishu Mandir</Text>
        <Text style={st.muted}>Driver App · Version 1.0</Text>
        <Text style={[st.muted, { fontSize: 13 }]}>Where liberation is awakening!</Text>
      </View>
      <Btn title="Close" onPress={onClose} />
    </Sheet>
  );
}

const PRIVACY = [
  { p: 'Shishu Mandir is run by the Shishu Mandir trust to support drivers who have received an EV Auto from the trust. This policy explains what we collect and why.' },
  { h: 'What we collect' },
  { p: '• Your name, phone number and auto number\n• Kilometers you run and money you earn each day\n• Photos of your auto’s km meter' },
  { h: 'Why we collect it' },
  { p: 'The trust uses this only to keep records of how the autos are used and how they help drivers earn. There is no charge to you for using the auto or this app.' },
  { h: 'Who can see it' },
  { p: 'Only you and the trust’s administrators can see your entries and photos. We do not sell or share your information with anyone else.' },
  { h: 'Your password' },
  { p: 'Your account is kept by Google Firebase. Your password is stored in a protected (encrypted) form. Nobody, including the trust, can read it.' },
  { h: 'Your choices' },
  { p: 'You can update your name and password in your profile, and reset a forgotten password by OTP. To correct an entry, change your auto number or delete your account, please contact the Shishu Mandir office.' },
];

const HELP = [
  { h: 'How to add your daily entry' },
  { p: '1. Open Home at the end of the day.\n2. Type the kilometers you ran and the money you earned.\n3. Tap the camera box and take a clear photo of the km meter.\n4. Tap Submit Entry, then Submit.' },
  { p: 'Forgot your password? On the login screen tap Forgot password? and verify your phone with an OTP. Made a mistake in an entry? Please contact the Shishu Mandir office.' },
];

const st = StyleSheet.create({
  bigAvatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  bigAvatarText: { color: C.white, fontSize: 30, fontWeight: '800' },
  name: { fontSize: 19, fontWeight: '700', color: C.greenDeep, textAlign: 'center' },
  muted: { color: C.muted, fontSize: 14, textAlign: 'center' },
  autoNo: { marginTop: 8, backgroundColor: C.greenLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  autoNoText: { color: C.greenDark, fontWeight: '700', fontSize: 13 },
  stats: { flexDirection: 'row', marginTop: 16, marginBottom: 10, alignSelf: 'stretch' },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statDiv: { borderLeftWidth: 1, borderLeftColor: C.line },
  statNum: { fontSize: 16, fontWeight: '800', color: C.greenDark },
  statLabel: { fontSize: 11, color: C.muted },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, paddingHorizontal: 12, borderRadius: 12 },
  itemLine: { borderTopWidth: 1, borderTopColor: C.line, borderRadius: 0 },
  itemText: { flex: 1, fontSize: 15, color: C.text },
  polH: { fontSize: 14, fontWeight: '700', color: C.greenDeep, marginTop: 8 },
  polP: { fontSize: 14, lineHeight: 22, color: '#2c4a38' },
  aboutLogo: { width: 76, height: 76, borderRadius: 20, backgroundColor: C.white, padding: 5, marginBottom: 6, ...shadow },
});
