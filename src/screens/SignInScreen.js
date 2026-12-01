import { StyleSheet, View, Image, TouchableOpacity } from "react-native";
import { useState } from "react";
import { auth } from "../firebaseConfig";
import { useNavigation } from "@react-navigation/native";
import { signInWithEmailAndPassword } from "firebase/auth";
import PrimaryButton from "../components/PrimaryButton";
import SecondaryButton from "../components/SecondaryButton";
import InputText from "../components/InputText";
import { HeadingText } from "../components/AppText";
import BackIcon from "../../assets/Icons/Back.svg";

export default function SignInScreen() {
  // state variables to track email and password inputs.
  // these make the text inputs "Controlled Components" (React manages their values).
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigation = useNavigation();

  // handles User Login.
  //  this checks credentials against existing users in Firebase

  async function handleSignIn() {
    try {
      // send request to Firebase to validate credentials.
      const response = await signInWithEmailAndPassword(auth, email, password);

      //console.log(response);
      alert("User: " + email + " signed in");
      // note: Similar to sign up, a success here triggers App.js to switch screens automatically.
    } catch (error) {
      // handle errors (e.g., wrong password, user not found).
      console.log(error.message);
      alert(error.message);
    }
  }

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Pattern-Cyan.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />

      <View style={styles.contentContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <BackIcon width={32} height={32} />
        </TouchableOpacity>

        <HeadingText style={styles.title}>Welcome Back!</HeadingText>

        <View style={styles.formContainer}>
          <InputText
            label="Email"
            placeholder="example@gmail.com..."
            secure={false}
            value={email}
            onChangeText={setEmail}
          />

          <InputText
            label="Password"
            placeholder="password..."
            secure={true}
            value={password}
            onChangeText={setPassword}
          />

          <View style={styles.buttonContainer}>
            <PrimaryButton
              title="Sign In"
              onPress={handleSignIn}
              width="100%"
              style={styles.actionButton}
            />
            <SecondaryButton
              text="Don't have an account yet?"
              link="Sign up now."
              onPress={() => navigation.navigate("SignUp")}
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
  buttonContainer: {
    width: "100%",
    alignItems: "center",
    gap: 10,
  },
  actionButton: {
    width: "100%",
    marginTop: 16,
    marginBottom: 8,
  },
});
