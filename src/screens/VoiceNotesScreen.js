import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  useAudioRecorder,
} from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import { doc, deleteField, onSnapshot, updateDoc } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { db } from "../firebaseConfig";
import PrimaryButton from "../components/PrimaryButton";
import AppText, { HeadingText } from "../components/AppText";
import BackIcon from "../../assets/Icons/Back.svg";
import UserIcon from "../../assets/Icons/User.svg";

// UI accent colors for task completion states
const ANSWERED_COLOR = "#FF0093";
const PENDING_COLOR = "#8A999C";
const PROMPT_TEXT = "Send your partner a voice note!";

// Quick helper to format timer count into MM:SS display
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
};

// Convert stored audio file into base64 so we can push it straight into Firestore
const readAudioAsBase64 = async (uri) => {
  return await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
};

// Resolve standard URLs vs base64 blobs before sending to expo-audio player
const getPlaybackUri = async (audioData) => {
  if (!audioData) return null;
  
  // If it's already a local file path or web URL, player can read it directly
  if (audioData.startsWith("http") || audioData.startsWith("file://")) {
    return audioData;
  }
  
  // If it's raw base64 string from DB, dump it into cache first
  const tempUri = `${FileSystem.cacheDirectory}temp_voice_${Date.now()}.m4a`;
  await FileSystem.writeAsStringAsync(tempUri, audioData, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return tempUri;
};

// Toggle button component handling local & partner audio playback state
function AudioPlayButton({ isPlaying, onPress, label }) {
  return (
    <TouchableOpacity
      style={[styles.audioButton, isPlaying && styles.audioButtonPlaying]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.iconCircle, isPlaying && styles.iconCirclePlaying]}>
        <Ionicons
          name={isPlaying ? "pause" : "play"}
          size={13}
          color="#FFFFFF"
          // Slight visual adjustment to visually center the play triangle inside circle
          style={!isPlaying ? { marginLeft: 2 } : null}
        />
      </View>
      {label ? (
        <AppText
          style={[
            styles.audioButtonText,
            isPlaying && styles.audioButtonTextPlaying,
          ]}
        >
          {isPlaying ? "Pause" : label}
        </AppText>
      ) : null}
    </TouchableOpacity>
  );
}

