import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import LottieView from 'lottie-react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const FADE_DURATION_MS = 300;
const SPLASH_BACKGROUND = '#1173D4';

/**
 * Mobile-only opening sequence:
 *   1. The native bootsplash holds until this component mounts (i.e. the
 *      React runtime is up), then hands off without a flash.
 *   2. A full-screen Lottie plays the compass-folder mark once.
 *   3. On finish, the overlay fades out over 300ms (Reanimated, on the UI
 *      thread) revealing the app already rendered underneath.
 *
 * Wraps the phone navigation stack only. The Android Auto CarAppService and
 * the CarPlay scene are native and never mount this tree, so projection is
 * unaffected by the animation.
 */
export default function SplashAnimation({ children }) {
  const [overlayVisible, setOverlayVisible] = useState(true);
  const opacity = useSharedValue(1);

  useEffect(() => {
    BootSplash.hide({ fade: false });
  }, []);

  const removeOverlay = useCallback(() => setOverlayVisible(false), []);

  const handleAnimationFinish = useCallback(() => {
    opacity.value = withTiming(0, { duration: FADE_DURATION_MS }, finished => {
      'worklet';
      if (finished) {
        runOnJS(removeOverlay)();
      }
    });
  }, [opacity, removeOverlay]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <>
      {children}
      {overlayVisible && (
        <Animated.View style={[styles.overlay, overlayStyle]}>
          <LottieView
            source={require('../assets/compass-folder.json')}
            autoPlay
            loop={false}
            onAnimationFinish={handleAnimationFinish}
            style={styles.lottie}
            resizeMode="contain"
          />
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SPLASH_BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 10,
  },
  lottie: {
    width: '64%',
    aspectRatio: 1,
  },
});
