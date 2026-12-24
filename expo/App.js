import React, { useEffect, useRef, useState } from 'react'
import { BackHandler, Linking, StatusBar, View, Text, Pressable } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'

const home = 'https://www.draborneagle.com/DraBornDubai/'
export default function App() {
  const web = useRef(null)
  const [key, reset] = useState(0)
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(
        "if(!window.dbdBack?.())window.ReactNativeWebView.postMessage('exit');true;",
      )
      return true
    })
    return () => handler.remove()
  }, [])
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <StatusBar barStyle="dark-content" />
        <WebView
          key={key}
          ref={web}
          source={{ uri: home }}
          style={{ flex: 1 }}
          javaScriptEnabled
          domStorageEnabled
          allowFileAccess={false}
          mixedContentMode="never"
          originWhitelist={['https://*']}
          onMessage={(e) => {
            if (e.nativeEvent.data === 'exit') BackHandler.exitApp()
          }}
          onShouldStartLoadWithRequest={({ url }) => {
            if (url.startsWith(home) || url === 'about:blank') return true
            if (/^https:\/\/(chat\.whatsapp\.com|centralbank\.ae)\//.test(url)) Linking.openURL(url)
            return false
          }}
          renderError={() => (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <Text>DraBornDubai yüklenemedi.</Text>
              <Pressable onPress={() => reset((k) => k + 1)}>
                <Text style={{ color: '#473fea' }}>Tekrar dene</Text>
              </Pressable>
            </View>
          )}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}
