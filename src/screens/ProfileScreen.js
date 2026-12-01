import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { signOut } from "firebase/auth";
import { doc, onSnapshot, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import PrimaryButton from "../components/PrimaryButton";
import AppText, {
  ButtonText,
  HeadingText,
  LabelText,
} from "../components/AppText";
import { PET_STAGES } from "../utils/petEvolution";

export default function ProfileScreen() {
  const user = auth.currentUser;
  const [pairedWith, setPairedWith] = useState(null);
  const [pairingLoading, setPairingLoading] = useState(true);
  const [pairingError, setPairingError] = useState(false);
  const [resettingPet, setResettingPet] = useState(false);

  useEffect(() => {
    if (!user?.uid) {
      setPairingLoading(false);
      return;
    }

    return onSnapshot(
      doc(db, "users", user.uid),
      (userSnapshot) => {
        const partnerId = userSnapshot.exists()
          ? userSnapshot.data().pairedWith
          : null;
        setPairedWith(typeof partnerId === "string" ? partnerId : null);
        setPairingLoading(false);
        setPairingError(false);
      },
      (error) => {
        console.error("Error fetching profile pairing:", error);
        setPairingLoading(false);
        setPairingError(true);
      },
    );
  }, [user?.uid]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
      Alert.alert("Sign out failed", error.message);
    }
  };

  const handleResetPet = async () => {
    if (!user?.uid) {
      Alert.alert("Unable to reset pet", "You need to be signed in.");
      return;
    }

    setResettingPet(true);
    try {
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, "users", user.uid);
        const userSnapshot = await transaction.get(userRef);
        if (!userSnapshot.exists()) {
          throw new Error("Your account information is not available.");
        }

        const pairingId = userSnapshot.data().pairingId;
        if (typeof pairingId !== "string" || !pairingId) {
          throw new Error("You need to be paired to reset the shared pet.");
        }

        const pairingRef = doc(db, "pairings", pairingId);
        const pairingSnapshot = await transaction.get(pairingRef);
        const pet = pairingSnapshot.data()?.pet;

        if (!pairingSnapshot.exists() || !pet) {
          throw new Error("The shared pet is not available.");
        }

        transaction.update(pairingRef, {
          pet: {
            ...pet,
            stage: PET_STAGES.EGG,
            exp: 0,
          },
        });
      });

      Alert.alert(
        "Pet reset",
        "The shared pet is back to Egg form with 0 EXP for you and your partner.",
      );
    } catch (error) {
      console.error("Error resetting shared pet:", error);
      Alert.alert("Unable to reset pet", error.message || "Please try again.");
    } finally {
      setResettingPet(false);
    }
  };

  const confirmResetPet = () => {
    if (resettingPet) return;

    Alert.alert(
      "Reset shared pet?",
      "This will return the pet to Egg form and set EXP to 0 for both you and your partner. Tap Reset Pet to confirm.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset Pet",
          style: "destructive",
          onPress: handleResetPet,
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Pattern-Cyan.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />
      <View style={styles.profileContent}>
        <HeadingText style={styles.header}>Profile</HeadingText>

        <Image
          source={require("../../assets/BG/placeholder.png")}
          style={styles.profileImage}
          resizeMode="cover"
          accessibilityLabel="Profile picture"
        />

        <View style={styles.detailsCard}>
          <View style={styles.detail}>
            <LabelText style={styles.label}>User ID</LabelText>
            <AppText style={styles.value}>{user?.uid ?? "Unavailable"}</AppText>
          </View>

          <View style={styles.detail}>
            <LabelText style={styles.label}>Email</LabelText>
            <AppText style={styles.value}>
              {user?.email ?? "Unavailable"}
            </AppText>
          </View>

          <View style={[styles.detail, styles.lastDetail]}>
            <LabelText style={styles.label}>Paired with</LabelText>
            <AppText style={styles.value}>
              {pairingError
                ? "Couldn't load partner information"
                : pairingLoading
                  ? "Loading..."
                  : (pairedWith ?? "Not paired")}
            </AppText>
          </View>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Reset shared pet to Egg and clear EXP"
          onPress={confirmResetPet}
          disabled={resettingPet}
          activeOpacity={0.85}
          style={[
            styles.debugButton,
            resettingPet && styles.debugButtonDisabled,
          ]}
        >
          <LinearGradient
            colors={["#666666", "#171717"]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.debugButtonGradient}
          >
            <ButtonText style={styles.debugButtonText}>
              {resettingPet ? "Resetting..." : "Reset Pet (Debug)"}
            </ButtonText>
          </LinearGradient>
        </TouchableOpacity>
        <PrimaryButton
          title="Sign out"
          color="#DC143C"
          onPress={handleLogout}
          width="100%"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    backgroundColor: "#f2f2f2",
  },
  profileContent: {
    paddingHorizontal: 24,
    paddingVertical: 64,
    alignItems: "center",
  },
  header: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#1E3A5F",
    marginBottom: 24,
  },
  profileImage: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    marginBottom: 28,
  },
  detailsCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderColor: "#C6D1D2",
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 4,
  },
  debugButton: {
    width: "100%",
    borderWidth: 3,
    borderColor: "#3D3D3D",
    borderRadius: 10,
    overflow: "hidden",
    marginVertical: 8,
  },
  debugButtonDisabled: {
    opacity: 0.6,
  },
  debugButtonGradient: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  debugButtonText: {
    color: "#FFFFFF",
  },
  detail: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#DCE5F0",
  },
  lastDetail: {
    borderBottomWidth: 0,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#68788C",
    marginBottom: 6,
  },
  value: {
    fontSize: 15,
    color: "#1E293B",
  },
  BGimage: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "100%",
  },
});
