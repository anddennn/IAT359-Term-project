import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { auth, db } from "../firebaseConfig";
import { signOut } from "firebase/auth";
import { doc, setDoc, getDoc, deleteDoc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import PrimaryButton from "../components/PrimaryButton";
import SecondaryButton from "../components/SecondaryButton";
import AppText, {
  DisplayText,
  HeadingText,
  scaleTextStyle,
  useFontScaleSettings,
} from "../components/AppText";
import BackIcon from "../../assets/Icons/Back.svg";
import GenCodeIcon from "../../assets/Icons/GenCode.svg";
import InputIcon from "../../assets/Icons/Input.svg";

const BACKGROUND_IMAGES = {
  default: require("../../assets/BG/Pattern-Cyan.png"),
  generate: require("../../assets/BG/Pattern-Pink.png"),
  input: require("../../assets/BG/Pattern-Green.png"),
};

export default function PairingScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("default");
  const [generatedCode, setGeneratedCode] = useState("");
  const [inputCode, setInputCode] = useState("");
  const { fontScale } = useFontScaleSettings();
  const currentUserId = auth.currentUser?.uid;

  // Listen for pairing status updates
  useEffect(() => {
    let unsubscribeSnapshot;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const userDocRef = doc(db, "users", user.uid);

        unsubscribeSnapshot = onSnapshot(
          userDocRef,
          (docSnap) => {
            if (docSnap.exists() && docSnap.data().pairingId) {
              navigation.replace("HomePetScreen");
            } else {
              setLoading(false);
            }
          },
          (error) => {
            console.error("Error fetching user document:", error);
            setLoading(false);
          },
        );
      } else {
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, [navigation]);

  // Generate a new pairing code
  const handleGenerateCode = async () => {
    try {
      const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();

      await setDoc(doc(db, "pairingCodes", newCode), {
        creatorId: currentUserId,
        createdAt: new Date(),
      });

      setGeneratedCode(newCode);
      setViewMode("generate");
    } catch (error) {
      Alert.alert("Error", "Could not generate code. Please try again.");
    }
  };

  // Cancel and remove the active pairing code
  const handleCancelGenerate = async () => {
    if (generatedCode) {
      await deleteDoc(doc(db, "pairingCodes", generatedCode));
    }
    setGeneratedCode("");
    setViewMode("default");
  };

  const handleBack = async () => {
    try {
      if (generatedCode) {
        await deleteDoc(doc(db, "pairingCodes", generatedCode));
      }
      await signOut(auth);
    } catch (error) {
      Alert.alert(
        "Error",
        "Could not return to the landing screen: " + error.message,
      );
    }
  };

  // Process submitted pairing code
  const handleInputCodeSubmit = async () => {
    if (!inputCode.trim()) {
      Alert.alert("Invalid", "Please enter a code.");
      return;
    }

    const codeToSearch = inputCode.trim().toUpperCase();

    try {
      const codeRef = doc(db, "pairingCodes", codeToSearch);
      const codeSnap = await getDoc(codeRef);

      if (!codeSnap.exists()) {
        Alert.alert(
          "Not Found",
          "That pairing code does not exist or has expired.",
        );
        return;
      }

      const partnerId = codeSnap.data().creatorId;

      if (partnerId === currentUserId) {
        Alert.alert("Error", "Cannot pair with yourself.");
        return;
      }

      // Create unique alphabetical pairing ID
      const sharedPairingId = [currentUserId, partnerId].sort().join("-");

      // Link accounts
      await setDoc(
        doc(db, "users", currentUserId),
        {
          pairedWith: partnerId,
          pairingId: sharedPairingId,
        },
        { merge: true },
      );

      await setDoc(
        doc(db, "users", partnerId),
        {
          pairedWith: currentUserId,
          pairingId: sharedPairingId,
        },
        { merge: true },
      );

      // Initialize shared pairing document
      await setDoc(doc(db, "pairings", sharedPairingId), {
        pairingId: sharedPairingId,
        users: [currentUserId, partnerId],
        createdAt: new Date(),
      });

      // Remove the used code
      await deleteDoc(codeRef);
    } catch (error) {
      Alert.alert("Error", "Failed to pair accounts: " + error.message);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Image
          source={BACKGROUND_IMAGES.default}
          style={styles.BGimage}
          resizeMode="cover"
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#064752" />
          <AppText style={styles.loadingText}>
            Checking pairing status...
          </AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Image
        source={BACKGROUND_IMAGES[viewMode]}
        style={styles.BGimage}
        resizeMode="cover"
      />

      <View style={styles.contentContainer}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Return to the landing screen"
          style={styles.backButton}
          onPress={handleBack}
        >
          <BackIcon width={32} height={32} />
        </TouchableOpacity>

        {viewMode === "default" && (
          <View style={styles.content}>
            <HeadingText style={styles.title}>Pair with a User</HeadingText>
            <AppText style={styles.subtitle}>
              Choose a method to pair with your partner and start co-parenting
              your pling!
            </AppText>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleGenerateCode}
              activeOpacity={0.85}
              style={styles.methodCard}
            >
              <LinearGradient
                colors={["#D5F2EF", "#FFFFFF"]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.methodCardContent}
              >
                <View style={[styles.iconTile, styles.generateIconTile]}>
                  <GenCodeIcon width={32} height={32} />
                </View>
                <View style={styles.methodText}>
                  <AppText style={styles.methodTitle}>
                    Generate a pairing code
                  </AppText>
                  <AppText style={styles.methodDescription}>
                    Generate a 6-digit pairing code for your partner to input.
                  </AppText>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setViewMode("input")}
              activeOpacity={0.85}
              style={styles.methodCard}
            >
              <LinearGradient
                colors={["#D5F2EF", "#FFFFFF"]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.methodCardContent}
              >
                <View style={[styles.iconTile, styles.inputIconTile]}>
                  <InputIcon width={32} height={32} />
                </View>
                <View style={styles.methodText}>
                  <AppText style={styles.methodTitle}>
                    Enter a 6-digit code
                  </AppText>
                  <AppText style={styles.methodDescription}>
                    Input an existing 6-digit pairing code from your partner.
                  </AppText>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {viewMode === "generate" && (
          <View style={styles.content}>
            <View style={styles.modeIconContainer}>
              <View style={[styles.iconTile, styles.generateIconTile]}>
                <GenCodeIcon width={32} height={32} />
              </View>
            </View>
            <HeadingText style={styles.title}>Your Code</HeadingText>
            <DisplayText style={styles.codeText}>{generatedCode}</DisplayText>

            <ActivityIndicator
              size="small"
              color="#064752"
              style={styles.waitingIndicator}
            />
            <AppText style={styles.waitingText}>
              Waiting for partner to enter code...
            </AppText>

            <PrimaryButton
              title="Cancel"
              color="#000"
              onPress={handleCancelGenerate}
              style={styles.actionButton}
            />
          </View>
        )}

        {viewMode === "input" && (
          <View style={styles.content}>
            <View style={styles.modeIconContainer}>
              <View style={[styles.iconTile, styles.inputIconTile]}>
                <InputIcon width={32} height={32} />
              </View>
            </View>
            <HeadingText style={styles.title}>Enter Partner's Code</HeadingText>

            <TextInput
              style={scaleTextStyle(styles.input, fontScale)}
              placeholder="e.g. A8F9B2"
              value={inputCode}
              onChangeText={setInputCode}
              autoCapitalize="characters"
              maxLength={6}
            />

            <View style={styles.buttonContainer}>
              <PrimaryButton
                title="Submit Code"
                onPress={handleInputCodeSubmit}
                style={styles.actionButton}
              />

              <SecondaryButton
                link="Cancel"
                onPress={() => setViewMode("default")}
                style={styles.actionButton}
              />
              {/* <PrimaryButton
                title="Cancel"
                color="#333"
                onPress={() => setViewMode("default")}
                style={styles.actionButton}
              /> */}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  BGimage: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "55%",
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  backButton: {
    alignSelf: "flex-start",
    padding: 2,
    marginBottom: 28,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
  },
  content: {
    width: "100%",
  },
  title: {
    color: "#064752",
    fontSize: 36,
    textAlign: "center",
    fontWeight: "bold",
    marginBottom: 24,
  },
  subtitle: {
    color: "#516171",
    fontSize: 16,
    lineHeight: 16,
    marginBottom: 36,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  methodCard: {
    width: "100%",
    borderWidth: 3,
    borderColor: "#C6D1D2",
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 16,
  },
  methodCardContent: {
    minHeight: 84,
    paddingHorizontal: 24,
    paddingVertical: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  iconTile: {
    width: 54,
    height: 54,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modeIconContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  generateIconTile: {
    backgroundColor: "#FF0093",
  },
  inputIconTile: {
    backgroundColor: "#3AB58F",
  },
  methodText: {
    flex: 1,
  },
  methodTitle: {
    color: "#054752",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  methodDescription: {
    color: "#516171",
    fontSize: 14,
    lineHeight: 14,
  },
  codeText: {
    fontSize: 48,
    fontWeight: "bold",
    letterSpacing: 5,
    color: "#064752",
    marginVertical: 20,
    textAlign: "center",
  },
  waitingText: {
    color: "#516171",
    marginBottom: 24,
    textAlign: "center",
  },
  input: {
    fontFamily: "Afacad",
    height: 60,
    width: "100%",
    borderColor: "#C6D1D2",
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 24,
    marginBottom: 16,
    fontSize: 24,
    textAlign: "center",
    letterSpacing: 3,
    backgroundColor: "#F5F6F6",
  },
  buttonContainer: {
    width: "100%",
    alignItems: "center",
    gap: 10,
  },
  actionButton: {
    marginTop: 12,
    marginBottom: 8,
  },
  waitingIndicator: {
    marginVertical: 20,
  },
});
