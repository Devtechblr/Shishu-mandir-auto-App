// EV Auto drawing and icons (drawn with react-native-svg)
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { C } from './theme';

function Wheel({ cx }) {
  return (
    <G>
      <Circle cx={cx} cy={164} r={21} fill="#263238" />
      <Circle cx={cx} cy={164} r={9} fill="#cfd8dc" />
      <Path d={`M${cx} 155 V173 M${cx - 9} 164 H${cx + 9}`} stroke="#78909c" strokeWidth={2.5} />
    </G>
  );
}

export function EvAuto({ width = 260, bounce = false, faded = false }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!bounce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(y, { toValue: -4, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bounce, y]);

  return (
    <Animated.View style={{ transform: [{ translateY: y }], opacity: faded ? 0.6 : 1 }}>
      <Svg width={width} height={(width * 200) / 320} viewBox="0 0 320 200">
        <Ellipse cx={165} cy={184} rx={140} ry={7} fill="rgba(0,0,0,0.14)" />
        <Rect x={280} y={48} width={16} height={72} rx={3} fill="#1e88e5" />
        <Rect x={128} y={48} width={4} height={66} fill="#90a4ae" />
        <Rect x={206} y={48} width={4} height={64} fill="#90a4ae" />
        <Rect x={216} y={66} width={12} height={46} rx={4} fill="#1565c0" />
        <Rect x={216} y={98} width={62} height={14} rx={5} fill="#1976d2" />
        <Rect x={140} y={94} width={40} height={12} rx={4} fill="#eceff1" />
        <Rect x={170} y={74} width={10} height={32} rx={4} fill="#eceff1" />
        <Path d="M62 48 L92 48 L84 110 L44 110 Z" fill="#1e88e5" />
        <Path d="M68 54 L86 54 L80 102 L54 102 Z" fill="#dff1ff" opacity={0.95} />
        <Path d="M64 70 L50 64" stroke="#37474f" strokeWidth={2.5} strokeLinecap="round" />
        <Rect x={42} y={58} width={10} height={8} rx={2} fill="#37474f" />
        <Path d="M90 96 L116 92" stroke="#37474f" strokeWidth={4} strokeLinecap="round" />
        <Path d="M58 46 Q60 20 92 18 L284 18 Q298 20 298 34 L298 46 Z" fill="#1e88e5" />
        <Rect x={56} y={44} width={244} height={7} rx={3} fill="#1565c0" />
        <Path d="M70 22 L290 22" stroke="#ffffff" strokeWidth={2} strokeDasharray="6 4" opacity={0.8} />
        <Path d="M46 110 L104 110 L104 162 L34 162 Q24 162 26 150 L32 126 Q36 110 46 110 Z" fill="#ffffff" stroke="#cfd8dc" strokeWidth={1.5} />
        <Circle cx={40} cy={130} r={9} fill="#1e88e5" />
        <Circle cx={40} cy={130} r={5} fill="#fff7c2" />
        <Rect x={30} y={146} width={10} height={4} rx={2} fill="#ffb300" />
        <Path d="M104 114 L292 114 Q302 114 302 124 L302 152 Q302 162 292 162 L104 162 Z" fill="#ffffff" stroke="#cfd8dc" strokeWidth={1.5} />
        <Rect x={104} y={114} width={40} height={8} fill="#455a64" />
        <Rect x={34} y={156} width={268} height={5} fill="#1e88e5" />
        <Circle cx={172} cy={136} r={11} fill={C.green} />
        <Path d="M174 127 L166 138 L172 138 L169 146 L178 134 L172 134 Z" fill="#ffffff" />
        <Rect x={296} y={126} width={5} height={12} rx={2} fill="#e53935" />
        <Wheel cx={68} />
        <Wheel cx={256} />
        <SvgText x={182} y={40} textAnchor="middle" fontSize={18} fontWeight="800" fill="#ffffff" letterSpacing={3}>
          EV AUTO
        </SvgText>
      </Svg>
    </Animated.View>
  );
}

// ---------------------------------------------------------------
// Yellow-green EV Auto (3/4 front view) that drives in from the left.
// Drawn in layers so the wheels can spin behind the mudguards.
// ---------------------------------------------------------------
const VB_W = 320;
const VB_H = 220;
const G_DARK = '#0b5d2f';

