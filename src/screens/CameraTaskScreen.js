import { useState, useRef } from "react";
import {
  Alert,
  Image,
  PixelRatio,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Asset, requestPermissionsAsync } from "expo-media-library";
import * as FileSystem from "expo-file-system/legacy";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Image as SvgImage } from "react-native-svg";
import PrimaryButton from "../components/PrimaryButton";
import AppText, { HeadingText } from "../components/AppText";
import BackIcon from "../../assets/Icons/Back.svg";
import RefreshIcon from "../../assets/Icons/Refresh.svg";
import FlashCameraIcon from "../../assets/Icons/FlashCamera.svg";
import { getPetSprite, getPetStage } from "../utils/petEvolution";

export default function CameraTaskScreen({ navigation, route }) {
  const {
    onComplete,
    petStage: requestedPetStage,
    petHealthRatio = 1,
  } = route.params ?? {};
  const petStage = getPetStage({ stage: requestedPetStage });
  const petSprite = getPetSprite(petStage, petHealthRatio);
  const returnToPet = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("HomePetScreen");
    }
  };
  const background = (
    <Image
      source={require("../../assets/BG/Pattern-Cyan.png")}
      style={styles.BGimage}
      resizeMode="cover"
    />
  );
  const backButton = (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Back to pet"
      onPress={returnToPet}
      activeOpacity={0.8}
      style={styles.backButton}
    >
      <BackIcon width={32} height={32} />
    </TouchableOpacity>
  );

  const [permission, requestPermission] = useCameraPermissions();
  const [image, setImage] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [camType, setCamType] = useState("back");
  const [flash, setFlash] = useState("off");
  const [showPetOverlay, setShowPetOverlay] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraSize, setCameraSize] = useState(null);
  const [photoDimensions, setPhotoDimensions] = useState(null);
  const [saving, setSaving] = useState(false);
  const [compositionRequest, setCompositionRequest] = useState(null);
  const cameraRef = useRef(null);
  const compositionSvgRef = useRef(null);
  const compositionPromiseRef = useRef(null);
  const compositionLoadedRef = useRef(new Set());
  const compositionTimeoutRef = useRef(null);

  const finishComposition = (error, uri) => {
    const pending = compositionPromiseRef.current;
    if (!pending) return;

    clearTimeout(compositionTimeoutRef.current);
    compositionTimeoutRef.current = null;
    compositionPromiseRef.current = null;
    compositionLoadedRef.current = new Set();
    setCompositionRequest(null);

    if (error) {
      pending.reject(error);
    } else {
      pending.resolve(uri);
    }
  };

  const handleCompositionImageLoad = (imageName) => {
    const loadedImages = compositionLoadedRef.current;
    if (loadedImages.has(imageName)) return;

    loadedImages.add(imageName);
    if (loadedImages.size !== 2) return;

    requestAnimationFrame(() => {
      const svg = compositionSvgRef.current;
      if (!svg) {
        finishComposition(new Error("Unable to render the photo overlay."));
        return;
      }

      try {
        svg.toDataURL((base64) => {
          if (!base64) {
            finishComposition(new Error("Unable to render the photo overlay."));
            return;
          }

          if (!FileSystem.cacheDirectory) {
            finishComposition(new Error("Photo storage is unavailable."));
            return;
          }

          const uri = `${FileSystem.cacheDirectory}pet-photo-${Date.now()}.png`;
          FileSystem.writeAsStringAsync(uri, base64, {
            encoding: FileSystem.EncodingType.Base64,
          })
            .then(() => finishComposition(null, uri))
            .catch((error) => finishComposition(error));
        });
      } catch (error) {
        finishComposition(error);
      }
    });
  };

  const createCompositedPhoto = () => {
    if (!photoDimensions || !cameraSize?.width || !cameraSize?.height) {
      return Promise.reject(
        new Error("The photo is not ready to combine with the pet overlay."),
      );
    }

    const coverScale = Math.max(
      cameraSize.width / photoDimensions.width,
      cameraSize.height / photoDimensions.height,
    );

    return new Promise((resolve, reject) => {
      compositionPromiseRef.current = { resolve, reject };
      compositionLoadedRef.current = new Set();
      compositionTimeoutRef.current = setTimeout(
        () =>
          finishComposition(
            new Error("Timed out while adding the pet overlay to the photo."),
          ),
        30000,
      );
      setCompositionRequest({
        uri: image,
        width: photoDimensions.width,
        height: photoDimensions.height,
        overlaySize: 64 / coverScale,
      });
    });
  };

  const handleCameraLayout = ({ nativeEvent: { layout } }) => {
    setCameraSize({ width: layout.width, height: layout.height });
  };

  const handleCompleteTask = async () => {
    if (completing) return;

    setCompleting(true);

    try {
      await onComplete();

      Alert.alert("Task completed!", "Your pet received EXP and health.");
      navigation.navigate("HomePetScreen");
    } catch (error) {
      Alert.alert("Unable to complete task", error.message);
    } finally {
      setCompleting(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current && cameraReady) {
      try {
        const data = await cameraRef.current.takePictureAsync();
        setCameraReady(false);
        setImage(data.uri);
        setPhotoDimensions({ width: data.width, height: data.height });
      } catch (e) {
        console.error("Error taking picture:", e);
        Alert.alert("Unable to take picture", e.message);
      }
    }
  };

  const saveImage = async () => {
    if (image) {
      setSaving(true);
      try {
        const permission = await requestPermissionsAsync(true, ["photo"]);
        if (!permission.granted) {
          Alert.alert(
            "Permission required",
            "Allow photo access to save this picture.",
          );
          return;
        }
        const uri = showPetOverlay ? await createCompositedPhoto() : image;
        await Asset.create(uri);
        Alert.alert(
          "Picture saved",
          showPetOverlay
            ? "The picture with Mao was saved to your photo library."
            : "The picture was saved to your photo library.",
        );
        setImage(null);
        setPhotoDimensions(null);
      } catch (e) {
        console.error("Error saving picture:", e);
        Alert.alert("Unable to save picture", e.message);
      } finally {
        setSaving(false);
      }
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        {background}
        <View style={styles.contentContainer}>
          {backButton}
          <AppText style={styles.message}>
            Checking camera permission...
          </AppText>
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        {background}
        <View style={styles.contentContainer}>
          {backButton}
          <AppText style={styles.message}>No camera access</AppText>
          <PrimaryButton
            title="Allow camera access"
            onPress={requestPermission}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {background}
      <View style={styles.contentContainer}>
        {backButton}
        <HeadingText style={styles.header}>Camera</HeadingText>
        {!image ? (
          <CameraView
            style={styles.camera}
            facing={camType}
            flash={flash}
            ref={cameraRef}
            onCameraReady={() => setCameraReady(true)}
            onLayout={handleCameraLayout}
          >
            {showPetOverlay && (
              <View pointerEvents="none" style={styles.petOverlayContainer}>
                <Image
                  source={petSprite}
                  style={styles.petOverlay}
                  resizeMode="contain"
                  accessibilityLabel="Mao camera overlay"
                />
              </View>
            )}
            <View style={styles.cameraControls}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Flip to the ${camType === "back" ? "front" : "back"} camera`}
                onPress={() => {
                  setCameraReady(false);
                  setCamType(camType === "back" ? "front" : "back");
                }}
                activeOpacity={0.8}
                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                style={styles.cameraControlButton}
              >
                <LinearGradient
                  colors={["#84A6B7", "#2C4852"]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.cameraControlGradient}
                >
                  <RefreshIcon width={24} height={24} />
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  flash === "off" ? "Turn flash on" : "Turn flash off"
                }
                accessibilityState={{ selected: flash === "on" }}
                onPress={() => {
                  setFlash(flash === "off" ? "on" : "off");
                }}
                activeOpacity={0.8}
                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                style={[
                  styles.cameraControlButton,
                  flash === "on" && styles.flashControlButtonOn,
                ]}
              >
                <LinearGradient
                  colors={
                    flash === "on"
                      ? ["#FFA4D9", "#FF0093"]
                      : ["#8C8C8C", "#4A4A4A"]
                  }
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.cameraControlGradient}
                >
                  <FlashCameraIcon width={20} height={20} />
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={
                  showPetOverlay ? "Hide pet overlay" : "Show pet overlay"
                }
                accessibilityState={{ selected: showPetOverlay }}
                onPress={() => setShowPetOverlay((visible) => !visible)}
                activeOpacity={0.8}
                hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                style={[
                  styles.cameraControlButton,
                  showPetOverlay && styles.overlayControlButtonOn,
                ]}
              >
                <LinearGradient
                  colors={
                    showPetOverlay
                      ? ["#FFA4D9", "#FF0093"]
                      : ["#8C8C8C", "#4A4A4A"]
                  }
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.cameraControlGradient}
                >
                  <Image
                    source={petSprite}
                    style={styles.overlayControlIcon}
                    resizeMode="contain"
                  />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </CameraView>
        ) : (
          <View
            style={[styles.camera, styles.photoPreview]}
            onLayout={handleCameraLayout}
          >
            <Image
              source={{ uri: image }}
              style={styles.previewPhoto}
              resizeMode="cover"
            />
            {showPetOverlay && (
              <View pointerEvents="none" style={styles.petOverlayContainer}>
                <Image
                  source={petSprite}
                  style={styles.petOverlay}
                  resizeMode="contain"
                  accessibilityLabel="Mao camera overlay"
                />
              </View>
            )}
          </View>
        )}
        <View>
          {image ? (
            <View>
              <View style={styles.actionButtons}>
                <PrimaryButton
                  title="Retake picture"
                  onPress={() => {
                    setCameraReady(false);
                    setImage(null);
                  }}
                  disabled={saving}
                  width="45%"
                />
                <PrimaryButton
                  title={saving ? "Saving..." : "Save"}
                  onPress={saveImage}
                  disabled={saving}
                  width="45%"
                />
              </View>
              <PrimaryButton
                title={completing ? "Completing..." : "Complete Task"}
                onPress={handleCompleteTask}
                disabled={completing || saving}
                color="#0e8f66"
              />
            </View>
          ) : (
            <PrimaryButton
              title="Take a picture"
              onPress={takePicture}
              disabled={!cameraReady}
            />
          )}
        </View>
      </View>
      {compositionRequest && (
        <Svg
          ref={compositionSvgRef}
          width={compositionRequest.width / PixelRatio.get()}
          height={compositionRequest.height / PixelRatio.get()}
          viewBox={`0 0 ${compositionRequest.width} ${compositionRequest.height}`}
          style={styles.hiddenComposition}
          pointerEvents="none"
        >
          <SvgImage
            href={{ uri: compositionRequest.uri }}
            x={0}
            y={0}
            width={compositionRequest.width}
            height={compositionRequest.height}
            preserveAspectRatio="xMidYMid slice"
            onLoad={() => handleCompositionImageLoad("photo")}
          />
          <SvgImage
            href={petSprite}
            x={(compositionRequest.width - compositionRequest.overlaySize) / 2}
            y={(compositionRequest.height - compositionRequest.overlaySize) / 2}
            width={compositionRequest.overlaySize}
            height={compositionRequest.overlaySize}
            opacity={0.9}
            preserveAspectRatio="xMidYMid meet"
            onLoad={() => handleCompositionImageLoad("sprite")}
          />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    gap: 20,
    justifyContent: "flex-start",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  BGimage: {
    position: "absolute",
    left: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  backButton: {
    alignSelf: "flex-start",
    padding: 4,
  },
  message: {
    color: "#064752",
  },
  header: {
    fontSize: 24,
    textAlign: "center",
    color: "#064752",
  },
  camera: {
    flex: 1,
    maxHeight: "60%",
    borderRadius: 10,
    padding: 10,
  },
  photoPreview: {
    padding: 0,
    overflow: "hidden",
  },
  previewPhoto: {
    width: "100%",
    height: "100%",
  },
  actionButtons: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  cameraControls: {
    position: "absolute",
    top: 12,
    right: 12,
    alignItems: "flex-end",
    gap: 10,
  },
  petOverlayContainer: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    position: "absolute",
  },
  petOverlay: {
    width: 64,
    height: 64,
    opacity: 0.9,
  },
  hiddenComposition: {
    position: "absolute",
    top: 0,
    left: 0,
    opacity: 0,
  },
  cameraControlButton: {
    width: 36,
    height: 36,
    borderWidth: 3,
    borderColor: "#3D3D3D",
    borderRadius: 9,
    overflow: "hidden",
  },
  overlayControlButtonOn: {
    borderColor: "#FF0093",
  },
  overlayControlIcon: {
    width: 22,
    height: 22,
  },
  flashControlButtonOn: {
    borderColor: "#FF0093",
  },
  cameraControlGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
