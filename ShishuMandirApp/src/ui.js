// Shared building blocks: buttons, input boxes, cards, bottom sheets
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, shadow } from './theme';
import { Icon } from './art';

export function Btn({ title, onPress, disabled, loading, variant = 'primary', style }) {
  const ghost = variant === 'ghost';
  const danger = variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        ghost && s.btnGhost,
        danger && s.btnDanger,
        (disabled || loading) && s.btnDisabled,
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={ghost ? C.greenDark : C.white} />
      ) : (
        <Text style={[s.btnText, ghost && { color: C.greenDark }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, hint, prefix, suffix, password, locked, style, inputStyle, ...props }) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      {!!label && (
        <Text style={s.label}>
          {label}
          {!!hint && <Text style={s.hint}> {hint}</Text>}
        </Text>
      )}
      <View style={[s.inputWrap, focus && s.inputFocus, locked && s.inputLocked]}>
        {!!prefix && <Text style={s.prefix}>{prefix}</Text>}
        <TextInput
          style={[s.input, locked && s.inputLockedText, inputStyle]}
          placeholderTextColor="#9db3a6"
          secureTextEntry={password && !show}
          editable={!locked}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          {...props}
        />
        {!!suffix && <Text style={s.suffix}>{suffix}</Text>}
        {locked && (
          <View style={{ paddingRight: 12 }}>
            <Icon name="lock" size={16} color={C.muted} />
          </View>
        )}
        {password && (
          <Pressable onPress={() => setShow(!show)} hitSlop={10} style={{ paddingHorizontal: 14 }}>
            <Text style={s.showBtn}>{show ? 'Hide' : 'Show'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export const Card = ({ style, children }) => <View style={[s.card, style]}>{children}</View>;

export const Msg = ({ text, ok }) => (text ? <Text style={[s.msg, ok && { color: C.greenDark }]}>{text}</Text> : null);

export function LinkText({ title, onPress, style, disabled }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} disabled={disabled}>
      <Text style={[s.link, disabled && { color: C.muted }, style]}>{title}</Text>
    </Pressable>
  );
}

// ‹ value ›  switcher used for month and date
export function Stepper({ label, onPrev, onNext, nextDisabled, style }) {
  return (
    <View style={[s.stepper, style]}>
      <Pressable onPress={onPrev} hitSlop={8} style={s.stepBtn}>
        <Icon name="left" size={18} color={C.greenDark} />
      </Pressable>
      <Text style={s.stepText} numberOfLines={1}>
        {label}
      </Text>
      <Pressable onPress={onNext} hitSlop={8} disabled={nextDisabled} style={[s.stepBtn, nextDisabled && { opacity: 0.3 }]}>
        <Icon name="right" size={18} color={C.greenDark} />
      </Pressable>
    </View>
  );
}

// Slide-up sheet from the bottom of the screen
export function Sheet({ visible, onClose, title, children, scroll }) {
  const insets = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={s.backdrop} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={s.grab} />
          {!!title && <Text style={s.sheetTitle}>{title}</Text>}
          <Body style={scroll ? { maxHeight: 460 } : null} contentContainerStyle={scroll ? { paddingBottom: 6 } : null} keyboardShouldPersistTaps="handled">
            {children}
          </Body>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Credit({ style }) {
  return (
    <View style={[{ alignItems: 'center', paddingVertical: 18 }, style]}>
      <Text style={s.credit}>© 2026 Shishu Mandir. All rights reserved.</Text>
      <Text style={s.credit}>Developed & Maintained by DCS</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  btn: {
    backgroundColor: C.greenDark,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    ...shadow,
    shadowOpacity: 0.25,
  },
  btnGhost: { backgroundColor: C.greenLight, elevation: 0, shadowOpacity: 0 },
  btnDanger: { backgroundColor: C.danger },
  btnDisabled: { opacity: 0.5, elevation: 0, shadowOpacity: 0 },
  btnText: { color: C.white, fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: C.greenDeep },
  hint: { fontWeight: '400', color: C.muted, fontSize: 12 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.inputBorder,
    borderRadius: 12,
    backgroundColor: C.white,
    minHeight: 50,
  },
  inputFocus: { borderColor: C.green },
  inputLocked: { backgroundColor: C.greenLight },
  inputLockedText: { color: C.greenDeep, fontWeight: '700' },
  prefix: { paddingLeft: 14, fontWeight: '600', color: C.greenDark, fontSize: 16 },
  suffix: { paddingRight: 14, fontWeight: '600', color: C.muted, fontSize: 14 },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: C.text, minWidth: 0 },
  showBtn: { color: C.green, fontWeight: '600', fontSize: 13 },
  card: { backgroundColor: C.white, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.line, ...shadow },
  msg: { color: C.danger, fontSize: 13, textAlign: 'center' },
  link: { color: C.green, fontWeight: '600', fontSize: 14 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.inputBorder,
    borderRadius: 10,
    backgroundColor: C.white,
  },
  stepBtn: { paddingHorizontal: 8, paddingVertical: 7 },
  stepText: { fontSize: 13, fontWeight: '700', color: C.greenDeep, textAlign: 'center', minWidth: 96, flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(6,40,22,0.45)' },
  sheet: { backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginBottom: 4 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: C.greenDeep },
  credit: { fontSize: 11, color: C.muted, lineHeight: 18 },
});
