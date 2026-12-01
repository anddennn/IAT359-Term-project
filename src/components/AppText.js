import { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StyleSheet, Text } from "react-native";

const FONT_SCALE_STORAGE_KEY = "@iat359termproject/fontScale";
export const DEFAULT_FONT_SCALE = 1;
export const MIN_FONT_SCALE = 0.8;
export const MAX_FONT_SCALE = 1.5;
// Keep saved values aligned with the 10% steps offered by the Profile controls.
const VALID_FONT_SCALES = Array.from(
  { length: Math.round((MAX_FONT_SCALE - MIN_FONT_SCALE) * 10) + 1 },
  (_, index) => Math.round((MIN_FONT_SCALE + index / 10) * 10) / 10,
);
const FontScaleContext = createContext(null);

function isValidFontScale(value) {
  return VALID_FONT_SCALES.includes(value);
}

export function FontScaleProvider({ children }) {
  const [fontScale, setFontScaleState] = useState(DEFAULT_FONT_SCALE);
  const [isFontScaleLoaded, setIsFontScaleLoaded] = useState(false);
  const [fontScaleStorageError, setFontScaleStorageError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    // Load the device's saved font size once when the app starts.
    const loadFontScale = async () => {
      try {
        const storedScale = await AsyncStorage.getItem(FONT_SCALE_STORAGE_KEY);
        if (storedScale !== null) {
          const parsedScale = Number(storedScale);
          if (!isValidFontScale(parsedScale)) {
            throw new Error("The saved font size is not a supported value.");
          }
          if (isMounted) setFontScaleState(parsedScale);
        }
      } catch (error) {
        console.error("Unable to load the saved font size:", error);
        if (isMounted) setFontScaleStorageError(true);
      } finally {
        if (isMounted) setIsFontScaleLoaded(true);
      }
    };

    loadFontScale();
    return () => {
      // Avoid updating React state if the app tree unmounts before storage responds.
      isMounted = false;
    };
  }, []);

  const setFontScale = async (nextScale) => {
    if (!isValidFontScale(nextScale)) {
      throw new Error("Choose a font size between 80% and 150%.");
    }

    // Apply the new size immediately, then persist it for the next app launch.
    setFontScaleState(nextScale);
    try {
      await AsyncStorage.setItem(FONT_SCALE_STORAGE_KEY, String(nextScale));
      setFontScaleStorageError(false);
    } catch (error) {
      console.error("Unable to save the font size:", error);
      setFontScaleStorageError(true);
      throw error;
    }
  };

  return (
    <FontScaleContext.Provider
      value={{
        fontScale,
        setFontScale,
        isFontScaleLoaded,
        fontScaleStorageError,
      }}
    >
      {children}
    </FontScaleContext.Provider>
  );
}

export function useFontScaleSettings() {
  const context = useContext(FontScaleContext);
  if (!context) {
    throw new Error(
      "useFontScaleSettings must be used inside FontScaleProvider.",
    );
  }
  return context;
}

export function scaleTextStyle(style, fontScale) {
  // Flatten styles first so screen-specific font sizes are scaled too.
  const flattenedStyle = StyleSheet.flatten(style) ?? {};
  const scaledStyle = { ...flattenedStyle };

  if (typeof flattenedStyle.fontSize === "number") {
    scaledStyle.fontSize = flattenedStyle.fontSize * fontScale;
  }
  // Scale line height along with font size to prevent text from being clipped.
  if (typeof flattenedStyle.lineHeight === "number") {
    scaledStyle.lineHeight = flattenedStyle.lineHeight * fontScale;
  }

  return scaledStyle;
}

export default function AppText({ style, ...props }) {
  const context = useContext(FontScaleContext);
  const fontScale = context?.fontScale ?? DEFAULT_FONT_SCALE;
  return (
    <Text {...props} style={scaleTextStyle([styles.body, style], fontScale)} />
  );
}

export function DisplayText({ style, ...props }) {
  return <AppText {...props} style={[styles.display, style]} />;
}

export function HeadingText({ style, ...props }) {
  return <AppText {...props} style={[styles.heading, style]} />;
}

export function LabelText({ style, ...props }) {
  return <AppText {...props} style={[styles.label, style]} />;
}

export function CaptionText({ style, ...props }) {
  return <AppText {...props} style={[styles.caption, style]} />;
}

export function ButtonText({ style, ...props }) {
  return <AppText {...props} style={[styles.button, style]} />;
}

const styles = StyleSheet.create({
  body: {
    fontFamily: "Afacad",
    fontSize: 16,
    fontWeight: "400",
  },
  display: {
    fontSize: 28,
    fontWeight: "700",
  },
  heading: {
    fontSize: 24,
    fontWeight: "700",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
  },
  caption: {
    fontSize: 12,
    fontWeight: "400",
  },
  button: {
    fontSize: 16,
    fontWeight: "700",
  },
});
