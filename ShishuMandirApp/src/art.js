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
