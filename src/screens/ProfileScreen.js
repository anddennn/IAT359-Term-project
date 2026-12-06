import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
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
  DEFAULT_FONT_SCALE,
  HeadingText,
  LabelText,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
  useFontScaleSettings,
} from "../components/AppText";
import { PET_STAGES } from "../utils/petEvolution";

export default function ProfileScreen() {
  // Grab the currently logged-in user from Firebase auth state
  const user = auth.currentUser;
  
  // Profile state for user pairing and administrative resets
  const [pairedWith, setPairedWith] = useState(null);
  const [pairingLoading, setPairingLoading] = useState(true);
  const [pairingError, setPairingError] = useState(false);
  const [resettingPet, setResettingPet] = useState(false);

  // Custom hook for managing dynamic font scaling settings across the app
  const {
    fontScale,
    setFontScale,
    isFontScaleLoaded,
    fontScaleStorageError,
  } = useFontScaleSettings();

  // Keep a real-time snapshot listener on the current user's profile doc to sync pairing state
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

  // Firebase auth sign-out flow
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
      Alert.alert("Sign out failed", error.message);
    }
  };

  // Resets pet evolution and EXP inside a Firestore transaction to prevent race conditions between partners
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

        // Reset the pet to initial stage while preserving existing structure properties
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

  // Confirmation modal before performing destructive pet reset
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

  // Persists the newly selected text scale factor to device storage
  const saveFontScale = async (nextScale) => {
    if (!isFontScaleLoaded) return;

    try {
      await setFontScale(nextScale);
    } catch {
      Alert.alert(
        "Font size not saved",
        "The new size is active for this session, but could not be saved on this device.",
      );
    }
  };

  // Nudges font scaling up or down within strict bounds
  const adjustFontScale = (change) => {
    // Avoid floating point rounding bugs (e.g. 1.1000000000000001)
    const nextScale = Math.round((fontScale + change) * 10) / 10;
    if (nextScale >= MIN_FONT_SCALE && nextScale <= MAX_FONT_SCALE) {
      saveFontScale(nextScale);
    }
  };

  return (
    <View style={styles.container}>
      {/* Background graphic */}
      <Image
        source={require("../../assets/BG/Pattern-Cyan.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />
      <ScrollView
        style={styles.profileScroll}
        contentContainerStyle={styles.profileContent}
      >
        <HeadingText style={styles.header}>Profile</HeadingText>

        <Image
          source={require("../../assets/BG/placeholder.png")}
          style={styles.profileImage}
          resizeMode="cover"
          accessibilityLabel="Profile picture"
        />

        {/* User Account Info Section */}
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

        {/* Accessibility & Typography Settings Card */}
        <View style={styles.fontSizeCard}>
          <View style={styles.fontSizeHeadingRow}>
            <View style={styles.fontSizeDescriptionContainer}>
              <HeadingText style={styles.fontSizeTitle}>Text size</HeadingText>
              <AppText style={styles.fontSizeDescription}>
                Changes text throughout this app on this device.
              </AppText>
            </View>
            <AppText style={styles.fontSizePercentage}>
              {isFontScaleLoaded ? `${Math.round(fontScale * 100)}%` : "..."}
            </AppText>
          </View>

          <View style={styles.fontSizeControls}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Decrease app text size"
              onPress={() => adjustFontScale(-0.1)}
              disabled={!isFontScaleLoaded || fontScale <= MIN_FONT_SCALE}
              style={[
                styles.fontSizeButton,
                (!isFontScaleLoaded || fontScale <= MIN_FONT_SCALE) &&
                  styles.fontSizeButtonDisabled,
              ]}
            >
              <ButtonText style={styles.fontSizeButtonText}>A-</ButtonText>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Reset app text size to default"
              onPress={() => saveFontScale(DEFAULT_FONT_SCALE)}
              disabled={
                !isFontScaleLoaded ||
                (fontScale === DEFAULT_FONT_SCALE && !fontScaleStorageError)
              }
              style={[
                styles.fontSizeButton,
                styles.fontSizeResetButton,
                (!isFontScaleLoaded ||
                  (fontScale === DEFAULT_FONT_SCALE &&
                    !fontScaleStorageError)) &&
                  styles.fontSizeButtonDisabled,
              ]}
            >
              <ButtonText style={styles.fontSizeButtonText}>Default</ButtonText>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Increase app text size"
              onPress={() => adjustFontScale(0.1)}
              disabled={!isFontScaleLoaded || fontScale >= MAX_FONT_SCALE}
              style={[
                styles.fontSizeButton,
                (!isFontScaleLoaded || fontScale >= MAX_FONT_SCALE) &&
                  styles.fontSizeButtonDisabled,
              ]}
            >
              <ButtonText style={styles.fontSizeButtonText}>A+</ButtonText>
            </TouchableOpacity>
          </View>

          {/* Dynamic text preview that re-renders according to selected scale */}
          <AppText style={styles.fontSizePreview}>
            Preview: Mao is happy!
          </AppText>
          {fontScaleStorageError && (
            <AppText style={styles.fontSizeError}>
              Unable to access the saved font size. Changes may not persist
              after closing the app.
            </AppText>
          )}
        </View>

        {/* Developer / Debug Actions */}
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

        {/* Account Sign Out Action */}
        <PrimaryButton
          title="Sign out"
          color="#DC143C"
          onPress={handleLogout}
          width="100%"
        />
      </ScrollView>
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
  profileScroll: {
    flex: 1,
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
  fontSizeCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderColor: "#C6D1D2",
    borderWidth: 3,
    borderRadius: 10,
    padding: 16,
    marginVertical: 8,
    gap: 12,
  },
  fontSizeHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  fontSizeDescriptionContainer: {
    flex: 1,
  },
  fontSizeTitle: {
    fontSize: 18,
    color: "#1E3A5F",
  },
  fontSizeDescription: {
    color: "#68788C",
  },
  fontSizePercentage: {
    color: "#064752",
    fontWeight: "bold",
  },
  fontSizeControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  fontSizeButton: {
    minHeight: 44,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D5F2EF",
    borderColor: "#84A6B7",
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  fontSizeResetButton: {
    backgroundColor: "#FFFFFF",
  },
  fontSizeButtonDisabled: {
    opacity: 0.45,
  },
  fontSizeButtonText: {
    color: "#064752",
  },
  fontSizePreview: {
    color: "#1E293B",
  },
  fontSizeError: {
    color: "#A12626",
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