function SpinWheel({ size }) {
  return (
    <Svg width={size} height={size} viewBox="-30 -30 60 60">
      <Circle r={28} fill="#263238" />
      <Circle r={20} fill="#37474f" />
      <Circle r={11} fill="#cfd8dc" />
      <Path d="M0 -11 V11 M-9.5 -5.5 L9.5 5.5 M-9.5 5.5 L9.5 -5.5" stroke="#78909c" strokeWidth={2.5} />
      <Circle r={3} fill="#546e7a" />
    </Svg>
  );
}

export function EvAutoDrive({ width = 280, animated = true, faded = false }) {
  const s = width / VB_W;
  const height = VB_H * s;
  const x = useRef(new Animated.Value(animated ? -width * 1.4 : 0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    const spinLoop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 450, easing: Easing.linear, useNativeDriver: true }));
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -3, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    spinLoop.start();
    const drive = Animated.timing(x, { toValue: 0, duration: 1800, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    drive.start(({ finished }) => {
      spinLoop.stop();
      if (finished) bobLoop.start();
    });
    return () => {
      drive.stop();
      spinLoop.stop();
      bobLoop.stop();
    };
  }, [animated, bob, spin, x]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const layer = { position: 'absolute', left: 0, top: 0 };
  const wheel = (cx, cy, r) => (
    <Animated.View style={{ position: 'absolute', left: (cx - r) * s, top: (cy - r) * s, transform: [{ rotate }] }}>
      <SpinWheel size={2 * r * s} />
    </Animated.View>
  );

  return (
    <Animated.View style={{ width, height, opacity: faded ? 0.6 : 1, transform: [{ translateX: x }, { translateY: bob }] }}>
      {/* shadow */}
      <Svg style={layer} width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <Ellipse cx={170} cy={202} rx={135} ry={11} fill="rgba(0,0,0,0.18)" />
      </Svg>

      {wheel(252, 176, 22)}

      {/* body */}
      <Svg style={layer} width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <Path d="M226 168 Q232 142 258 142 Q282 144 284 168 Z" fill="#1fa855" stroke={G_DARK} strokeWidth={1.5} />
        <Path d="M150 112 L270 104 Q286 104 286 120 L286 160 Q286 170 274 170 L150 176 Z" fill="#22b35e" stroke={G_DARK} strokeWidth={1.5} />
        <Path d="M150 160 L286 154 L286 160 Q286 170 274 170 L150 176 Z" fill="#17924a" />
        <Path d="M96 54 Q118 20 198 18 Q264 18 286 48 Q296 64 296 112 L280 112 L280 82 Q278 60 262 56 L176 56 L150 50 Z" fill="#ffc21a" stroke="#b07c00" strokeWidth={1.5} />
        <Path d="M96 52 L150 46 L148 58 L104 64 Z" fill="#e6a700" />
        <Path d="M176 56 L262 56 Q276 60 278 80 L278 110 L176 116 Z" fill="#2f3b42" />
        <Rect x={200} y={84} width={66} height={26} rx={4} fill="#d9b382" />
        <Rect x={226} y={62} width={34} height={18} rx={3} fill="#9fd4ff" />
        <Path d="M178 60 L178 112" stroke="#9aa5ab" strokeWidth={3} />
        <Path d="M84 60 L170 52 L172 118 L74 124 Z" fill="#ffc21a" stroke="#b07c00" strokeWidth={1.5} />
        <Path d="M92 66 L164 59 L166 108 L84 114 Z" fill="#a9d8ff" />
        <Path d="M100 70 L128 67 L104 108 L90 109 Z" fill="#d6eeff" opacity={0.8} />
        <Path d="M100 104 L150 80" stroke="#263238" strokeWidth={2.5} strokeLinecap="round" />
        <Rect x={118} y={118} width={22} height={7} rx={1.5} fill="#ff8f1f" />
        <Path d="M70 128 L172 120 L176 170 Q120 186 86 176 Q66 170 64 150 Z" fill="#26c068" stroke={G_DARK} strokeWidth={1.5} />
        <Path d="M70 130 L150 124 L148 150 L94 160 Q74 158 70 146 Z" fill="#263238" />
        <Circle cx={84} cy={142} r={9} fill="#f5f5f5" />
        <Circle cx={84} cy={142} r={5} fill="#9e9e9e" />
        <Rect x={104} y={132} width={40} height={18} rx={7} fill="#37474f" />
        <Circle cx={124} cy={141} r={8} fill="#f5f5f5" />
        <Circle cx={124} cy={141} r={4.5} fill="#9e9e9e" />
        <Path d="M90 162 L118 158 M90 167 L118 163 M90 172 L118 168" stroke="#1b5e20" strokeWidth={2} />
        <Circle cx={74} cy={66} r={8} fill="#455a64" />
        <Path d="M80 70 L88 76" stroke="#455a64" strokeWidth={2.5} />
        <Circle cx={172} cy={52} r={7} fill="#455a64" />
      </Svg>

      {wheel(104, 186, 26)}

      {/* front mudguard, badge, roof text */}
      <Svg style={layer} width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <Path d="M72 186 Q74 158 104 156 Q132 158 136 182 L126 182 Q122 166 104 166 Q86 167 82 186 Z" fill="#1fa855" stroke={G_DARK} strokeWidth={1.5} />
        <Circle cx={230} cy={138} r={13} fill="#ffffff" />
        <Path d="M232 128 L223 141 L230 141 L227 150 L238 136 L231 136 Z" fill="#22b35e" />
        <SvgText x={216} y={42} textAnchor="middle" fontSize={15} fontWeight="800" fill="#7a5600" letterSpacing={2}>
          EV AUTO
        </SvgText>
      </Svg>
    </Animated.View>
  );
}

