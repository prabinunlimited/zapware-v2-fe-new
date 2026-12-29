// src/features/Auth/Login/Login.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import { motion } from "framer-motion";
import * as Yup from "yup";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faEyeSlash,
  faExternalLinkAlt,
} from "@fortawesome/free-solid-svg-icons";
import { AiOutlineClose } from "react-icons/ai";
import { MdDownload } from "react-icons/md";
import Select from "react-select";
import { RingLoader } from "react-spinners";
import { ArrowRight, UserPlus } from "lucide-react";

// Components
import Modal from "../../../components/PopupModal/Modal";

// Thunks
import {
  initializeApp,
  loginUser,
  generatePasscode,
  generateOTP,
  verifyPasscode,
  verifyOTP,
  downloadManual,
  resendOtpLogin,
  resendPasscodeLogin,
} from "../../Auth/authThunk";

// Selectors
import {
  selectAuth,
  selectIsLoading,
  selectPasscode,
  selectOtp,
  selectShowPasscodeInput,
  selectShowOtpInput,
  selectPasscodeSent,
  selectOtpSent,
  selectRememberMe,
  selectCustomerType,
  selectInputType,
  selectIsVerifyingPasscode,
  selectIsGeneratingPasscode,
  selectIsGeneratingOtp,
  selectIsVerifyingOtp,
  selectRequiresKycVerification,
  selectShowCustomerType,
  selectIsRedirecting,
} from "../../Auth/slices/authSlice";

// Actions
import {
  setLoading,
  setPasscode,
  setOtp,
  setShowPasscodeInput,
  setShowOtpInput,
  setPasscodeSent,
  setOtpSent,
  setRememberMe,
  setCustomerType,
  setInputType,
  setError,
  setOwnerDetails,
  setAuthState,
  setShowCustomerType,
  setRedirecting,
} from "../../Auth/slices/authSlice";

// Other selectors
import {
  selectCountries,
  selectSelectedCountry,
  selectCountriesLoading,
} from "../../Auth/slices/countrySlice";

// UI Slice imports
import {
  openModal,
  closeModal,
  togglePasswordVisibility,
  selectUI,
} from "../../Auth/slices/uiSlice";

