import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AddressBar from '../components/AddressBar';
import HomePane from '../components/HomePane';
import WebViewPane from '../components/WebViewPane';
import FileExplorerPane from '../components/FileExplorerPane';
import { useBookmarks } from '../context/BookmarksContext';
import { ADDRESS_MODES, HOME_ADDRESS, resolveAddress } from '../utils/addressResolver';
import { colors } from '../theme/colors';

export default function BrowserScreen({ navigation, route }) {
  // Unified history: web URLs and file paths share one back/forward stack,
  // so "back" from a local folder can land on a web page and vice versa.
  // Each web entry additionally owns a WebView session with its own in-page
  // history; back/forward drain that session before moving in this stack.
  const [history, setHistory] = useState([resolveAddress(HOME_ADDRESS)]);
  const [index, setIndex] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [webNav, setWebNav] = useState({ canGoBack: false, canGoForward: false });
  const webViewRef = useRef(null);

  const current = history[index];
  const isWeb = current.mode === ADDRESS_MODES.WEB;
  const { isBookmarked, toggleBookmark } = useBookmarks();

  const navigateTo = useCallback(rawInput => {
    const target = resolveAddress(rawInput);
    if (!target) {
      return;
    }
    setHistory(prev => [...prev.slice(0, index + 1), target]);
    setIndex(index + 1);
  }, [index]);

  // In-page navigation (link clicks, redirects): keep the current history
  // entry in sync instead of pushing, so returning to this entry later
  // restores the page the user actually left.
  const handleWebNavigation = useCallback(navState => {
    setWebNav({ canGoBack: navState.canGoBack, canGoForward: navState.canGoForward });
    setHistory(prev => {
      const entry = prev[index];
      if (!entry || entry.mode !== ADDRESS_MODES.WEB || entry.url === navState.url) {
        return prev;
      }
      const next = [...prev];
      next[index] = { mode: ADDRESS_MODES.WEB, url: navState.url, display: navState.url };
      return next;
    });
  }, [index]);

  // The Bookmarks screen hands a selected address back via route params.
  useEffect(() => {
    const address = route.params?.address;
    if (address) {
      navigateTo(address);
      navigation.setParams({ address: undefined });
    }
  }, [route.params?.address, navigateTo, navigation]);

  // navifile:// deep links, both cold start and while running.
  const handledInitialUrl = useRef(false);
  useEffect(() => {
    if (!handledInitialUrl.current) {
      handledInitialUrl.current = true;
      Linking.getInitialURL().then(url => url && navigateTo(url));
    }
    const subscription = Linking.addEventListener('url', ({ url }) => {
      navigateTo(url);
    });
    return () => subscription.remove();
  }, [navigateTo]);

  const goBack = useCallback(() => {
    if (isWeb && webNav.canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
      return;
    }
    setWebNav({ canGoBack: false, canGoForward: false });
    setIndex(i => Math.max(0, i - 1));
  }, [isWeb, webNav.canGoBack]);

  const goForward = useCallback(() => {
    if (isWeb && webNav.canGoForward && webViewRef.current) {
      webViewRef.current.goForward();
      return;
    }
    setWebNav({ canGoBack: false, canGoForward: false });
    setIndex(i => Math.min(history.length - 1, i + 1));
  }, [isWeb, webNav.canGoForward, history.length]);

  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);
  const goHome = useCallback(() => navigateTo(HOME_ADDRESS), [navigateTo]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AddressBar
        target={current}
        canGoBack={(isWeb && webNav.canGoBack) || index > 0}
        canGoForward={(isWeb && webNav.canGoForward) || index < history.length - 1}
        isBookmarked={isBookmarked(current.display)}
        onSubmit={navigateTo}
        onBack={goBack}
        onForward={goForward}
        onRefresh={refresh}
        onHome={goHome}
        onToggleBookmark={() => toggleBookmark(current)}
        onOpenBookmarks={() => navigation.navigate('Bookmarks')}
      />
      <View style={styles.content}>
        {current.mode === ADDRESS_MODES.HOME ? (
          <HomePane onNavigate={navigateTo} />
        ) : current.mode === ADDRESS_MODES.FILE ? (
          <FileExplorerPane path={current.path} refreshKey={refreshKey} onNavigate={navigateTo} />
        ) : (
          <WebViewPane
            key={`web-${index}`}
            url={current.url}
            refreshKey={refreshKey}
            onNavigate={navigateTo}
            onNavigationStateChange={handleWebNavigation}
            webViewRef={webViewRef}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
