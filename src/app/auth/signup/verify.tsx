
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
  ActivityIndicator,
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

import {
  AuthService,
  AuthError,
} from "@/services/authservices";

import { authDraft } from "@/utils/authdraft";
import { profileStorage } from "@/utils/profilestorage";

export default function SignupOtpScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  // Route parameters
  const params = useLocalSearchParams<{
    email?: string;
    name?: string;
    otpExpiresInSeconds?: string;
  }>();

  // Signup details stored temporarily in memory
  const draft = authDraft.getSignup();

  const routeEmail =
    typeof params.email === "string" ? params.email : "";
  const routeName =
    typeof params.name === "string" ? params.name : "";

  const email = routeEmail || draft?.email || "";
  const name = routeName || draft?.name || "";

  const initialExpiry = Number(params.otpExpiresInSeconds);

  // States
  const [otp, setOtp] = useState("");
  const [expiryTimer, setExpiryTimer] = useState(
    Number.isFinite(initialExpiry) && initialExpiry > 0
      ? initialExpiry
      : 300
  );

  const [resendCooldown, setResendCooldown] = useState(0);

  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const inputRef = useRef<TextInput>(null);

  // -----------------------------------------
  // OTP EXPIRY COUNTDOWN
  // -----------------------------------------

  useEffect(() => {
    if (expiryTimer <= 0) return;

    const interval = setInterval(() => {
      setExpiryTimer((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [expiryTimer]);

  // -----------------------------------------
  // RESEND COOLDOWN COUNTDOWN
  // -----------------------------------------

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const interval = setInterval(() => {
      setResendCooldown((previous) =>
        Math.max(0, previous - 1)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [resendCooldown]);

  // -----------------------------------------
  // FORMAT TIMER
  // -----------------------------------------

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // -----------------------------------------
  // READ BACKEND ERROR DETAILS
  // -----------------------------------------

  const getDetail = (
    error: AuthError,
    key: string
  ): unknown => {
    const details: unknown = error.details;

    if (Array.isArray(details)) {
      const matching = details.find(
        (item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          key in item
      );

      if (
        typeof matching === "object" &&
        matching !== null
      ) {
        return (matching as Record<string, unknown>)[key];
      }
    }

    if (
      typeof details === "object" &&
      details !== null
    ) {
      return (details as Record<string, unknown>)[key];
    }

    return undefined;
  };

  // -----------------------------------------
  // GO BACK TO SIGNUP
  // -----------------------------------------

  const goToSignup = () => {
    authDraft.clearSignup();
    router.replace("/auth/signup");
  };

  // -----------------------------------------
  // OTP INPUT CHANGE
  // -----------------------------------------

  const handleOtpChange = (value: string) => {
    const cleanedOtp = value
      .replace(/[^0-9]/g, "")
      .slice(0, 6);

    setOtp(cleanedOtp);
    setErrorMessage("");
  };

  // -----------------------------------------
  // VERIFY SIGNUP OTP
  // -----------------------------------------

  const handleVerify = async () => {
    if (isVerifying) return;

    if (!email) {
      Alert.alert(
        "Signup Session Missing",
        "Please return to signup and generate a new OTP.",
        [
          {
            text: "Go to Signup",
            onPress: goToSignup,
          },
        ]
      );
      return;
    }

    if (otp.length !== 6) {
      setErrorMessage(
        "Please enter the complete 6-digit OTP."
      );
      return;
    }

    if (expiryTimer <= 0) {
      setErrorMessage(
        "Your OTP has expired. Please request a new code."
      );
      return;
    }

    try {
      setIsVerifying(true);
      setErrorMessage("");

      // Verify OTP with backend
      await AuthService.verifySignup(email, otp);

      // AuthService saves session tokens after verification.
      await profileStorage.setActiveEmail(email);
      if (name) {
        await profileStorage.saveBasicInfo(email, name);
      }
      authDraft.clearSignup();

      Alert.alert(
        "Account Created",
        "Let's complete your fitness profile to personalize FitTrack.",
        [
          {
            text: "Continue",
            onPress: () => {
              router.replace({
                pathname: "/auth/complete-profile",
                params: { email, name },
              });
            },
          },
        ]
      );
    } catch (error) {
      console.log("Signup OTP verification error:", error);

      if (error instanceof AuthError) {
        switch (error.code) {
          case "INVALID_OTP": {
            const attemptsLeft = getDetail(
              error,
              "attemptsLeft"
            );

            setErrorMessage(
              attemptsLeft !== undefined
                ? `Incorrect OTP. ${attemptsLeft} attempts remaining.`
                : "Incorrect OTP. Please try again."
            );

            setOtp("");
            inputRef.current?.focus();
            break;
          }

          case "OTP_EXPIRED":
          case "OTP_LOCKED":
            setExpiryTimer(0);
            setOtp("");

            setErrorMessage(
              "Your OTP has expired or is locked. Please request a new code."
            );
            break;

          case "OTP_COOLDOWN": {
            const retryAfter =
              Number(
                getDetail(error, "retryAfterSeconds")
              ) || 30;

            setResendCooldown(retryAfter);

            setErrorMessage(
              `Please wait ${retryAfter} seconds before requesting another OTP.`
            );
            break;
          }

          case "OTP_LIMIT":
          case "ACCOUNT_LOCKED":
          case "RATE_LIMITED":
            setErrorMessage(
              error.message ||
                "Too many attempts. Please try again later."
            );
            break;

          case "SESSION_EXPIRED":
            setErrorMessage(
              "Your session has expired. Please sign up again."
            );
            break;

          default:
            setErrorMessage(
              error.message ||
                "Signup verification failed."
            );
        }
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to verify OTP."
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  // -----------------------------------------
  // RESEND SIGNUP OTP
  // -----------------------------------------

  const handleResend = async () => {
    if (isResending || resendCooldown > 0) return;

    const currentDraft = authDraft.getSignup();

    if (!currentDraft) {
      Alert.alert(
        "Signup Details Missing",
        "Please return to signup and submit your details again.",
        [
          {
            text: "Go to Signup",
            onPress: goToSignup,
          },
        ]
      );
      return;
    }

    try {
      setIsResending(true);
      setErrorMessage("");

      // Request a new OTP using saved signup details
      const result = await AuthService.resendSignupOtp(
        currentDraft.email,
        currentDraft.password,
        currentDraft.confirmPassword
      );

      // Reset expiry timer
      const newExpiry = Number(
        result.otpExpiresInSeconds
      );

      setExpiryTimer(
        Number.isFinite(newExpiry) && newExpiry > 0
          ? newExpiry
          : 300
      );

      // Reset OTP and start resend cooldown
      setOtp("");
      setResendCooldown(30);
      setErrorMessage("");

      Alert.alert(
        "OTP Sent",
        "A new signup verification code has been sent to your email."
      );

      inputRef.current?.focus();
    } catch (error) {
      console.log("Signup OTP resend error:", error);

      if (error instanceof AuthError) {
        switch (error.code) {
          case "OTP_COOLDOWN": {
            const retryAfter =
              Number(
                getDetail(error, "retryAfterSeconds")
              ) || 30;

            setResendCooldown(retryAfter);

            setErrorMessage(
              `Please wait ${retryAfter} seconds before resending.`
            );
            break;
          }

          case "OTP_LIMIT":
          case "ACCOUNT_LOCKED":
          case "RATE_LIMITED":
            setErrorMessage(
              error.message ||
                "Too many requests. Please try again later."
            );
            break;

          case "EMAIL_EXISTS":
            Alert.alert(
              "Already Registered",
              "This email is already registered. Please log in.",
              [
                {
                  text: "Go to Login",
                  onPress: () => {
                    authDraft.clearSignup();
                    router.replace("/auth/login");
                  },
                },
              ]
            );
            break;

          default:
            setErrorMessage(
              error.message || "Unable to resend OTP."
            );
        }
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to resend OTP."
        );
      }
    } finally {
      setIsResending(false);
    }
  };

  // -----------------------------------------
  // MASK EMAIL
  // -----------------------------------------

  const maskedEmail = email
    ? email.replace(/^(.{2}).*(@.*)$/, "$1***$2")
    : "your registered email";

  // -----------------------------------------
  // UI
  // -----------------------------------------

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
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={goToSignup}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.content}>
          {/* Verification Icon */}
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

          {/* Heading */}
          <Text style={[styles.title, { color: colors.text }]}>
            Verify Your Account
          </Text>

          <Text
            style={[
              styles.subtitle,
              { color: colors.secondary },
            ]}
          >
            Enter the 6-digit signup verification code sent to
          </Text>

          <Text style={[styles.email, { color: colors.orange }]}>
            {maskedEmail}
          </Text>

          {/* Expiry Timer */}
          <Text
            style={[
              styles.timerText,
              { color: colors.secondary },
            ]}
          >
            {expiryTimer > 0
              ? `OTP expires in ${formatTime(expiryTimer)}`
              : "OTP expired. Request a new code."}
          </Text>

          {/* OTP Input Boxes */}
          <TouchableOpacity
            activeOpacity={1}
            style={styles.otpContainer}
            onPress={() => inputRef.current?.focus()}
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.otpBox,
                  {
                    backgroundColor: colors.input,
                    borderColor:
                      index === otp.length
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
                  {otp[index] || ""}
                </Text>
              </View>
            ))}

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
              accessibilityLabel="Enter six digit signup OTP"
              editable={!isVerifying}
            />
          </TouchableOpacity>

          {/* Error Message */}
          {errorMessage ? (
            <Text style={styles.errorText}>
              {errorMessage}
            </Text>
          ) : null}

          {/* Verify Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleVerify}
            disabled={
              isVerifying ||
              otp.length !== 6 ||
              expiryTimer <= 0
            }
            style={[
              styles.verifyButton,
              {
                opacity:
                  isVerifying ||
                  otp.length !== 6 ||
                  expiryTimer <= 0
                    ? 0.6
                    : 1,
              },
            ]}
          >
            <LinearGradient
              colors={[colors.orange, colors.orangeLight]}
              style={styles.verifyGradient}
            >
              {isVerifying ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.verifyText}>
                  Verify & Create Account
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Resend Section */}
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
              disabled={
                resendCooldown > 0 || isResending
              }
              style={styles.resendButton}
              activeOpacity={0.7}
            >
              {isResending ? (
                <ActivityIndicator
                  size="small"
                  color={colors.orange}
                />
              ) : (
                <RefreshCw
                  size={15}
                  color={
                    resendCooldown > 0
                      ? colors.secondary
                      : colors.orange
                  }
                />
              )}

              <Text
                style={[
                  styles.resendLink,
                  {
                    color:
                      resendCooldown > 0
                        ? colors.secondary
                        : colors.orange,
                  },
                ]}
              >
                {isResending
                  ? "Sending..."
                  : resendCooldown > 0
                    ? `Resend in ${formatTime(resendCooldown)}`
                    : "Resend OTP"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <Text
          style={[
            styles.footer,
            { color: colors.secondary },
          ]}
        >
          Secure account verification powered by FitTrack
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// -----------------------------------------
// STYLES
// -----------------------------------------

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
    paddingBottom: 40,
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
    marginTop: 6,
    marginBottom: 22,
  },

  timerText: {
    fontSize: 12,
    marginBottom: 17,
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
    marginBottom: 12,
  },

  verifyButton: {
    width: "100%",
    borderRadius: 15,
    overflow: "hidden",
    marginTop: 12,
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
