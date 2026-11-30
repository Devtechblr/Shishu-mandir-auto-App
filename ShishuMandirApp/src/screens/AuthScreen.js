// Login / Register (trust's list + SMS OTP) / Forgot password – Firebase
import React, { useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OTP_ENABLED, cancelOtp, completeRegistration, isRegistered, login, lookupPhone, registerWithoutOtp, resetPasswordWithOtp, sendOtp } from '../backend';
import { useApp } from '../AppContext';
import { AutoPhoto, GreenGradient } from '../art';
import { C, shadow } from '../theme';
import { Btn, Credit, Field, LinkText, Msg, Sheet } from '../ui';
import { digitsOnly, isPhone } from '../utils';

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [tab, setTab] = useState('login');
  const small = width < 360 || height < 680;
  const autoW = Math.min(width * (small ? 0.5 : 0.6), 260);
  const autoH = autoW * (768 / 900);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.white }} behavior="padding">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={[st.hero, { paddingTop: insets.top + (small ? 16 : 28) }]}>
          <View style={[st.heroBg, { bottom: autoH * 0.58 }]}>
            <GreenGradient />
          </View>
          {/* Logo banner: logo left, name + motto right */}
          <View style={st.banner}>
            <View style={[st.logoBox, small && st.logoBoxSmall]}>
              <Image source={require('../assets/logo.png')} style={st.logo} />
            </View>
            <View style={st.bannerText}>
              <Text style={[st.brand, small && { fontSize: 22 }]} numberOfLines={1} adjustsFontSizeToFit>
                Shishu Mandir
              </Text>
              <Text style={[st.motto, small && { fontSize: 12 }]} numberOfLines={2}>
                Where liberation is awakening!
              </Text>
            </View>
          </View>
          <View style={{ marginTop: 10 }}>
            <AutoPhoto width={autoW} />
          </View>
        </View>

        <View style={st.body}>
          {/* Tabs */}
          <View style={st.tabs}>
            {['login', 'register'].map((t) => (
              <Pressable key={t} onPress={() => setTab(t)} style={[st.tab, tab === t && st.tabActive]}>
                <Text style={[st.tabText, tab === t && { color: C.white }]}>{t === 'login' ? 'Login' : 'Register'}</Text>
              </Pressable>
            ))}
          </View>

          {tab === 'login' ? <LoginForm onRegister={() => setTab('register')} /> : <RegisterForm onLogin={() => setTab('login')} />}
        </View>

        <Credit style={{ marginTop: 'auto', paddingBottom: 18 + insets.bottom }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------------- Login ----------------
function LoginForm({ onRegister }) {
  const { setMe } = useApp();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const submit = async () => {
    if (!isPhone(phone)) return setMsg({ text: 'Enter a valid 10-digit phone number' });
    if (!password) return setMsg({ text: 'Enter your password' });
    setBusy(true);
    try {
      setMe(await login(phone, password));
    } catch (e) {
      setMsg({ text: e.message });
      setBusy(false);
    }
  };

  return (
    <View style={st.form}>
      <Field label="Phone Number" prefix="+91" value={phone} onChangeText={(v) => setPhone(digitsOnly(v, 10))} keyboardType="number-pad" placeholder="Enter 10-digit number" maxLength={10} />
      <Field label="Password" password value={password} onChangeText={setPassword} placeholder="Enter password" onSubmitEditing={submit} />
      <LinkText
        title="Forgot password?"
        style={{ alignSelf: 'flex-end', fontSize: 13 }}
        onPress={() => (OTP_ENABLED ? setForgotOpen(true) : setMsg({ text: 'Please contact the Shishu Mandir office to reset your password.', ok: true }))}
      />
      <Msg {...msg} />
      <Btn title="Login" onPress={submit} loading={busy} />
      <View style={st.switchRow}>
        <Text style={st.switchText}>New driver? </Text>
        <LinkText title="Register here" onPress={onRegister} />
      </View>
      <ForgotSheet visible={forgotOpen} startPhone={phone} onClose={() => setForgotOpen(false)} />
    </View>
  );
}

// ---------------- Register ----------------
function RegisterForm({ onLogin }) {
  const { setMe, toast } = useApp();
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState(null); // { phone, autoNumber }
  const [lookup, setLookup] = useState({ text: 'Enter your phone number to find your details', kind: '' });
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const latest = useRef('');

  // Look up the phone number in the trust's list as soon as 10 digits are typed
  useEffect(() => {
    latest.current = phone;
    setMsg({ text: '' });
    if (found && found.phone !== phone) setFound(null);
    if (phone.length < 10) return setLookup({ text: 'Enter your phone number to find your details', kind: '' });
    if (!isPhone(phone)) return setLookup({ text: 'Enter a valid 10-digit mobile number', kind: 'err' });
    if (found?.phone === phone) return;
    setLookup({ text: 'Checking Shishu Mandir records...', kind: 'wait' });
    lookupPhone(phone)
      .then((r) => {
        if (latest.current !== phone) return;
        setFound({ phone, autoNumber: r.autoNumber || '—' });
        if (r.name) setName((n) => n || r.name);
        setLookup({ text: '✓ Found in Shishu Mandir records', kind: 'ok' });
      })
      .catch((e) => latest.current === phone && setLookup({ text: e.message, kind: 'err' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  const createAccount = async () => {
    if (!found) return setMsg({ text: 'Enter your phone number first' });
    if (name.trim().length < 2) return setMsg({ text: 'Enter your full name' });
    if (password.length < 6) return setMsg({ text: 'Password must be at least 6 characters' });
    if (password !== confirmPw) return setMsg({ text: 'Passwords do not match' });
    setBusy(true);
    try {
      if (OTP_ENABLED) {
        await sendOtp(found.phone);
        setOtpOpen(true);
      } else {
        const profile = await registerWithoutOtp({ phone: found.phone, name, password });
        toast('Welcome to Shishu Mandir ✓');
        setMe(profile);
        return;
      }
    } catch (e) {
      setMsg({ text: e.message });
    }
    setBusy(false);
  };

  const lookupColor = { ok: C.greenDark, err: C.danger, wait: C.muted, '': C.muted }[lookup.kind];

  return (
    <View style={st.form}>
      <Field label="Phone Number" prefix="+91" value={phone} onChangeText={(v) => setPhone(digitsOnly(v, 10))} keyboardType="number-pad" placeholder="Number given to Shishu Mandir" maxLength={10} />
      <Text style={[st.lookup, { color: lookupColor, fontWeight: lookup.kind === 'ok' ? '600' : '400' }]}>{lookup.text}</Text>

      {found && (
        <>
          <Field label="Full Name" value={name} onChangeText={setName} placeholder="Enter your name" maxLength={60} />
          <Field label="Auto Number" hint="(from Shishu Mandir records)" value={found.autoNumber} locked />
          <Field label="Password" password value={password} onChangeText={setPassword} placeholder="Min 6 characters" />
          <Field label="Confirm Password" password value={confirmPw} onChangeText={setConfirmPw} placeholder="Re-enter password" />
        </>
      )}

      <Msg {...msg} />
      <Btn title="Create Account" onPress={createAccount} loading={busy} disabled={!found} />
      <View style={st.switchRow}>
        <Text style={st.switchText}>Already registered? </Text>
        <LinkText title="Login" onPress={onLogin} />
      </View>

      <OtpSheet
        visible={otpOpen}
        phone={found?.phone}
        title="Verify your phone"
        button="Verify & Create Account"
        onClose={() => {
          cancelOtp();
          setOtpOpen(false);
        }}
        onVerify={async (code) => {
          const profile = await completeRegistration({ phone: found.phone, code, name, password });
          setOtpOpen(false);
          setMe(profile);
        }}
        welcome="Welcome to Shishu Mandir ✓"
      />
    </View>
  );
}

// ---------------- OTP sheet (register + forgot password) ----------------
function OtpSheet({ visible, phone, title, button, onClose, onVerify, welcome, children }) {
  const { toast } = useApp();
  const [otp, setOtp] = useState('');
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (visible) {
      setOtp('');
      setMsg({ text: '' });
      setBusy(false);
      setResendIn(30);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn, visible]);

  const verify = async () => {
    if (!/^\d{6}$/.test(otp)) return setMsg({ text: 'Enter the 6-digit OTP' });
    setBusy(true);
    try {
      await onVerify(otp);
      if (welcome) toast(welcome);
    } catch (e) {
      setMsg({ text: e.message });
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <Text style={{ fontSize: 15, color: '#2c4a38' }}>
        We sent a 6-digit OTP by SMS to <Text style={{ fontWeight: '700' }}>+91 {phone}</Text>
      </Text>
      <Field
        value={otp}
        onChangeText={(v) => setOtp(digitsOnly(v, 6))}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="• • • • • •"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        inputStyle={{ textAlign: 'center', fontSize: 24, letterSpacing: 10, fontWeight: '700' }}
        onSubmitEditing={verify}
      />
      {children}
      <Msg {...msg} />
      <Btn title={button} onPress={verify} loading={busy} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <LinkText title="Change number" onPress={onClose} />
        <LinkText
          title={resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend OTP'}
          disabled={resendIn > 0}
          onPress={async () => {
            setMsg({ text: '' });
            try {
              await sendOtp(phone);
              setResendIn(30);
              setMsg({ text: 'New OTP sent', ok: true });
            } catch (e) {
              setMsg({ text: e.message });
            }
          }}
        />
      </View>
    </Sheet>
  );
}

// ---------------- Forgot password (OTP + new password) ----------------
function ForgotSheet({ visible, startPhone, onClose }) {
  const { setMe } = useApp();
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [againPw, setAgainPw] = useState('');

  useEffect(() => {
    if (visible) {
      setPhone(startPhone || '');
      setMsg({ text: '' });
      setNewPw('');
      setAgainPw('');
    }
  }, [visible, startPhone]);

  const send = async () => {
    if (!isPhone(phone)) return setMsg({ text: 'Enter a valid 10-digit phone number' });
    setBusy(true);
    try {
      if (!(await isRegistered(phone))) throw new Error('No account with this number. Please register first.');
      await sendOtp(phone);
      setOtpOpen(true);
    } catch (e) {
      setMsg({ text: e.message });
    }
    setBusy(false);
  };

  return (
    <>
      <Sheet visible={visible && !otpOpen} onClose={onClose} title="Forgot password">
        <Text style={{ fontSize: 14, color: '#2c4a38' }}>Enter your phone number. We will send an OTP by SMS so you can set a new password.</Text>
        <Field label="Phone Number" prefix="+91" value={phone} onChangeText={(v) => setPhone(digitsOnly(v, 10))} keyboardType="number-pad" maxLength={10} />
        <Msg {...msg} />
        <Btn title="Send OTP" onPress={send} loading={busy} />
      </Sheet>
      <OtpSheet
        visible={visible && otpOpen}
        phone={phone}
        title="Set a new password"
        button="Save new password"
        onClose={() => {
          cancelOtp();
          setOtpOpen(false);
        }}
        onVerify={async (code) => {
          if (newPw.length < 6) throw new Error('New password must be at least 6 characters');
          if (newPw !== againPw) throw new Error('New passwords do not match');
          const profile = await resetPasswordWithOtp({ phone, code, newPassword: newPw });
          setOtpOpen(false);
          onClose();
          setMe(profile);
        }}
        welcome="Password changed ✓">
        <Field label="New password" password value={newPw} onChangeText={setNewPw} placeholder="Min 6 characters" />
        <Field label="Confirm new password" password value={againPw} onChangeText={setAgainPw} />
      </OtpSheet>
    </>
  );
}

const st = StyleSheet.create({
  hero: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 6 },
  heroBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 56, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden', backgroundColor: C.greenDark },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    alignSelf: 'stretch',
    backgroundColor: C.white,
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...shadow,
    shadowOpacity: 0.2,
  },
  bannerText: { flex: 1, minWidth: 0 },
  logoBox: { width: 68, height: 68, borderRadius: 18, backgroundColor: C.white, padding: 4, borderWidth: 1, borderColor: '#eef2ef' },
  logoBoxSmall: { width: 56, height: 56 },
  motto: { color: '#111', fontSize: 14, fontWeight: '700', marginTop: 2 },
  logo: { width: '100%', height: '100%', borderRadius: 15, resizeMode: 'contain' },
  brand: { color: '#178a42', fontSize: 27, fontWeight: '800' },
  tagline: { color: C.white, opacity: 0.9, fontSize: 13, letterSpacing: 1, marginTop: 2 },
  body: { paddingHorizontal: 20, paddingTop: 8 },
  tabs: { flexDirection: 'row', backgroundColor: C.greenLight, borderRadius: 12, padding: 4, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: C.green, ...shadow, shadowOpacity: 0.3 },
  tabText: { fontWeight: '600', fontSize: 15, color: C.greenDark },
  form: { gap: 14 },
  lookup: { fontSize: 13, marginTop: -6 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' },
  switchText: { color: C.muted, fontSize: 14 },
});
