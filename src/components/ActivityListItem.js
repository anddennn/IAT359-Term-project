import { StyleSheet, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "./AppText";
import BackArrowIcon from "../../assets/Icons/BackWhite.svg";
import HeartIcon from "../../assets/Icons/Heart.svg";

export default function ActivityListItem({
  label,
  isNavigable = false,
  onAction,
  expReward = 10,
  hpReward = 15,
  readOnly = false,
}) {
  return (
    <View style={[styles.container, readOnly && styles.partnerContainer]}>
      <LinearGradient
        colors={readOnly ? ["#FFFFFF", "#FAE6F0"] : ["#FFFFFF", "#D5F2EF"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.cardContent}
      >
        <View style={styles.iconSlot} />
        <AppText numberOfLines={2} style={styles.label}>
          {label}
        </AppText>

        <View style={styles.rewards}>
          <AppText style={styles.rewardText}>{expReward} exp</AppText>
          <AppText style={styles.rewardText}>{hpReward} hp</AppText>
        </View>

        {!readOnly && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              isNavigable ? `Go to ${label}` : `Complete ${label}`
            }
            onPress={onAction}
            activeOpacity={0.85}
            style={styles.actionButton}
          >
            <LinearGradient
              colors={["#FFA4D9", "#FF0093"]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.actionButtonGradient}
            >
              {isNavigable ? (
                <View style={styles.arrowWrapper}>
                  <BackArrowIcon width={30} height={30} />
                </View>
              ) : (
                <HeartIcon width={30} height={30} />
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    borderWidth: 3,
    borderColor: "#C6D1D2",
    borderRadius: 14,
    overflow: "hidden",
    marginVertical: 6,
  },
  partnerContainer: {
    borderColor: "#EDDEE8",
  },
  cardContent: {
    width: "100%",
    minHeight: 84,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconSlot: {
    width: 16,
    height: 16,
  },
  label: {
    flex: 1,
    flexShrink: 1,
    color: "#054752",
    fontSize: 18,
    fontWeight: "bold",
  },
  rewards: {
    width: 56,
    alignItems: "center",
  },
  rewardText: {
    color: "#41615E",
    fontSize: 14,
    lineHeight: 20,
  },
  actionButton: {
    width: 60,
    height: 60,
    borderWidth: 3,
    borderColor: "#FF0093",
    borderRadius: 14,
    overflow: "hidden",
  },
  actionButtonGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowWrapper: {
    transform: [{ rotate: "180deg" }],
  },
});
