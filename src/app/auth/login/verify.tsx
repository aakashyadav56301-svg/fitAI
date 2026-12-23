
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ShieldCheck, RefreshCw } from "lucide-react-native";

import { useTheme } from "@/constants/themecontext";
import { AuthService, AuthError } from "@/services/authservices";
import { authDraft } from "@/utils/authdraft";
import { profileStorage } from "@/utils/profilestorage";

export default function LoginVerifyScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    email?: string;
    otpExpiresInSeconds?: string;
  }>();

  const draft = authDraft.getLogin();
  const routeEmail =
    typeof params.email === "string" ? params.email : "";
  const email = routeEmail || draft?.email || "";

  const initialExpiry = Number(params.otpExpiresInSeconds) || 300;

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timeLeft, setTimeLeft] = useState(initialExpiry);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const inputRefs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    if (!email) {
      router.replace("/auth/login");
    }
  }, [email]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((previous) => Math.max(0, previous - 1));
      setResendCooldown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formattedTime = `${String(Math.floor(timeLeft / 60)).padStart(
    2,
    "0"
  )}:${String(timeLeft % 60).padStart(2, "0")}`;

  const handleOtpChange = (value: string, index: number) => {
    const digits = value.replace(/\D/g, "");

    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 6).split("");
      const updated = ["", "", "", "", "", ""];

      pastedDigits.forEach((digit, i) => {
        updated[i] = digit;
      });

      setOtp(updated);
      setErrorMessage("");

      const nextIndex = Math.min(pastedDigits.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const updated = [...otp];
    updated[index] = digits;
    setOtp(updated);
    setErrorMessage("");

    if (digits && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");

    if (code.length !== 6) {
      setErrorMessage("Please enter the complete 6-digit OTP.");
      return;
    }

    if (!email) {
      setErrorMessage("Email address is missing. Please log in again.");
      return;
    }

    try {
      setIsVerifying(true);
      setErrorMessage("");

      const result = await AuthService.verifyLogin(email, code);
      const userEmail = result.user.email || email;

      await profileStorage.setActiveEmail(userEmail);
      authDraft.clearLogin();

      if (result.onboardingCompleted) {
        router.replace("/tabs/home");
      } else {
        router.replace({
          pathname: "/auth/complete-profile",
          params: { email: userEmail },
        });
      }
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.code === "INVALID_OTP") {
          const attempts = error.details?.[0]?.attemptsLeft;
          setErrorMessage(
            attempts !== undefined
              ? `Incorrect OTP. ${attempts} attempts remaining.`
              : error.message
          );
        } else if (
          error.code === "OTP_EXPIRED" ||
          error.code === "OTP_LOCKED"
        ) {
          setErrorMessage("Your OTP has expired or is locked. Please request a new one.");
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : "Verification failed."
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    const currentDraft = authDraft.getLogin();

    if (!currentDraft) {
      router.replace("/auth/login");
      return;
    }

    if (resendCooldown > 0 || isResending) return;

    try {
      setIsResending(true);
      setErrorMessage("");

      const result = await AuthService.resendLoginOtp(
        currentDraft.email,
        currentDraft.password
      );

      setOtp(["", "", "", "", "", ""]);
      setTimeLeft(result.otpExpiresInSeconds || 300);
      setResendCooldown(30);

      inputRefs.current[0]?.focus();

      Alert.alert("OTP sent", "A new verification code has been sent to your email.");
    } catch (error) {
      if (error instanceof AuthError) {
        const retryAfter = error.details?.[0]?.retryAfterSeconds;

        if (error.code === "OTP_COOLDOWN" && retryAfter) {
          setResendCooldown(retryAfter);
        }

        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : "Unable to resend OTP."
        );
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/auth/login");
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <ArrowLeft size={23} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.content}>
          <View style={[styles.iconCircle, { backgroundColor: colors.orangeLight }]}>
            <ShieldCheck size={42} color={colors.orange} />
          </View>

          <Text style={[styles.heading, { color: colors.text }]}>
            Verify your email
          </Text>

          <Text style={[styles.description, { color: colors.secondary }]}>
            Enter the 6-digit verification code sent to
          </Text>

          <Text style={[styles.email, { color: colors.orange }]}>
            {email}
          </Text>

          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputRefs.current[index] = ref;
                }}
                style={[
                  styles.otpInput,
                  {
                    backgroundColor: colors.card,
                    borderColor: digit ? colors.orange : colors.border,
                    color: colors.text,
                  },
                ]}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={({ nativeEvent }) =>
                  handleKeyPress(nativeEvent.key, index)
                }
                keyboardType="number-pad"
                maxLength={6}
                selectTextOnFocus
                textAlign="center"
                editable={!isVerifying}
              />
            ))}
          </View>

          {errorMessage ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {errorMessage}
            </Text>
          ) : null}

          <View style={styles.timerRow}>
            <Text style={{ color: colors.secondary }}>
              OTP expires in
            </Text>
            <Text style={[styles.timer, { color: timeLeft === 0 ? colors.danger : colors.orange }]}>
              {formattedTime}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleVerify}
            disabled={isVerifying}
            activeOpacity={0.85}
            style={styles.buttonWrapper}
          >
            <LinearGradient
              colors={[colors.orange, "#FF8A36"]}
              style={styles.verifyButton}
            >
              {isVerifying ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Verify & Continue</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.resendRow}>
            <Text style={{ color: colors.secondary }}>
              Didn't receive the code?
            </Text>

            <TouchableOpacity
              onPress={handleResend}
              disabled={resendCooldown > 0 || isResending}
              style={styles.resendButton}
            >
              {isResending ? (
                <ActivityIndicator size="small" color={colors.orange} />
              ) : (
                <>
                  <RefreshCw size={15} color={resendCooldown > 0 ? colors.secondary : colors.orange} />
                  <Text
                    style={[
                      styles.resendText,
                      {
                        color:
                          resendCooldown > 0
                            ? colors.secondary
                            : colors.orange,
                      },
                    ]}
                  >
                    {resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : "Resend OTP"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  backButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 50,
  },
  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  heading: {
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    textAlign: "center",
  },
  email: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 7,
    marginBottom: 35,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 9,
    width: "100%",
  },
  otpInput: {
    width: 46,
    height: 56,
    borderWidth: 1.5,
    borderRadius: 13,
    fontSize: 21,
    fontWeight: "700",
  },
  errorText: {
    fontSize: 12,
    marginTop: 14,
    textAlign: "center",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 25,
    marginBottom: 25,
  },
  timer: {
    fontWeight: "800",
    fontSize: 15,
  },
  buttonWrapper: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
  },
  verifyButton: {
    height: 56,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 27,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  resendButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  resendText: {
    fontSize: 13,
    fontWeight: "800",
  },
});
