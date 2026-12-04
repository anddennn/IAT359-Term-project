import { useEffect, useRef, useState } from "react";
import {Alert, Animated, Image, PanResponder, ScrollView, StyleSheet, TouchableOpacity,View,} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AppText, { HeadingText } from "../components/AppText";
import PrimaryButton from "../components/PrimaryButton";
import BackIcon from "../../assets/Icons/Back.svg";
import { getPetSprite } from "../utils/petEvolution";

const PETS_REQUIRED = 5;
const SWIPE_THRESHOLD = 45; // px of movement needed to count one pet stroke
const ACCENT_COLOR = "#FF0093";
const MUTED_COLOR = "#41615E";
const BORDER_COLOR = "#C6D1D2";

export default function PlayTaskScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { onComplete, petStage, petHealthRatio = 1 } = route.params ?? {};

  const [petCount, setPetCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const petCountRef = useRef(0);
  const submittingRef = useRef(false);
  const strokeCountedRef = useRef(false);
  const bounceAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    petCountRef.current = petCount;
  }, [petCount]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  const returnToPet = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("HomePetScreen");
    }
  };

  const triggerBounce = () => {
    Animated.sequence([
      Animated.spring(bounceAnim, {
        toValue: 1.12,
        friction: 4,
        tension: 160,
        useNativeDriver: true,
      }),
      Animated.spring(bounceAnim, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const recordPetStroke = async () => {
    if (submittingRef.current || petCountRef.current >= PETS_REQUIRED) return;

    const nextCount = petCountRef.current + 1;
    petCountRef.current = nextCount;
    setPetCount(nextCount);
    triggerBounce();

    if (nextCount >= PETS_REQUIRED) {
      submittingRef.current = true;
      setSubmitting(true);
      try {
        if (onComplete) {
          await onComplete();
        }
        Alert.alert("Task completed!", "Your pet received EXP and health.");
        returnToPet();
      } catch (error) {
        console.error("Error completing play task:", error);
        Alert.alert("Unable to complete task", error.message);
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !submittingRef.current,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        !submittingRef.current &&
        (Math.abs(gestureState.dx) > 6 || Math.abs(gestureState.dy) > 6),
      onPanResponderGrant: () => {
        strokeCountedRef.current = false;
      },
      onPanResponderMove: (_, gestureState) => {
        if (strokeCountedRef.current || submittingRef.current) return;

        const distance = Math.hypot(gestureState.dx, gestureState.dy);
        if (distance >= SWIPE_THRESHOLD) {
          strokeCountedRef.current = true;
          recordPetStroke();
        }
      },
      onPanResponderRelease: () => {
        strokeCountedRef.current = false;
      },
      onPanResponderTerminate: () => {
        strokeCountedRef.current = false;
      },
    }),
  ).current;

  const clampedCount = Math.min(petCount, PETS_REQUIRED);
  const progressPercent = (clampedCount / PETS_REQUIRED) * 100;

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Pattern-Cyan.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back to pet"
          onPress={returnToPet}
          activeOpacity={0.8}
          style={styles.backButton}
        >
          <BackIcon width={32} height={32} />
        </TouchableOpacity>

        <HeadingText style={styles.title}>Play</HeadingText>

        <View style={styles.promptCard}>
          <AppText style={styles.promptText}>
            Swipe across Mao {PETS_REQUIRED} times to pet and play together.
          </AppText>
        </View>

        <View
          {...panResponder.panHandlers}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Pet Mao by swiping"
          style={styles.stageCard}
        >
          <Animated.View style={{ transform: [{ scale: bounceAnim }] }}>
            <Image
              source={getPetSprite(petStage, petHealthRatio)}
              style={styles.sprite}
              resizeMode="contain"
            />
          </Animated.View>
          <AppText style={styles.stageHint}>
            {submitting
              ? "Completing play session..."
              : "Drag your finger across Mao"}
          </AppText>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <HeadingText style={styles.sectionTitle}>Petting progress</HeadingText>
            <AppText style={styles.countText}>
              {clampedCount} / {PETS_REQUIRED}
            </AppText>
          </View>

          <View style={styles.track}>
            <View
              style={[styles.fill, { width: `${progressPercent}%` }]}
            />
          </View>
        </View>

        {petCount > 0 && !submitting && (
          <PrimaryButton
            title="Reset Swipes"
            onPress={() => {
              petCountRef.current = 0;
              strokeCountedRef.current = false;
              setPetCount(0);
            }}
            style={styles.resetButton}
          />
        )}
      </ScrollView>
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
    height: "100%",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    gap: 16,
  },
  backButton: {
    alignSelf: "flex-start",
    padding: 4,
  },
  title: {
    fontSize: 32,
    color: "#064752",
    textAlign: "center",
  },
  promptCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    padding: 18,
  },
  promptText: {
    fontSize: 18,
    lineHeight: 26,
    color: "#064752",
  },
  stageCard: {
    width: "100%",
    minHeight: 230,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: BORDER_COLOR,
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  sprite: {
    width: 165,
    height: 165,
  },
  stageHint: {
    fontSize: 15,
    color: MUTED_COLOR,
    textAlign: "center",
  },
  statusCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  statusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: "#064752",
    fontSize: 18,
  },
  countText: {
    color: MUTED_COLOR,
    fontSize: 15,
    fontWeight: "bold",
  },
  track: {
    width: "100%",
    height: 14,
    backgroundColor: "#E8EFF0",
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: ACCENT_COLOR,
    borderRadius: 999,
  },
  resetButton: {
    width: "100%",
    marginVertical: 4,
  },
});