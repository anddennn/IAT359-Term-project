import { StyleSheet, Text } from "react-native";

export default function AppText({ style, ...props }) {
  return <Text {...props} style={[styles.body, style]} />;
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