export default function VoiceNotesScreen({ route, navigation }) {
  const { pairingId, userId, partnerId, onComplete } = route.params ?? {};

  // Safe fallback routing if screen was accessed directly without back history
  const returnToPet = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("HomePetScreen");
    }
  };

  // State management for Firebase sync, recorder, and active audio player
  const [pairingData, setPairingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [submittingNote, setSubmittingNote] = useState(false);

  // Expo-audio hook configured for low quality to keep payload small in Firestore
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const [playingUri, setPlayingUri] = useState(null);
  const playerRef = useRef(null);

  // Timer ticker while user holds or starts recording session
  useEffect(() => {
    let interval = null;
    if (isRecording) {
      setRecordingSeconds(0);
      interval = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Real-time listener on the couple's Firestore pairing doc
  useEffect(() => {
    if (!pairingId) return;

    const pairingRef = doc(db, "pairings", pairingId);

    const unsubscribe = onSnapshot(pairingRef, async (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();

        // Bootstraps initial voice session object in DB if none exists yet
        if (!data.voiceSession) {
          await updateDoc(pairingRef, {
            voiceSession: {
              prompt: PROMPT_TEXT,
              recordings: {},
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

  // Make sure we teardown any active audio instance when unmounting screen
  useEffect(() => {
    return () => {
      stopActivePlayer();
    };
  }, []);

  // Compute session status & dynamic keys
  const voiceSession = pairingData?.voiceSession;
  const recordings = voiceSession?.recordings ?? {};

  // Dynamically grab partner's user ID key from recordings dictionary
  const partnerKey =
    Object.keys(recordings).find((id) => id !== userId) || partnerId;

  const myRecordingUri = recordings[userId];
  const partnerRecordingUri = partnerKey ? recordings[partnerKey] : null;

  const hasSubmitted = !!myRecordingUri;
  const partnerHasSubmitted = !!partnerRecordingUri;
  const bothSubmitted = hasSubmitted && partnerHasSubmitted;

  // Teardown active expo player instance before switching files or leaving screen
  const stopActivePlayer = () => {
    if (playerRef.current) {
      playerRef.current.pause();
      playerRef.current.remove();
      playerRef.current = null;
    }
    setPlayingUri(null);
  };

  const startRecording = async () => {
    try {
      // Don't leave background playback running while recording
      stopActivePlayer();
      
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) {
        Alert.alert(
          "Permission required",
          "Microphone access is needed to record voice notes."
        );
        return;
      }

      // Configure iOS/Android audio session mode for mic recording
      await AudioModule.setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      setRecordedUri(null);

      if (!recorder.isPrepared) {
        await recorder.prepareToRecordAsync();
      }

      await recorder.record();
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording:", err);
      Alert.alert("Error", "Could not start audio recording.");
      setIsRecording(false);
    }
  };

  const stopRecording = async () => {
    try {
      await recorder.stop();
      setIsRecording(false);
      setRecordedUri(recorder.uri);
    } catch (err) {
      console.error("Failed to stop recording:", err);
      setIsRecording(false);
    }
  };

  const playSound = async (audioData) => {
    try {
      // Toggling play/pause on the same track
      if (playingUri === audioData) {
        stopActivePlayer();
        return;
      }

      stopActivePlayer();

      // Reset audio mode so iOS caller volume switches back to media speaker
      await AudioModule.setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      const playableUri = await getPlaybackUri(audioData);
      const player = createAudioPlayer({ uri: playableUri });
      playerRef.current = player;
      setPlayingUri(audioData);

      // Auto cleanup state when audio reaches the end
      player.addListener("playbackStatusUpdate", (status) => {
        if (status.didJustFinish) {
          stopActivePlayer();
        }
      });

      player.play();
    } catch (err) {
      console.error("Failed to play audio:", err);
      stopActivePlayer();
      Alert.alert("Playback Error", "Could not play the voice note.");
    }
  };

  const handleSubmitVoiceNote = async () => {
    if (!recordedUri || !pairingId || !userId) return;

    setSubmittingNote(true);
    try {
      stopActivePlayer();
      const base64Audio = await readAudioAsBase64(recordedUri);

      // Save base64 audio payload under nested userId field
      const pairingRef = doc(db, "pairings", pairingId);
      await updateDoc(pairingRef, {
        [`voiceSession.recordings.${userId}`]: base64Audio,
      });
      setRecordedUri(null);
    } catch (error) {
      console.error("Error submitting voice note:", error);
      Alert.alert("Submission failed", error.message);
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleReRecordSubmittedNote = async () => {
    if (!pairingId || !userId) return;

    try {
      stopActivePlayer();
      
      // Delete existing record in Firestore so UI resets back to record mode
      const pairingRef = doc(db, "pairings", pairingId);
      await updateDoc(pairingRef, {
        [`voiceSession.recordings.${userId}`]: deleteField(),
      });
      setRecordedUri(null);
    } catch (error) {
      console.error("Error resetting voice note:", error);
      Alert.alert("Error", "Could not reset voice note.");
    }
  };

  const handleCompleteTask = async () => {
    if (completing || !pairingId) return;
    setCompleting(true);

    try {
      stopActivePlayer();
      
      // Wipe the active voice session key to mark interaction completed
      const pairingRef = doc(db, "pairings", pairingId);
      await updateDoc(pairingRef, { voiceSession: null });

      if (onComplete) {
        await onComplete();
      }

      Alert.alert("Task completed!", "Your pet received EXP and health.");
      returnToPet();
    } catch (error) {
      console.error("Error completing Voice Notes task:", error);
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

        {loading || !voiceSession ? (
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color={ANSWERED_COLOR} />
            <AppText style={styles.loadingText}>Loading voice prompt...</AppText>
          </View>
        ) : (
          <>
            <HeadingText style={styles.title}>Voice Notes</HeadingText>

            <View style={styles.promptCard}>
              <AppText style={styles.promptText}>{voiceSession.prompt}</AppText>
            </View>

            {/* Recording Controls Section (Shown if current user hasn't submitted yet) */}
            {!hasSubmitted && (
              <View style={styles.formContainer}>
                <View style={styles.recordControls}>
                  {isRecording && (
                    <View style={styles.timerBadge}>
                      <View style={styles.redDot} />
                      <HeadingText style={styles.timerText}>
                        Recording {formatTime(recordingSeconds)}
                      </HeadingText>
                    </View>
                  )}

                  {!isRecording ? (
                    <PrimaryButton
                      title={
                        recordedUri ? "Re-record Voice Note" : "Tap to Record"
                      }
                      onPress={startRecording}
                      style={styles.recordButton}
                    />
                  ) : (
                    <PrimaryButton
                      title={`Stop Recording (${formatTime(recordingSeconds)})`}
                      onPress={stopRecording}
                      style={styles.stopButton}
                    />
                  )}

                  {recordedUri && !isRecording && (
                    <AudioPlayButton
                      isPlaying={playingUri === recordedUri}
                      onPress={() => playSound(recordedUri)}
                      label="Play Preview"
                    />
                  )}
                </View>

                <PrimaryButton
                  title={submittingNote ? "Submitting..." : "Submit Voice Note"}
                  onPress={handleSubmitVoiceNote}
                  disabled={!recordedUri || isRecording || submittingNote}
                  style={styles.submitButton}
                />
              </View>
            )}

            {/* Submissions & Partner Status Section */}
            <View style={styles.answersSection}>
              <HeadingText style={styles.sectionTitle}>
                Status & Audio
              </HeadingText>

              {/* User Voice Note Row */}
              <View style={styles.answerRow}>
                <UserIcon
                  width={32}
                  height={33}
                  fill={hasSubmitted ? ANSWERED_COLOR : PENDING_COLOR}
                />
                <View style={styles.answerContent}>
                  <AppText style={styles.answerLabel}>You</AppText>
                  {hasSubmitted ? (
                    <View style={styles.submittedActionRow}>
                      <AudioPlayButton
                        isPlaying={playingUri === myRecordingUri}
                        onPress={() => playSound(myRecordingUri)}
                        label="Play Note"
                      />

                      <TouchableOpacity
                        onPress={handleReRecordSubmittedNote}
                        style={styles.reRecordButton}
                      >
                        <AppText style={styles.reRecordText}>Re-record</AppText>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <AppText style={styles.pendingText}>
                      Waiting for your voice note
                    </AppText>
                  )}
                </View>
              </View>

              {/* Partner Voice Note Row */}
              <View style={styles.answerRow}>
                <UserIcon
                  width={32}
                  height={33}
                  fill={partnerHasSubmitted ? ANSWERED_COLOR : PENDING_COLOR}
                />
                <View style={styles.answerContent}>
                  <AppText style={styles.answerLabel}>Partner</AppText>
                  {partnerHasSubmitted ? (
                    <View style={styles.submittedActionRow}>
                      <AudioPlayButton
                        isPlaying={playingUri === partnerRecordingUri}
                        onPress={() => playSound(partnerRecordingUri)}
                        label="Play Partner's Note"
                      />
                    </View>
                  ) : (
                    <AppText style={styles.pendingText}>Pending...</AppText>
                  )}
                </View>
              </View>
            </View>

            {/* Complete Button (Requires both partners to have submitted) */}
            {hasSubmitted && (
              <PrimaryButton
                title={completing ? "Completing..." : "Complete Task"}
                disabled={!bothSubmitted || completing}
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
  promptCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#C6D1D2",
    borderRadius: 14,
    padding: 18,
  },
  promptText: {
    fontSize: 20,
    lineHeight: 28,
    color: "#064752",
  },
  formContainer: {
    gap: 12,
  },
  recordControls: {
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#C6D1D2",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    gap: 12,
  },
  timerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFEAF5",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: ANSWERED_COLOR,
  },
  redDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ANSWERED_COLOR,
  },
  timerText: {
    fontSize: 18,
    color: ANSWERED_COLOR,
  },
  recordButton: {
    width: "100%",
  },
  stopButton: {
    width: "100%",
    backgroundColor: ANSWERED_COLOR,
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
    marginBottom: 4,
  },
  submittedActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 4,
  },
  audioButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#E8EFF0",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#C6D1D2",
  },
  audioButtonPlaying: {
    backgroundColor: "#FFEAF5",
    borderColor: ANSWERED_COLOR,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#064752",
    alignItems: "center",
    justifyContent: "center",
  },
  iconCirclePlaying: {
    backgroundColor: ANSWERED_COLOR,
  },
  audioButtonText: {
    fontSize: 14,
    color: "#064752",
    fontWeight: "600",
  },
  audioButtonTextPlaying: {
    color: ANSWERED_COLOR,
  },
  reRecordButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  reRecordText: {
    fontSize: 14,
    color: ANSWERED_COLOR,
    fontWeight: "bold",
    textDecorationLine: "underline",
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