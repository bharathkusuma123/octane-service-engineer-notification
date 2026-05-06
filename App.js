// import { StatusBar } from 'expo-status-bar';
// import { StyleSheet, View } from 'react-native';
// import { WebView } from 'react-native-webview';

// export default function App() {
//   return (
//     <View style={styles.container}>
//       <WebView 
//         source={{ uri: 'https://engineer.air2o.net/' }} 
//         style={{ flex: 1 }}
//       />
//       <StatusBar style="auto" />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
// });



// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { useEffect, useRef, useState } from "react";
// import { ActivityIndicator, BackHandler, Platform, StatusBar, View } from "react-native";
// import { WebView } from "react-native-webview";
// import * as Notifications from 'expo-notifications';
// import * as Device from 'expo-device';
// import Constants from 'expo-constants';
// import messaging from '@react-native-firebase/messaging';

// Notifications.setNotificationHandler({
//   handleNotification: async () => ({
//     shouldShowAlert: true,
//     shouldPlaySound: true,
//     shouldSetBadge: false,
//   }),
// });

// export default function App() {
//   const [user, setUser] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [canGoBack, setCanGoBack] = useState(false);
//   const [fcmToken, setFcmToken] = useState(null); // Store Firebase FCM token
//   const [userId, setUserId] = useState(null); // Store userId
//   const webViewRef = useRef(null);

//   const notificationListener = useRef();
//   const responseListener = useRef();

//   // ✅ Calculate safe top padding for Android StatusBar
//   const statusBarHeight = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;
//   const reducedPadding = statusBarHeight > 30 ? statusBarHeight - 30 : 0;

//   // ✅ Check stored user when app starts
//   useEffect(() => {
//     const checkUser = async () => {
//       try {
//         const storedUser = await AsyncStorage.getItem("user");
//         if (storedUser) {
//           setUser(JSON.parse(storedUser));
//         }
//       } catch (error) {
//         console.error("Error retrieving user data:", error);
//       } finally {
//         setLoading(false);
//       }
//     };
//     checkUser();
//   }, []);

//   // ✅ Handle Android hardware back button
//   useEffect(() => {
//     const backAction = () => {
//       if (canGoBack && webViewRef.current) {
//         webViewRef.current.goBack();
//         return true;
//       }
//       return false;
//     };
//     const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
//     return () => backHandler.remove();
//   }, [canGoBack]);

//   // ✅ Unified message handler (combine handleMessage and handleWebViewMessage)
//   const handleMessage = async (event) => {
//     const userData = event.nativeEvent.data;
//     try {
//       // Debugging to see what is being received
//       console.log("Received message from WebView:", userData);

//       if (userData && userData !== "null") {
//         // Save user and redirect
//         await AsyncStorage.setItem("user", userData);
//         setUser(JSON.parse(userData));

//         // Navigate WebView to the appropriate screen after login
//         webViewRef.current?.injectJavaScript(`
//           if (window.location.pathname !== "/dashboard") {
//             window.location.href = "/dashboard";
//           }
//           true;
//         `);
//       } else {
//         // If no user data, clear the user and redirect to login
//         await AsyncStorage.removeItem("user");
//         setUser(null);
//         webViewRef.current?.injectJavaScript(`
//           if (window.location.pathname !== "/") {
//             window.location.href = "/";
//           }
//           true;
//         `);
//       }
//     } catch (error) {
//       console.error("Error handling WebView message:", error);
//     }
//   };

//   // ✅ FCM token fetching and notification handling
//   useEffect(() => {
//     registerForPushNotificationsAsync().then((token) => {
//       if (token) {
//         setFcmToken(token);
//         console.log("Firebase FCM Token:", token);

//         // Inject the token into WebView for later use
//         if (webViewRef.current) {
//           webViewRef.current.injectJavaScript(`
//             window.fcmToken = "${token}";
//             true;
//           `);
//         }
//       }
//     });

//     notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
//       console.log("Notification received:", notification);
//     });

