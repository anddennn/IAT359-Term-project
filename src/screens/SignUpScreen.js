import { StyleSheet, View, Image, TouchableOpacity } from "react-native";
import { useState } from "react";
import { auth } from "../firebaseConfig";
import { useNavigation } from "@react-navigation/native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import PrimaryButton from "../components/PrimaryButton";
import SecondaryButton from "../components/SecondaryButton";
import InputText from "../components/InputText";
import { HeadingText } from "../components/AppText";

import BackIcon from "../../assets/Icons/Back.svg";

export default function SignUpScreen() {
  // state variables to track email and password inputs.
  // these make the text inputs "Controlled Components" (React manages their values).
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigation = useNavigation();

  async function handleSignUp() {
    try {
      // send request to Firebase to create a user.
      // 'await' pauses execution here until Firebase responds.
      const response = await createUserWithEmailAndPassword(
        auth,
        email, //testing hardcoded value
        password,
      );

      console.log(response);
      alert("Sign up success. User: " + email + " signed up.");
      // note: After successful signup, Firebase automatically signs the user in.
      // the onAuthStateChanged listener in App.js will detect this and navigate.
    } catch (error) {
      // handle errors (e.g., email already in use, weak password).
      console.log(error.message);
      alert(error.message);
    }
  }

  //////////////////////// SCREEN ////////////////////////
  return (
    <View style={styles.container}>
      {/* Cyan background pattern on bottom */}
      <Image
        source={require("../../assets/BG/Pattern-Cyan.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />

      {/* Main content */}
      <View style={styles.contentContainer}>
        {/* Back button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <BackIcon width={32} height={32} />
        </TouchableOpacity>

        {/* Header */}
        <HeadingText style={styles.title}>Create an account</HeadingText>

        {/* Form */}
        <View style={styles.formContainer}>
          <InputText
            label="Email"
            placeholder="email@gmail.com"
            secure={false}
            value={email}
            onChangeText={setEmail}
          />

          <InputText
            label="Password"
            placeholder="password"
            secure={true}
            value={password}
            onChangeText={setPassword}
            style={styles.input}
          />

          <View style={styles.buttonContainer}>
            {/* Continue Button */}
            <PrimaryButton
              title="Next"
              onPress={handleSignUp}
              width="100%"
              style={styles.nextButton}
            />

            {/* Sign In Link */}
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
///////////////////////////////////////////////////////////////////////////////////////////
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  title: {
    color: "#064752",
    fontSize: 36,
    textAlign: "center",
    fontWeight: "bold",
    marginBottom: 24,
  },
  BGimage: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "55%",
  },

  contentContainer: {
    flex: 1,
    padding: 24,
    paddingTop: 32,
  },

  backButton: {
    alignSelf: "flex-start",
    padding: 4,
    marginBottom: 40,
  },

  formContainer: {
    width: "100%",
    gap: 8,
  },

  nextButton: {
    marginTop: 16,
    marginBottom: 8,
  },

  buttonContainer: {
    width: "100%",
    alignItems: "center",
    gap: 10,
  },
});
