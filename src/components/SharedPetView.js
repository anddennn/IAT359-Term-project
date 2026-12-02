import { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

import ProgressBar from "./ProgressBar";
import ActivityListItem from "./ActivityListItem";
import AppText, { HeadingText } from "./AppText";
import RefreshIcon from "../../assets/Icons/Refresh.svg";
import {
  getMaxExpForStage,
  getNextPetStage,
  getPetSprite,
  getPetStage,
  PET_STAGES,
} from "../utils/petEvolution";

const MAX_HEALTH_SECONDS = 60; // Dictates how many seconds it takes for health to go down
const ACTIVITY_EXP_REWARD = 10;
const ACTIVITY_HP_REWARD = 15;
const ACTIVITY_NAMES = ["Q&A", "Camera", "Voice Notes", "Play"]; // hard coded list of activities

// Initialize activities list
const createActivities = () =>
  ACTIVITY_NAMES.map((name) => ({
    key: name,
    value: name,
    completed: false,
  }));

// Initialize pet
const createPet = () => ({
  stage: PET_STAGES.EGG,
  exp: 0,
  health: MAX_HEALTH_SECONDS,
});

export default function SharedPetView({
  //props are used to differentiate between home and pet view
  showPartnerId = false,
  showPartnerActivities = false,
  readOnly = false,
}) {
  const navigation = useNavigation();

  // User stuff
  const userId = auth.currentUser?.uid;
  const [account, setAccount] = useState(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState(false);

  const [activities, setActivities] = useState([]); // will hold activity list

  // Pet stuff
  const [petSnapshot, setPetSnapshot] = useState(null);
  const [petError, setPetError] = useState(false);
  const evolutionNavigationStarted = useRef(false);

  // For timer
  const [now, setNow] = useState(0);

  // Account listener to store account data and reads pairingID
  useEffect(() => {
    if (!userId) {
      return;
    }
    return onSnapshot(
      doc(db, "users", userId), // Basically if the user exists or if the pairing exists
      (userSnapshot) => {
        setAccount(userSnapshot.exists() ? userSnapshot.data() : null);
        setAccountLoading(false);
        setAccountError(false);
      },
      (error) => {
        console.error("Error fetching account pairing:", error);
        setAccountLoading(false);
        setAccountError(true);
      },
    );
  }, [userId]);

  const activityUserId = showPartnerActivities ? account?.pairedWith : userId;
  // Account listener to store/make individual user activities
  useEffect(() => {
    if (!activityUserId) return;

    const userRef = doc(db, "users", activityUserId);

    return onSnapshot(userRef, (userSnapshot) => {
      if (!userSnapshot.exists()) return;

      const userData = userSnapshot.data();

      // If activities don't exist yet, initialize them
      if (!userData.activities) {
        updateDoc(userRef, {
          activities: createActivities(),
        });
      } else {
        setActivities(userData.activities);
      }
    });
  }, [activityUserId]);

  const pairingId = account?.pairingId ?? null;
  const hasCurrentPet = petSnapshot?.pairingId === pairingId;
  const pet = hasCurrentPet ? petSnapshot.pet : null;
  const lastUpdated = petSnapshot?.updatedAt?.toMillis?.() ?? now;
  const elapsedSeconds = Math.floor(Math.max(now - lastUpdated, 0) / 1000);
  const health = Math.max(
    (pet?.health ?? MAX_HEALTH_SECONDS) - elapsedSeconds,
    0,
  );
  const petStage = getPetStage(pet);
  const maxExp = getMaxExpForStage(petStage);
  const canEvolve =
    !readOnly &&
    getNextPetStage(petStage) !== null &&
    (pet?.exp ?? 0) >= maxExp &&
    health > 0;

  // Pairing listener that watches 'pairings' document and stores shared pet state.
  useEffect(() => {
    if (!pairingId) return;

    const pairingRef = doc(db, "pairings", pairingId);
    let initializing = false;

    // Checks the current snapshot of the pet to either get dta of an existing pet or create a new one
    return onSnapshot(
      pairingRef,
      (pairingSnapshot) => {
        if (!pairingSnapshot.exists()) {
          setPetError(true);
          return;
        }

        const pairingData = pairingSnapshot.data();
        if (pairingData.pet) {
          setPetSnapshot({
            pairingId,
            pet: pairingData.pet,
            updatedAt: pairingData.petUpdatedAt,
          });
          setPetError(false);
          return;
        }

        if (initializing) return;

        // Initialization to create a pet or update a pet based off of data
        initializing = true;
        runTransaction(db, async (transaction) => {
          const currentPairing = await transaction.get(pairingRef);
          if (currentPairing.exists() && !currentPairing.data().pet) {
            transaction.update(pairingRef, {
              pet: createPet(),
              petUpdatedAt: serverTimestamp(),
            });
          }
        }).catch((error) => {
          console.error("Error initializing shared pet:", error);
          initializing = false;
          setPetError(true);
        });
      },
      (error) => {
        console.error("Error fetching shared pet:", error);
        setPetError(true);
      },
    );
  }, [pairingId]);

  // Timer Listener
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const updatePet = async (update) => {
    if (!pairingId) {
      throw new Error("This account is not paired.");
    }

    const pairingRef = doc(db, "pairings", pairingId);
    return runTransaction(db, async (transaction) => {
      const pairingSnapshot = await transaction.get(pairingRef);
      if (!pairingSnapshot.exists() || !pairingSnapshot.data().pet) {
        throw new Error("The shared pet is not available.");
      }

      const pairingData = pairingSnapshot.data();
      const lastUpdated = pairingData.petUpdatedAt?.toMillis?.() ?? now;
      const elapsedSeconds = Math.floor(Math.max(now - lastUpdated, 0) / 1000);
      const currentPet = {
        ...pairingData.pet,
        health: Math.max(pairingData.pet.health - elapsedSeconds, 0),
      };
      const nextPet = update(currentPet);

      if (nextPet) {
        transaction.update(pairingRef, {
          pet: nextPet,
          petUpdatedAt: serverTimestamp(),
        });
        return true;
      }
      return false;
    });
  };

  const handleUpdateError = (error) => {
    console.error("Error updating shared pet:", error);
    Alert.alert("Unable to update pet", error.message);
  };

  // Activity functions:
  // - handleRefreshActivities resets the task list
  // - handleCompleteActivities marks activities as completed
  // - handleTaskPress identifies which task is pressed and navigates as such

  const handleRefreshActivities = () => {
    const userRef = doc(db, "users", userId);
    updateDoc(userRef, { activities: createActivities() }).catch(
      handleUpdateError,
    );
  };

  const handleCompleteActivity = async (key) => {
    const activity = activities.find((item) => item.key === key);

    if (!activity || activity.completed) return;

    // Update shared pet exp and health
    await updatePet((pet) => ({
      ...pet,
      exp: Math.min(
        pet.exp + ACTIVITY_EXP_REWARD,
        getMaxExpForStage(getPetStage(pet)),
      ),
      health: Math.min(pet.health + ACTIVITY_HP_REWARD, MAX_HEALTH_SECONDS),
    }));

    // Update ONLY CURRENT USER activities
    const userRef = doc(db, "users", userId);

    await updateDoc(userRef, {
      activities: activities.map((item) =>
        item.key === key ? { ...item, completed: true } : item,
      ),
    });
  };

  // Handler for 'go to task' or 'complete buttons'
  const handleTaskPress = (key) => {
    if (key === "Q&A") {
      navigation.navigate("QAScreen", {
        pairingId,
        userId,
        partnerId: account?.pairedWith,
        onComplete: () => handleCompleteActivity(key),
      });
    } else if (key === "Camera") {
      navigation.navigate("CameraTaskScreen", {
        onComplete: () => handleCompleteActivity(key),
        petStage,
        petHealthRatio: health / MAX_HEALTH_SECONDS,
      });
    } else if (key === "Play") {
      navigation.navigate("PlayTaskScreen", {
        onComplete: () => handleCompleteActivity(key),
        petStage,
        petHealthRatio: health / MAX_HEALTH_SECONDS,
      });
    } else if (key === "Voice Notes") {
      navigation.navigate("VoiceNotesScreen", {
        onComplete: () => handleCompleteActivity(key),
        pairingId,
        userId,
        petHealthRatio: health / MAX_HEALTH_SECONDS,
      });
    } else {
      handleCompleteActivity(key).catch(handleUpdateError);
    }
  };

  const displayId = showPartnerId ? account?.pairedWith : userId;
  const title = displayId ?? (showPartnerId ? "Partner ID" : "User ID");

  useEffect(() => {
    if (!canEvolve) {
      evolutionNavigationStarted.current = false;
      return;
    }

    if (!evolutionNavigationStarted.current && pairingId) {
      evolutionNavigationStarted.current = true;

      navigation.navigate("EvolutionScreen", {
        pairingId,
        stage: petStage,
      });
    }
  }, [canEvolve, navigation, pairingId, petStage]);

  const incompleteActivities = activities.filter(
    (activity) => !activity.completed,
  );
  //Loading and error messages///////////////////////
  const message = !userId
    ? "User is unavailable."
    : accountLoading
      ? "Loading pairing..."
      : accountError
        ? "Unable to load pairing."
        : !pairingId
          ? "Pair with another user to share a pet."
          : petError
            ? "Unable to load the shared pet."
            : !pet
              ? "Loading shared pet..."
              : null;
  ////////////////////////////////////////////////////////

  ////////////////////////// RENDERING VIEW ///////////////////////

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <HeadingText style={styles.header}>Mao</HeadingText>
        <AppText numberOfLines={1} ellipsizeMode="tail" style={styles.userId}>
          userID: {title}
        </AppText>
      </View>
      {message ? (
        <AppText>{message}</AppText>
      ) : (
        <>
          <View style={styles.barContainer}>
            <ProgressBar
              label="Exp"
              value={Math.min(pet?.exp ?? 0, maxExp)}
              max={maxExp}
            />
            <ProgressBar label="Hp" value={health} max={MAX_HEALTH_SECONDS} />
          </View>

          {!readOnly && (
            <View style={styles.refreshRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Refresh activities"
                onPress={handleRefreshActivities}
                activeOpacity={0.8}
                style={styles.refreshButton}
              >
                <LinearGradient
                  colors={["#84A6B7", "#2C4852"]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.refreshGradient}
                >
                  <RefreshIcon width={26} height={26} />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.spriteStage}>
            <Image
              source={getPetSprite(petStage, health / MAX_HEALTH_SECONDS)}
              style={styles.petSprite}
              resizeMode="contain"
              accessible
              accessibilityLabel="Mao, the shared pet"
            />
          </View>

          <View style={styles.activityContainer}>
            <HeadingText style={styles.activityHeading}>
              Your tasks:
            </HeadingText>

            <FlatList
              style={styles.list}
              contentContainerStyle={styles.listContent}
              data={incompleteActivities}
              keyExtractor={(activity) => activity.key}
              renderItem={({ item }) => {
                const isNavigable = item.key === "Camera" || item.key === "Q&A" || item.key === "Play" || item.key === "Voice Notes";
                return (
                  <ActivityListItem
                    label={item.value}
                    readOnly={readOnly}
                    isNavigable={isNavigable}
                    expReward={ACTIVITY_EXP_REWARD}
                    hpReward={ACTIVITY_HP_REWARD}
                    onAction={() =>
                      isNavigable
                        ? handleTaskPress(item.key)
                        : handleCompleteActivity(item.key).catch(
                            handleUpdateError,
                          )
                    }
                  />
                );
              }}
            />
          </View>
        </>
      )}
    </View>
  );
}

/////////////////////// STYLES //////////////////////////////////////

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "stretch",
    paddingHorizontal: 16,
    paddingTop: 64,
    paddingBottom: 8,
    gap: 4,
  },
  barContainer: {
    width: "100%",
    flexDirection: "column",
    gap: 8,
  },
  headerRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  refreshRow: {
    width: "100%",
    alignItems: "flex-end",
    marginTop: 12,
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderWidth: 3,
    borderColor: "#3D3D3D",
    borderRadius: 9,
    overflow: "hidden",
  },
  refreshGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    color: "#064752",
    fontSize: 30,
    fontWeight: "bold",
    lineHeight: 36,
  },
  userId: {
    flexShrink: 1,
    maxWidth: "70%",
    color: "#064752",
    fontSize: 9,
    lineHeight: 12,
    textAlign: "right",
  },
  spriteStage: {
    width: "100%",
    height: 270,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 12,
  },
  petSprite: {
    width: 160,
    height: 160,
  },
  activityContainer: {
    flex: 1,
    width: "100%",
    flexDirection: "column",
    gap: 4,
    marginTop: 8,
    minHeight: 0,
  },
  list: {
    flex: 1,
    width: "100%",
  },
  listContent: {
    paddingHorizontal: 2,
    paddingBottom: 12,
  },
  activityHeading: {
    fontSize: 16,
    color: "#064752",
  },
});
