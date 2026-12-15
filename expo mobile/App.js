import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, BackHandler, Linking, Platform, Pressable, StatusBar, StyleSheet, Text, View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const origin = 'https://codesaga-app-1.onrender.com';
const background = '#0a0e17';
const source = { uri: origin };

function openExternal(url) {
  if (url.startsWith('https://') || url.startsWith('mailto:')) {
    Linking.openURL(url).catch(() => {});
  }
}

function allowNavigation({ url, isTopFrame, navigationType }) {
  if (isTopFrame === false) return true;
  if (url === origin || url.startsWith(origin + '/') || url === 'about:blank') return true;
  if (navigationType === 'click') openExternal(url);
  return false;
}

function CodeSaga() {
  const browser = useRef(null);
  const canGoBack = useRef(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack.current || loadFailed) return false;
      browser.current?.goBack();
      return true;
    });
    return () => back.remove();
  }, [loadFailed]);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />
      {loadFailed ? (
        <View style={styles.center}>
          <Text accessibilityRole="header" style={styles.heading}>CodeSaga is unavailable</Text>
          <Text style={styles.message}>Check your connection and try again.</Text>
          <Pressable accessibilityRole="button" style={styles.retry} onPress={() => {
            canGoBack.current = false;
            setAttempt(previous => previous + 1);
            setLoadFailed(false);
          }}>
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <WebView
          key={attempt}
          ref={browser}
          source={source}
          applicationNameForUserAgent="CodeSagaExpo"
          style={styles.screen}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={allowNavigation}
          onOpenWindow={event => openExternal(event.nativeEvent.targetUrl)}
          onNavigationStateChange={state => { canGoBack.current = state.canGoBack; }}
          javaScriptEnabled
          domStorageEnabled
          cacheEnabled
          cacheMode={Platform.OS === 'android' ? 'LOAD_CACHE_ELSE_NETWORK' : undefined}
          thirdPartyCookiesEnabled={false}
          mixedContentMode="never"
          allowsBackForwardNavigationGestures
          bounces={false}
          contentInsetAdjustmentBehavior="never"
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loader}>
              <ActivityIndicator color="#66e4d0" accessibilityLabel="Loading CodeSaga" />
            </View>
          )}
          onError={() => setLoadFailed(true)}
          onHttpError={event => {
            const { url, statusCode } = event.nativeEvent;
            if ((url === origin || url === origin + '/') && statusCode >= 500) setLoadFailed(true);
          }}
          onContentProcessDidTerminate={() => browser.current?.reload()}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><CodeSaga /></SafeAreaProvider>;
}

const center = { alignItems: 'center', justifyContent: 'center', backgroundColor: background };
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: background },
  center: { ...center, flex: 1, padding: 24, gap: 12 },
  loader: { ...center, ...StyleSheet.absoluteFillObject },
  heading: { color: '#f8fafc', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  message: { color: '#cbd5e1', fontSize: 16, textAlign: 'center' },
  retry: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 14, borderRadius: 10, backgroundColor: '#66e4d0' },
  retryLabel: { color: background, fontWeight: '700', fontSize: 16 }
});
