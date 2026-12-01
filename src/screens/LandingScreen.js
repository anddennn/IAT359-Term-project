import { StyleSheet, View, Image } from "react-native";
import { useNavigation } from "@react-navigation/native";
import PrimaryButton from "../components/PrimaryButton";
import SecondaryButton from "../components/SecondaryButton";
import { DisplayText } from "../components/AppText";

export default function LandingScreen() {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Landing.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />
      {/* Landing Contents */}
      <View style={styles.landingContainer}>
        {/* Logo / Illustration */}
        <View style={styles.logoContainer}>
          <Image
            source={require("../../assets/PlingLogo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Title + Buttons */}
        <View style={styles.bottomContainer}>
          <View style={styles.titleContainer}>
            <DisplayText style={styles.title}>Your Virtual</DisplayText>

            <DisplayText style={styles.pinkTitle}>Pet Child Thing!</DisplayText>
          </View>

          <View style={styles.buttonContainer}>
            <PrimaryButton
              title="Register Now!"
              onPress={() => navigation.navigate("SignUp")}
            />

            <SecondaryButton
              text="Already Have An Account?"
              link="Sign In."
              onPress={() => navigation.navigate("SignIn")}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f2f2f2",
    justifyContent: "center",
    alignContent: "flex-start",
  },
  logo: {
    width: "75%",
    resizeMode: "contain",
    alignSelf: "center",
  },
  BGimage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
    justifyContent: "center",
    position: "absolute",
  },
  bottomContainer: {
    width: "100%",
    alignItems: "center",
  },

  titleContainer: {
    width: "100%",
    marginBottom: 12,
  },

  title: {
    color: "#064752",
    fontSize: 42,
    marginBottom: 0,
    textAlign: "center",
    fontWeight: "bold",
    marginBottom: "-12",
  },
  pinkTitle: {
    color: "#FF0093",
    fontSize: 42,
    marginBottom: 0,
    textAlign: "center",
    fontWeight: "bold",
    marginBottom: "-2",
  },
  buttonContainer: {
    width: "100%",
    alignItems: "center",
    gap: 10,
  },
  landingContainer: {
    height: "100%",
    flexDirection: "column",
    alignContent: "center",
    justifyContent: "space-between",
    padding: 24,
    paddingBottom: 88,
  },
});
