import { StyleSheet, View, Image } from "react-native";
import SharedPetView from "../components/SharedPetView";

export default function PartnerPetScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/BG/Partner.png")}
        style={styles.BGimage}
        resizeMode="cover"
      />

      <SharedPetView showPartnerId showPartnerActivities readOnly />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-start",
    padding: 0,
    paddingVertical: 0,
  },
  BGimage: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    height: "100%",
  },
});
