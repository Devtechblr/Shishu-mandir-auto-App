// Shishu Mandir - Driver app (React Native)
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppContext } from './src/AppContext';
import { api, loadToken, saveToken, setOnLoggedOut } from './src/api';
import { C } from './src/theme';
import { Btn, Sheet } from './src/ui';
import AuthScreen from './src/screens/AuthScreen';
import MainScreen from './src/screens/MainScreen';

function Root() {
  const insets = useSafeAreaInsets();
  const [booting, setBooting] = useState(true);
  const [me, setMe] = useState(null);

  // ----- toast -----
  const [toastText, setToastText] = useState('');
  const toastAnim = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef(null);
  const toast = useCallback(
    (text) => {
      setToastText(text);
      clearTimeout(toastTimer.current);
      Animated.timing(toastAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      toastTimer.current = setTimeout(() => Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start(), 2200);
    },
    [toastAnim],
  );

  // ----- confirm box -----
  const [ask, setAsk] = useState(null); // {title, text, yes, danger, resolve}
  const confirm = useCallback((opts) => new Promise((resolve) => setAsk({ ...opts, resolve })), []);
  const answer = (val) => {
    ask?.resolve(val);
    setAsk(null);
  };

  // ----- session -----
  const login = useCallback(async (token) => {
    await saveToken(token);
    setMe(await api('/api/me'));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/api/logout', { method: 'POST' });
    } catch {}
    await saveToken(null);
    setMe(null);
  }, []);

  useEffect(() => {
    setOnLoggedOut(() => setMe(null));
    (async () => {
      try {
        if (await loadToken()) setMe(await api('/api/me'));
      } catch {
        await saveToken(null);
      }
      setBooting(false);
    })();
  }, []);

  const ctx = useMemo(() => ({ me, setMe, toast, confirm, login, logout }), [me, toast, confirm, login, logout]);

  return (
    <AppContext.Provider value={ctx}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {booting ? (
          <View style={st.center}>
            <ActivityIndicator size="large" color={C.green} />
          </View>
        ) : me ? (
          <MainScreen />
        ) : (
          <AuthScreen />
        )}
      </View>

      <Animated.View
        pointerEvents="none"
        style={[
          st.toast,
          { bottom: 96 + insets.bottom, opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
        ]}>
        <Text style={st.toastText}>{toastText}</Text>
      </Animated.View>

      <Sheet visible={!!ask} onClose={() => answer(false)} title={ask?.title}>
        <Text style={st.confirmText}>{ask?.text}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn title="Cancel" variant="ghost" onPress={() => answer(false)} style={{ flex: 1 }} />
          <Btn title={ask?.yes || 'Yes'} variant={ask?.danger ? 'danger' : 'primary'} onPress={() => answer(true)} style={{ flex: 1 }} />
        </View>
      </Sheet>
    </AppContext.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: C.greenDeep,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    maxWidth: '90%',
  },
  toastText: { color: C.white, fontSize: 13, textAlign: 'center' },
  confirmText: { fontSize: 15, lineHeight: 24, color: '#2c4a38' },
});
