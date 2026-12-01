import { useState } from "react";
import { Alert, Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../firebaseConfig";

import PrimaryButton from "../components/PrimaryButton";
import { HeadingText } from "../components/AppText";
import BackIcon from "../../assets/Icons/Back.svg";
import {
  getMaxExpForStage,
  getNextPetStage,
  getPetStage,
  PET_STAGES,
} from "../utils/petEvolution"; //utils for the math (how much exp to next state etc)

const MAX_HEALTH_SECONDS = 60;
const EVOLUTION_SPRITES = {
  [PET_STAGES.EGG]: require("../../assets/Sprites/MaoEggCrack.png"),
  [PET_STAGES.BABY]: require("../../assets/Sprites/MaoBaby.png"),
};

export default function EvolutionScreen({ route }) {
  const navigation = useNavigation();
  const { pairingId, stage } = route.params ?? {};
  const nextStage = getNextPetStage(stage);

  console.log("Evolution screen opened");
  console.log("Pairing ID:", pairingId);
  console.log("Current stage:", stage);
  console.log("Next stage:", nextStage);

  const [isContinuing, setIsContinuing] = useState(false);

  const handleExit = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("HomePetScreen");
    }
  };

  const handleContinue = async () => {
    if (!pairingId || !nextStage) {
      Alert.alert("Unable to evolve Mao", "Evolution information is missing.");
      return;
    }

    setIsContinuing(true);
    try {
      const pairingRef = doc(db, "pairings", pairingId);

      await runTransaction(db, async (transaction) => {
        const pairingSnapshot = await transaction.get(pairingRef);
        const pairingData = pairingSnapshot.data();
        const pet = pairingData?.pet;

        if (!pairingSnapshot.exists() || !pet) {
          throw new Error("The shared pet is not available.");
        }

        const currentStage = getPetStage(pet);
        // The partner may have already committed this exact stage transition.
        if (currentStage === nextStage) return;

        if (
          currentStage !== stage ||
          (pet.exp ?? 0) < getMaxExpForStage(currentStage) ||
          getNextPetStage(currentStage) === null
        ) {
          throw new Error("Mao is no longer ready to evolve.");
        }

        transaction.update(pairingRef, {
          pet: {
            ...pet,
            stage: nextStage,
            exp: 0,
            health: MAX_HEALTH_SECONDS,
          },
          petUpdatedAt: serverTimestamp(),
        });
      });

      navigation.goBack();
    } catch (error) {
      console.error("Error evolving shared pet:", error);
      setIsContinuing(false);
      Alert.alert("Unable to evolve Mao", error.message || "Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Pattern-Pink.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Exit evolution screen"
        onPress={handleExit}
        disabled={isContinuing}
        activeOpacity={0.8}
        style={styles.exitButton}
      >
        <BackIcon width={26} height={26} />
      </TouchableOpacity>
      <View style={styles.content}>
        <HeadingText style={styles.title}>Mao is growing up!</HeadingText>
        <View style={styles.spriteArea}>
          <Image
            source={
              EVOLUTION_SPRITES[stage] ?? EVOLUTION_SPRITES[PET_STAGES.EGG]
            }
            style={styles.sprite}
            resizeMode="contain"
            accessible
            accessibilityLabel="Mao is evolving"
          />
        </View>
        <PrimaryButton
          title={isContinuing ? "Evolving..." : "Continue"}
          onPress={handleContinue}
          disabled={isContinuing}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  BGimage: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  exitButton: {
    position: "absolute",
    top: 44,
    left: 18,
    zIndex: 1,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 64,
  },
  title: {
    color: "#064752",
    fontSize: 24,
    lineHeight: 30,
    textAlign: "center",
  },
  spriteArea: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  sprite: {
    width: 128,
    height: 128,
  },
});
