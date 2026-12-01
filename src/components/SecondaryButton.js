import { StyleSheet, TouchableOpacity, View } from "react-native";
import AppText, { ButtonText } from "./AppText";

// Secondary button showing up as text and hyperlink

export default function SecondaryButton({
  text,
  link,
  onPress,
  disabled = false,
  style,
}) {
  return (
    <View style={styles.row}>
      <AppText>{text}</AppText>
      <TouchableOpacity
        disabled={disabled}
        onPress={onPress}
        style={[disabled && styles.disabled, style]}
      >
        <ButtonText style={styles.link}>{link}</ButtonText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    color: "#41615E",
  },
  row: {
    flexDirection: "row",
    gap: 4,
  },
  disabled: {
    opacity: 0.5,
  },
  link: {
    color: "#FF0093",
    fontWeight: "bold",
    textDecorationLine: "underline",
  },
});
