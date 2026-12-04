import { useFonts } from "expo-font";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { auth } from "./src/firebaseConfig";
import { FontScaleProvider } from "./src/components/AppText";

import SignInScreen from "./src/screens/SignInScreen";
import SignUpScreen from "./src/screens/SignUpScreen";
import PairingScreen from "./src/screens/PairingScreen";
import HomePetScreen from "./src/screens/HomePetScreen";
import EvolutionScreen from "./src/screens/EvolutionScreen";
import CameraTaskScreen from "./src/screens/CameraTaskScreen";
import QAScreen from "./src/screens/QAScreen";
import LandingScreen from "./src/screens/LandingScreen";
import PlayTaskScreen from "./src/screens/PlayTaskScreen";
import VoiceNotesScreen from "./src/screens/VoiceNotesScreen";

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Afacad: require("./assets/Fonts/Afacad-VariableFont_wght.ttf"),
    "Afacad-Italic": require("./assets/Fonts/Afacad-Italic-VariableFont_wght.ttf"),
  });

  //////////////////////// FUNCTIONS ////////////////////////
  const Stack = createNativeStackNavigator();
  const ProtectedStack = createNativeStackNavigator();

  const [user, setUser] = useState(null);

  //think of a better name than protected screen bc this was just from lecture
  function ProtectedLayout() {
    return (
      // <ProtectedStack.Navigator>
      //   <ProtectedStack.Screen name="HomePetScreen" component={HomePetScreen} />
      //   {/* testing for this branch, original commented below*/}
      // </ProtectedStack.Navigator>

      <ProtectedStack.Navigator screenOptions={{ headerShown: false }}>
        <ProtectedStack.Screen name="PairingScreen" component={PairingScreen} />
        <ProtectedStack.Screen name="HomePetScreen" component={HomePetScreen} />
        <ProtectedStack.Screen
          name="EvolutionScreen"
          component={EvolutionScreen}
        />
        <ProtectedStack.Screen
          name="CameraTaskScreen"
          component={CameraTaskScreen}
          options={{ title: "Camera Task" }}
        />
        <ProtectedStack.Screen
          name="QAScreen"
          component={QAScreen}
          options={{ title: "Partner Q&A" }}
        />
        <ProtectedStack.Screen
          name="PlayTaskScreen"
          component={PlayTaskScreen}
          options={{ title: "Play Task" }}
        />
        <ProtectedStack.Screen
          name="VoiceNotesScreen"
          component={VoiceNotesScreen}
          options={{ title: "Voice Notes" }}
        />
      </ProtectedStack.Navigator>
    );
  }

  // useEffect hook to listen for Firebase authentication state changes.
  // This runs once when the component mounts.
  useEffect(() => {
    // onAuthStateChanged sets up a listener.
    // it triggers whenever the user logs in, logs out, or the token refreshes.
    onAuthStateChanged(auth, (user) => {
      console.log("user", user);

      // if user is found, 'user' is an object. If logged out, 'user' is null.
      // we update the local state to trigger a re-render of the navigation.
      setUser(user);
    });
  }, []);

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  //////////////////////// SCREENS ////////////////////////
  return (
    <FontScaleProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Landing"
          screenOptions={{ headerShown: false }}
        >
          {user ? (
            // if user is logged in, show the protected screens
            <Stack.Screen
              name="Protected"
              component={ProtectedLayout}
              screenOptions={{ headerShown: false }}
            />
          ) : (
            // if user is not logged in, show the auth screens
            <>
              <Stack.Screen name="Landing" component={LandingScreen} />
              <Stack.Screen name="SignUp" component={SignUpScreen} />
              <Stack.Screen name="SignIn" component={SignInScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </FontScaleProvider>
  );
}
