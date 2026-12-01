import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { LabelText } from "./AppText";

export default function ProgressBar({ label, value, max }) {
  const currentValue = Number.isFinite(value) ? Math.max(value, 0) : 0;
  const maximum = Number.isFinite(max) ? Math.max(max, 0) : 0;
  const progress =
    maximum > 0
      ? Math.min(currentValue / maximum, 1)
      : 0;

  return (
    <View style={styles.container}>
      <LabelText style={styles.label}>
        {label} {Math.floor(currentValue)}/{Math.floor(maximum)}
      </LabelText>
      <View style={styles.track}>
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

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  label: {
    fontWeight: "bold",
    color: "#064752",
    fontSize: 16,
    minWidth: 84,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#C6D1D2",
    backgroundColor: "#F5F6F6",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FF00B8",
  },
});
