import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { LabelText } from "./AppText";

///////// PROGRESS BAR COMPONENT //////////////
export default function ProgressBar({ label, value, max }) {
  // Sanitize input so negative or non-numeric values do not break the calculation or display
  const currentValue = Number.isFinite(value) ? Math.max(value, 0) : 0;
  const maximum = Number.isFinite(max) ? Math.max(max, 0) : 0;
  
  // Convert the values into a 0-to-1 ratio and cap it so the fill never exceeds the track
  const progress =
    maximum > 0
      ? Math.min(currentValue / maximum, 1)
      : 0;

  return (
    <View style={styles.container}>
      <LabelText style={styles.label}>
        {/* Show whole-number progress values alongside the label. */}
        {label} {Math.floor(currentValue)}/{Math.floor(maximum)}
      </LabelText>
      <View style={styles.track}>
        {/* Avoid rendering a fill entirely when progress is at zero. */}
        {progress > 0 && (
          <LinearGradient
            colors={["#FFA4D9", "#FF0093"]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.fill, { width: `${progress * 100}%` }]}
          />
        )}
      </View>
    </View>
  );
}

/////////// STYLES ///////////
const styles = StyleSheet.create({
  container: {
    // The label and track are laid out in a single row.
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  label: {
    // Reserve enough space for the label and keep it visually distinct.
    fontWeight: "bold",
    color: "#064752",
    fontSize: 16,
    minWidth: 84,
  },
  track: {
    // flex: 1 makes the remaining row width available to the progress track.
    flex: 1,
    height: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#C6D1D2",
    backgroundColor: "#F5F6F6",
    // Hidden overflow clips the gradient fill to the rounded track.
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FF00B8",
  },
});
