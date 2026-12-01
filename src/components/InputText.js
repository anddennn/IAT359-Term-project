import { StyleSheet, View, TextInput } from "react-native";
import { LabelText, scaleTextStyle, useFontScaleSettings } from "./AppText";

export default function InputText({
  label,
  placeholder,
  secure,
  value,
  onChangeText,
  multiline = false,
  style,
}) {
  const { fontScale } = useFontScaleSettings();

  return (
    <View style={styles.inputContainer}>
      {label ? <LabelText style={styles.inputLabel}>{label}:</LabelText> : null}
      <TextInput
        style={scaleTextStyle([styles.input, style], fontScale)}
        placeholder={placeholder}
        secureTextEntry={secure}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        multiline={multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  inputContainer: {
    flexDirection: "column",
    marginBottom: 8,
  },

  inputLabel: {
    fontWeight: "bold",
    color: "#516171",
    fontSize: 20,
    marginBottom: 2,
  },

  input: {
    fontFamily: "Afacad",
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 24,
    paddingVertical: 24,

    borderColor: "#C6D1D2",
    borderWidth: 4,
    borderRadius: 10,

    backgroundColor: "#F5F6F6",
    marginVertical: 4,
  },
});