import {
  selectDownloadStatus,
  selectLastDownloadUrl,
} from "../../Auth/slices/downloadSlice";
import { setSelectedCountry } from "../../Auth/slices/countrySlice";
import { partnerLogin, fetchAndStoreLogoutTime, getFrontendPopup } from "../../../services/authService";

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Double submission prevention
  const isSubmittingRef = useRef(false);
  const kycHandlingRef = useRef(false);

  // State for iframe management
  const [showPlaidIframe, setShowPlaidIframe] = useState(false);
  const [plaidUrl, setPlaidUrl] = useState("");
  const [showPlaidModal, setShowPlaidModal] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(true);
  const iframeRef = useRef(null);

  // State for country selection
  const [selectedPhoneCode, setSelectedPhoneCode] = useState(null);

  const isPartnerLoggingInRef = useRef(false);
  const hasInitPartnerLoginRef = useRef(false);

  const [isPartnerLoginLoading, setIsPartnerLoginLoading] = useState(false);

  const [showUserTypeModal, setShowUserTypeModal] = useState(false);
  const [userTypeOptions, setUserTypeOptions] = useState([]);
  const [userTypeMessage, setUserTypeMessage] = useState("");
  const [selectedUserType, setSelectedUserType] = useState("");
  const [isSubmittingUserType, setIsSubmittingUserType] = useState(false);
  const pendingUserTypeFlowRef = useRef(null);
  const pendingUserTypePayloadRef = useRef(null);

  const [showInstitutionModal, setShowInstitutionModal] = useState(false);
  const [institutionOptions, setInstitutionOptions] = useState([]);
  const [institutionMessage, setInstitutionMessage] = useState("");
  const [selectedInstitutionId, setSelectedInstitutionId] = useState("");
  const [isSubmittingInstitution, setIsSubmittingInstitution] = useState(false);
  const pendingInstitutionPayloadRef = useRef(null);
  const [showDownloadManual, setShowDownloadManual] = useState(false);
  const [hasAccount, setHasAccount] = useState(null);
  const [popupCheckDone, setPopupCheckDone] = useState(false);
  const [showSsnModal, setShowSsnModal] = useState(false);
  const [ssnCustomerUuid, setSsnCustomerUuid] = useState(null);
  const [ssnUpdatedBy, setSsnUpdatedBy] = useState(null);
  const [isSubmittingSsn, setIsSubmittingSsn] = useState(false);

  // Select state from Redux
  const auth = useSelector(selectAuth);
  const countries = useSelector(selectCountries);
  const countriesLoading = useSelector(selectCountriesLoading);
  const selectedCountry = useSelector(selectSelectedCountry);
  const ui = useSelector(selectUI);
  const downloadStatus = useSelector(selectDownloadStatus);
  const lastDownloadUrl = useSelector(selectLastDownloadUrl);
  const isVerifyingPasscode = useSelector(selectIsVerifyingPasscode);
  const isVerifyingOtp = useSelector(selectIsVerifyingOtp);
  const isGeneratingPasscode = useSelector(selectIsGeneratingPasscode);
  const isGeneratingOtp = useSelector(selectIsGeneratingOtp);
  const requiresKyc = useSelector(selectRequiresKycVerification);
  const showCustomerType = useSelector(selectShowCustomerType);
  const isRedirecting = useSelector(selectIsRedirecting);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);

  const [showFrontendPopup, setShowFrontendPopup] = useState(false);
  const [popupImageUrl, setPopupImageUrl] = useState("");

  // State for resend OTP login & dynamic countdown
  const [loginRequestUserId, setLoginRequestUserId] = useState(null);
  const [loginRequestUserType, setLoginRequestUserType] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResendingOtp, setIsResendingOtp] = useState(false);

  // Dynamic countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [resendCooldown]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // State for resend Passcode login & dynamic countdown
  const [passcodeLoginUserId, setPasscodeLoginUserId] = useState(null);
  const [passcodeLoginUserType, setPasscodeLoginUserType] = useState(null);
  const [passcodeCooldown, setPasscodeCooldown] = useState(0);
  const [isResendingPasscode, setIsResendingPasscode] = useState(false);

  // Dynamic countdown timer for Passcode
  useEffect(() => {
    if (passcodeCooldown <= 0) return;

    const timer = setInterval(() => {
      setPasscodeCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [passcodeCooldown]);

  // Proper loading state handling
  const isLoading = auth.loading?.general || false;
  const isSubmitting = auth.isSubmitting || false;

  // Destructure state with defaults
  const {
    passcode = [],
    otp = [],
    showPasscodeInput = false,
    showOtpInput = false,
    passcodeSent = false,
    otpSent = false,
    rememberMe = false,
    customerType = "",
    is_owner_login = false,
    owner_id = null,
  } = auth;

  const {
    modal = {},
    passwordVisible = false,
    isCountriesLoading = "N",
    gifImages = [],
  } = ui;

  const inputType = useSelector(selectInputType);
  const hostName = window.location.hostname;

  // ✅ Validation schema - defined before formik
  const validationSchema = Yup.object({
    email: Yup.string()
      .email("Invalid email address")
      .required("Email is required"),
    password: Yup.string()
      .min(8, "Password must be at least 8 characters")
      .required("Password is required"),
    mobile_number: Yup.string().when("inputType", {
      is: "mobile",
      then: (schema) =>
        schema
          .required("Mobile number is required")
          .matches(/^[0-9]+$/, "Must be only digits")
          .min(10, "Must be at least 10 digits")
          .max(15, "Must be at most 15 digits"),
    }),
    phone_code: Yup.string().when("inputType", {
      is: "mobile",
      then: (schema) => schema.required("Country code is required"),
    }),
    selected_country_id: Yup.string().when("inputType", {
      is: "mobile",
      then: (schema) => schema.required("Please select a country"),
    }),
    customerType: Yup.string().when([], {
      is: () => showCustomerType === "Y",
      then: (schema) => schema.required("Customer type is required"),
    }),
  });

  // Single initialization effect
  useEffect(() => {
    dispatch(initializeApp());
  }, [dispatch]);

  // Run partner login on page load & set default sign-in option (email/mobile)
  useEffect(() => {
    if (hasInitPartnerLoginRef.current) {
      return;
    }
    hasInitPartnerLoginRef.current = true;

    const initPartnerLogin = async () => {
      try {
        setIsPartnerLoginLoading(true);

        const response = await partnerLogin(true);

        if (response?.data?.download_registration_manual === "Y") {
          setShowDownloadManual(true);
        } else {
          setShowDownloadManual(false);
        }

        const signInType =
          response?.data?.default_signin_type ||
          localStorage.getItem("default_signin_type");

        if (signInType) {
          dispatch(setInputType(signInType));
        }

        const partnerId = localStorage.getItem("whitelabelledpartnerid");

        if (partnerId) {
          try {
            const popupResponse = await getFrontendPopup(partnerId);
            const imageUrl = popupResponse?.data?.image_url;

            if (imageUrl) {
              setPopupImageUrl(imageUrl);
              setShowFrontendPopup(true);
            }
          } catch (popupError) {
            console.error("Frontend popup fetch error:", popupError);
          } finally {
            setPopupCheckDone(true);
          }
        } else {
          setPopupCheckDone(true);
        }
      } catch (error) {
        console.error("Partner login error on mount:", error);
      } finally {
        setIsPartnerLoginLoading(false);
      }
    };

    initPartnerLogin();
  }, [dispatch]);

  useEffect(() => {
    if (localStorage.getItem("show_session_expired") === "true") {
      dispatch(
        openModal({
          title: "Session Expired",
          message: "You've been logged out due to inactivity. Please log in again.",
          type: "warning",
          modalProps: {
            showCloseButton: true, // stays open until user closes it
          },
        })
      );

      localStorage.removeItem("show_session_expired"); // so it doesn't show again on refresh
    }
  }, [dispatch]);

  // ✅ Reset stuck loading state
  useEffect(() => {
    const loadingTimer = setTimeout(() => {
      if (isLoading && !isSubmittingRef.current) {
        dispatch(setLoading(false));
      }
    }, 15000);

    return () => clearTimeout(loadingTimer);
  }, [isLoading, dispatch]);

  // ✅ KYC callback handler with duplicate prevention
  useEffect(() => {
    const handleKycCallback = () => {
      if (kycHandlingRef.current) {
        return;
      }

      kycHandlingRef.current = true;

      const urlParams = new URLSearchParams(window.location.search);
      const kycStatus = urlParams.get("status");
      const kycMessage = urlParams.get("message");
      const customerId = urlParams.get("customer_id");
      const plaidStatus = urlParams.get("plaid_status");
      const plaidError = urlParams.get("plaid_error");

      // Only process if we have relevant parameters
      const hasKycParams = kycStatus || plaidStatus || plaidError;
      if (!hasKycParams) {
        kycHandlingRef.current = false;
        return;
      }

      // Handle successful KYC
      if (kycStatus === "success" || plaidStatus === "success") {
        // Try to restore auth from temp storage
        const tempAuth = sessionStorage.getItem("temp_auth_data");
        const pendingAuth = sessionStorage.getItem("pending_kyc_auth");

        let authData = null;

        if (tempAuth) {
          try {
            authData = JSON.parse(tempAuth);
          } catch (e) {
            console.error("Failed to parse temp auth data");
          }
        }

        if (!authData && pendingAuth) {
          try {
            authData = JSON.parse(pendingAuth);
          } catch (e) {
            console.error("Failed to parse pending auth data");
          }
        }

        // Clear the URL parameters
        window.history.replaceState({}, "", window.location.pathname);

        dispatch(
          openModal({
            title: "Verification Successful! 🎉",
            message:
              kycMessage ||
              "Your bank verification has been completed successfully.",
            type: "success",
            modalProps: {
              showCloseButton: true,
              onClose: () => {
                const redirectCustomerUuid = localStorage.getItem("customer_uuid");
                if (redirectCustomerUuid && !isRedirecting) {
                  dispatch(setRedirecting(true));
                  sessionStorage.removeItem("temp_auth_data");
                  sessionStorage.removeItem("pending_kyc_auth");
                  navigate(`/home/${redirectCustomerUuid}`);
                } else {
                  navigate("/");
                }
                kycHandlingRef.current = false;
              },
            },
          })
        );
      }

      // Handle failed KYC
      else if (
        kycStatus === "failed" ||
        plaidStatus === "error" ||
        plaidError
      ) {
        dispatch(
          openModal({
            title: "Verification Failed",
            message:
              kycMessage ||
              plaidError ||
              "We were unable to complete your bank verification. Please try again.",
            type: "error",
            modalProps: {
              showCloseButton: true,
              onClose: () => {
                window.history.replaceState({}, "", window.location.pathname);
                sessionStorage.removeItem("temp_auth_data");
                sessionStorage.removeItem("pending_kyc_auth");
                kycHandlingRef.current = false;
              },
            },
          })
        );
      } else {
        kycHandlingRef.current = false;
      }
    };

    handleKycCallback();
  }, [dispatch, navigate, isRedirecting]);

  // ✅ Owner login redirect
  useEffect(() => {
    if (is_owner_login && owner_id && !isRedirecting) {
      dispatch(setRedirecting(true));
      navigate(`/signupowner/${owner_id}`);
    }
  }, [is_owner_login, owner_id, navigate, isRedirecting, dispatch]);

  // Download status handler
  useEffect(() => {
    if (downloadStatus === "succeeded" && lastDownloadUrl) {
      window.open(lastDownloadUrl, "_blank");
    }
  }, [downloadStatus, lastDownloadUrl]);

  // ✅ Auth state change handler with redirect prevention
  useEffect(() => {
    const shouldRedirect =
      auth.isAuthenticated && auth.customerId && auth.token && !isRedirecting;

    if (shouldRedirect) {
      dispatch(setRedirecting(true));
      handleSuccessfulLoginRedirect({
        customer_id: auth.customerId,
        customerUuid: processedData.customerUuid,
        customerUuid: auth.user?.customerUuid,
        isRemittanceOnlyCustomer: auth.user?.isRemittanceOnlyCustomer || false,
        beneficaryLogin: auth.user?.beneficaryLogin,   // NEW
        beneficaryId: auth.user?.beneficaryId,
      });
    }
  }, [
    auth.isAuthenticated,
    auth.customerId,
    auth.token,
    auth.user,
    isRedirecting,
    dispatch,
  ]);

  // ========== HANDLER FUNCTIONS ==========

  const handleSuccessfulLoginRedirect = (processedData) => {
    const beneficaryLogin =
      processedData.beneficaryLogin ?? localStorage.getItem("beneficaryLogin");
    const beneficaryId =
      processedData.beneficaryId ?? localStorage.getItem("beneficaryId");

    if (beneficaryLogin === "Y" && beneficaryId) {
      navigate(`/benefhome/${beneficaryId}`, { replace: true });
      return;
    }

    const shouldRedirectToHomeRemit =
      processedData.isRemittanceOnlyCustomer === "Y" ||
      processedData.isRemittanceOnlyCustomer === true;

      const customerUuid = processedData.customerUuid ||localStorage.getItem("customer_uuid") 

    const redirectPath = shouldRedirectToHomeRemit
      ? `/homeremit/${customerUuid}`
      : `/home/${customerUuid}`;

    navigate(redirectPath, { replace: true });
  };

  // KYC verification handler
  const handleKycVerification = async (response, values) => {
    // Check for owner login first with proper validation
    if (response.is_owner_login === true || response.is_owner_login === "1") {
      return response;
    }

    // Account application pending, no Plaid action needed - just show message
    if (response.isAccountPending) {
      dispatch(
        openModal({
          title: "Account Application Pending",
          message: response.plaid_message,
          type: "warning",
          modalProps: {
            showCloseButton: true,
          },
        })
      );
      return null;
    }

    if (response.requiresPlaidRedirect && response.plaidUrl) {
      // Store data
      const pendingAuth = {
        email: values.email,
        customer_id: response.customer_id,
        timestamp: Date.now(),
        plaidUrl: response.plaidUrl,
      };
      sessionStorage.setItem("pending_kyc_auth", JSON.stringify(pendingAuth));

      // Show modal with Plaid options
      setPlaidUrl(response.plaidUrl);
      setShowPlaidModal(true);

      return null;
    }

    // Handle successful login
    if (response.token && response.customer_id) {
      return response;
    }

    throw new Error("Unexpected login response");
  };

  // Open Plaid in new window
  const openPlaidInNewWindow = () => {
    const plaidWindow = window.open(
      plaidUrl,
      "plaid_verification",
      "width=800,height=700,scrollbars=yes,resizable=yes,top=100,left=100"
    );

    if (plaidWindow) {
      // Set up monitoring for the Plaid window
      monitorPlaidWindow(plaidWindow);
      setShowPlaidModal(false);

      dispatch(
        openModal({
          title: "Bank Verification Started",
          message:
            "A new window has opened for bank verification. Please complete the verification process there. You can return to this page after completion.",
          type: "info",
          modalProps: {
            showCloseButton: true,
          },
        })
      );
    } else {
      // Popup blocked - show alternative options
      dispatch(
        openModal({
          title: "Popup Blocked",
          message:
            "Please allow popups for this site, or use the manual link below.",
          type: "warning",
          modalProps: {
            actions: [
              {
                label: "Copy Verification Link",
                primary: true,
                actionType: "CALLBACK",
                callback: () => {
                  navigator.clipboard.writeText(plaidUrl);
                  dispatch(
                    openModal({
                      title: "Link Copied",
                      message:
                        "Verification link copied to clipboard. Please paste it in a new browser tab.",
                      type: "success",
                    })
                  );
                },
              },
              {
                label: "Open Link Now",
                primary: false,
                actionType: "CALLBACK",
                callback: () => {
                  window.open(plaidUrl, "_blank");
                  setShowPlaidModal(false);
                },
              },
            ],
          },
        })
      );
    }
  };

  // Monitor Plaid window for completion
  const monitorPlaidWindow = (plaidWindow) => {
    let checkCount = 0;
    const maxChecks = 300;

    const checkWindow = setInterval(() => {
      checkCount++;

      if (plaidWindow.closed) {
        clearInterval(checkWindow);

        // Show completion message
        setTimeout(() => {
          dispatch(
            openModal({
              title: "Verification Completed",
              message:
                "Thank you for completing bank verification. You can now try logging in again.",
              type: "success",
              modalProps: {
                showCloseButton: true,
                onClose: () => {
                  dispatch(setPasscode(new Array(6).fill("")));
                  dispatch(setShowPasscodeInput(false));
                  dispatch(setPasscodeSent(false));
                },
              },
            })
          );
        }, 1000);
      } else if (checkCount >= maxChecks) {
        // Timeout after 5 minutes
        clearInterval(checkWindow);
      }
    }, 1000);
  };

  // Open Plaid in same tab
  const openPlaidInSameTab = () => {
    window.location.href = plaidUrl;
  };

  // Close Plaid modal
  const closePlaidModal = () => {
    setShowPlaidModal(false);
    setPlaidUrl("");
  };

  // Memoize country options - defined after formik will be but before it's used
  // We'll define these after formik is initialized

  //  Formik setup with double-submission prevention
  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
      phone_code: "",
      selected_country_id: "",
      mobile_number: "",
      inputType: "email",
      customerType: "",
    },
    validationSchema,
    onSubmit: async (values) => {
      //  PREVENT DOUBLE SUBMISSION
      if (isSubmittingRef.current) {
        return;
      }

      isSubmittingRef.current = true;

      try {
        let payload = {
          sign_in_option: inputType,
          email: values.email,
          mobile_number: values.mobile_number,
          phone_code: values.phone_code,
          password: values.password,
          passcode: Array.isArray(passcode) ? passcode.join("") : "",
          otp: Array.isArray(otp) ? otp.join("") : "",
        };

        if (showCustomerType === "Y" && values.customerType) {
          payload.customer_type = values.customerType;
        }

        if (showCustomerType === "Y" && !values.customerType) {
          dispatch(
            openModal({
              title: "Error",
              message: "Please select a customer type",
              type: "error",
            })
          );
          return;
        }

        dispatch(setLoading(true));

        const response = await dispatch(loginUser(payload)).unwrap();

        if (showPasscodeInput || showOtpInput) {
          dispatch(setShowPasscodeInput(false));
          dispatch(setShowOtpInput(false));
        }

        if (!response.verified) {
          if (inputType === "email") {
            await dispatch(
              generatePasscode({
                email: values.email,
                password: values.password,
                ...(showCustomerType === "Y" &&
                  values.customerType && {
                  customer_type: values.customerType,
                }),
              })
            ).unwrap();
            dispatch(setShowPasscodeInput(true));
            dispatch(setPasscodeSent(true));
            return;
          } else {
            await dispatch(
              generateOTP({
                phone_code: values.phone_code,
                mobile_number: values.mobile_number,
                ...(showCustomerType === "Y" &&
                  values.customerType && {
                  customer_type: values.customerType,
                }),
              })
            ).unwrap();
            dispatch(setShowOtpInput(true));
            dispatch(setOtpSent(true));
            return;
          }
        }

        const processedData = await handleKycVerification(response, values);

        if (processedData) {
          if (processedData.is_owner_login === "1") {
            dispatch(
              setOwnerDetails({
                is_owner_login: true,
                owner_id: processedData.owner_id,
                owner_role_name: processedData.owner_role_name,
              })
            );
            dispatch(setRedirecting(true));
            navigate(`/signupowner/${processedData.owner_id}`);
            return;
          }

          if (processedData.bank_approve_status !== "1") {
            throw new Error(
              "Bank account not approved. Please contact support."
            );
          }

          const authState = {
            token: processedData.token,
            customerId: processedData.customer_id,
            isAuthenticated: true,
            user: {
              customerType: processedData.customer_type,
              isRemittanceOnlyCustomer: processedData.isRemittanceOnlyCustomer,
              beneficaryLogin: processedData.beneficaryLogin || null,   // NEW
              beneficaryId: processedData.beneficaryId || null,
              loginUserType: processedData.login_user_type || null,
              customerUuid: processedData.customerUuid || null,
              beneficaryUuid: processedData.beneficaryUuid || null,
              [inputType === "email" ? "email" : "mobile_number"]:
                inputType === "email" ? values.email : values.mobile_number,
            },
          };

          //  ADD THIS CODE RIGHT AFTER the authState definition (before dispatch(setAuthState))
          localStorage.setItem('authcustomer_id', processedData.customer_id);
          localStorage.setItem('bearertoken', processedData.token);
          localStorage.setItem('login_user_type', processedData.login_user_type || '');

          if (processedData.login_user_type === 'customer' && processedData.customerUuid) {
            localStorage.setItem('customer_uuid', processedData.customerUuid);
            localStorage.removeItem('beneficiary_uuid'); // Clear beneficiary UUID if switching
          } else if (processedData.login_user_type === 'beneficiary' && processedData.beneficaryUuid) {
            localStorage.setItem('beneficiary_uuid', processedData.beneficaryUuid);
            localStorage.removeItem('customer_uuid'); // Clear customer UUID if switching
          }

          if (processedData.isRemittanceOnlyCustomer) {
            localStorage.setItem('isRemittanceOnlyCustomer', processedData.isRemittanceOnlyCustomer);
          }
          if (processedData.customer_type) {
            localStorage.setItem('customer_type', processedData.customer_type);
          }
          if (processedData.beneficaryLogin) {
            localStorage.setItem('beneficaryLogin', processedData.beneficaryLogin);
          }
          if (processedData.beneficaryId) {
            localStorage.setItem('beneficaryId', processedData.beneficaryId);
          }
          if (processedData.applied_zai_account) {
            localStorage.setItem('applied_zai_account', processedData.applied_zai_account);
          }
          if (processedData.hasSilaBankAccount) {
            localStorage.setItem('hasSilaBankAccount', processedData.hasSilaBankAccount);
          }

          dispatch(setAuthState(authState));
          await fetchAndStoreLogoutTime();

          dispatch(
            openModal({
              title: "Success",
              type: "success",
              modalComponent: "SuccessModal",
              modalProps: {
                message: "Login successful! Redirecting to your dashboard...",
                showSpinner: true,
              },
              disableBackdropClick: true,
              disableEscapeKey: true,
            })
          );

          setTimeout(() => {
            dispatch(closeModal());
            dispatch(setRedirecting(true));
            handleSuccessfulLoginRedirect(processedData);
          }, 1500);
        }
      } catch (error) {
        dispatch(setLoading(false));
        dispatch(setPasscode([]));
        dispatch(setOtp([]));
        dispatch(setShowPasscodeInput(false));
        dispatch(setShowOtpInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setOtpSent(false));

        dispatch(
          openModal({
            title: "Login Failed",
            message:
              error.message ||
              "An error occurred during login. Please try again.",
            type: "error",
          })
        );
      } finally {
        // ✅ RESET SUBMISSION FLAG
        isSubmittingRef.current = false;
      }
    },
  });

  const {
    values,
    handleBlur,
    handleChange,
    handleSubmit,
    errors,
    touched,
    setFieldValue,
  } = formik;

  // ✅ Memoize country options - AFTER formik is defined
  const countryOptions = useMemo(() => {
    return Array.isArray(countries)
      ? countries.map((country) => ({
        value: country.id,
        label: `${country.name} (${country.phone_code})`,
        countryName: country.name,
        phone_code: country.phone_code,
        flagUrl: country.flag_url,
      }))
      : [];
  }, [countries]);

  // ✅ Find current country option - AFTER formik is defined
  const currentCountryOption = useMemo(() => {
    if (!values.selected_country_id) {
      return null;
    }

    return countryOptions.find(
      (option) => option.value === values.selected_country_id
    ) || null;
  }, [countryOptions, values.selected_country_id]);

  // ✅ Country select handler - defined after setFieldValue is available
  const handleCountrySelect = (selectedOption) => {
    if (!selectedOption) return;

    setFieldValue("selected_country_id", selectedOption.value);
    setFieldValue("phone_code", selectedOption.phone_code);

    dispatch(
      setSelectedCountry({
        country: selectedOption.countryName,
        countryCode: selectedOption.phone_code,
        flagUrl: selectedOption.flagUrl,
      })
    );
  };

  const USER_TYPE_OPTIONS_MAP = [
    { key: "user_is_customer", value: "customer", label: "Customer" },
    { key: "user_is_customer_staff", value: "customer_staff", label: "Customer Staff" },
    { key: "user_is_beneficiary", value: "beneficiary", label: "Beneficiary" },
    { key: "user_is_owner", value: "owner", label: "Owner" },
  ];

  const getUserTypeOptions = (data) =>
    USER_TYPE_OPTIONS_MAP.filter((opt) => data?.[opt.key] === 1).map(
      ({ value, label }) => ({ value, label })
    );

  // Handler functions
  const handleGeneratePasscode = async (e) => {
    e.preventDefault();

    if (isGeneratingPasscode) {
      return;
    }

    if (!values.email || !values.password) {
      dispatch(
        openModal({
          title: "Error",
          message: "Please fill all fields",
          type: "error",
        })
      );
      return;
    }

    const payload = {
      email: values.email,
      password: values.password,
    };

    if (showCustomerType === "Y" && values.customerType) {
      payload.customer_type = values.customerType;
    }

    try {
      dispatch(setLoading(true));

      const result = await dispatch(generatePasscode(payload)).unwrap();

      if (result.status === "multiple_accounts") {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode([]));
        dispatch(
          openModal({
            title: "Multiple Accounts Found",
            message: result.message,
            type: "info",
            modalProps: {
              showCloseButton: true,
              actions: [
                {
                  label: "OK",
                  primary: true,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(closeModal());
                  },
                },
              ],
            },
          })
        );
        return;
      }

      if (result.data?.checkMultipleCustomer === "Y") {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode([]));
        dispatch(
          openModal({
            title: "Multiple Accounts Found",
            message: result.message,
            type: "info",
            modalProps: {
              showCloseButton: true,
              actions: [
                {
                  label: "OK",
                  primary: true,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(closeModal());
                  },
                },
              ],
            },
          })
        );
        return;
      }

      // Capture response data from request-passcode-login
      if (result.data) {
        if (result.data.login_request_user_id) {
          setPasscodeLoginUserId(result.data.login_request_user_id);
        }
        if (result.data.login_request_user_type) {
          setPasscodeLoginUserType(result.data.login_request_user_type);
          setSelectedUserType(result.data.login_request_user_type);
        }
        if (result.data.resend_minutes) {
          setPasscodeCooldown(Number(result.data.resend_minutes) * 60);
        }
      }

      dispatch(setShowPasscodeInput(true));
      dispatch(setPasscodeSent(true));
      dispatch(setPasscode(new Array(6).fill("")));

      dispatch(
        openModal({
          title: "Passcode Sent",
          message: "A 6-digit passcode has been sent to your email address.",
          type: "success",
          modalProps: {
            autoClose: true,
            autoCloseDelay: 3000,
          },
        })
      );
    } catch (error) {
      console.log("🔍 Passcode Generation Error:", error);

      if (error.hasMultipleUserTypes) {
        pendingUserTypeFlowRef.current = "passcode";
        pendingUserTypePayloadRef.current = payload;
        setUserTypeOptions(getUserTypeOptions(error.data));
        setUserTypeMessage(error.message || "Please select a user type");
        setSelectedUserType("");
        setShowUserTypeModal(true);
        return;
      }

      if (
        error.data?.blocked_status === 1 ||
        error.payload?.data?.blocked_status === 1
      ) {
        dispatch(
          openModal({
            title: "Account Blocked",
            message: "Your account has been blocked. Please contact support.",
            type: "error",
            modalProps: {
              actions: [
                {
                  label: "Contact Support",
                  primary: true,
                  actionType: "NAVIGATE",
                  path: "/contact-support",
                },
              ],
            },
          })
        );
        return;
      }

      dispatch(
        openModal({
          title: "Error",
          message: error,
          type: "error",
        })
      );
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleGenerateOTP = async () => {
    if (isGeneratingOtp) {
      return;
    }

    if (!values.phone_code || !values.mobile_number || !values.password) {
      dispatch(
        openModal({
          title: "Error",
          message: "Please enter country code, mobile number, AND password",
          type: "error",
        })
      );
      return;
    }

    const payload = {
      phone_code: values.phone_code,
      mobile_number: values.mobile_number,
      password: values.password,
      ...(showCustomerType === "Y" &&
        values.customerType && {
        customer_type: values.customerType,
      }),
    };

    try {
      const result = await dispatch(generateOTP(payload)).unwrap();

      if (result.status === "multiple_institutions") {
        dispatch(setShowOtpInput(false));
        dispatch(setOtpSent(false));
        dispatch(setOtp(new Array(6).fill("")));

        pendingInstitutionPayloadRef.current = payload;
        setInstitutionOptions(result.customers || []);
        setInstitutionMessage(result.message || "Please select an institution");
        setSelectedInstitutionId("");
        setShowInstitutionModal(true);
        return;
      }

      if (result.status === "multiple_accounts") {
        dispatch(setShowOtpInput(false));
        dispatch(setOtpSent(false));
        dispatch(setOtp(new Array(6).fill("")));

        dispatch(
          openModal({
            title: "Multiple Accounts Found",
            message: result.message,
            type: "info",
            modalProps: {
              showCloseButton: true,
              actions: [
                {
                  label: "OK",
                  primary: true,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(closeModal());
                  },
                },
              ],
            },
          })
        );
        return;
      }

      // Capture response data from send-otp-login
      if (result.data) {
        if (result.data.login_request_user_id) {
          setLoginRequestUserId(result.data.login_request_user_id);
        }
        if (result.data.login_request_user_type) {
          setLoginRequestUserType(result.data.login_request_user_type);
          setSelectedUserType(result.data.login_request_user_type);
        }
        if (result.data.resend_minutes) {
          setResendCooldown(Number(result.data.resend_minutes) * 60);
        }
      }

      if (!result.message || result.message === "OTP sent successfully") {
        dispatch(setShowOtpInput(true));
        dispatch(setOtpSent(true));
        dispatch(setOtp(new Array(6).fill("")));
      }

      if (result.message) {
        dispatch(
          openModal({
            title: result.message.includes("Invalid") ? "Error" : "Success",
            message: result.message,
            type: result.message.includes("Invalid") ? "error" : "success",
          })
        );
      }
    } catch (error) {
      if (error.hasMultipleUserTypes) {
        pendingUserTypeFlowRef.current = "otp";
        pendingUserTypePayloadRef.current = payload;
        setUserTypeOptions(getUserTypeOptions(error.data));
        setUserTypeMessage(error.message || "Please select a user type");
        setSelectedUserType("");
        setShowUserTypeModal(true);
        return;
      }

      if (error.requiresCustomerType) {
        dispatch(
          openModal({
            title: "Select Account Type",
            message: error.message,
            type: "info",
          })
        );
        return;
      }

      dispatch(
        openModal({
          title: "Error",
          message: error.message || "Failed to generate OTP",
          type: "error",
        })
      );
    }
  };

  const handleResendOTP = async () => {
    if (isResendingOtp || resendCooldown > 0) return;

    if (!loginRequestUserId || !loginRequestUserType) {
      handleGenerateOTP();
      return;
    }

    setIsResendingOtp(true);

    try {
      const payload = {
        login_request_user_id: loginRequestUserId,
        login_request_user_type: loginRequestUserType,
      };

      const result = await dispatch(resendOtpLogin(payload)).unwrap();

      // Reset cooldown dynamically from the returned minutes
      const minutes = result.data?.resend_minutes || 1;
      setResendCooldown(Number(minutes) * 60);

      dispatch(setOtp(new Array(6).fill("")));

      dispatch(
        openModal({
          title: "Success",
          message: result.message || "OTP resent successfully.",
          type: "success",
          modalProps: {
            autoClose: true,
            autoCloseDelay: 3000,
          },
        })
      );
    } catch (error) {
      dispatch(
        openModal({
          title: "Error",
          message: typeof error === "string" ? error : error?.message || "Failed to resend OTP",
          type: "error",
        })
      );
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleResendPasscode = async () => {
    if (isResendingPasscode || passcodeCooldown > 0) return;

    if (!passcodeLoginUserId || !passcodeLoginUserType) {
      handleGeneratePasscode({ preventDefault: () => { } });
      return;
    }

    setIsResendingPasscode(true);

    try {
      const payload = {
        login_request_user_id: passcodeLoginUserId,
        login_request_user_type: passcodeLoginUserType,
      };

      const result = await dispatch(resendPasscodeLogin(payload)).unwrap();

      // Set countdown dynamically from returned resend_minutes
      const minutes = result.data?.resend_minutes || 1;
      setPasscodeCooldown(Number(minutes) * 60);

      dispatch(setPasscode(new Array(6).fill("")));

      dispatch(
        openModal({
          title: "Success",
          message: result.message || "Passcode resent successfully.",
          type: "success",
          modalProps: {
            autoClose: true,
            autoCloseDelay: 3000,
          },
        })
      );
    } catch (error) {
      dispatch(
        openModal({
          title: "Error",
          message: typeof error === "string" ? error : error?.message || "Failed to resend passcode",
          type: "error",
        })
      );
    } finally {
      setIsResendingPasscode(false);
    }
  };

  const handleConfirmUserType = async () => {
    if (!selectedUserType || !pendingUserTypeFlowRef.current) return;

    const flow = pendingUserTypeFlowRef.current;
    const payload = {
      ...pendingUserTypePayloadRef.current,
      user_type: selectedUserType,
    };

    setIsSubmittingUserType(true);
    setShowUserTypeModal(false);

    try {
      if (flow === "passcode") {
        dispatch(setLoading(true));
        const result = await dispatch(generatePasscode(payload)).unwrap();

        if (result.data) {
          if (result.data.login_request_user_id) {
            setPasscodeLoginUserId(result.data.login_request_user_id);
          }
          if (result.data.login_request_user_type) {
            setPasscodeLoginUserType(result.data.login_request_user_type);
            setSelectedUserType(result.data.login_request_user_type); // Keeps selected user type synced
          }
          if (result.data.resend_minutes) {
            setPasscodeCooldown(Number(result.data.resend_minutes) * 60);
          }
        }

        dispatch(setShowPasscodeInput(true));
        dispatch(setPasscodeSent(true));
        dispatch(setPasscode(new Array(6).fill("")));

        dispatch(
          openModal({
            title: "Passcode Sent",
            message:
              result.message ||
              "A 6-digit passcode has been sent to your email address.",
            type: "success",
            modalProps: {
              autoClose: true,
              autoCloseDelay: 3000,
            },
          })
        );
      } else {
        const result = await dispatch(generateOTP(payload)).unwrap();

        if (!result.message || result.message === "OTP sent successfully") {
          dispatch(setShowOtpInput(true));
          dispatch(setOtpSent(true));
          dispatch(setOtp(new Array(6).fill("")));
        }

        if (result.message) {
          dispatch(
            openModal({
              title: result.message.includes("Invalid") ? "Error" : "Success",
              message: result.message,
              type: result.message.includes("Invalid") ? "error" : "success",
            })
          );
        }
      }
    } catch (error) {
      dispatch(
        openModal({
          title: "Error",
          message: error.message || "Failed to proceed",
          type: "error",
        })
      );
    } finally {
      setIsSubmittingUserType(false);
      if (flow === "passcode") dispatch(setLoading(false));
      pendingUserTypeFlowRef.current = null;
      pendingUserTypePayloadRef.current = null;
    }
  };

  const handleConfirmInstitution = async () => {
    console.log("🟢 CONFIRM CLICKED", {
      selectedInstitutionId,
      pending: pendingInstitutionPayloadRef.current,
    });
    if (!selectedInstitutionId || !pendingInstitutionPayloadRef.current) return;

    const payload = {
      ...pendingInstitutionPayloadRef.current,
      customer_id: selectedInstitutionId,
    };

    setIsSubmittingInstitution(true);
    setShowInstitutionModal(false);

    try {
      const result = await dispatch(generateOTP(payload)).unwrap();

      if (!result.message || result.message === "OTP sent successfully") {
        dispatch(setShowOtpInput(true));
        dispatch(setOtpSent(true));
        dispatch(setOtp(new Array(6).fill("")));
      }

      if (result.message) {
        dispatch(
          openModal({
            title: result.message.includes("Invalid") ? "Error" : "Success",
            message: result.message,
            type: result.message.includes("Invalid") ? "error" : "success",
          })
        );
      }
    } catch (error) {
      dispatch(
        openModal({
          title: "Error",
          message: error.message || "Failed to proceed",
          type: "error",
        })
      );
    } finally {
      setIsSubmittingInstitution(false);
      pendingInstitutionPayloadRef.current = null;
    }
  };

  const handleManualDownload = async (e) => {
    e.preventDefault();
    try {
      const result = await dispatch(
        downloadManual({
          placement: "Login Page",
        })
      ).unwrap();

      window.open(result.file_path, "_blank");
    } catch (error) {
      let errorMessage = "Failed to download manual";
      if (error.includes("Manual file path not found")) {
        errorMessage = "The manual file is currently unavailable";
      } else if (error.includes("Authentication")) {
        errorMessage = "Please login to download the manual";
      }

      dispatch(
        openModal({
          title: "Download Error",
          message: errorMessage,
          type: "error",
        })
      );
    }
  };

  const handlePasscodeChange = (e, index) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 1);
    const newPasscode = [...passcode];
    newPasscode[index] = value;
    dispatch(setPasscode(newPasscode));

    if (value && index < passcode.length - 1) {
      setTimeout(() => {
        const nextInput = document.getElementById(
          `passcode-input-${index + 1}`
        );
        if (nextInput) nextInput.focus();
      }, 10);
    }
  };

  const handlePasscodeKeyDown = (e, index) => {
    if (e.key === "Backspace" && !passcode[index] && index > 0) {
      const prevInput = document.getElementById(`passcode-input-${index - 1}`);
      if (prevInput) {
        setTimeout(() => prevInput.focus(), 10);
      }
    }

    if (e.key === "v" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      navigator.clipboard.readText().then((text) => {
        const pasteData = text.replace(/\D/g, "").slice(0, 6);
        if (pasteData.length === 6) {
          const newPasscode = pasteData.split("");
          dispatch(setPasscode(newPasscode));
          setTimeout(() => {
            document.getElementById(`passcode-input-5`)?.focus();
          }, 10);
        }
      });
    }
  };

  const handleOtpChange = (e, index) => {
    const value = e.target.value.slice(0, 1);
    const newOtp = [...otp];
    newOtp[index] = value;
    dispatch(setOtp(newOtp));

    if (value && index < otp.length - 1) {
      document.getElementById(`otp-input-${index + 1}`).focus();
    }
  };

  const handleVerifyPasscode = async () => {
    if (isVerifyingPasscode) {
      return;
    }

    if (passcode.join("").length !== 6) {
      dispatch(
        openModal({
          title: "Incomplete Code",
          message: "Please enter all 6 digits to continue",
          type: "error",
        })
      );
      return;
    }

    try {
      if (!values.email) {
        throw new Error("Email is required for verification");
      }

      const verifyPayload = {
        email: values.email.trim().toLowerCase(),
        passcode: passcode,
        password: values.password,
        sign_in_option: inputType,
        context: "login_verification",
        ...(showCustomerType === "Y" &&
          values.customerType && {
          customer_type: values.customerType,
        }),

        ...(selectedUserType && {
          user_type: selectedUserType,
        }),
      };

      const result = await dispatch(verifyPasscode(verifyPayload)).unwrap();

      // NEW: Check for owner login
      if (result.is_owner_login === true || result.is_owner_login === "1") {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode(new Array(6).fill("")));

        dispatch(
          setOwnerDetails({
            is_owner_login: true,
            owner_id: result.owner_id,
            owner_role_name: result.owner_role_name,
          })
        );
        dispatch(setRedirecting(true));
        navigate(`/signupowner/${result.owner_id}`);
        return;
      }

      //  NEW: Case 1 - Remittance Only Customer with Pending KYC (Show message, NO redirect)
      if (result.kyc_status === "0" && result.isRemittanceOnlyCustomer === "Y") {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode(new Array(6).fill("")));

        if (result.plaid_kyc_required === "Y") {
          if (result.plaidUrl) {
            dispatch(
              openModal({
                title: "Verification Required",
                message: "Redirecting to KYC Verification. Please complete and login",
                type: "info",
                modalProps: {
                  showSpinner: true,
                  autoClose: true,
                  autoCloseDelay: 2000,
                },
              })
            );

            setTimeout(() => {
              dispatch(closeModal());
              window.open(result.plaidUrl, "_blank", "noopener,noreferrer");
            }, 2000);
          } else {
            dispatch(
              openModal({
                title: "Verification Error",
                message: result.plaid_message || "Unable to complete KYC verification. Please contact support.",
                type: "error",
                modalProps: {
                  showCloseButton: true,
                },
              })
            );
          }
          return;
        }

        if (!result.customerSsn) {
          setSsnCustomerUuid(result.customerUuid);
          setSsnUpdatedBy(result.customer_id);
          setShowSsnModal(true);
          return;
        }
        dispatch(
          openModal({
            title: "KYC Verification Pending",
            message: result.plaid_message,
            type: "warning",
            modalProps: {
              showCloseButton: true,
            },
          })
        );
        return;
      }
      // NEW: Case 1b - Non-Remittance Customer, KYC pending but no Plaid action required (Show message, NO redirect)
      if (result.isAccountPending) {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode(new Array(6).fill("")));

        dispatch(
          openModal({
            title: "Account Application Pending",
            message: result.plaid_message,
            type: "warning",
            modalProps: {
              showCloseButton: true,
            },
          })
        );
        return;
      }

      // NEW: Case 2 - Non-Remittance Customer with Pending KYC (Redirect to Plaid in new tab)
      if (result.requiresPlaidRedirect && result.plaidUrl) {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode(new Array(6).fill("")));

        // 1. Show the message modal first
        dispatch(
          openModal({
            title: "Verification Required",
            message: "Redirecting to KYC Verification. Please complete and login",
            type: "info",
            modalProps: {
              showSpinner: true,
              autoClose: true,
              autoCloseDelay: 2000,
            },
          })
        );

        // 2. Open Plaid in a new tab after 2 seconds
        setTimeout(() => {
          dispatch(closeModal());
          window.open(result.plaidUrl, "_blank", "noopener,noreferrer");
        }, 2000);
        return;
      }

      // Keep existing code for Plaid redirect (if any)
      if (result.requiresPlaidRedirect) {
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));
        dispatch(setPasscode(new Array(6).fill("")));

        const processedData = await handleKycVerification(result, values);
        return;
      }

      const processedData = await handleKycVerification(result, values);

      if (processedData === null) {
        return;
      }

      if (processedData && processedData.token && processedData.customer_id) {
        const customerId = processedData.customer_id;

        await new Promise((resolve) => setTimeout(resolve, 100));

        dispatch(
          setAuthState({
            token: processedData.token,
            customerId: customerId,
            user: {
              email: values.email,
              isRemittanceOnlyCustomer:
                processedData.isRemittanceOnlyCustomer || false,
              customerType: processedData.customer_type || "individual",
              beneficaryLogin: processedData.beneficaryLogin || null,   // NEW
              beneficaryId: processedData.beneficaryId || null,
            },
          })
        );

        //  ADD THIS CODE RIGHT HERE (after setAuthState but before dispatch(setPasscode))
        localStorage.setItem('authcustomer_id', customerId);
        localStorage.setItem('bearertoken', processedData.token);

        if (processedData.login_user_type === 'customer' && processedData.customerUuid) {
          localStorage.setItem('customer_uuid', processedData.customerUuid);
          localStorage.removeItem('beneficiary_uuid');
        } else if (processedData.login_user_type === 'beneficiary' && processedData.beneficaryUuid) {
          localStorage.setItem('beneficiary_uuid', processedData.beneficaryUuid);
          localStorage.removeItem('customer_uuid');
        }

        if (processedData.isRemittanceOnlyCustomer) {
          localStorage.setItem('isRemittanceOnlyCustomer', processedData.isRemittanceOnlyCustomer);
        }
        if (processedData.customer_type) {
          localStorage.setItem('customer_type', processedData.customer_type);
        }
        if (processedData.beneficaryLogin) {
          localStorage.setItem('beneficaryLogin', processedData.beneficaryLogin);
        }
        if (processedData.beneficaryId) {
          localStorage.setItem('beneficaryId', processedData.beneficaryId);
        }
        if (processedData.applied_zai_account) {
          localStorage.setItem('applied_zai_account', processedData.applied_zai_account);
        }
        if (processedData.hasSilaBankAccount) {
          localStorage.setItem('hasSilaBankAccount', processedData.hasSilaBankAccount);
        }

        await fetchAndStoreLogoutTime();
        dispatch(setPasscode(new Array(6).fill("")));
        dispatch(setShowPasscodeInput(false));
        dispatch(setPasscodeSent(false));

        dispatch(
          openModal({
            title: "Login Successful",
            message: "You're being redirected to your dashboard...",
            type: "success",
            modalProps: {
              showSpinner: true,
              autoClose: true,
              autoCloseDelay: 1500,
            },
            disableBackdropClick: true,
            disableEscapeKey: true,
          })
        );

        setTimeout(() => {
          dispatch(closeModal());
          dispatch(setRedirecting(true));
          handleSuccessfulLoginRedirect({
            customer_id: customerId,
            customerUuid: processedData.customerUuid,
            isRemittanceOnlyCustomer: processedData.isRemittanceOnlyCustomer,
            beneficaryLogin: processedData.beneficaryLogin,   // NEW
            beneficaryId: processedData.beneficaryId,
          });
        }, 1500);
      } else {
        throw new Error("Login successful but missing required information");
      }
    } catch (error) {
      const firstInput = document.getElementById("passcode-input-0");
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 100);
      }

      dispatch(setPasscode(new Array(6).fill("")));

      let displayMessage =
        error.message || "Verification failed. Please try again.";

      if (
        error.message &&
        !error.message.includes("KYC") &&
        !error.message.includes("bank verification") &&
        !error.message.includes("Plaid")
      ) {
        dispatch(
          openModal({
            title: "Verification Failed",
            message: displayMessage,
            type: "error",
            modalProps: {
              actions: [
                {
                  label: "Try Again",
                  primary: true,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(setPasscode(new Array(6).fill("")));
                    const firstInput =
                      document.getElementById("passcode-input-0");
                    if (firstInput) firstInput.focus();
                  },
                },
                {
                  label: "Request New Code",
                  primary: false,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(setShowPasscodeInput(false));
                    dispatch(setPasscodeSent(false));
                    dispatch(setPasscode(new Array(6).fill("")));
                    handleGeneratePasscode({ preventDefault: () => { } });
                  },
                },
              ],
            },
          })
        );
      }
    }
  };

  const handleVerifyOtp = async () => {
    if (isVerifyingOtp) {
      return;
    }

    // Clear OTP sent state and close any open modals
    dispatch(setOtpSent(false));
    dispatch(closeModal());

    try {
      if (otp.length !== 6 || otp.some((digit) => !digit)) {
        dispatch(
          openModal({
            title: "Incomplete Code",
            message: "Please enter all 6 digits to continue",
            type: "error",
          })
        );
        return;
      }

      console.log("🔥 selectedUserType before OTP verify:", selectedUserType);

      const verifyPayload = {
        phone_code: values.phone_code,
        mobile_number: values.mobile_number,
        otp: otp.join(""),
        password: values.password,
        sign_in_option: inputType,

        ...(showCustomerType === "Y" &&
          values.customerType && {
          customer_type: values.customerType,
        }),

        ...(selectedUserType && {
          user_type: selectedUserType,
        }),

        ...(selectedInstitutionId && {
          customer_id: selectedInstitutionId,
        }),
      };

      const result = await dispatch(verifyOTP(verifyPayload)).unwrap();

      // CASE 1: Remittance Only Customer with Pending KYC - Show message modal
      if (result.kyc_status === "0" && result.isRemittanceOnlyCustomer === "Y") {
        dispatch(setShowOtpInput(false));
        dispatch(setOtpSent(false));
        dispatch(setOtp(new Array(6).fill("")));

        if (result.plaid_kyc_required === "Y") {
          if (result.plaidUrl) {
            dispatch(
              openModal({
                title: "Verification Required",
                message: "Redirecting to KYC Verification. Please complete and login",
                type: "info",
                modalProps: {
                  showSpinner: true,
                  autoClose: true,
                  autoCloseDelay: 2000,
                },
              })
            );

            setTimeout(() => {
              dispatch(closeModal());
              window.open(result.plaidUrl, "_blank", "noopener,noreferrer");
            }, 2000);
          } else {
            dispatch(
              openModal({
                title: "Verification Error",
                message: result.plaid_message || "Unable to complete KYC verification. Please contact support.",
                type: "error",
                modalProps: {
                  showCloseButton: true,
                },
              })
            );
          }
          return;
        }

        if (!result.customerSsn) {
          setSsnCustomerUuid(result.customerUuid);
          setSsnUpdatedBy(result.customer_id);
          setShowSsnModal(true);
          return;
        }

        dispatch(
          openModal({
            title: "Account Application Pending",
            message: result.plaid_message,
            type: "warning",
            modalProps: {
              showCloseButton: true,
            },
          })
        );
        return;
      }

      // CASE 1b: Non-Remittance Customer, KYC pending but no Plaid action required - Show message, NO redirect
      if (result.isAccountPending) {
        dispatch(setShowOtpInput(false));
        dispatch(setOtpSent(false));
        dispatch(setOtp(new Array(6).fill("")));

        dispatch(
          openModal({
            title: "Account Application Pending",
            message: result.plaid_message,
            type: "warning",
            modalProps: {
              showCloseButton: true,
            },
          })
        );
        return;
      }

      // CASE 2: Non-Remittance Customer with Pending KYC - Show redirect message THEN redirect
      if (result.requiresPlaidRedirect && result.plaidUrl) {
        dispatch(setShowOtpInput(false));
        dispatch(setOtpSent(false));
        dispatch(setOtp(new Array(6).fill("")));

        // 1. Show the message modal first
        dispatch(
          openModal({
            title: "Verification Required",
            message: "Redirecting to KYC Verification.Please complete and login",
            type: "info",
            modalProps: {
              showSpinner: true,
              autoClose: true,
              autoCloseDelay: 2000,
            },
          })
        );

        // 2. Open Plaid in a new tab after 2 seconds
        setTimeout(() => {
          dispatch(closeModal());
          window.open(result.plaidUrl, "_blank", "noopener,noreferrer");
        }, 2000);
        return;
      }

      // CASE 3: Handle KYC verification through existing handler
      if (result.requiresPlaidRedirect === undefined && result.requiresKycVerification) {
        const processedData = await handleKycVerification(result, values);
        if (processedData === null) {
          return;
        }
      }

      // CASE 4: Successful login (KYC completed)
      if (result.token && result.customer_id) {
        dispatch(
          setAuthState({
            token: result.token,
            customerId: result.customer_id,
            isAuthenticated: true,
            user: {
              mobile_number: values.mobile_number,
              phone_code: values.phone_code,
              isRemittanceOnlyCustomer: result.isRemittanceOnlyCustomer || false,
              customerType: result.customer_type || "individual",
              beneficaryLogin: result.beneficaryLogin || null,   // NEW
              beneficaryId: result.beneficaryId || null,
            },
          })
        );

        localStorage.setItem('authcustomer_id', result.customer_id);
        localStorage.setItem('bearertoken', result.token);
        localStorage.setItem('login_user_type', result.login_user_type || '');

        // Store UUIDs based on login type
        if (result.login_user_type === 'customer' && result.customerUuid) {
          localStorage.setItem('customer_uuid', result.customerUuid);
          localStorage.removeItem('beneficiary_uuid');
        } else if (result.login_user_type === 'beneficiary' && result.beneficaryUuid) {
          localStorage.setItem('beneficiary_uuid', result.beneficaryUuid);
          localStorage.removeItem('customer_uuid');
        }

        if (result.isRemittanceOnlyCustomer) {
          localStorage.setItem('isRemittanceOnlyCustomer', result.isRemittanceOnlyCustomer);
        }
        if (result.customer_type) {
          localStorage.setItem('customer_type', result.customer_type);
        }
        if (result.beneficaryLogin) {
          localStorage.setItem('beneficaryLogin', result.beneficaryLogin);
        }
        if (result.beneficaryId) {
          localStorage.setItem('beneficaryId', result.beneficaryId);
        }
        if (result.applied_zai_account) {
          localStorage.setItem('applied_zai_account', result.applied_zai_account);
        }
        if (result.hasSilaBankAccount) {
          localStorage.setItem('hasSilaBankAccount', result.hasSilaBankAccount);
        }

        await fetchAndStoreLogoutTime();
        dispatch(setOtp(new Array(6).fill("")));
        dispatch(setShowOtpInput(false));
        dispatch(setOtpSent(false));

        dispatch(
          openModal({
            title: "Login Successful",
            message: "Redirecting to your dashboard...",
            type: "success",
            modalProps: { showSpinner: true },
            disableBackdropClick: true,
          })
        );

        setTimeout(() => {
          dispatch(closeModal());
          dispatch(setRedirecting(true));
          handleSuccessfulLoginRedirect({
            customer_id: result.customer_id,
            customerUuid: result.customerUuid,
            isRemittanceOnlyCustomer: result.isRemittanceOnlyCustomer || false,
            beneficaryLogin: result.beneficaryLogin,   // NEW
            beneficaryId: result.beneficaryId,
          });
        }, 1500);
        return;
      }

      // If none of the above conditions matched
      if (!result.requiresPlaidRedirect && !result.token) {
        throw new Error("Unexpected response from server");
      }

    } catch (error) {
      console.error("OTP Verification Error:", error);
      dispatch(setOtp(new Array(6).fill("")));

      // Don't show error for KYC related messages that are already handled
      if (error.message &&
        !error.message.includes("bank verification") &&
        !error.message.includes("KYC") &&
        !error.message.includes("Plaid")) {
        dispatch(
          openModal({
            title: "Verification Error",
            message: error.message || "OTP verification failed. Please try again.",
            type: "error",
            modalProps: {
              actions: [
                {
                  label: "Try Again",
                  primary: true,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(setOtp(new Array(6).fill("")));
                    dispatch(setShowOtpInput(true));
                  },
                },
                {
                  label: "Request New OTP",
                  primary: false,
                  actionType: "CALLBACK",
                  callback: () => {
                    dispatch(setShowOtpInput(false));
                    dispatch(setOtpSent(false));
                    dispatch(setOtp(new Array(6).fill("")));
                    handleGenerateOTP();
                  },
                },
              ],
            },
          })
        );
      }
    }
  };

  const ssnValidationSchema = Yup.object({
    ssn: Yup.string()
      .required("SSN is required")
      .matches(/^\d{3}-\d{2}-\d{4}$/, "Enter a valid SSN (XXX-XX-XXXX)"),
  });

  const ssnFormik = useFormik({
    initialValues: { ssn: "" },
    validationSchema: ssnValidationSchema,
    enableReinitialize: true,
    onSubmit: async (values, { resetForm }) => {
      const cleaned = values.ssn.replace(/\D/g, "");
      const formattedSsn = `${cleaned.slice(0, 3)}-${cleaned.slice(3, 5)}-${cleaned.slice(5)}`;

      setIsSubmittingSsn(true);

      try {
        const token = localStorage.getItem("bearertoken");

        const response = await fetch(`${import.meta.env.VITE_API_URL}/customers/update-ssn`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            customer_id: ssnCustomerUuid,
            ssn: formattedSsn,
            update_source: "zap",
            updated_user_type: "customer",
            updated_by: ssnUpdatedBy,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          const message =
            typeof result.message === "string"
              ? result.message
              : Object.values(result.message || {}).flat().join(" ");
          throw new Error(message || "Failed to update SSN");
        }

        setShowSsnModal(false);
        resetForm();

        dispatch(
          openModal({
            title: "SSN Updated",
            message: result.message || "Your SSN has been submitted. Your account will be approved within 24 to 48 hours.",
            type: "success",
            modalProps: {
              showCloseButton: true,
            },
          })
        );
      } catch (error) {
        dispatch(
          openModal({
            title: "Error",
            message: error.message || "Failed to update SSN",
            type: "error",
          })
        );
      } finally {
        setIsSubmittingSsn(false);
      }
    },
  });

  const handleNavigation = () => {
    navigate("/selectaccounttype");
  };

  // Render the login form
  return (
    <div className="min-h-screen flex flex-col md:flex-row overflow-hidden">
      {isPartnerLoginLoading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
          <RingLoader size={50} color="#2563eb" />
          <p className="mt-4 text-sm font-medium text-gray-600">
            Initializing session...
          </p>
        </div>
      )}
      {/* LEFT SIDE - MAIN LOGIN FORM */}
      <div className="w-full md:w-1/2 flex-1 flex flex-col items-center justify-center p-10 md:p-8 lg:p-12">
        <div className="w-full max-w-md bg-white md:p-8">
          <h1 className="text-3xl font-bold mb-8">
            {hostName === "b4b.unlimitedremit.com"
              ? "Sign in to your Business Account"
              : "Sign in to your Account"}
          </h1>

          <div className="mb-6 flex items-center gap-6">

            <div className="relative flex items-center cursor-pointer">
              <input
                type="radio"
                name="sign_in_option"
                value="mobile"
                onChange={(e) => {
                  dispatch(setInputType(e.target.value));
                }}
                checked={inputType === "mobile"}
                className="absolute opacity-0 w-5 h-5"
                id="mobile-radio"
              />
              <span
                className={`w-5 h-5 rounded-full border-2 border-gray-600 mr-3 flex-shrink-0 transition-transform ${inputType === "mobile"
                  ? "bg-blue-500 border-transparent scale-75 shadow-[0_0_20px_rgba(76,139,245,0.5)]"
                  : ""
                  }`}
              ></span>
              <label
                htmlFor="mobile-radio"
                className="font-semibold uppercase cursor-pointer transition-colors text-sm text-gray-500 hover:text-blue-400"
              >
                Mobile Number
              </label>
            </div>

            <div className="relative flex items-center cursor-pointer">
              <input
                type="radio"
                name="sign_in_option"
                value="email"
                onChange={(e) => {
                  dispatch(setInputType(e.target.value));
                }}
                checked={inputType === "email"}
                className="absolute opacity-0 w-5 h-5"
                id="email-radio"
              />
              <span
                className={`w-5 h-5 rounded-full border-2 border-gray-600 mr-3 flex-shrink-0 transition-transform ${inputType === "email"
                  ? "bg-blue-500 border-transparent scale-75 shadow-[0_0_20px_rgba(76,139,245,0.5)]"
                  : ""
                  }`}
              ></span>
              <label
                htmlFor="email-radio"
                className="font-semibold text-gray-500 uppercase cursor-pointer transition-colors hover:text-blue-400 text-sm"
              >
                Email
              </label>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            {inputType === "email" ? (
              <div className="relative mb-6">
                <input
                  id="email"
                  type="email"
                  className="block px-2.5 pb-2.5 pt-4 w-full text-sm text-gray-900 bg-transparent border border-gray-300 rounded-lg appearance-none focus:outline-none focus:ring-0 focus:border-gray-600 peer"
                  placeholder=" "
                  onChange={handleChange}
                  onBlur={handleBlur}
                  value={values.email}
                  name="email"
                  autoComplete="off"
                />
                <label
                  htmlFor="email"
                  className="absolute text-sm text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 left-3 z-10 origin-[0] bg-white px-2 peer-focus:px-2 peer-focus:text-blue-600 peer-focus:bg-white peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2"
                >
                  Email
                </label>
                {errors.email && touched.email && (
                  <p className="text-red-500 text-xs">{errors.email}</p>
                )}
              </div>
            ) : (
              <div className="relative mb-6">
                <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4">
                  <div className="relative w-full">
                    <Select
                      options={countryOptions}
                      value={currentCountryOption}
                      onChange={handleCountrySelect}
                      placeholder="Select country"
                      isSearchable
                      classNamePrefix="react-select"
                      isLoading={countriesLoading}
                      styles={{
                        control: (provided) => ({
                          ...provided,
                          minHeight: "48px",
                          borderColor:
                            errors.phone_code && touched.phone_code
                              ? "#f87171"
                              : "#d1d5db",
                          "&:hover": {
                            borderColor:
                              errors.phone_code && touched.phone_code
                                ? "#f87171"
                                : "#9ca3af",
                          },
                        }),
                        option: (provided) => ({
                          ...provided,
                          padding: "10px",
                          display: "flex",
                          alignItems: "center",
                        }),
                      }}
                      formatOptionLabel={(option) => (
                        <div className="flex items-center">
                          {option.flagUrl && (
                            <img
                              src={option.flagUrl}
                              alt={option.label}
                              className="w-5 h-4 object-cover mr-2"
                            />
                          )}
                          <span>{option.label}</span>
                        </div>
                      )}
                    />
                    {errors.phone_code && touched.phone_code && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.phone_code}
                      </p>
                    )}
                  </div>

                  <div className="w-full">
                    <input
                      id="mobile_number"
                      type="number"
                      className="block px-4 py-3 w-full text-sm text-gray-900 bg-transparent border border-gray-300 rounded-md shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 peer"
                      placeholder=" "
                      onChange={(e) =>
                        setFieldValue("mobile_number", e.target.value)
                      }
                      value={values.mobile_number}
                      name="mobile_number"
                    />
                    <label
                      htmlFor="mobile_number"
                      className="absolute text-sm text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 left-2 z-10 origin-[0] bg-white px-2"
                    >
                      Phone Number
                    </label>
                    {errors.mobile_number && touched.mobile_number && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.mobile_number}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="relative mb-6">
              <input
                id="password"
                type={passwordVisible ? "text" : "password"}
                className="block px-2.5 pb-2.5 pt-4 w-full text-sm text-gray-900 bg-transparent border border-gray-300 rounded-lg appearance-none focus:outline-none focus:ring-0 focus:border-gray-600 peer"
                placeholder=" "
                onChange={handleChange}
                onBlur={handleBlur}
                value={values.password}
                name="password"
                autoComplete="current-password"
              />
              <label
                htmlFor="password"
                className="absolute text-sm text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 left-3 z-10 origin-[0] bg-white px-2 peer-focus:px-2 peer-focus:text-blue-600 peer-focus:bg-white peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => dispatch(togglePasswordVisibility())}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                <FontAwesomeIcon icon={passwordVisible ? faEyeSlash : faEye} />
              </button>
              {errors.password && touched.password && (
                <p className="text-red-500 text-xs">{errors.password}</p>
              )}
            </div>

            {showCustomerType === "Y" && (
              <div className="relative mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Customer Type
                </label>
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                  <label className="flex items-center p-3 border-2 rounded-lg cursor-pointer transition-all hover:border-blue-500 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50">
                    <input
                      type="radio"
                      name="customerType"
                      value="individual"
                      onChange={(e) => {
                        setFieldValue("customerType", e.target.value);
                      }}
                      onBlur={handleBlur}
                      checked={values.customerType === "individual"}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm sm:text-base text-gray-700">Individual</span>
                  </label>

                  <label className="flex items-center p-3 border-2 rounded-lg cursor-pointer transition-all hover:border-blue-500 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50">
                    <input
                      type="radio"
                      name="customerType"
                      value="institution"
                      onChange={(e) => {
                        setFieldValue("customerType", e.target.value);
                      }}
                      onBlur={handleBlur}
                      checked={values.customerType === "institution"}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm sm:text-base text-gray-700">Institution</span>
                  </label>
                </div>
                {errors.customerType && touched.customerType && (
                  <p className="text-red-500 text-xs mt-1">{errors.customerType}</p>
                )}
              </div>
            )}

            {inputType === "email" ? (
              <button
                type="button"
                onClick={handleGeneratePasscode}
                className="w-full bg-green-600 text-white py-2 mb-1 rounded-lg hover:bg-green-700 focus:outline-none flex items-center justify-center gap-2"
                disabled={isGeneratingPasscode}
              >
                {isGeneratingPasscode ? (
                  <>
                    <RingLoader size={20} color="#ffffff" />
                    <span>Requesting Passcode...</span>
                  </>
                ) : (
                  "Request Passcode"
                )}
              </button>
            ) : (
              !showOtpInput && (
                <button
                  type="button"
                  onClick={handleGenerateOTP}
                  className="w-full bg-green-600 text-white py-2 mb-1 rounded-lg hover:bg-green-700 focus:outline-none flex items-center justify-center gap-2"
                  disabled={isGeneratingOtp}
                >
                  {isGeneratingOtp ? (
                    <>
                      <RingLoader size={20} color="#ffffff" />
                      <span>Requesting OTP...</span>
                    </>
                  ) : (
                    "Request OTP"
                  )}
                </button>
              )
            )}

            <div className="flex justify-between items-center my-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={() => dispatch(setRememberMe(!rememberMe))}
                  className="mr-2"
                />
                Remember Me
              </label>
              <button
                onClick={async () => {
                  // Prevent multiple simultaneous calls
                  if (isPartnerLoggingInRef.current) {
                    return;
                  }

                  setForgotPasswordLoading(true);
                  isPartnerLoggingInRef.current = true;

                  try {
                    // Check if we already have the data
                    const existingToken = localStorage.getItem("bearertoken");
                    const existingPartnerId = localStorage.getItem("whitelabelledpartnerid");

                    if (!existingToken || !existingPartnerId) {
                      await partnerLogin();
                    }

                    await new Promise(resolve => setTimeout(resolve, 500));
                    navigate("/forgotpassword");
                  } catch (error) {
                    console.error("Partner login error:", error);
                    navigate("/forgotpassword");
                  } finally {
                    setForgotPasswordLoading(false);
                    isPartnerLoggingInRef.current = false;
                  }
                }}
                type="button"
                className="text-sm text-red-600 hover:underline flex items-center gap-2"
                disabled={forgotPasswordLoading}
              >
                {forgotPasswordLoading ? (
                  <>
                    <RingLoader size={14} color="#dc2626" />
                    <span>Loading...</span>
                  </>
                ) : (
                  "Forgot Password?"
                )}
              </button>
            </div>
          </form>

          <div className="mt-4 flex justify-center text-sm text-gray-600">
            New here?{" "}
            <button
              type="button"
              onClick={handleNavigation}
              className="ml-1 text-blue-600 hover:underline font-medium"
            >
              Create an account
            </button>
          </div>

          {showDownloadManual && (
            <button
              onClick={handleManualDownload}
              disabled={downloadStatus === "loading"}
              className="mt-4 w-full py-2 px-4 bg-gray-800 hover:bg-gray-700 text-white rounded-lg flex items-center justify-center gap-2 min-h-[44px]"
              type="button"
            >
              {downloadStatus === "loading" ? (
                <>
                  <RingLoader size={20} color="#ffffff" />
                  <span className="ml-2">Downloading...</span>
                </>
              ) : (
                <>
                  <MdDownload className="w-5 h-5" />
                  <span>Download Manual</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ========== UPDATE SSN MODAL ========== */}
      {showSsnModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-sm relative">
            <button
              onClick={() => setShowSsnModal(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
              disabled={isSubmittingSsn}
            >
              <AiOutlineClose size={20} />
            </button>

            <h2 className="text-xl font-bold text-gray-800 mb-3">
              KYC Not Verified
            </h2>
            <p className="text-gray-600 mb-6 text-sm">
              Please update your SSN to complete your account verification.
            </p>

            <form onSubmit={ssnFormik.handleSubmit}>
              <div className="mb-2">
                <input
                  id="ssn"
                  name="ssn"
                  type="text"
                  value={ssnFormik.values.ssn}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
                    let formatted = digits;
                    if (digits.length > 5) {
                      formatted = `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
                    } else if (digits.length > 3) {
                      formatted = `${digits.slice(0, 3)}-${digits.slice(3)}`;
                    }
                    ssnFormik.setFieldValue("ssn", formatted);
                  }}
                  onBlur={ssnFormik.handleBlur}
                  placeholder="XXX-XX-XXXX"
                  maxLength={11}
                  className="block px-4 py-3 w-full text-sm text-gray-900 bg-transparent border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {ssnFormik.errors.ssn && ssnFormik.touched.ssn && (
                  <p className="mt-1 text-xs text-red-600">{ssnFormik.errors.ssn}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmittingSsn}
                className="mt-4 w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {isSubmittingSsn ? (
                  <>
                    <RingLoader size={20} color="#ffffff" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  "Submit SSN"
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========== MODAL COMPONENT ========== */}
      <Modal
        isOpen={modal.isOpen}
        onClose={() => dispatch(closeModal())}
        title={modal.title}
        type={modal.type}
        message={modal.message}
        modalProps={modal.modalProps}
      />

      {showFrontendPopup && popupImageUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="relative inline-block rounded-xl shadow-2xl">
            <button
              onClick={() => setShowFrontendPopup(false)}
              className="absolute top-3 right-3 z-10 bg-black/60 hover:bg-black/80 text-white rounded-full w-8 h-8 flex items-center justify-center transition-colors shadow-md"
            >
              <AiOutlineClose size={18} />
            </button>
            <img
              src={popupImageUrl}
              alt="Announcement"
              className="block max-w-[90vw] max-h-[90vh] w-auto h-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* ========== NEW / EXISTING USER CHOOSER MODAL ========== */}
      {popupCheckDone && !showFrontendPopup && hasAccount === null && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-2xl flex flex-col items-center gap-6 text-center">
            <h1 className="text-2xl font-bold">Welcome</h1>
            <p className="text-gray-600">Do you already have an account?</p>
            <div className="flex gap-4 w-full">
              <button
                type="button"
                onClick={() => setHasAccount(true)}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Yes, Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate("/selectaccounttype")}
                className="flex-1 px-6 py-3 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
              >
                No, Sign Up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== PLAID IFRAME MODAL ========== */}
      {showPlaidModal && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-800">
                KYC Verification Required
              </h2>
              <button
                onClick={closePlaidModal}
                className="text-gray-500 hover:text-gray-700 transition-colors p-2"
              >
                <AiOutlineClose size={24} />
              </button>
            </div>

            <div className="p-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FontAwesomeIcon
                    icon={faExternalLinkAlt}
                    className="text-blue-600 text-2xl"
                  />
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  Secure KYC Verification
                </h3>
                <p className="text-gray-600 mb-4">
                  You need to complete kyc verification to access your account.
                  This is a secure process powered by Plaid.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={openPlaidInNewWindow}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-3"
                >
                  <FontAwesomeIcon icon={faExternalLinkAlt} />
                  <span>Open in New Window (Recommended)</span>
                </button>

                <button
                  onClick={openPlaidInSameTab}
                  className="w-full bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center gap-3"
                >
                  <span>Open in This Tab</span>
                </button>

                <div className="text-center">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(plaidUrl);
                      dispatch(
                        openModal({
                          title: "Link Copied",
                          message: "Verification link copied to clipboard.",
                          type: "success",
                          modalProps: {
                            autoClose: true,
                            autoCloseDelay: 2000,
                          },
                        })
                      );
                    }}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Copy verification link instead
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <p className="text-xs text-gray-500 text-center">
                By continuing, you agree to our Terms of Service and Privacy
                Policy
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========== OTP MODAL ========== */}
      {showOtpInput && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-sm relative">
            <button
              onClick={() => {
                dispatch(setShowOtpInput(false));
                dispatch(setOtp(new Array(6).fill("")));
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
              disabled={isVerifyingOtp}
            >
              <AiOutlineClose size={20} />
            </button>

            <h2 className="text-2xl font-bold text-gray-800 mb-4">Enter OTP</h2>
            <p className="text-gray-600 mb-6">
              Please enter the OTP sent to your mobile number
            </p>

            {auth.error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-center">
                {typeof auth.error === "string"
                  ? auth.error
                  : auth.error?.message || "OTP verification failed. Please try again."}
              </div>
            )}

            <div className="flex justify-center gap-3 mb-6">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-input-${index}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={digit}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "").slice(0, 1);
                    const newOtp = [...otp];
                    newOtp[index] = value;
                    dispatch(setOtp(newOtp));

                    if (value && index < otp.length - 1) {
                      setTimeout(() => {
                        document
                          .getElementById(`otp-input-${index + 1}`)
                          .focus();
                      }, 10);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !otp[index] && index > 0) {
                      document.getElementById(`otp-input-${index - 1}`).focus();
                    }
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const pasteData = e.clipboardData
                      .getData("text/plain")
                      .replace(/\D/g, "")
                      .slice(0, 6);
                    if (pasteData.length === 6) {
                      const newOtp = pasteData.split("");
                      dispatch(setOtp(newOtp));
                      document.getElementById(`otp-input-5`)?.focus();
                    }
                  }}
                  className="w-12 h-12 text-center text-xl border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={1}
                  autoFocus={index === 0}
                  disabled={isVerifyingOtp}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleVerifyOtp}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-70 flex items-center justify-center gap-2"
              disabled={isVerifyingOtp || otp.join("").length !== 6}
            >
              {isVerifyingOtp ? (
                <>
                  <RingLoader size={20} color="#ffffff" />
                  <span>Verifying...</span>
                </>
              ) : (
                "Verify & Continue"
              )}
            </button>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={handleResendOTP}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors disabled:text-gray-400 disabled:cursor-not-allowed"
                disabled={isGeneratingOtp || isVerifyingOtp || isResendingOtp || resendCooldown > 0}
              >
                {isResendingOtp
                  ? "Resending OTP..."
                  : resendCooldown > 0
                    ? `Resend OTP in ${formatTimer(resendCooldown)}`
                    : "Didn't receive code? Resend OTP"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== USER TYPE SELECTION MODAL ========== */}
      {showUserTypeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-sm relative">
            <button
              onClick={() => {
                setShowUserTypeModal(false);
                pendingUserTypeFlowRef.current = null;
                pendingUserTypePayloadRef.current = null;
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            >
              <AiOutlineClose size={20} />
            </button>

            <h2 className="text-xl font-bold text-gray-800 mb-3">
              Select User Type
            </h2>
            <p className="text-gray-600 mb-6 text-sm">{userTypeMessage}</p>

            <div className="flex flex-col gap-3 mb-6">
              {userTypeOptions.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center p-3 border-2 rounded-lg cursor-pointer transition-all hover:border-blue-500 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"
                >
                  <input
                    type="radio"
                    name="userType"
                    value={opt.value}
                    checked={selectedUserType === opt.value}
                    onChange={(e) => setSelectedUserType(e.target.value)}
                    className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{opt.label}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={handleConfirmUserType}
              disabled={!selectedUserType || isSubmittingUserType}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isSubmittingUserType ? (
                <>
                  <RingLoader size={20} color="#ffffff" />
                  <span>Please wait...</span>
                </>
              ) : (
                "Continue"
              )}
            </button>
          </div>
        </div>
      )}

      {/* ========== MULTIPLE INSTITUTION SELECTION MODAL ========== */}
      {showInstitutionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-sm relative">
            <button
              onClick={() => {
                setShowInstitutionModal(false);
                pendingInstitutionPayloadRef.current = null;
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            >
              <AiOutlineClose size={20} />
            </button>

            <h2 className="text-xl font-bold text-gray-800 mb-3">
              Select Institution
            </h2>
            <p className="text-gray-600 mb-6 text-sm">{institutionMessage}</p>

            <div className="flex flex-col gap-3 mb-6 max-h-64 overflow-y-auto">
              {institutionOptions.map((customer) => (
                <label
                  key={customer.id}
                  className="flex items-center p-3 border-2 rounded-lg cursor-pointer transition-all hover:border-blue-500 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"
                >
                  <input
                    type="radio"
                    name="institution"
                    value={customer.id}
                    checked={String(selectedInstitutionId) === String(customer.id)}
                    onChange={(e) => setSelectedInstitutionId(e.target.value)}
                    className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{customer.name}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                console.log("🟡 BUTTON CLICKED");
                handleConfirmInstitution();
              }}
              disabled={!selectedInstitutionId || isSubmittingInstitution}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isSubmittingInstitution ? (
                <>
                  <RingLoader size={20} color="#ffffff" />
                  <span>Please wait...</span>
                </>
              ) : (
                "Continue"
              )}
            </button>
          </div>
        </div>
      )}

      {/* ========== PASSCODE MODAL ========== */}
      {showPasscodeInput && passcodeSent && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-md relative">
            <button
              onClick={() => {
                dispatch(setShowPasscodeInput(false));
                dispatch(setPasscode(new Array(6).fill("")));
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <AiOutlineClose size={24} />
            </button>

            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8 text-blue-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Enter Verification Code
              </h2>
              <p className="text-gray-600">
                We've sent a 6-digit code to your email
              </p>
            </div>

            {auth.error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-center">
                {auth.error}
              </div>
            )}

            <div className="flex justify-center gap-3 mb-8">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <input
                  key={index}
                  id={`passcode-input-${index}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={passcode[index] || ""}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "").slice(0, 1);
                    const newPasscode = [...passcode];
                    newPasscode[index] = value;
                    dispatch(setPasscode(newPasscode));

                    if (value && index < 5) {
                      setTimeout(() => {
                        document
                          .getElementById(`passcode-input-${index + 1}`)
                          ?.focus();
                      }, 10);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Backspace" &&
                      !passcode[index] &&
                      index > 0
                    ) {
                      document
                        .getElementById(`passcode-input-${index - 1}`)
                        ?.focus();
                    }
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const pasteData = e.clipboardData
                      .getData("text/plain")
                      .replace(/\D/g, "")
                      .slice(0, 6);
                    if (pasteData.length === 6) {
                      const newPasscode = pasteData.split("");
                      dispatch(setPasscode(newPasscode));

                      setTimeout(() => {
                        document.getElementById(`passcode-input-5`)?.focus();
                      }, 10);
                    }
                  }}
                  className="w-14 h-14 text-center text-2xl font-medium border-2 border-gray-200 rounded-lg 
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
              transition-all duration-150"
                  maxLength={1}
                  autoFocus={index === 0}
                  disabled={isVerifyingPasscode}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleVerifyPasscode}
              className="w-full bg-blue-600 text-white py-3.5 rounded-lg hover:bg-blue-700 
  disabled:opacity-70 transition-colors flex items-center justify-center gap-3"
              disabled={isVerifyingPasscode || passcode.join("").length !== 6}
            >
              {isVerifyingPasscode ? (
                <>
                  <RingLoader size={20} color="#ffffff" />
                  <span>Verifying...</span>
                </>
              ) : (
                "Verify"
              )}
            </button>

            <div className="mt-6 text-center">
              <p className="text-gray-500 text-sm mb-2">
                Didn't receive the code?
              </p>
              <button
                type="button"
                onClick={handleResendPasscode}
                className="text-blue-600 hover:text-blue-800 font-medium text-sm flex items-center justify-center gap-2 mx-auto disabled:text-gray-400 disabled:cursor-not-allowed"
                disabled={isGeneratingPasscode || isVerifyingPasscode || isResendingPasscode || passcodeCooldown > 0}
              >
                {isResendingPasscode ? (
                  <>
                    <RingLoader size={16} color="#3b82f6" />
                    <span>Resending...</span>
                  </>
                ) : passcodeCooldown > 0 ? (
                  `Resend Code in ${formatTimer(passcodeCooldown)}`
                ) : (
                  "Resend Verification Code"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;