import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';
import { T } from './kit';
import { usePrefs } from './prefs';
import { space } from './theme';

/** Power into the battery over the last samples. Scale fixed by the charger type, so the shape is comparable. */
export function PowerChart({ history, max }: { history: number[]; max: number }) {
  const { c } = usePrefs();
  const [w, setW] = useState(300);
  const h = 84;
  const pts = history.map((p, i) => `${((i / (history.length - 1)) * w).toFixed(1)},${(h - (Math.max(0, p) / max) * h).toFixed(1)}`);
  return (
    <View style={{ padding: space.margin, paddingBottom: space.s3 }} accessible accessibilityLabel={`Power into the battery over the last minutes, now ${Math.max(0, history[history.length - 1]).toFixed(1)} kilowatts`}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)}>
        <Svg width={w} height={h}>
          <Path d={`M0 ${h - 0.5}H${w}M0 ${h / 2}H${w}M0 0.5H${w}`} stroke={c.sep} strokeWidth={1} />
          <Path d={`M0 ${h}L${pts.join('L')}L${w} ${h}Z`} fill={c.fill2} />
          <Polyline points={pts.join(' ')} stroke={c.fg} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s2 }}>
        <T v="caption">Power into the battery</T><T v="caption">up to {max} kW</T>
      </View>
    </View>
  );
}
