import { StyleSheet, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ButtonText } from "./AppText";

export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
  style,
  width = "100%",
  icon = null,
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.buttonOuter,
        { width },
        disabled && styles.disabled,
        style,
      ]}
      activeOpacity={0.85}
    >
      <LinearGradient
        colors={["#FFA4D9", "#FF0093"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.content}>
          {icon && <View style={styles.icon}>{icon}</View>}

          <ButtonText style={styles.title}>{title}</ButtonText>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  buttonOuter: {
    borderWidth: 4,
    borderColor: "#FF00B8",
    borderRadius: 10,
    overflow: "hidden",
    marginVertical: 8,
  },

  gradient: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  icon: {
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },

  disabled: {
    opacity: 0.5,
  },
});
