/**
 * Minimal repro for:
 * [Android][New Arch] Animated.View becomes invisible after native overlay
 * is dismissed — useSharedValue reset to initial value by Fabric re-commit
 *
 * Steps to reproduce:
 *   1. Build a RELEASE APK (debug build does NOT reproduce the bug)
 *   2. Open the app — animated boxes fade in from opacity 0 → 1
 *   3. Wait for animations to finish (~1s)
 *   4. Tap "Open Share Sheet" button
 *   5. Dismiss the share sheet by tapping OUTSIDE it (backdrop dismiss)
 *   6. ✅ Expected: boxes remain visible
 *      ❌ Actual:   boxes become invisible (opacity snaps back to 0)
 *      Note: tapping the invisible area still works (layout intact)
 */

import { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

// ─── Animated box — entry animation opacity 0 → 1 ───────────────────────────

function AnimatedBox({ delay, label, color }: { delay: number; label: string; color: string }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
    translateY.value = withDelay(delay, withTiming(0, { duration: 400 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.box, { backgroundColor: color }, style]}>
      <Text style={styles.boxLabel}>{label}</Text>
      <Text style={styles.boxSub}>delay {delay}ms</Text>
    </Animated.View>
  );
}

// ─── Root ────────────────────────────────────────────────────────────────────

export default function App() {
  const [log, setLog] = useState('Waiting…');

  const handleShare = async () => {
    setLog('Share sheet opened — dismiss by tapping OUTSIDE');
    const result = await Share.share({ message: 'reanimated repro test' });
    setLog(`Share dismissed — action: ${result.action}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reanimated Fabric Repro</Text>
      <Text style={styles.subtitle}>
        Release build only · Android · New Architecture
      </Text>

      {/* These boxes should stay visible after share sheet is dismissed */}
      <View style={styles.boxes}>
        <AnimatedBox delay={0}   label="Box A" color="#6366f1" />
        <AnimatedBox delay={160} label="Box B" color="#8b5cf6" />
        <AnimatedBox delay={320} label="Box C" color="#a78bfa" />
      </View>

      <Text style={styles.instruction}>
        ① Tap button below{'\n'}
        ② Share sheet opens{'\n'}
        ③ Tap OUTSIDE (backdrop) to dismiss{'\n'}
        ④ Boxes above should stay visible ↑
      </Text>

      <TouchableOpacity style={styles.button} onPress={handleShare}>
        <Text style={styles.buttonText}>Open Share Sheet</Text>
      </TouchableOpacity>

      <Text style={styles.log}>{log}</Text>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 20,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 13,
    textAlign: 'center',
  },
  boxes: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 8,
  },
  box: {
    width: 88,
    height: 88,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  boxLabel: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  boxSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
  },
  instruction: {
    color: '#9ca3af',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  button: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  log: {
    color: '#6b7280',
    fontSize: 12,
    textAlign: 'center',
  },
});