//     responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
//       const data = response.notification.request.content.data;
//       console.log("Notification response:", data);
//       if (data.destinationPath && webViewRef.current) {
//         // ✅ Set a persistent flag in localStorage before navigating to prevent auto-redirect on loadEnd
//         webViewRef.current.injectJavaScript(`
//           localStorage.setItem('fromNotification', 'true');
//           window.location.href = "${data.destinationPath}";
//           true;
//         `);
//       }
//     });

//     return () => {
//       if (notificationListener.current) {
//         Notifications.removeNotificationSubscription(notificationListener.current);
//       }
//       if (responseListener.current) {
//         Notifications.removeNotificationSubscription(responseListener.current);
//       }
//     };
//   }, [userId]);

//   // Request permission and get the FCM token
//   async function registerForPushNotificationsAsync() {
//     if (!Device.isDevice) {
//       alert("Must use physical device for push notifications");
//       return null;
//     }

//     const { status: existingStatus } = await Notifications.getPermissionsAsync();
//     let finalStatus = existingStatus;
//     if (existingStatus !== "granted") {
//       const { status } = await Notifications.requestPermissionsAsync();
//       finalStatus = status;
//     }
//     if (finalStatus !== "granted") {
//       alert("Failed to get push token!");
//       return null;
//     }

//     // Get the Firebase FCM token
//     try {
//       const token = await messaging().getToken(); // Get Firebase FCM token
//       return token;
//     } catch (error) {
//       console.error("Error getting Firebase FCM token:", error);
//       return null;
//     }
//   }

//   // Inject initial JavaScript into WebView
//   const injectedJavaScript = `
//     window.fcmToken = "${fcmToken || ""}";
//     window.userId = "${userId || ""}";
//     true;
//   `;

//   // ✅ Show loader while checking AsyncStorage
//   if (loading) {
//     return (
//       <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
//         <ActivityIndicator size="large" color="#0000ff" />
//       </View>
//     );
//   }

//   // ✅ Set initial URL based on login state
//   const initialUrl = user
//     ? "https://engineer.air2o.net/dashboard"
//     : "https://engineer.air2o.net/";

//   return (
//     <View style={{ flex: 1 }}>
//       <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
//       <WebView
//         ref={webViewRef}
//         source={{ uri: initialUrl }}
//         style={{ flex: 1 }}
//         injectedJavaScript={injectedJavaScript}
//         javaScriptEnabled={true}
//         domStorageEnabled={true}
//         onMessage={handleMessage}  // Unified message handler
//         onNavigationStateChange={(navState) => setCanGoBack(navState.canGoBack)}
//         onError={(syntheticEvent) => {
//           const { nativeEvent } = syntheticEvent;
//           console.error("WebView error:", nativeEvent);
//         }}
//         onLoadEnd={() => {
//           webViewRef.current?.injectJavaScript(`
//             (function() {
//               const meta = document.createElement('meta');
//               meta.setAttribute('name', 'viewport');
//               meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
//               document.head.appendChild(meta);
              
//               // ✅ Skip postMessage if navigated from notification to avoid auto-redirect
//               if (localStorage.getItem('fromNotification') !== 'true') {
//                 const user = localStorage.getItem("user");
//                 window.ReactNativeWebView.postMessage(user);
//               } else {
//                 // Reset the flag after checking
//                 localStorage.removeItem('fromNotification');
//               }
//             })();
//             true;
//           `);
//         }}
//       />
//     </View>
//   );
// }