// ---------------------------------------------------------------
// Auto photo (background removed) that drives in from the left,
// gives a small bounce when it stops, then gently bobs.
// ---------------------------------------------------------------
const AUTO_PHOTO = require('./assets/auto.png');
const AUTO_RATIO = 768 / 900; // height / width of the picture

export function AutoPhoto({ width = 280, animated = true, faded = false }) {
  const height = width * AUTO_RATIO;
  const x = useRef(new Animated.Value(animated ? -width * 1.5 : 0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -3, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    const run = Animated.sequence([
      Animated.timing(x, { toValue: 0, duration: 1600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      // small "brake" rock when it stops
      Animated.timing(tilt, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(tilt, { toValue: 0, friction: 4, tension: 80, useNativeDriver: true }),
    ]);
    run.start(({ finished }) => finished && bobLoop.start());
    return () => {
      run.stop();
      bobLoop.stop();
    };
  }, [animated, bob, tilt, x]);

  const rotate = tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2.5deg'] });

  return (
    <Animated.Image
      source={AUTO_PHOTO}
      resizeMode="contain"
      style={{ width, height, opacity: faded ? 0.6 : 1, transform: [{ translateX: x }, { translateY: bob }, { rotate }] }}
    />
  );
}

// Green gradient background (fills its parent)
export function GreenGradient({ radius = 0 }) {
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={C.green} />
          <Stop offset="1" stopColor={C.greenDark} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" rx={radius} fill="url(#g)" />
    </Svg>
  );
}

const iconPaths = {
  home: <Path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" />,
  history: (
    <G>
      <Rect x={4} y={4} width={16} height={16} rx={3} />
      <Path d="M8 9h8M8 13h8M8 17h5" />
    </G>
  ),
  profile: (
    <G>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" />
    </G>
  ),
  camera: (
    <G>
      <Path d="M4 7h3l2-3h6l2 3h3v12H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </G>
  ),
  left: <Path d="M15 5l-7 7 7 7" />,
  right: <Path d="M9 5l7 7-7 7" />,
  check: <Path d="M5 12l5 5 9-10" />,
  edit: <Path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  lock: (
    <G>
      <Rect x={5} y={11} width={14} height={10} rx={2} />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </G>
  ),
  shield: <Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  help: (
    <G>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" />
    </G>
  ),
  info: (
    <G>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 11v6M12 7.5h.01" />
    </G>
  ),
  logout: <Path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  image: (
    <G>
      <Rect x={3} y={5} width={18} height={14} rx={2} />
      <Circle cx={9} cy={10} r={1.8} />
      <Path d="M21 16l-5-5-8 8" />
    </G>
  ),
};

export function Icon({ name, size = 22, color = C.green, strokeWidth = 2 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {iconPaths[name]}
    </Svg>
  );
}
