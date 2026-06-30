import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { isLocalAddress } from '../utils/addressResolver';
import { colors } from '../theme/colors';

const WEB_SCHEME_RE = /^(https?:\/\/|about:)/i;

/**
 * Web pane. The parent owns the unified history; this component owns one
 * "web session" (it is remounted per history entry via a key):
 *   url        — frozen at mount so in-page navigation never loops back
 *                into `source` and forces a reload
 *   refreshKey — increments when the user taps refresh
 *   onNavigate — routes file:// and navifile:// links into the explorer
 *   onNavigationStateChange — keeps the parent's history entry in sync
 *   webViewRef — lets the parent drive in-page back/forward
 */
export default function WebViewPane({
  url,
  refreshKey,
  onNavigate,
  onNavigationStateChange,
  webViewRef,
}) {
  const [sourceUrl] = useState(url);
  const lastRefresh = useRef(refreshKey);

  useEffect(() => {
    if (refreshKey !== lastRefresh.current) {
      lastRefresh.current = refreshKey;
      webViewRef?.current?.reload();
    }
  }, [refreshKey, webViewRef]);

  return (
    <WebView
      ref={webViewRef}
      source={{ uri: sourceUrl }}
      onNavigationStateChange={onNavigationStateChange}
      onShouldStartLoadWithRequest={request => {
        if (isLocalAddress(request.url)) {
          onNavigate(request.url);
          return false;
        }
        // Keep the pane on web content; unknown schemes (mailto:, tel:,
        // intent:) are dropped rather than crashing the WebView.
        return WEB_SCHEME_RE.test(request.url);
      }}
      startInLoadingState
      renderLoading={() => (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accentWeb} />
        </View>
      )}
      renderError={(errorDomain, errorCode, errorDesc) => (
        <View style={styles.errorView}>
          <Text style={styles.errorTitle}>Page failed to load</Text>
          <Text style={styles.errorBody}>
            {errorDesc} ({errorCode})
          </Text>
        </View>
      )}
      domStorageEnabled
      allowsBackForwardNavigationGestures
      allowsFullscreenVideo
      setSupportMultipleWindows={false}
      style={styles.webview}
    />
  );
}

const styles = StyleSheet.create({
  webview: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  errorView: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 28,
  },
  errorTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorBody: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
