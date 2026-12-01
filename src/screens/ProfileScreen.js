import { useEffect, useState } from "react";
import { Alert, Image, StyleSheet, Text, View } from "react-native";
import { signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import PrimaryButton from "../components/PrimaryButton";

export default function ProfileScreen() {
  const user = auth.currentUser;
  const [pairedWith, setPairedWith] = useState(null);
  const [pairingLoading, setPairingLoading] = useState(true);
  const [pairingError, setPairingError] = useState(false);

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

  return (
    <View style={styles.container}>
      <View style={styles.profileContent}>
        <Text style={styles.header}>Profile</Text>

        <Image
          source={require("../../assets/BG/placeholder.png")}
          style={styles.profileImage}
          resizeMode="cover"
          accessibilityLabel="Profile picture"
        />

        <View style={styles.detailsCard}>
          <View style={styles.detail}>
            <Text style={styles.label}>User ID</Text>
            <Text style={styles.value}>{user?.uid ?? "Unavailable"}</Text>
          </View>

          <View style={styles.detail}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{user?.email ?? "Unavailable"}</Text>
          </View>

          <View style={[styles.detail, styles.lastDetail]}>
            <Text style={styles.label}>Paired with</Text>
            <Text style={styles.value}>
              {pairingError
                ? "Couldn't load partner information"
                : pairingLoading
                  ? "Loading..."
                  : (pairedWith ?? "Not paired")}
            </Text>
          </View>
        </View>
      </View>

      <PrimaryButton
        title="Sign out"
        color="#DC143C"
        onPress={handleLogout}
        width="100%"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 24,
    backgroundColor: "#f2f2f2",
  },
  profileContent: {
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
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 4,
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
});
