import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";
import InputText from "../components/InputText";
import PrimaryButton from "../components/PrimaryButton";
import AppText, { HeadingText } from "../components/AppText";
import BackIcon from "../../assets/Icons/Back.svg";
import UserIcon from "../../assets/Icons/User.svg";

// A temporary list of questions.
const QUESTIONS = [
  "What is your partner's go-to comfort movie?",
  "What is your partner's favorite meal?",
  "What is a habit your partner has that makes you smile?",
  "What is your partner's dream vacation destination?",
];
const ANSWERED_COLOR = "#FF0093";
const PENDING_COLOR = "#8A999C";

export default function QAScreen({ route, navigation }) {
  const { pairingId, userId, partnerId, onComplete } = route.params;
  const returnToPet = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("HomePetScreen");
    }
  };

  const [pairingData, setPairingData] = useState(null);
  const [myAnswerInput, setMyAnswerInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);

  //both users see the same question and answers at the same time.
  useEffect(() => {
    const pairingRef = doc(db, "pairings", pairingId);

    const unsubscribe = onSnapshot(pairingRef, async (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();

        // If there isn't a question chosen yet, picks a random one and saves it to the database
        if (!data.qaSession) {
          const randomQ =
            QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
          await updateDoc(pairingRef, {
            qaSession: {
              question: randomQ,
              answers: {},
            },
          });
        } else {
          setPairingData(data);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [pairingId]);

  // Figure out who has answered based on the database data
  const qaSession = pairingData?.qaSession;
  const answers = qaSession?.answers ?? {};
  const myAnswer = answers[userId];
  const partnerAnswer = partnerId ? answers[partnerId] : null;

  const hasAnswered = !!myAnswer;
  const partnerHasAnswered = !!partnerAnswer;
  const bothAnswered = hasAnswered && partnerHasAnswered;

  // Save the user's typed answer to the database.
  const handleSubmitAnswer = async () => {
    if (!myAnswerInput.trim()) return; // Don't submit if the box is empty

    const pairingRef = doc(db, "pairings", pairingId);
    await updateDoc(pairingRef, {
      [`qaSession.answers.${userId}`]: myAnswerInput.trim(),
    });
  };

  // give exp when both users answer
  const handleCompleteTask = async () => {
    if (completing) return;
    setCompleting(true);

    try {
      // Clear the current question from the database
      const pairingRef = doc(db, "pairings", pairingId);
      await updateDoc(pairingRef, { qaSession: null });

      if (onComplete) {
        await onComplete();
      }

      Alert.alert("Task completed!", "Your pet received EXP and health.");
      navigation.navigate("HomePetScreen");
    } catch (error) {
      console.error("Error completing QA task:", error);
      Alert.alert("Unable to complete task", error.message);
    } finally {
      setCompleting(false);
    }
  };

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

        {loading || !qaSession ? (
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color={ANSWERED_COLOR} />
            <AppText style={styles.loadingText}>
              Loading your question...
            </AppText>
          </View>
        ) : (
          <>
            <HeadingText style={styles.title}>Q&A</HeadingText>

            <View style={styles.questionCard}>
              <AppText style={styles.questionText}>
                {qaSession.question}
              </AppText>
            </View>

            {!hasAnswered && (
              <View style={styles.formContainer}>
                <InputText
                  label="Your answer"
                  placeholder="Type your answer..."
                  value={myAnswerInput}
                  onChangeText={setMyAnswerInput}
                  multiline
                  style={styles.answerInput}
                />
                <PrimaryButton
                  title="Submit"
                  onPress={handleSubmitAnswer}
                  disabled={!myAnswerInput.trim()}
                  style={styles.submitButton}
                />
              </View>
            )}

            <View style={styles.answersSection}>
              <HeadingText style={styles.sectionTitle}>
                Answer status
              </HeadingText>
              <View style={styles.answerRow}>
                <UserIcon
                  width={32}
                  height={33}
                  fill={hasAnswered ? ANSWERED_COLOR : PENDING_COLOR}
                />
                <View style={styles.answerContent}>
                  <AppText style={styles.answerLabel}>You</AppText>
                  <AppText
                    style={[
                      styles.answerText,
                      !hasAnswered && styles.pendingText,
                    ]}
                  >
                    {hasAnswered ? myAnswer : "Waiting for your answer"}
                  </AppText>
                </View>
              </View>

              <View style={styles.answerRow}>
                <UserIcon
                  width={32}
                  height={33}
                  fill={partnerHasAnswered ? ANSWERED_COLOR : PENDING_COLOR}
                />
                <View style={styles.answerContent}>
                  <AppText style={styles.answerLabel}>Partner</AppText>
                  <AppText
                    style={[
                      styles.answerText,
                      !partnerHasAnswered && styles.pendingText,
                    ]}
                  >
                    {partnerHasAnswered ? partnerAnswer : "Pending..."}
                  </AppText>
                </View>
              </View>
            </View>

            {hasAnswered && (
              <PrimaryButton
                title={completing ? "Completing..." : "Complete Task"}
                disabled={!bothAnswered || completing}
                onPress={handleCompleteTask}
                style={styles.completeButton}
              />
            )}
          </>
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
  loadingContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: "#41615E",
  },
  title: {
    fontSize: 32,
    color: "#064752",
    textAlign: "center",
  },
  questionCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#C6D1D2",
    borderRadius: 14,
    padding: 18,
  },
  questionText: {
    fontSize: 20,
    lineHeight: 28,
    color: "#064752",
  },
  formContainer: {
    gap: 8,
  },
  answerInput: {
    minHeight: 112,
    paddingVertical: 12,
    textAlignVertical: "top",
    color: "#064752",
    borderColor: "#C6D1D2",
    backgroundColor: "#FFFFFF",
  },
  submitButton: {
    width: "100%",
    marginVertical: 4,
  },
  answersSection: {
    gap: 10,
  },
  sectionTitle: {
    color: "#064752",
    fontSize: 18,
  },
  answerContent: {
    flex: 1,
  },
  answerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#C6D1D2",
    padding: 14,
    borderRadius: 12,
  },
  answerLabel: {
    color: "#41615E",
    fontSize: 14,
    fontWeight: "bold",
  },
  answerText: {
    fontSize: 16,
    lineHeight: 22,
    color: "#064752",
  },
  pendingText: {
    color: PENDING_COLOR,
    fontStyle: "italic",
    fontFamily: "Afacad-Italic",
    fontWeight: "400",
  },
  completeButton: {
    width: "100%",
    marginVertical: 4,
  },
});