import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Platform, StatusBar, View } from "react-native";
import { WebView } from "react-native-webview";
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import messaging from '@react-native-firebase/messaging';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [fcmToken, setFcmToken] = useState(null);
  const webViewRef = useRef(null);

  const notificationListener = useRef();
  const responseListener = useRef();

  // ✅ Derived userId from user state (same pattern as File 1)
  const userId = user?.data?.delegate_id || user?.data?.customer_id || "";

  const statusBarHeight = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;
  const reducedPadding = statusBarHeight > 30 ? statusBarHeight - 30 : 0;

  // ✅ Check stored user when app starts
  useEffect(() => {
    const checkUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem("user");
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error("Error retrieving user data:", error);
      } finally {
        setLoading(false);
      }
    };
    checkUser();
  }, []);

  // ✅ Handle Android hardware back button
  useEffect(() => {
    const backAction = () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
    return () => backHandler.remove();
  }, [canGoBack]);

  // ✅ Unified message handler
  const handleMessage = async (event) => {
    const userData = event.nativeEvent.data;
    try {
      console.log("Received message from WebView:", userData);

      if (userData && userData !== "null") {
        await AsyncStorage.setItem("user", userData);
        setUser(JSON.parse(userData));

        webViewRef.current?.injectJavaScript(`
          if (window.location.pathname !== "/dashboard") {
            window.location.href = "/dashboard";
          }
          true;
        `);
      } else {
        await AsyncStorage.removeItem("user");
        setUser(null);
        webViewRef.current?.injectJavaScript(`
          if (window.location.pathname !== "/") {
            window.location.href = "/";
          }
          true;
        `);
      }
    } catch (error) {
      console.error("Error handling WebView message:", error);
    }
  };

  // ✅ FCM token fetching and notification handling
  useEffect(() => {
    // ✅ FIX 1: Setup Android notification channel (was missing in File 2)
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('new_emails', {
        name: 'New Emails',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'my_sound_file.wav',
      });
    }

    registerForPushNotificationsAsync().then((token) => {
      if (token) {
        setFcmToken(token);
        console.log("Firebase FCM Token:", token);
        // ✅ FIX 2: Removed premature webViewRef injection here.
        // Token is now reliably injected via the dedicated useEffect below,
        // which fires whenever fcmToken or userId state actually updates.
      }
    });

    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      console.log("Notification received:", notification);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      console.log("Notification response:", data);
      if (data.destinationPath && webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          localStorage.setItem('fromNotification', 'true');
          window.location.href = "${data.destinationPath}";
          true;
        `);
      }
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []); // ✅ FIX 3: Removed invalid `userId` dependency — userId is derived, not stateful

  // ✅ FIX 4: Dedicated useEffect to re-inject token+userId whenever either changes (mirrors File 1)
  useEffect(() => {
    if (webViewRef.current && (fcmToken || userId)) {
      webViewRef.current.injectJavaScript(`
        window.fcmToken = "${fcmToken || ""}";
        window.userId = "${userId}";
        true;
      `);
    }
  }, [fcmToken, userId]);

  // Request permission and get the FCM token
  async function registerForPushNotificationsAsync() {
    if (!Device.isDevice) {
      alert("Must use physical device for push notifications");
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      alert("Failed to get push token!");
      return null;
    }

    try {
      const token = await messaging().getToken();
      return token;
    } catch (error) {
      console.error("Error getting Firebase FCM token:", error);
      return null;
    }
  }

  // ✅ Show loader while checking AsyncStorage
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  const initialUrl = user
    ? "https://engineer.air2o.net/dashboard"
    : "https://engineer.air2o.net/";

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <WebView
        ref={webViewRef}
        source={{ uri: initialUrl }}
        style={{ flex: 1 }}
        // ✅ FIX 5: injectedJavaScript now uses live state values at render time
        injectedJavaScript={`
          window.fcmToken = "${fcmToken || ""}";
          window.userId = "${userId}";
          true;
        `}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        onMessage={handleMessage}
        onNavigationStateChange={(navState) => setCanGoBack(navState.canGoBack)}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error("WebView error:", nativeEvent);
        }}
        onLoadEnd={() => {
          webViewRef.current?.injectJavaScript(`
            (function() {
              const meta = document.createElement('meta');
              meta.setAttribute('name', 'viewport');
              meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
              document.head.appendChild(meta);
              
              if (localStorage.getItem('fromNotification') !== 'true') {
                const user = localStorage.getItem("user");
                window.ReactNativeWebView.postMessage(user);
              } else {
                localStorage.removeItem('fromNotification');
              }
            })();
            true;
          `);
        }}
      />
    </View>
  );
}