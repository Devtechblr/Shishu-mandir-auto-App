// Main app: top bar, Home / History / Profile, bottom menu
import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../AppContext';
import { GreenGradient, Icon } from '../art';
import { C } from '../theme';
import HomeScreen from './HomeScreen';
import HistoryScreen from './HistoryScreen';
import ProfileScreen from './ProfileScreen';

const TABS = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'history', label: 'History', icon: 'history' },
  { key: 'profile', label: 'Profile', icon: 'profile' },
];

export default function MainScreen() {
  const insets = useSafeAreaInsets();
  const { me } = useApp();
  const [tab, setTab] = useState('home');
  const [dataVersion, setDataVersion] = useState(0); // bump after a new entry so lists reload

  const title = { home: 'Shishu Mandir', history: 'My History', profile: 'My Profile' }[tab];
  const hello = tab === 'home' ? `Hello, ${me.name.split(' ')[0]} 👋` : 'Shishu Mandir';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[st.top, { paddingTop: insets.top + 16 }]}>
        <View style={StyleSheet.absoluteFill}>
          <GreenGradient />
        </View>
        <View style={st.logoBox}>
          <Image source={require('../assets/logo.png')} style={st.logo} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.hello} numberOfLines={1}>
            {hello}
          </Text>
          <Text style={st.title} numberOfLines={1}>
            {title}
          </Text>
        </View>
        <Pressable style={st.avatar} onPress={() => setTab('profile')}>
          <Text style={st.avatarText}>{me.name.charAt(0).toUpperCase()}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1, marginTop: -34 }} behavior="padding">
        {tab === 'home' && <HomeScreen goHistory={() => setTab('history')} dataVersion={dataVersion} onSubmitted={() => setDataVersion((v) => v + 1)} />}
        {tab === 'history' && <HistoryScreen dataVersion={dataVersion} />}
        {tab === 'profile' && <ProfileScreen />}
      </KeyboardAvoidingView>

      <View style={[st.nav, { paddingBottom: 8 + insets.bottom }]}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} style={st.navItem} onPress={() => setTab(t.key)}>
              <Icon name={t.icon} color={active ? C.green : '#9db3a6'} />
              <Text style={[st.navText, active && { color: C.green }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 50,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    backgroundColor: C.greenDark,
  },
  logoBox: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.white, padding: 3 },
  logo: { width: '100%', height: '100%', borderRadius: 10, resizeMode: 'contain' },
  hello: { color: C.white, opacity: 0.9, fontSize: 13 },
  title: { color: C.white, fontSize: 19, fontWeight: '700' },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.white,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: C.greenDark, fontWeight: '800', fontSize: 17 },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: C.white,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
    elevation: 12,
    shadowColor: '#064e2b',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -4 },
  },
  navItem: { alignItems: 'center', gap: 3, paddingHorizontal: 18, paddingVertical: 2 },
  navText: { fontSize: 11, fontWeight: '600', color: '#9db3a6' },
});
