import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { c, space, type as t } from '../theme';

export interface BarChartDatum {
  key: string;
  label: string;
  value: number;
  highlight?: boolean;
}

export interface BarChartProps {
  data: BarChartDatum[];
  unit: string;
}

export function BarChart({ data, unit }: BarChartProps) {
  const maxValue = Math.max(...data.map((d) => d.value), 0);
  const hasAny = maxValue > 0;

  if (!hasAny) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>No workouts in this period yet.</Text>
      </View>
    );
  }

  const height = 112;
  const barWidth = 22;

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        {data.map((item) => {
          const barHeight =
            item.value > 0 ? Math.max(8, Math.round((item.value / maxValue) * height)) : 4;
          const fill =
            item.value <= 0
              ? c.surfaceContainer
              : item.highlight
                ? c.main
                : c.mainLight;
          return (
            <View key={item.key} style={styles.col}>
              <Text style={styles.valueLabel}>
                {item.value > 0 ? `${item.value}` : ''}
              </Text>
              <Svg width={barWidth} height={height} accessibilityLabel={`${item.label}: ${item.value} ${unit}`}>
                <Rect
                  x={0}
                  y={height - barHeight}
                  width={barWidth}
                  height={barHeight}
                  rx={6}
                  ry={6}
                  fill={fill}
                />
              </Svg>
              <Text style={[styles.axisLabel, item.highlight && { color: c.primary, fontWeight: '700' }]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  valueLabel: {
    ...t.labelSm,
    color: c.dim,
    fontVariant: ['tabular-nums'],
    minHeight: 14,
  },
  axisLabel: {
    ...t.labelSm,
    color: c.dim,
  },
  emptyBox: {
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...t.bodyMd,
    color: c.dim,
  },
});
