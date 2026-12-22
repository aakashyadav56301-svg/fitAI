
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
} from "lucide-react-native";
import {
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/constants/themecontext";

import { AuthService, AuthError } from "@/services/authservices";
import { authDraft } from "@/utils/authdraft";
const [resendCooldown, setResendCooldown] = useState(0);

useEffect(() => {
  if (resendCooldown <= 0) return;

  const interval = setInterval(() => {
    setResendCooldown((previous) => Math.max(0, previous - 1));
  }, 1000);

  return () => clearInterval(interval);
}, [resendCooldown]);

export default function OtpScreen() {
  const router = useRouter();

  const {
    email: routeEmail,
    otpExpiresInSeconds,
  } = useLocalSearchParams<{
    email?: string;
    otpExpiresInSeconds?: string;
  }>();

  const { colors } = useTheme();

  const draft = authDraft.getLogin();
  const email = routeEmail || draft?.email || "";

  const initialTimer = Math.max(
    0,
    Number(otpExpiresInSeconds) || 30
  );

  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(initialTimer);
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [serverMessage, setServerMessage] = useState("");

  const inputRef = useRef<TextInput>(null);

  // Countdown
  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const handleOtpChange = (value: string) => {
    setOtp(value.replace(/[^0-9]/g, "").slice(0, 6));
    setServerMessage("");
  };

  const getErrorDetail = (error: AuthError, key: string) => {
    return error.details?.find(
      (item) => item[key as keyof typeof item] !== undefined
    );
  };

  // VERIFY OTP
  const handleVerify = async () => {
    if (!email) {
      Alert.alert(
        "Session Missing",
        "Please return to login and try again.",
        [{ text: "Go to Login", onPress: () => router.replace("/auth/login") }]
      );
      return;
    }

    if (otp.length !== 6) {
      Alert.alert(
        "Invalid OTP",
        "Please enter the complete 6-digit verification code."
      );
      return;
    }

    try {
      setIsVerifying(true);
      setServerMessage("");

      const result = await AuthService.verifyLogin(email, otp);

      // The API saves the session tokens after successful verification.
      authDraft.clearLogin();

      Alert.alert(
        "Login Successful",
        `Welcome to FitTrack, ${result.user.email}!`,
        [
          {
            text: "Continue",
            onPress: () => router.replace("/tabs/home"),
          },
        ]
      );
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.code === "INVALID_OTP") {
          const attempts = getErrorDetail(error, "attemptsLeft");

          const message = attempts
            ? `Wrong verification code. ${attempts.attemptsLeft} attempts remaining.`
            : "The verification code is incorrect. Please try again.";

          setServerMessage(message);
          setOtp("");
          inputRef.current?.focus();
        } else if (
          error.code === "OTP_EXPIRED" ||
          error.code === "OTP_LOCKED"
        ) {
          setTimer(0);
          setServerMessage("Your OTP has expired or is locked. Please resend it.");
          setOtp("");
        } else if (
          error.code === "OTP_COOLDOWN"
        ) {
          const detail = getErrorDetail(error, "retryAfterSeconds");
          const retryAfter = Number(detail?.retryAfterSeconds) || 30;

          setTimer(retryAfter);
          Alert.alert(
            "Please Wait",
            `You can try again in ${retryAfter} seconds.`
          );
        } else if (
          error.code === "OTP_LIMIT" ||
          error.code === "ACCOUNT_LOCKED" ||
          error.code === "RATE_LIMITED"
        ) {
          Alert.alert(
            "Please Wait",
            error.message || "Too many attempts. Please try again later."
          );
        } else if (error.code === "SESSION_EXPIRED") {
          authDraft.clearLogin();
          await router.replace("/auth/login");
        } else {
          Alert.alert("Verification Failed", error.message);
        }
      } else {
        Alert.alert(
          "Error",
          error instanceof Error
            ? error.message
            : "Unable to verify OTP."
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  // RESEND OTP
  const handleResend = async () => {
   if (resendCooldown > 0 || isResending) return;

    const currentDraft = authDraft.getLogin();

    if (!currentDraft) {
      Alert.alert(
        "Login Session Missing",
        "Please return to login and generate a new OTP."
      );
      return;
    }

    try {
      setIsResending(true);
      setOtp("");
      setServerMessage("");

      const result = await AuthService.resendLoginOtp(
        currentDraft.email,
        currentDraft.password
      );

      if (result.otpRequired) {
        setTimer(
          Math.max(1, Number(result.otpExpiresInSeconds) || 30)
        );

        Alert.alert(
          "OTP Sent",
          "A new verification code has been sent to your email."
        );
      }
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.code === "OTP_COOLDOWN") {
          const detail = getErrorDetail(error, "retryAfterSeconds");
          const retryAfter = Number(detail?.retryAfterSeconds) || 30;

          setTimer(retryAfter);

          Alert.alert(
            "Please Wait",
            `You can resend your OTP in ${retryAfter} seconds.`
          );
        } else if (
          error.code === "OTP_LIMIT" ||
          error.code === "ACCOUNT_LOCKED" ||
          error.code === "RATE_LIMITED"
        ) {
          Alert.alert(
            "Please Wait",
            error.message || "Please try again later."
          );
        } else {
          Alert.alert("Resend Failed", error.message);
        }
      } else {
        Alert.alert(
          "Error",
          error instanceof Error
            ? error.message
            : "Unable to resend OTP."
        );
      }
    } finally {
      setIsResending(false);
    }
  };

  const maskedEmail = email
    ? email.replace(/^(.{2}).*(@.*)$/, "$1***$2")
    : "your registered email";

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.content}>
          <LinearGradient
            colors={[colors.orange, colors.orangeLight]}
            style={styles.iconContainer}
          >
            <ShieldCheck
              size={38}
              color="#FFFFFF"
              strokeWidth={1.8}
            />
          </LinearGradient>

          <Text style={[styles.title, { color: colors.text }]}>
            Verify Your Email
          </Text>

          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            We've sent a 6-digit verification code to
          </Text>

          <Text style={[styles.email, { color: colors.orange }]}>
            {maskedEmail}
          </Text>

          <TouchableOpacity
            activeOpacity={1}
            style={styles.otpContainer}
            onPress={() => inputRef.current?.focus()}
          >
            {Array.from({ length: 6 }).map((_, index) => {
              const digit = otp[index] || "";
              const isActive = index === otp.length;

              return (
                <View
                  key={index}
                  style={[
                    styles.otpBox,
                    {
                      backgroundColor: colors.input,
                      borderColor: isActive
                        ? colors.orange
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.otpDigit,
                      { color: colors.text },
                    ]}
                  >
                    {digit}
                  </Text>
                </View>
              );
            })}

            <TextInput
              ref={inputRef}
              value={otp}
              onChangeText={handleOtpChange}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
              caretHidden
              style={styles.hiddenInput}
              textContentType="oneTimeCode"
              accessibilityLabel="Enter six digit OTP"
            />
          </TouchableOpacity>

          {serverMessage ? (
            <Text style={styles.errorText}>
              {serverMessage}
            </Text>
          ) : null}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleVerify}
            disabled={isVerifying || otp.length !== 6}
            style={[
              styles.verifyButton,
              {
                opacity:
                  isVerifying || otp.length !== 6 ? 0.6 : 1,
              },
            ]}
          >
            <LinearGradient
              colors={[colors.orange, colors.orangeLight]}
              style={styles.verifyGradient}
            >
              <Text style={styles.verifyText}>
                {isVerifying ? "Verifying..." : "Verify & Login"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            <Text
              style={[
                styles.resendText,
                { color: colors.secondary },
              ]}
            >
              Didn't receive the code?
            </Text>

            <TouchableOpacity
              onPress={handleResend}
              disabled={timer > 0 || isResending}
              style={styles.resendButton}
            >
              <RefreshCw
                size={15}
                color={
                  timer > 0
                    ? colors.secondary
                    : colors.orange
                }
              />

              <Text
                style={[
                  styles.resendLink,
                  {
                    color:
                      timer > 0
                        ? colors.secondary
                        : colors.orange,
                  },
                ]}
              >
                {isResending
                  ? "Sending..."
                  : timer > 0
                    ? `Resend in ${Math.floor(timer / 60)
                        .toString()
                        .padStart(2, "0")}:${(timer % 60)
                        .toString()
                        .padStart(2, "0")}`
                    : "Resend OTP"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text
          style={[
            styles.footer,
            { color: colors.secondary },
          ]}
        >
          Secure email verification powered by FitTrack
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  backButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 22,
    marginTop: 10,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
    paddingBottom: 50,
  },
  iconContainer: {
    width: 85,
    height: 85,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
  },
  email: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 5,
    marginBottom: 35,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 9,
    width: "100%",
    position: "relative",
    marginBottom: 20,
  },
  otpBox: {
    flex: 1,
    maxWidth: 48,
    height: 57,
    borderWidth: 1.5,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  otpDigit: {
    fontSize: 23,
    fontWeight: "700",
  },
  hiddenInput: {
    position: "absolute",
    width: "100%",
    height: 57,
    opacity: 0,
  },
  errorText: {
    color: "#E5484D",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 15,
  },
  verifyButton: {
    width: "100%",
    borderRadius: 15,
    overflow: "hidden",
    marginTop: 15,
  },
  verifyGradient: {
    height: 55,
    alignItems: "center",
    justifyContent: "center",
  },
  verifyText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  resendContainer: {
    alignItems: "center",
    marginTop: 28,
    gap: 10,
  },
  resendText: {
    fontSize: 14,
  },
  resendButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 5,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: "700",
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    marginBottom: 20,
  },
});
