import { StyleSheet, View, Image } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import SharedPetView from "../components/SharedPetView";
import PartnerPetScreen from "./PartnerPetScreen";
import LocationScreen from "./LocationScreen";
import ProfileScreen from "./ProfileScreen";
import HomeIcon from "../../assets/Icons/Home.svg";
import PartnerIcon from "../../assets/Icons/Partner.svg";
import MapIcon from "../../assets/Icons/Map.svg";
import ProfileIcon from "../../assets/Icons/Profile.svg";
import { useFontScaleSettings } from "../components/AppText";

// Set up the bottom tab navigator instance for main app shell navigation
const Tab = createBottomTabNavigator();

// Local wrapper component for main tab home screen view
function CurrentUserPetScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Home.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />

      <SharedPetView />
    </View>
  );
}

export default function HomePetScreen() {
  // Read font scale hook to dynamically adjust tab bar label sizes across accessibility preferences
  const { fontScale } = useFontScaleSettings();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#FF0093",
        tabBarInactiveTintColor: "#516171",
        tabBarLabelStyle: {
          fontFamily: "Afacad",
          fontSize: 12 * fontScale,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={CurrentUserPetScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <HomeIcon width={size} height={size} fill={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Partner"
        component={PartnerPetScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <PartnerIcon width={size} height={size} fill={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Location"
        component={LocationScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MapIcon width={size} height={size} fill={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <ProfileIcon width={size} height={size} fill={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-start",
    padding: 0,
    paddingVertical: 0,
  },
  BGimage: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "100%",
  },
});
