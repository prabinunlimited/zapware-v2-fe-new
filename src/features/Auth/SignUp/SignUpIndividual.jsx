import axios from 'axios';
import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faEyeSlash,
  faCheckCircle,
  faExclamationCircle,
} from "@fortawesome/free-solid-svg-icons";
import { RingLoader } from "react-spinners";
import Select from "react-select";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { UAParser } from "ua-parser-js";
import ErrorModal from "../../../components/PopupModal/ErrorModal";
import SuccessModal from "../../../components/PopupModal/SuccessModal";
import RegistrationLayout from "../../../components/ProgressBar/RegistrationLayout";
import SSNConfirmationPopup from "../../../components/PopupModal/SSNConfirmationPopup";
import {
  fetchIndustryTypesByVerticalAndBankAccounts,
  selectIndustryTypes,
  selectFilteredIndustryTypes,
  selectIndustryTypesByVerticalLoading,
  fetchDocumentUploadTags,
  selectDocumentUploadTags,
  selectDocumentUploadTagsLoading,
} from '../slices/institutionRegistrationSlice';

// Redux imports
import { useDispatch, useSelector } from "react-redux";
import {
  selectIsNamedAccount as selectIsNamedAccountFromCurrency,
  selectSelectedAccounts,
  selectAccountOptions,
} from "../SignUp/SelectCurrencyAccount/currencyAccountsSelectors";

import {
  fetchCountries,
  setSelectedCountry,
  clearZipLookupData,
  fetchLocationByZip,
  selectCountries,
  selectSelectedCountry,
  selectLocationLoading,
  selectZipLookup,
} from "../slices/locationSlice";

// Import from the slice file
import {
  fetchTermsAndConditions,
  fetchNationalities,
  fetchIdDocumentTypes,
  selectTermsConditions,
  selectTermsLoading,
  selectTermsError,
  selectTermsFetched,
  setTermsAccepted,
  selectAcceptedTerms,
  clearTermsError,
  setMetadataField,
  selectNationalities,
  selectIdDocumentTypes,
  selectShowSSNField,
  selectHasNamedAccounts,
  selectIsUSDSelected,
  selectIsNamedAccount as selectIsNamedAccountFromSignup,
  selectSSNError,
  selectShowSSNConfirmation,
  selectNationalitiesLoading,
  selectIdDocumentTypesLoading,
  submitIndividualSignup,
  sendEmailVerificationPasscode,
  validateEmailVerificationPasscode,
  selectEmailVerification,
  selectIsEmailVerified,
  selectShowVerificationInput,
  selectIsSendingCode,
  selectIsVerifying,
  setEmailVerificationField,
  clearEmailVerificationError,
  clearEmailVerificationSuccess,
  resetEmailVerification,
  sendPhoneVerificationCode,
  verifyPhoneVerificationCode,
  selectPhoneVerification,
  selectIsPhoneVerified,
  selectShowPhoneVerificationInput,
  selectIsPhoneSendingCode,
  selectIsPhoneVerifying,
  setPhoneVerificationField,
  clearPhoneVerificationError,
  resetPhoneVerification,
} from "../slices/signupSlice";

const API_URL = import.meta.env.VITE_API_URL;

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error: error?.toString() || "Unknown error",
    });
  }

  render() {
    if (this.state.hasError) {
      const errorMessage =
        this.state.error?.message ||
        this.state.error?.toString() ||
        "An unexpected error occurred";

      return (
        <div className="min-h-screen flex items-center justify-center bg-red-50 p-4">
          <div className="max-w-4xl w-full bg-white rounded-lg shadow-lg p-6 text-center">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-red-600 mb-2">
              Something went wrong
            </h2>
            <p className="text-gray-600 mb-4">{errorMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Map API field_name -> Formik field name
const API_TO_FORMIK_FIELD_MAP = {
  first_name: "first_name",
  middle_name: "middle_name",
  last_name: "last_name",
  email: "email",
  dob: "dob",
  nationality: "nationality",
  gender: "gender",
  purpose_of_account: "purpose_of_account",
  monthly_expected_activity: "monthly_expected_activity",
  occupation: "occupation",
  isco_code_id: "isco_code_id",
  industry_type_vertical_id: "industry_type_vertical",
  industry_type: "industry_type",
  source_of_income_id: "source_of_income_id",
  employment_status_id: "employment_status_id",
  employer_name: "employer_name",
  country: "country",
  zip_code: "zip_code",
  state: "state",
  city: "city",
  street_address_1: "street_address_1",
  street_address_2: "street_address_2",
  house_number: "house_number",
  mobile_number: "mobile_number",
  mobilenumber_countrycode: "mobilenumber_countrycode",
  document_id: "idDocumentType",
  idDocumentNumber: "idDocumentNumber",
  expiryDate: "idIssuedDate",
  identityCountry: "idIssuedCountryCode",
  document_issue_state: "document_issue_state",
  idIssuedDate: "idIssuedDate",
  expiryDate: "expiryDate",
  id_document_tag_id: "id_document_tag_id",
  id_document_description: "id_document_description",
  document_image: "document_image",
  tax_id_type_id: "taxType",
  tax_id: "taxId",
  ssn: "ssn",
  password: "password",
  confirm_password: "confirmPassword",
};

// Flatten & normalize rules across all selected bank_account_options
const buildMandatoryFieldRules = (apiData) => {
  const rulesMap = {};
  if (!apiData || typeof apiData !== "object") return rulesMap;

  Object.values(apiData).forEach((fieldList) => {
    if (!Array.isArray(fieldList)) return;

    fieldList.forEach((rule) => {
      const formikField = API_TO_FORMIK_FIELD_MAP[rule.field_name] || rule.field_name;
      const existing = rulesMap[formikField];

      if (!existing) {
        rulesMap[formikField] = {
          ...rule,
          formikField,
          dependencyValues: Array.isArray(rule.dependency_field_value)
            ? [...rule.dependency_field_value]
            : [],
        };
      } else {
        // Merge min/max lengths conservatively if multiple account options exist
        if (rule.minimum_length != null) {
          existing.minimum_length = Math.max(
            existing.minimum_length || 0,
            rule.minimum_length
          );
        }
        if (rule.maximum_length != null) {
          existing.maximum_length = existing.maximum_length
            ? Math.min(existing.maximum_length, rule.maximum_length)
            : rule.maximum_length;
        }
        // If one option requires it unconditionally (has_dependency === 0), make it unconditional
        if (rule.has_dependency === 0) {
          existing.has_dependency = 0;
          existing.dependency_field_name = null;
          existing.dependencyValues = [];
        } else if (
          existing.has_dependency === 1 &&
          Array.isArray(rule.dependency_field_value)
        ) {
          existing.dependencyValues = Array.from(
            new Set([...existing.dependencyValues, ...rule.dependency_field_value])
          );
        }
      }
    });
  });

  return rulesMap;
};

// Evaluate if a field is currently required given form values
const isFieldDynamicallyRequired = (fieldName, values, mandatoryRules, fallback = false) => {
  // Always keep core auth & country fields required even if API hasn't returned yet
  if (!mandatoryRules || Object.keys(mandatoryRules).length === 0) {
    return fallback;
  }

  const rule = mandatoryRules[fieldName];
  if (!rule) return false;

  if (rule.has_dependency === 1 && rule.dependency_field_name) {
    const depFormikField =
      API_TO_FORMIK_FIELD_MAP[rule.dependency_field_name] || rule.dependency_field_name;
    const currentDepValue = values?.[depFormikField];
    const allowedValues = rule.dependencyValues || rule.dependency_field_value || [];

    // Compare loosely (handles string vs number IDs like "184" vs 184)
    return allowedValues.some((val) => String(val) === String(currentDepValue));
  }

  return true;
};

// Dynamic Section Field Mapping
const getSectionFields = (
  sectionIndex,
  values,
  shouldShowPurposeOfAccount,
  mandatoryRules = {},
  shouldShowSSN = false
) => {
  const hasApiRules = Object.keys(mandatoryRules).length > 0;
  const checkReq = (field, defaultReq = true) =>
    isFieldDynamicallyRequired(field, values, mandatoryRules, defaultReq);

  switch (sectionIndex) {
    case 0: {
      const candidates = [
        "first_name",
        "middle_name",
        "last_name",
        "email",
        "dob",
        "nationality",
        "gender",
        "occupation",
        "isco_code_id",
        "industry_type_vertical",
        "industry_type",
        "source_of_income_id",
        "employment_status_id",
        "employer_name",
        "monthly_expected_activity",
      ];

      const fields = candidates.filter((f) =>
        hasApiRules
          ? checkReq(f, false)
          : ["first_name", "last_name", "email", "dob", "nationality", "gender"].includes(f)
      );

      if (shouldShowPurposeOfAccount || checkReq("purpose_of_account", false)) {
        fields.push("purpose_of_account");
      }
      if (values.source_of_income_id === "other" && checkReq("source_of_income_id", false)) {
        fields.push("source_of_income_other");
      }
      return Array.from(new Set(fields));
    }

    case 1: {
      const candidates = [
        "country",
        "zip_code",
        "house_number",
        "state",
        "city",
        "street_address_1",
        "street_address_2",
        "mobile_number",
        "mobilenumber_countrycode",
      ];
      return candidates.filter((f) =>
        hasApiRules
          ? checkReq(f, false)
          : [
            "country",
            "zip_code",
            "state",
            "city",
            "street_address_1",
            "mobile_number",
            "mobilenumber_countrycode",
          ].includes(f)
      );
    }

    case 2: {
      const candidates = [
        "idDocumentType",
        "idDocumentNumber",
        "idIssuedDate",
        "idIssuedCountryCode",
        "document_issue_state",
        "expiryDate",
        "id_document_tag_id",
        "id_document_description",
        "document_image",
        "taxType",
        "taxId",
      ];
      const idFields = candidates.filter((f) =>
        hasApiRules
          ? checkReq(f, false)
          : [
            "idDocumentType",
            "idDocumentNumber",
            "idIssuedDate",
            "idIssuedCountryCode",
            "taxType",
            "taxId",
          ].includes(f)
      );

      if (values.idDocumentType === "other" && idFields.includes("idDocumentType")) {
        idFields.push("idDocumentTypeOther");
      }
      if (values.taxType === "other" && idFields.includes("taxType")) {
        idFields.push("taxTypeOther");
      }
      if (shouldShowSSN || checkReq("ssn", false)) {
        idFields.push("ssn");
      }
      return Array.from(new Set(idFields));
    }

    case 3: {
      const candidates = ["password", "confirmPassword"];
      return candidates.filter((f) =>
        hasApiRules ? checkReq(f, false) : true
      );
    }

    case 4:
      return [];

    default:
      return [];
  }
};

const applyRuleConstraints = (schema, fieldName, label, mandatoryRules, fallbackRequired = false) => {
  const rule = mandatoryRules?.[fieldName];
  const hasApiRules = mandatoryRules && Object.keys(mandatoryRules).length > 0;

  if (!hasApiRules) {
    return fallbackRequired ? schema.required(`${label} is required`) : schema.notRequired();
  }

  if (!rule) {
    return schema.notRequired();
  }

  let nextSchema = schema;

  if (rule.minimum_length != null && typeof nextSchema.min === "function") {
    nextSchema = nextSchema.min(
      rule.minimum_length,
      `${label} must be at least ${rule.minimum_length} characters`
    );
  }

  if (rule.maximum_length != null && typeof nextSchema.max === "function") {
    nextSchema = nextSchema.max(
      rule.maximum_length,
      `${label} cannot exceed ${rule.maximum_length} characters`
    );
  }

  if (rule.has_dependency === 1 && rule.dependency_field_name) {
    const depFormikField =
      API_TO_FORMIK_FIELD_MAP[rule.dependency_field_name] || rule.dependency_field_name;
    const allowedValues = rule.dependencyValues || rule.dependency_field_value || [];

    return nextSchema.when(depFormikField, {
      is: (val) => allowedValues.some((allowed) => String(allowed) === String(val)),
      then: (s) => s.required(`${label} is required`),
      otherwise: (s) => s.notRequired(),
    });
  }

  return nextSchema.required(`${label} is required`);
};

const createValidationSchema = (shouldShowPurposeOfAccount, mandatoryRules = {}) => {
  return Yup.object({
    first_name: applyRuleConstraints(
      Yup.string(),
      "first_name",
      "First name",
      mandatoryRules,
      true
    ),

    last_name: applyRuleConstraints(
      Yup.string(),
      "last_name",
      "Last name",
      mandatoryRules,
      true
    ),

    middle_name: applyRuleConstraints(
      Yup.string(),
      "middle_name",
      "Middle name",
      mandatoryRules,
      false
    ),

    email: applyRuleConstraints(
      Yup.string()
        .email("Invalid email address")
        .matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email format"),
      "email",
      "Email",
      mandatoryRules,
      true
    ),

    dob: applyRuleConstraints(
      Yup.date().max(
        new Date(new Date().setFullYear(new Date().getFullYear() - 18)),
        "You must be at least 18 years old"
      ),
      "dob",
      "Date of birth",
      mandatoryRules,
      true
    ),

    nationality: applyRuleConstraints(
      Yup.string(),
      "nationality",
      "Nationality",
      mandatoryRules,
      true
    ),

    gender: applyRuleConstraints(
      Yup.string(),
      "gender",
      "Gender",
      mandatoryRules,
      true
    ),

    country: applyRuleConstraints(
      Yup.mixed(),
      "country",
      "Country",
      mandatoryRules,
      true
    ),

    zip_code: applyRuleConstraints(
      Yup.string(),
      "zip_code",
      "ZIP/Postal code",
      mandatoryRules,
      true
    ),

    state: applyRuleConstraints(
      Yup.string(),
      "state",
      "State/Province",
      mandatoryRules,
      true
    ),

    city: applyRuleConstraints(
      Yup.string(),
      "city",
      "City",
      mandatoryRules,
      true
    ),

    street_address_1: applyRuleConstraints(
      Yup.string(),
      "street_address_1",
      "Street address",
      mandatoryRules,
      true
    ),

    street_address_2: applyRuleConstraints(
      Yup.string(),
      "street_address_2",
      "Street address 2",
      mandatoryRules,
      false
    ),

    house_number: applyRuleConstraints(
      Yup.string(),
      "house_number",
      "House number",
      mandatoryRules,
      false
    ),

    mobile_number: applyRuleConstraints(
      Yup.string()
        .matches(/^[1-9]/, "Phone number cannot start with 0")
        .matches(/^\d+$/, "Phone number must contain only digits")
        .min(5, "Phone number must be at least 5 digits")
        .max(15, "Phone number cannot exceed 15 digits"),
      "mobile_number",
      "Phone number",
      mandatoryRules,
      true
    ),

    mobilenumber_countrycode: applyRuleConstraints(
      Yup.string(),
      "mobilenumber_countrycode",
      "Country code",
      mandatoryRules,
      true
    ),

    purpose_of_account: applyRuleConstraints(
      Yup.string(),
      "purpose_of_account",
      "Purpose of account",
      mandatoryRules,
      shouldShowPurposeOfAccount
    ),

    taxType: applyRuleConstraints(
      Yup.string(),
      "taxType",
      "Tax Type",
      mandatoryRules,
      true
    ),

    taxTypeOther: Yup.string().when("taxType", {
      is: "other",
      then: (schema) =>
        schema
          .required("Please specify tax type")
          .min(2, "Tax type must be at least 2 characters"),
      otherwise: (schema) => schema.notRequired(),
    }),

    taxId: applyRuleConstraints(
      Yup.string(),
      "taxId",
      "Tax ID",
      mandatoryRules,
      true
    ),

    ssn: Yup.string().test(
      "ssn-validation",
      "SSN is required and must be in format XXX-XX-XXXX",
      function (value) {
        const { isNamedAccount, remit_customer, country } = this.parent;
        const hasUSDNamedAccount = isNamedAccount;
        const isRemittanceOnly = remit_customer === true || remit_customer === "true";
        const isUSCountry = country === "United States" || country === 186;
        const apiRequiresSSN = isFieldDynamicallyRequired(
          "ssn",
          this.parent,
          mandatoryRules,
          false
        );

        const shouldShowSSNField =
          (hasUSDNamedAccount && isUSCountry) ||
          (isRemittanceOnly && isUSCountry) ||
          apiRequiresSSN;

        if (shouldShowSSNField) {
          if (!value) return false;
          const cleanSSN = value.replace(/-/g, "");
          return cleanSSN.length === 9 && /^\d+$/.test(cleanSSN);
        }
        return true;
      }
    ),

    idDocumentType: applyRuleConstraints(
      Yup.string(),
      "idDocumentType",
      "ID Document Type",
      mandatoryRules,
      true
    ),

    idDocumentNumber: applyRuleConstraints(
      Yup.string(),
      "idDocumentNumber",
      "ID Document Number",
      mandatoryRules,
      true
    ),

    idIssuedDate: applyRuleConstraints(
      Yup.string().test("past-or-today", "Issued date cannot be in the future", function (value) {
        if (!value) return true;
        return new Date(value) <= new Date();
      }),
      "idIssuedDate",
      "ID Issued Date",
      mandatoryRules,
      false
    ),

    idIssuedCountryCode: applyRuleConstraints(
      Yup.string(),
      "idIssuedCountryCode",
      "Issuing Country",
      mandatoryRules,
      true
    ),

    document_issue_state: applyRuleConstraints(
      Yup.string(),
      "document_issue_state",
      "ID Issuing State",
      mandatoryRules,
      false
    ),

    expiryDate: applyRuleConstraints(
      Yup.string().test("future-date", "Expiry date must be in the future", function (value) {
        if (!value) return true;
        return new Date(value) > new Date();
      }),
      "expiryDate",
      "ID Expiry Date",
      mandatoryRules,
      true
    ),

    id_document_tag_id: applyRuleConstraints(
      Yup.mixed(),
      "id_document_tag_id",
      "Document Tag",
      mandatoryRules,
      false
    ),

    id_document_description: applyRuleConstraints(
      Yup.string(),
      "id_document_description",
      "Document Description",
      mandatoryRules,
      false
    ),

    document_image: applyRuleConstraints(
      Yup.mixed(),
      "document_image",
      "Document Image",
      mandatoryRules,
      false
    ),

    idDocumentTypeOther: Yup.string().when("idDocumentType", {
      is: "other",
      then: (schema) =>
        schema
          .required("Please specify document type")
          .min(2, "Document type must be at least 2 characters"),
      otherwise: (schema) => schema.notRequired(),
    }),

    password: applyRuleConstraints(
      Yup.string()
        .min(12, "Password must be at least 12 characters")
        .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
        .matches(
          /[!@#$%^&*(),.?":{}|<>]/,
          "Password must contain at least one special character"
        ),
      "password",
      "Password",
      mandatoryRules,
      true
    ),

    confirmPassword: applyRuleConstraints(
      Yup.string().oneOf([Yup.ref("password")], "Passwords must match"),
      "confirmPassword",
      "Confirm password",
      mandatoryRules,
      true
    ),
  });
};

// Main component function
function SignUpIndividualContent() {
  // State declarations
  const [isClient, setIsClient] = useState(false);
  const [initializationError, setInitializationError] = useState(null);
  const [initialDataLoading, setInitialDataLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [registrationDataLoaded, setRegistrationDataLoaded] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFullScreenLoader, setShowFullScreenLoader] = useState(false);
  const [selectedPhoneCode, setSelectedPhoneCode] = useState(null);
  const [activeSection, setActiveSection] = useState(0);
  const [progress, setProgress] = useState(0);
  const [sectionErrors, setSectionErrors] = useState({
    0: [],
    1: [],
    2: [],
    3: [],
    4: [],
  });
  const [showAllErrors, setShowAllErrors] = useState(false);

  const [isCancelling, setIsCancelling] = useState(false);
  const [showSSN, setShowSSN] = useState(false);

  const [zipDebounceTimer, setZipDebounceTimer] = useState(null);

  // Currency account selectors
  const isNamedAccount = useSelector(selectIsNamedAccountFromCurrency);
  const selectedAccounts = useSelector(selectSelectedAccounts);
  const accountOptions = useSelector(selectAccountOptions);

  // Signup slice selectors (for backward compatibility)
  const showSSNField = useSelector(selectShowSSNField);
  const hasNamedAccounts = useSelector(selectHasNamedAccounts);
  const isUSDSelected = useSelector(selectIsUSDSelected);
  const ssnError = useSelector(selectSSNError);
  const showSSNConfirmation = useSelector(selectShowSSNConfirmation);

  const [selectedSendingCountries, setSelectedSendingCountries] = useState([]);
  const [selectedReceivingCountries, setSelectedReceivingCountries] = useState([]);

  const [occupations, setOccupations] = useState([]);
  const [occupationsLoading, setOccupationsLoading] = useState(false);
  const [selectedOccupation, setSelectedOccupation] = useState(null);

  const [iscoCodes, setIscoCodes] = useState([]);
  const [iscoCodesLoading, setIscoCodesLoading] = useState(false);
  const [selectedIscoCode, setSelectedIscoCode] = useState(null);

  const [taxIdTypes, setTaxIdTypes] = useState([]);
  const [taxIdTypesLoading, setTaxIdTypesLoading] = useState(false);

  const [sourceOfIncomes, setSourceOfIncomes] = useState([]);
  const [sourceOfIncomesLoading, setSourceOfIncomesLoading] = useState(false);

  const [employmentStatuses, setEmploymentStatuses] = useState([]);
  const [employmentStatusesLoading, setEmploymentStatusesLoading] = useState(false);

  const [purposeOfAccount, setPurposeOfAccount] = useState("");
  const [monthlyExpectedActivity, setMonthlyExpectedActivity] = useState("");

  const [industryTypeVerticals, setIndustryTypeVerticals] = useState([]);
  const [industryTypeVerticalsLoading, setIndustryTypeVerticalsLoading] = useState(false);

  const [mandatoryFieldRules, setMandatoryFieldRules] = useState({});

  const emailVerification = useSelector(selectEmailVerification);
  const isEmailVerified = useSelector(selectIsEmailVerified);
  const showVerificationInput = useSelector(selectShowVerificationInput);
  const isSendingCode = useSelector(selectIsSendingCode);
  const isVerifying = useSelector(selectIsVerifying);

  const phoneVerification = useSelector(selectPhoneVerification);
  const isPhoneVerified = useSelector(selectIsPhoneVerified);
  const showPhoneVerificationInput = useSelector(selectShowPhoneVerificationInput);
  const isPhoneSendingCode = useSelector(selectIsPhoneSendingCode);
  const isPhoneVerifying = useSelector(selectIsPhoneVerifying);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    let timer;
    if (resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendCountdown]);

  useEffect(() => {
    console.log("🔍 Selector Debug:", {
      isNamedAccount,
      hasNamedAccounts,
      isUSDSelected,
      showSSNField,
      selectedAccounts,
      accountOptionsLength: accountOptions?.length || 0,
    });
  }, [
    isNamedAccount,
    hasNamedAccounts,
    isUSDSelected,
    showSSNField,
    selectedAccounts,
    accountOptions,
  ]);

  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const countryCodeRef = useRef("");
  const formTopRef = useRef(null);

  const emailVerificationRef = useRef(null);

  const checkEmailVerifiedOrRedirect = () => {
    if (!isEmailVerified) {
      // Prevents multiple toasts from firing if one is already showing
      if (!toast.isActive("email-verify-warning")) {
        toast.error("Please verify your email address before proceeding to other fields!", {
          toastId: "email-verify-warning",
          autoClose: 5000,
        });
      }

      if (emailVerificationRef.current) {
        emailVerificationRef.current.scrollIntoView({ behavior: "smooth", block: "center" });

        emailVerificationRef.current.classList.add(
          "ring-4",
          "ring-red-500",
          "bg-red-50/70",
          "transition-all",
          "duration-500"
        );

        setTimeout(() => {
          emailVerificationRef.current?.classList.remove(
            "ring-4",
            "ring-red-500",
            "bg-red-50/70"
          );
        }, 4500);

        const targetElement = emailVerificationRef.current.querySelector(
          'button, input[placeholder*="code"], input[type="email"]'
        );
        if (targetElement) {
          targetElement.focus();
        }
      }
      return false;
    }
    return true;
  };

  // Redux selectors for location data
  const countries = useSelector(selectCountries) || [];
  const selectedCountry = useSelector(selectSelectedCountry);
  const { countries: loadingCountries } = useSelector(selectLocationLoading);

  // Other Redux selectors
  const termsConditions = useSelector(selectTermsConditions) || [];
  const termsLoading = useSelector(selectTermsLoading);
  const termsError = useSelector(selectTermsError);
  const termsFetched = useSelector(selectTermsFetched);
  const acceptedTerms = useSelector(selectAcceptedTerms) || [];
  const nationalities = useSelector(selectNationalities) || [];
  const idDocumentTypes = useSelector(selectIdDocumentTypes) || [];

  const isLoadingNationalities = useSelector(selectNationalitiesLoading);
  const isLoadingDocumentTypes = useSelector(selectIdDocumentTypesLoading);

  const zipLookup = useSelector(selectZipLookup);

  const industryTypes = useSelector(selectIndustryTypes) || [];
  const filteredIndustryTypes = useSelector(selectFilteredIndustryTypes) || [];
  const industryTypesByVerticalLoading = useSelector(selectIndustryTypesByVerticalLoading);
  const documentUploadTags = useSelector(selectDocumentUploadTags) || [];
  const documentUploadTagsLoading = useSelector(selectDocumentUploadTagsLoading);

  // Extract location state with defaults
  const locationState = location.state || {};
  console.log("📥 LOCATION STATE RECEIVED:", {
    locationState,
    remit_customer: locationState.remit_customer,
    isRemit: locationState.remit_customer,
    type: typeof locationState.remit_customer,
  });

  const {
    service_provide_ids = [],
    referral_code = "",
    agent_code = "",
    package_currencies = [],
    bank_accounts = [],
    kyc_verify = [],
    accountType = null,
    remit_customer: isRemit = false,
    ssn_required = "N",
    show_remittance_only_on_registration = false,
    accountOptions: locationAccountOptions = [],
    has_multi_currency = false,
    selected_currency_accounts = [],
  } = location.state || {};

  const formSections = [
    "Personal Information",
    "Contact Information",
    "Identity Verification",
    "Security",
    "Terms & Conditions",
  ];

  // Get configuration from localStorage
  const iswhitelabelledpartner = localStorage.getItem("iswhitelabelledpartner");
  const whitelabelledpartnerid = localStorage.getItem("whitelabelledpartnerid");
  const isPartnerPackageModule = localStorage.getItem("ismonthlypackage");
  const bearertoken = localStorage.getItem("bearertoken");

  const shouldShowPurposeOfAccount = has_multi_currency === true && isRemit === false;

  const validationSchema = useMemo(
    () => createValidationSchema(shouldShowPurposeOfAccount, mandatoryFieldRules),
    [shouldShowPurposeOfAccount, mandatoryFieldRules]
  );

  // Enhanced formik configuration - REMOVED custom validation function
  const formik = useFormik({
    initialValues: {
      customer_type: "individual",
      first_name: "",
      last_name: "",
      email: "",
      mobilenumber_countrycode: "",
      flag_url: "",
      service_providers: service_provide_ids,
      referral_code: referral_code,
      agent_code: agent_code,
      middle_name: "",
      password: "",
      confirmPassword: "",
      mobile_number: "",
      zip_code: "",
      state: "",
      city: "",
      country: "",
      street_address_1: "",
      street_address_2: "",
      house_number: "",
      nationality: "",
      gender: "",
      customer_sending_countries: [],
      customer_receiving_funds_countries: [],
      occupation: "",
      isco_code_id: "",
      industry_type_vertical: "",
      industry_type: "",
      source_of_income_id: "",
      source_of_income_other: "",
      employment_status_id: "",
      employer_name: "",
      purpose_of_account: "",
      monthly_expected_activity: "",
      dob: "",
      ssn: "",
      idDocumentType: "",
      idDocumentNumber: "",
      idIssuedDate: "",
      idIssuedCountryCode: "",
      document_issue_state: "",
      idDocumentTypeOther: "",
      expiryDate: "",
      id_document_tag_id: "",
      id_document_description: "",
      document_image: null,
      taxType: "",
      taxTypeOther: "",
      taxId: "",
      accept_sms: 0,
      accept_privacy_policy: 0,
      accept_disclosure: 0,
      accept_fees: 0,
      showSSNField: showSSNField,
      isNamedAccount: isNamedAccount,
      selectedAccounts: selectedAccounts,
      ...((isRemit === 1 || isRemit === "1" || isRemit === true) && { remit_customer: 1 }),
    },
    validationSchema,
    validateOnBlur: true,
    validateOnChange: true,
    onSubmit: async (values, { setErrors, setSubmitting }) => {
      try {
        console.log("🚀 Form submission started");
        setIsSubmitting(true);
        setShowFullScreenLoader(true);

        dispatch(setMetadataField({ field: "ssnError", value: "" }));

        // Check terms and conditions
        if (
          termsFetched &&
          termsConditions.length > 0 &&
          acceptedTerms.length === 0
        ) {
          setErrorMessage("Please accept the terms and conditions");
          setIsModalOpen(true);
          setIsSubmitting(false);
          setShowFullScreenLoader(false);
          return;
        }

        // Check if all sections are valid
        const allErrors = await formik.validateForm();
        const hasErrors = Object.keys(allErrors).length > 0;

        if (hasErrors) {
          setShowAllErrors(true);
          setActiveSection(0); // Go to first section with errors

          // Find first section with errors
          for (let i = 0; i < formSections.length - 1; i++) {
            const sectionFields = getSectionFields(i, values, shouldShowPurposeOfAccount, mandatoryFieldRules,
              shouldShowSSNField);
            const sectionHasError = sectionFields.some(
              (field) => allErrors[field],
            );
            if (sectionHasError) {
              setActiveSection(i);
              break;
            }
          }

          toast.error("Please fix all validation errors before submitting");
          setIsSubmitting(false);
          setShowFullScreenLoader(false);
          return;
        }

        const hasUSDNamedAccount = isNamedAccount;
        const isRemittanceOnly = Boolean(isRemit);

        // Determine if country is United States
        const isUSCountry =
          values.country === "United States" || values.country === 186;

        const shouldShowSSNField =
          (hasUSDNamedAccount && isUSCountry) ||
          (isRemittanceOnly && isUSCountry);

        console.log("🔍 DEBUG - SSN Conditions:", {
          isRemit,
          isRemitBoolean: Boolean(isRemit),
          isRemittanceOnly,
          hasUSDNamedAccount,
          shouldShowSSN: shouldShowSSNField,
          locationState: location.state,
        });

        if (shouldShowSSNField) {
          const cleanSSN = values.ssn?.replace(/-/g, "") || "";

          if (!values.ssn || values.ssn.trim() === "") {
            setErrorMessage(
              hasUSDNamedAccount
                ? "SSN is required for USD Named Accounts with United States as registered country"
                : "SSN is required for Remittance Services with United States as registered country",
            );
            setIsModalOpen(true);
            setIsSubmitting(false);
            setShowFullScreenLoader(false);
            return;
          }

          if (cleanSSN.length !== 9 || !/^\d+$/.test(cleanSSN)) {
            setErrorMessage("SSN must be 9 digits in format XXX-XX-XXXX");
            setIsModalOpen(true);
            setIsSubmitting(false);
            setShowFullScreenLoader(false);
            return;
          }

          // Show confirmation popup
          if (values.ssn && values.ssn.trim() !== "") {
            console.log("📢 Showing SSN confirmation popup");
            dispatch(
              setMetadataField({ field: "showSSNConfirmation", value: true }),
            );
            setIsSubmitting(false);
            setShowFullScreenLoader(false);
            return;
          }
        }

        console.log("✅ Form validation passed. Proceeding to submission...", {
          idDocumentType: values.idDocumentType,
          idDocumentNumber: values.idDocumentNumber,
          idIssuedDate: values.idIssuedDate,
          idIssuedCountryCode: values.idIssuedCountryCode,
          idDocumentTypeOther: values.idDocumentTypeOther,
          ssn_required: ssn_required,
          hasSSN: !!values.ssn,
          ssnLength: values.ssn?.replace(/-/g, "").length || 0,
        });

        await handleFormSubmission(values);
      } catch (error) {
        console.error("❌ Form validation error:", error);
        setErrorMessage(
          `An error occurred during form validation: ${error.message}`,
        );
        setIsModalOpen(true);
        setIsSubmitting(false);
        setShowFullScreenLoader(false);
      } finally {
        setSubmitting(false);
      }
    },
  });

  // useEffect(() => {
  //   if (formik.values.email && isEmailVerified) {
  //     dispatch(resetEmailVerification());
  //   }
  // }, [formik.values.email, dispatch, isEmailVerified]);

  // Add THIS WHOLE BLOCK after your other useEffects
  useEffect(() => {
    const loadRegistrationData = () => {
      // Check navigation state first
      const navData = location.state || {};

      // Then check session storage
      const savedData = sessionStorage.getItem('registrationData');
      let registrationData = {};

      if (savedData) {
        try {
          registrationData = JSON.parse(savedData);
          console.log("Loaded registration data:", registrationData);
        } catch (error) {
          console.error("Error parsing registration data:", error);
        }
      }

      const finalData = { ...registrationData, ...navData };

      // Populate email
      if (finalData.email && finalData.emailVerified) {
        formik.setFieldValue("email", finalData.email);
      }

      // Populate mobile
      if (finalData.mobile_number && finalData.mobileVerified) {
        formik.setFieldValue("mobile_number", finalData.mobile_number);

        if (finalData.phone_code) {
          formik.setFieldValue("mobilenumber_countrycode", finalData.phone_code);
          const countryWithCode = countryOptions.find(
            opt => opt.phoneCode === finalData.phone_code
          );
          if (countryWithCode) {
            setSelectedPhoneCode({
              value: countryWithCode.value,
              label: countryWithCode.label,
              phoneCode: countryWithCode.phoneCode,
              flag_url: countryWithCode.flag_url
            });
          }
        }
      }

      // Populate country
      if (finalData.selectedCountry) {
        const country = finalData.selectedCountry;
        const countryOption = {
          value: country.id || country.value,
          label: country.label,
          country_code: country.country_code,
          flag_url: country.flag_url,
          phoneCode: country.phoneCode
        };

        dispatch(setSelectedCountry(countryOption));
        formik.setFieldValue("country", country.id || country.value);

        // 🔥 ADD THIS BLOCK - Auto-fill phone code when country is populated
        if (countryOption.phoneCode) {
          formik.setFieldValue("mobilenumber_countrycode", countryOption.phoneCode);
          formik.setFieldValue("flag_url", countryOption.flag_url || "");

          setSelectedPhoneCode({
            value: countryOption.value,
            label: countryOption.label,
            phoneCode: countryOption.phoneCode,
            flag_url: countryOption.flag_url
          });
        }
      }

      if (finalData.emailVerified && finalData.mobileVerified) {
        setRegistrationDataLoaded(true);
      }
    };

    loadRegistrationData();
  }, []);

  // Handle sending countries selection
  const handleSendingCountriesChange = (selectedOptions) => {
    const selectedValues = selectedOptions.map(option => option.value);
    setSelectedSendingCountries(selectedOptions);
    formik.setFieldValue("customer_sending_countries", selectedValues);
  };

  // Handle receiving countries selection
  const handleReceivingCountriesChange = (selectedOptions) => {
    const selectedValues = selectedOptions.map(option => option.value);
    setSelectedReceivingCountries(selectedOptions);
    formik.setFieldValue("customer_receiving_funds_countries", selectedValues);
  };

  const handleOccupationChange = (selectedOption) => {
    setSelectedOccupation(selectedOption);
    formik.setFieldValue("occupation", selectedOption?.value || "");
  };

  const handleIscoCodeChange = (selectedOption) => {
    setSelectedIscoCode(selectedOption);
    formik.setFieldValue("isco_code_id", selectedOption?.value || "");
  };

  const handleIndustryTypeChange = (selectedOption) => {
    formik.setFieldValue("industry_type", selectedOption?.value ?? "");
  };
  const handleIndustryTypeVerticalChange = (selectedOption) => {
    const verticalId = selectedOption?.value ?? "";
    formik.setFieldValue("industry_type_vertical", verticalId);
    formik.setFieldValue("industry_type", "");

    const resolvedAccountOptions =
      Array.isArray(service_provide_ids) && service_provide_ids.length > 0
        ? service_provide_ids
        : Array.isArray(selectedAccounts) && selectedAccounts.length > 0
          ? selectedAccounts
          : null;

    dispatch(
      fetchIndustryTypesByVerticalAndBankAccounts({
        industry_type_vertical_id: verticalId !== "" ? String(verticalId) : null,
        bank_account_types: resolvedAccountOptions,
      })
    );
  };

  const handleSourceOfIncomeChange = (selectedOption) => {
    const selectedValue = selectedOption?.value ?? "";
    formik.setFieldValue("source_of_income_id", selectedValue);
    if (selectedValue !== "other") {
      formik.setFieldValue("source_of_income_other", "");
    }
  };

  const handleEmploymentStatusChange = (selectedOption) => {
    formik.setFieldValue("employment_status_id", selectedOption?.value ?? "");
  };

  // Handle purpose of account change
  const handlePurposeOfAccountChange = (e) => {
    const value = e.target.value;
    setPurposeOfAccount(value);
    formik.setFieldValue("purpose_of_account", value);
  };

  // Handle monthly expected activity change
  const handleMonthlyExpectedActivityChange = (e) => {
    const value = e.target.value;
    setMonthlyExpectedActivity(value);
    formik.setFieldValue("monthly_expected_activity", value);
  };

  // Calculate if SSN field should be shown - defined after formik
  const shouldShowSSNField = useMemo(() => {
    const hasUSDNamedAccount = isNamedAccount;
    const isRemittanceOnly = Boolean(isRemit);
    const isUSCountry = formik.values.country === "United States" || formik.values.country === 186;
    return (hasUSDNamedAccount && isUSCountry) || (isRemittanceOnly && isUSCountry);
  }, [formik.values.country, isNamedAccount, isRemit]);

  const isReq = useCallback(
    (fieldName, fallback = false) =>
      isFieldDynamicallyRequired(fieldName, formik.values, mandatoryFieldRules, fallback),
    [formik.values, mandatoryFieldRules]
  );

  const reqMark = (fieldName, fallback = false) =>
    isReq(fieldName, fallback) ? <span className="text-red-500 ml-0.5">*</span> : null;


  // DEBUG: Add useEffect to monitor password values and errors
  useEffect(() => {
    console.log("🔍 DEBUG - Formik state:", {
      password: formik.values.password,
      confirmPassword: formik.values.confirmPassword,
      areEqual: formik.values.password === formik.values.confirmPassword,
      passwordError: formik.errors.password,
      confirmPasswordError: formik.errors.confirmPassword,
      sectionErrors: sectionErrors[3], // Check section 3 (Security) errors
      allFormikErrors: formik.errors,
      touched: {
        password: formik.touched.password,
        confirmPassword: formik.touched.confirmPassword,
      },
    });
  }, [
    formik.values.password,
    formik.values.confirmPassword,
    formik.errors,
    sectionErrors,
  ]);

  // Function to validate a section
  // Update validateCurrentSection to check conditional requirements
  const validateCurrentSection = (sectionIndex) => {
    const sectionFields = getSectionFields(sectionIndex, formik.values, shouldShowPurposeOfAccount, mandatoryFieldRules,
      shouldShowSSNField);
    const errors = {};

    // ADD THIS NEW CHECK for section 0 (Personal Information)
    if (sectionIndex === 0 && !isEmailVerified) {
      errors.email = "Email must be verified before proceeding";
    }

    // Special handling for section 2 (Identity Verification) to check SSN requirement
    if (sectionIndex === 2) {
      const hasUSDNamedAccount = isNamedAccount;
      const isRemittanceOnly = Boolean(isRemit);
      const isUSCountry = formik.values.country === "United States" || formik.values.country === 186;
      const shouldShowSSNField = (hasUSDNamedAccount && isUSCountry) || (isRemittanceOnly && isUSCountry);

      if (shouldShowSSNField && (!formik.values.ssn || formik.values.ssn.replace(/-/g, "").length !== 9)) {
        errors.ssn = "SSN is required and must be 9 digits in format XXX-XX-XXXX";
      }
    }

    // Use Formik's validation results for other fields
    sectionFields.forEach((field) => {
      if (formik.errors[field]) {
        errors[field] = formik.errors[field];
      }
    });

    return errors;
  };
  // Handle navigation between sections with validation - UPDATED
  // Handle navigation between sections with validation - UPDATED with SSN check
  const handleNextSection = async (currentSection) => {

    if (currentSection === 0) {
      if (!isEmailVerified) {
        toast.error("Please verify your email before proceeding");
        return; // Stop navigation - prevents moving to next section
      }
    }
    // if (currentSection === 1) {
    //   if (!isPhoneVerified) {
    //     toast.error("Please verify your phone number before proceeding");
    //     return;
    //   }
    // }
    // Mark all fields in current section as touched
    const sectionFields = getSectionFields(currentSection, formik.values, shouldShowPurposeOfAccount, mandatoryFieldRules,
      shouldShowSSNField);
    sectionFields.forEach((field) => {
      formik.setFieldTouched(field, true);
    });

    // Special validation for SSN in section 2 (Identity Verification)
    if (currentSection === 2) {
      const hasUSDNamedAccount = isNamedAccount;
      const isRemittanceOnly = Boolean(isRemit);
      const isUSCountry = formik.values.country === "United States" || formik.values.country === 186;
      const shouldShowSSNField = (hasUSDNamedAccount && isUSCountry) || (isRemittanceOnly && isUSCountry);

      if (shouldShowSSNField) {
        const cleanSSN = formik.values.ssn?.replace(/-/g, "");
        if (!formik.values.ssn || formik.values.ssn.trim() === "") {
          toast.error("SSN is required. Please enter your Social Security Number.");
          formik.setFieldError("ssn", "SSN is required for this account type with United States as registered country");
          formik.setFieldTouched("ssn", true);
          return; // Stop navigation - prevents moving to next section
        }
        if (cleanSSN?.length !== 9 || !/^\d+$/.test(cleanSSN)) {
          toast.error("SSN must be 9 digits in format XXX-XX-XXXX");
          formik.setFieldError("ssn", "SSN must be 9 digits in format XXX-XX-XXXX");
          formik.setFieldTouched("ssn", true);
          return; // Stop navigation - prevents moving to next section
        }
      }
    }

    // Trigger Formik validation for current section
    await formik.validateForm();

    // Get errors from Formik instead of re-validating with Yup
    const sectionErrors = validateCurrentSection(currentSection);

    if (Object.keys(sectionErrors).length === 0) {
      // Clear any existing errors for this section
      setSectionErrors((prev) => ({
        ...prev,
        [currentSection]: [],
      }));

      // Move to next section
      if (currentSection < formSections.length - 1) {
        setActiveSection(currentSection + 1);
      }
    } else {
      // Show errors from Formik
      setSectionErrors((prev) => ({
        ...prev,
        [currentSection]: Object.entries(sectionErrors).map(
          ([field, error]) => ({
            field,
            error,
          }),
        ),
      }));

      // Show error message
      const errorCount = Object.keys(sectionErrors).length;
      toast.error(`Please fix ${errorCount} error(s) before proceeding`);

      // Scroll to first error
      const firstErrorField = Object.keys(sectionErrors)[0];
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.focus();
        }
      }
    }
  };

  const handlePreviousSection = (currentSection) => {
    if (currentSection > 0) {
      setActiveSection(currentSection - 1);
    }
  };

  // Check if a section is complete
  const isSectionComplete = async (sectionIndex) => {
    const errors = await validateCurrentSection(sectionIndex);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmission = async (values) => {
    try {
      setShowFullScreenLoader(true);
      console.log("📝 Formik values before transformation:", values);

      // Prepare the data for submission
      const submissionData = {
        customer_type: "individual",
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        mobilenumber_countrycode: values.mobilenumber_countrycode,
        mobile_number: values.mobile_number,
        password: values.password,
        confirm_password: values.confirmPassword,
        street_address_1: values.street_address_1,
        street_address_2: values.street_address_2 || "",
        house_number: values.house_number || "",
        city: values.city,
        state: values.state,
        zip_code: values.zip_code,
        country: values.country,
        nationality: values.nationality,
        gender: values.gender,
        customer_sending_countries: values.customer_sending_countries,
        customer_receiving_funds_countries: values.customer_receiving_funds_countries,
        occupation: values.occupation ? Number(values.occupation) : "",
        isco_code_id: values.isco_code_id ? Number(values.isco_code_id) : "",
        industry_type_vertical_id: values.industry_type_vertical
          ? Number(values.industry_type_vertical)
          : "",
        industry_type: values.industry_type ? Number(values.industry_type) : "",
        source_of_income_id:
          values.source_of_income_id === "other" || !values.source_of_income_id
            ? null
            : Number(values.source_of_income_id),
        source_of_income_other:
          values.source_of_income_id === "other"
            ? values.source_of_income_other || ""
            : "",
        employment_status_id: values.employment_status_id
          ? Number(values.employment_status_id)
          : "",
        employer_name: values.employer_name || "",
        purpose_of_account: values.purpose_of_account || "",
        monthly_expected_activity: values.monthly_expected_activity || "",
        dob: values.dob,
        ssn: values.ssn ? values.ssn.replace(/-/g, "") : "",
        document_id: values.idDocumentType === "other" ? null : Number(values.idDocumentType),
        idDocumentNumber: values.idDocumentNumber,
        expiryDate: values.expiryDate || "",
        identityCountry: values.idIssuedCountryCode ? Number(values.idIssuedCountryCode) : "",
        document_issue_state: values.document_issue_state || "",
        idDocumentTypeOther: values.idDocumentTypeOther || "",
        idIssuedDate: values.idIssuedDate || "",
        id_document_tag_id: values.id_document_tag_id ? Number(values.id_document_tag_id) : "",
        id_document_description: values.id_document_description || "",
        ...(values.document_image instanceof File && { document_image: values.document_image }),
        tax_id_type_id: values.taxType === "other" ? null : Number(values.taxType),
        tax_id_type_other: values.taxType === "other" ? values.taxTypeOther : "",
        tax_id: values.taxId,
        service_providers: service_provide_ids,
        referral_code: referral_code || "",
        agent_code: agent_code || "",
        hostname: window.location.hostname,
        ...((isRemit === 1 || isRemit === "1" || isRemit === true) && { remit_customer: 1 }),
        bank_account_options: service_provide_ids,
        isPartnerPackageModule: isPartnerPackageModule || "N",
        packageselectedcurrencyids: JSON.parse(localStorage.getItem("packageselectedcurrencyids") || "[]"),
        // package_currencies: package_currencies,
        whitelabelledpartnerid: whitelabelledpartnerid,
        kycVerify: kyc_verify,
        terms_and_conditions: termsFetched ? acceptedTerms : [],
        accept_sms: values.accept_sms || 0,
        accept_privacy_policy: values.accept_privacy_policy || 0,
        accept_disclosure: values.accept_disclosure || 0,
        accept_fees: values.accept_fees || 0,
        is_named_account: isNamedAccount,
        has_usd_named_account: isNamedAccount,
        selected_accounts: selectedAccounts,
        service_provide_ids: service_provide_ids,
      };

      // Clean up empty optional fields
      const cleanedData = { ...submissionData };
      Object.keys(cleanedData).forEach((key) => {
        if (
          cleanedData[key] === "" ||
          cleanedData[key] === null ||
          cleanedData[key] === undefined
        ) {
          delete cleanedData[key];
        }
      });

      console.log("📤 Final payload being sent:", {
        ...cleanedData,
        password: "***HIDDEN***",
        confirm_password: "***HIDDEN***",
      });

      let payloadToSend = cleanedData;

      if (cleanedData.document_image instanceof File) {
        const formData = new FormData();
        Object.entries(cleanedData).forEach(([key, val]) => {
          if (val === undefined || val === null || val === "") return;

          if (val instanceof File) {
            formData.append(key, val);
          } else if (Array.isArray(val)) {
            val.forEach((item) => {
              formData.append(
                `${key}[]`,
                typeof item === "object" && item !== null ? JSON.stringify(item) : item
              );
            });
          } else if (typeof val === "object") {
            formData.append(key, JSON.stringify(val));
          } else {
            formData.append(key, val);
          }
        });
        payloadToSend = formData;
      }

      // Dispatch the submission action
      const resultAction = await dispatch(submitIndividualSignup(payloadToSend));

      if (submitIndividualSignup.fulfilled.match(resultAction)) {
        const responseData = resultAction.payload;
        console.log("✅ Submission successful:", responseData);

        if (responseData.status === "success") {
          setSuccessMessage(responseData.message || "Registration successful!");
          setIsSuccessModalOpen(true);

          const resendMinutes = responseData.data?.resend_minutes;
          localStorage.setItem("otp_resend_minutes", resendMinutes);

          // Navigate to phone verification
          navigate("/phoneverification", {
            state: {
              mobileNumber: `${cleanedData.mobilenumber_countrycode} ${cleanedData.mobile_number}`,
              kyc_verify: kyc_verify,
              customerData: responseData.data || null,
              customer_type: "individual",
              resendMinutes: resendMinutes,
              hasSSN: !!cleanedData.ssn,
            },
          });
        } else {
          setErrorMessage(
            typeof responseData.message === "object"
              ? Object.values(responseData.message).flat().join(", ")
              : responseData.message || "Registration failed!"
          );
          setIsModalOpen(true);
        }
      } else {
        const error = resultAction.payload || resultAction.error;
        console.error("❌ Submission rejected:", error);

        if (error?.message) {
          if (typeof error.message === "object") {
            const formattedMsg = Object.values(error.message)
              .flat()
              .join(", ");
            setErrorMessage(formattedMsg || "Validation failed. Please check the form.");

            const fieldErrors = {};
            Object.entries(error.message).forEach(([key, msgs]) => {
              fieldErrors[key] = Array.isArray(msgs) ? msgs.join(", ") : String(msgs);
            });
            formik.setErrors(fieldErrors);
          } else {
            setErrorMessage(String(error.message));
          }
          setIsModalOpen(true);
        } else if (error?.errors) {
          const formattedErrors = {};
          Object.keys(error.errors).forEach((key) => {
            formattedErrors[key] = Array.isArray(error.errors[key])
              ? error.errors[key].join(", ")
              : error.errors[key];
          });
          formik.setErrors(formattedErrors);
          toast.error("Please check the form for errors");
        } else {
          setErrorMessage("Submission failed. Please try again.");
          setIsModalOpen(true);
        }
      }
    } catch (error) {
      console.error("❌ Submission error:", error);
      setErrorMessage(
        error.message || "An unexpected error occurred during submission.",
      );
      setIsModalOpen(true);
    } finally {
      setIsSubmitting(false);
      setShowFullScreenLoader(false);
    }
  };

  // Handle SSN confirmation
  const handleSSNConfirmation = (confirmed) => {
    console.log("🔍 SSN confirmation:", confirmed);
    dispatch(setMetadataField({ field: "showSSNConfirmation", value: false }));
    if (confirmed) {
      handleFormSubmission(formik.values);
    } else {
      setIsSubmitting(false);
    }
  };

  // Initialize data
  const initialLoadRef = useRef(false);

  useEffect(() => {
    setIsClient(true);

    // If already triggered once, do nothing and let the requests finish
    if (initialLoadRef.current) {
      return;
    }
    initialLoadRef.current = true;

    // Sync account status
    dispatch(setMetadataField({ field: "hasNamedAccounts", value: isNamedAccount || false }));
    dispatch(setMetadataField({ field: "isUSDSelected", value: isNamedAccount || false }));
    dispatch(setMetadataField({ field: "isNamedAccount", value: isNamedAccount || false }));

    const initializeData = async () => {
      try {
        const bearertoken = localStorage.getItem("bearertoken");

        setTaxIdTypesLoading(true);
        setSourceOfIncomesLoading(true);
        setEmploymentStatusesLoading(true);
        setIndustryTypeVerticalsLoading(true);

        const resolvedAccountOptions =
          Array.isArray(service_provide_ids) && service_provide_ids.length > 0
            ? service_provide_ids
            : Array.isArray(selectedAccounts)
              ? selectedAccounts
              : [];

        const primaryFetches = [
          dispatch(fetchCountries()).unwrap().catch(() => []),
          dispatch(fetchNationalities()).unwrap().catch(() => []),
          dispatch(fetchIdDocumentTypes()).unwrap().catch(() => []),
          dispatch(fetchTermsAndConditions()).unwrap().catch(() => []),
          dispatch(
            fetchIndustryTypesByVerticalAndBankAccounts({
              industry_type_vertical_id: null,
              bank_account_types:
                resolvedAccountOptions.length > 0 ? resolvedAccountOptions : null,
            })
          )
            .unwrap()
            .catch(() => []),
          dispatch(fetchDocumentUploadTags()).unwrap().catch(() => []),
          axios
            .get(`${API_URL}/customers/fetch-occupation`, {
              headers: {
                Authorization: `Bearer ${bearertoken}`,
                "Content-Type": "application/json",
              },
            })
            .then((res) => {
              if (res.data?.data && Array.isArray(res.data.data)) {
                setOccupations(res.data.data);
              } else if (Array.isArray(res.data)) {
                setOccupations(res.data);
              }
            })
            .catch(() => setOccupations([])),
          axios
            .get(`${API_URL}/isco-codes`, {
              headers: {
                Authorization: `Bearer ${bearertoken}`,
                "Content-Type": "application/json",
              },
            })
            .then((res) => {
              if (res.data?.data && Array.isArray(res.data.data)) {
                setIscoCodes(res.data.data);
              } else if (Array.isArray(res.data)) {
                setIscoCodes(res.data);
              }
            })
            .catch(() => setIscoCodes([]))
            .finally(() => setIscoCodesLoading(false)),
          axios
            .get(`${API_URL}/fetch-income`, {
              headers: {
                Authorization: `Bearer ${bearertoken}`,
                "Content-Type": "application/json",
              },
            })
            .then((res) => {
              if (res.data?.data && Array.isArray(res.data.data)) {
                setSourceOfIncomes(res.data.data);
              } else if (Array.isArray(res.data)) {
                setSourceOfIncomes(res.data);
              }
            })
            .catch(() => setSourceOfIncomes([]))
            .finally(() => setSourceOfIncomesLoading(false)),
          axios
            .get(`${API_URL}/employment-status`, {
              headers: {
                Authorization: `Bearer ${bearertoken}`,
                "Content-Type": "application/json",
              },
            })
            .then((res) => {
              if (res.data?.data && Array.isArray(res.data.data)) {
                setEmploymentStatuses(res.data.data);
              } else if (Array.isArray(res.data)) {
                setEmploymentStatuses(res.data);
              }
            })
            .catch(() => setEmploymentStatuses([]))
            .finally(() => setEmploymentStatusesLoading(false)),
          axios
            .get(`${API_URL}/tax-id-types`, {
              headers: {
                Authorization: `Bearer ${bearertoken}`,
                "Content-Type": "application/json",
              },
            })
            .then((res) => {
              if (res.data?.data && Array.isArray(res.data.data)) {
                setTaxIdTypes(res.data.data);
              } else if (Array.isArray(res.data)) {
                setTaxIdTypes(res.data);
              }
            })
            .catch(() => setTaxIdTypes([]))
            .finally(() => setTaxIdTypesLoading(false)),
          axios
            .get(`${API_URL}/industry-type-verticals`, {
              headers: {
                Authorization: `Bearer ${bearertoken}`,
                "Content-Type": "application/json",
              },
            })
            .then((res) => {
              if (res.data?.data && Array.isArray(res.data.data)) {
                setIndustryTypeVerticals(res.data.data);
              } else if (Array.isArray(res.data)) {
                setIndustryTypeVerticals(res.data);
              }
            })
            .catch(() => setIndustryTypeVerticals([]))
            .finally(() => setIndustryTypeVerticalsLoading(false)),
          resolvedAccountOptions.length > 0
            ? axios
              .post(
                `${API_URL}/onboarding-mandatory-fields`,
                {
                  bank_account_options: resolvedAccountOptions,
                  onboarding_type: "individual_customer",
                },
                {
                  headers: {
                    Authorization: `Bearer ${bearertoken}`,
                    "Content-Type": "application/json",
                  },
                }
              )
              .then((res) => {
                if (res.data?.status === "success" && res.data?.data) {
                  const parsedRules = buildMandatoryFieldRules(res.data.data);
                  setMandatoryFieldRules(parsedRules);
                }
              })
              .catch((err) => {
                console.error("Failed to fetch mandatory fields:", err);
              })
            : Promise.resolve(),
        ];


        // Wait until ALL 5 APIs have completely finished
        await Promise.allSettled(primaryFetches);
      } catch (error) {
        console.error("Initialization error:", error);
      } finally {
        // ONLY turn off loading once everything has finished
        setInitialDataLoading(false);
      }
    };

    initializeData();
  }, [dispatch, isNamedAccount]);

  // Handle errors
  useEffect(() => {
    if (termsError) {
      setErrorMessage(`Failed to load terms: ${termsError}`);
      setIsModalOpen(true);
    }
  }, [termsError]);

  useEffect(() => {
    if (!isModalOpen && termsError) {
      dispatch(clearTermsError());
    }
  }, [isModalOpen, termsError, dispatch]);

  useEffect(() => {
    return () => {
      if (zipDebounceTimer) {
        clearTimeout(zipDebounceTimer);
      }
    };
  }, [zipDebounceTimer]);

  useEffect(() => {
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeSection]);

  // Country change handler with state/city fetching
  const handleCountrySelect = async (selectedOption) => {
    const countryId = selectedOption?.value || "";
    const countryCode = selectedOption?.country_code || "";
    const phoneCode = selectedOption?.phoneCode || "";  // Get phone code
    const flagUrl = selectedOption?.flag_url || "";

    // Update Redux state
    dispatch(setSelectedCountry(selectedOption));

    // Update formik values for country
    formik.setFieldValue("country", countryId);
    formik.setFieldValue("state", "");
    formik.setFieldValue("city", "");
    formik.setFieldValue("zip_code", "");

    // 🔥 NEW: Auto-fill phone country code
    if (phoneCode) {
      formik.setFieldValue("mobilenumber_countrycode", phoneCode);
      formik.setFieldValue("flag_url", flagUrl);

      // Also update the selectedPhoneCode state for the dropdown display
      setSelectedPhoneCode({
        value: selectedOption.value,
        label: selectedOption.label,
        phoneCode: phoneCode,
        flag_url: flagUrl
      });
    }

    // Store country code for ZIP lookup
    countryCodeRef.current = countryCode;

    // Clear ZIP lookup data
    dispatch(clearZipLookupData());

    // Auto-set SSN field for US residents
    if (selectedOption?.label === "United States") {
      dispatch(setMetadataField({ field: "showSSNField", value: true }));
    }
  };

  const handleZipCodeChange = (e) => {
    const zipCode = e.target.value;
    formik.handleChange(e);

    const countryCode = selectedCountry?.country_code || countryCodeRef.current;

    // Clear previous timer
    if (zipDebounceTimer) {
      clearTimeout(zipDebounceTimer);
    }

    // Set new timer for debounced lookup
    const timer = setTimeout(() => {
      if (zipCode && countryCode && zipCode.length >= 3) {
        handleZipCodeLookup(zipCode, countryCode);
      }
    }, 1000);

    setZipDebounceTimer(timer);
  };

  const handleZipCodeLookup = useCallback(
    async (zipCode, countryCode) => {
      if (!zipCode || !countryCode || zipCode.length < 3) {
        return;
      }

      try {
        // Use Redux action to fetch location by ZIP
        const resultAction = await dispatch(
          fetchLocationByZip({ countryCode, zipCode }),
        );

        if (fetchLocationByZip.fulfilled.match(resultAction)) {
          const data = resultAction.payload;
          console.log("✅ ZIP lookup success:", data);

          if (data.success) {
            // Update form values from API response
            if (data.state) {
              formik.setFieldValue("state", data.state);
            }

            if (data.city) {
              formik.setFieldValue("city", data.city);
            }

            // Show success message
            const locationMsg =
              data.city && data.state
                ? `${data.city}, ${data.state}`
                : data.city || data.state || "location";
            toast.success(`Auto-filled ${locationMsg} from ZIP code`);
          }
        } else if (fetchLocationByZip.rejected.match(resultAction)) {
          console.log("❌ ZIP lookup failed:", resultAction.payload);
          // Don't show error - just let user enter manually
        }
      } catch (error) {
        console.error("ZIP code lookup error:", error);
        // Don't show error - just let user enter manually
      }
    },
    [dispatch, formik],
  );

  const handleCountryCodeSelect = (selectedOption) => {
    formik.setFieldValue(
      "mobilenumber_countrycode",
      selectedOption?.phoneCode || "",
    );
    formik.setFieldValue("flag_url", selectedOption?.flag_url || "");
    setSelectedPhoneCode(selectedOption || null);
  };

  const handleNationalityChange = (selectedOption) => {
    formik.setFieldValue("nationality", selectedOption?.value || "");
  };

  const handleGenderChange = (selectedOption) => {
    formik.setFieldValue("gender", selectedOption?.value || "");
  };

  // Phone number handler - NO DASHES
  const handlePhoneChange = (e) => {
    const rawValue = e.target.value.replace(/\D/g, "").slice(0, 15);
    formik.setFieldValue("mobile_number", rawValue);
  };

  // Prevent non-numeric input for phone
  const handlePhoneKeyPress = (e) => {
    if (!/[0-9]/.test(e.key)) {
      e.preventDefault();
    }
  };

  // Custom password handlers with debugging
  const handlePasswordChange = (e) => {
    const value = e.target.value;
    console.log("🔍 INPUT - Password changing to:", value);
    formik.setFieldValue("password", value);
  };

  const handleConfirmPasswordChange = (e) => {
    const value = e.target.value;
    console.log("🔍 INPUT - Confirm password changing to:", value);
    formik.setFieldValue("confirmPassword", value);
  };

  const handleSSNChange = (e) => {
    const value = e.target.value.replace(/\D/g, "");
    let formattedValue = value;

    if (value.length > 3) {
      formattedValue = `${value.slice(0, 3)}-${value.slice(3, 5)}`;
      if (value.length > 5) {
        formattedValue += `-${value.slice(5, 9)}`;
      }
    }

    formattedValue = formattedValue.slice(0, 11);
    formik.setFieldValue("ssn", formattedValue);

    if (ssnError) {
      dispatch(setMetadataField({ field: "ssnError", value: "" }));
    }
  };

  const handleCheckboxChange = useCallback(
    async (termId) => {
      try {
        const currentDateTimeLocal = new Date().toLocaleString();

        let ip = "Unknown";
        let location = "Unknown";
        let device = "Unknown";

        try {
          const ipResponse = await fetch("https://api.ipify.org?format=json");
          if (ipResponse.ok) {
            const ipData = await ipResponse.json();
            ip = ipData.ip;
          }

          if (ip !== "Unknown") {
            const locationResponse = await fetch(
              `https://ipapi.co/${ip}/json/`,
            );
            if (locationResponse.ok) {
              const locationData = await locationResponse.json();
              location = `${locationData.city || "Unknown"}, ${locationData.region || "Unknown"
                }, ${locationData.country_name || "Unknown"}`;
            }
          }

          if (typeof UAParser !== "undefined") {
            const parser = new UAParser();
            const deviceInfo = parser.getResult();
            device = `${deviceInfo.os.name || "Unknown"} on ${deviceInfo.device.model || "Unknown Device"
              }`;
          }
        } catch (deviceError) { }

        const termData = {
          accepted_at: currentDateTimeLocal,
          ip,
          location,
          device,
        };

        dispatch(
          setTermsAccepted({
            termId,
            accepted: !acceptedTerms.some((item) => item.id === termId),
            metadata: termData,
          }),
        );
      } catch (error) {
        dispatch(
          setTermsAccepted({
            termId,
            accepted: !acceptedTerms.some((item) => item.id === termId),
            metadata: {
              accepted_at: new Date().toLocaleString(),
              ip: "Unknown",
              location: "Unknown",
              device: "Unknown",
            },
          }),
        );
      }
    },
    [dispatch, acceptedTerms],
  );

  const validationRules = [
    { label: "At least 12 characters", regex: /^.{12,}$/ },
    { label: "At least one uppercase letter", regex: /[A-Z]/ },
    {
      label: "At least one special character",
      regex: /[!@#$%^&*(),.?":{}|<>]/,
    },
  ];

  const isRuleMet = (regex) => regex.test(formik.values.password);

  const handleSendVerificationCode = async () => {
    const email = formik.values.email;

    if (!email) {
      toast.error("Please enter your email address first");
      return;
    }

    if (formik.errors.email) {
      toast.error("Please enter a valid email address");
      return;
    }

    try {
      const result = await dispatch(sendEmailVerificationPasscode(email));
      if (sendEmailVerificationPasscode.fulfilled.match(result)) {
        toast.success(result.payload?.message || "Verification code sent to your email!");

        // Extract resend_minutes from response and start countdown
        const resendMinutes = result.payload?.data?.resend_minutes ?? 1;
        setResendCountdown(resendMinutes * 60);
      } else {
        toast.error(result.payload || "Failed to send verification code");
      }
    } catch (error) {
      toast.error("Failed to send verification code");
    }
  };

  const handleVerifyEmailCode = async () => {
    const code = emailVerification.verificationCode;

    if (!code || code.length !== 6) {
      toast.error("Please enter a valid 6-digit verification code");
      return;
    }

    try {
      const result = await dispatch(validateEmailVerificationPasscode({
        email: formik.values.email,
        passcode: code
      }));

      if (validateEmailVerificationPasscode.fulfilled.match(result)) {
        toast.success("Email verified successfully!");
        dispatch(setEmailVerificationField({ field: "verificationCode", value: "" }));
      } else {
        toast.error(result.payload || "Invalid verification code");
      }
    } catch (error) {
      toast.error("Failed to verify email");
    }
  };

  const handleVerificationCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    dispatch(setEmailVerificationField({ field: "verificationCode", value }));

    if (emailVerification.error) {
      dispatch(clearEmailVerificationError());
    }
  };

  const handleResendCode = async () => {
    if (resendCountdown > 0 || isResending) return;

    const email = formik.values.email;
    if (!email || formik.errors.email) {
      toast.error("Please enter a valid email address");
      return;
    }

    const partnerIdStr = localStorage.getItem("whitelabelledpartnerid");
    const partnerId = partnerIdStr ? parseInt(partnerIdStr, 10) : null;

    const payload = {
      request_user_email: email,
      request_user_type: "customer",
      partner_id: partnerId,
    };

    try {
      setIsResending(true);
      const token = localStorage.getItem("bearertoken");

      const response = await axios.post(
        `${API_URL}/resend-passcode-registration`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (response.data?.status === "success" || response.status === 200) {
        toast.success(response.data?.message || "Passcode resent successfully!");
        const resendMinutes = response.data?.data?.resend_minutes ?? 1;
        setResendCountdown(resendMinutes * 60);
      } else {
        toast.error(response.data?.message || "Failed to resend passcode");
      }
    } catch (error) {
      console.error("Resend passcode error:", error);
      toast.error(
        error.response?.data?.message || "An error occurred while resending the code."
      );
    } finally {
      setIsResending(false);
    }
  };

  // Phone Verification Handlers
  const handleSendPhoneVerificationCode = async () => {
    const countryCode = formik.values.mobilenumber_countrycode;
    const mobileNumber = formik.values.mobile_number;

    if (!mobileNumber) {
      toast.error("Please enter your phone number first");
      return;
    }

    if (formik.errors.mobile_number) {
      toast.error("Please enter a valid phone number");
      return;
    }

    if (!countryCode) {
      toast.error("Please select a country code first");
      return;
    }

    const partnerId = parseInt(localStorage.getItem("whitelabelledpartnerid"));

    try {
      const result = await dispatch(sendPhoneVerificationCode({
        countryCode: countryCode,
        mobileNumber: mobileNumber,
        partnerId: partnerId
      }));

      if (sendPhoneVerificationCode.fulfilled.match(result)) {
        toast.success("Verification code sent to your phone!");
      } else {
        toast.error(result.payload || "Failed to send verification code");
      }
    } catch (error) {
      toast.error("Failed to send verification code");
    }
  };

  const handleVerifyPhoneCode = async () => {
    const code = phoneVerification.verificationCode;

    if (!code || code.length !== 6) {
      toast.error("Please enter a valid 6-digit verification code");
      return;
    }

    try {
      const result = await dispatch(verifyPhoneVerificationCode({
        countryCode: formik.values.mobilenumber_countrycode,
        mobileNumber: formik.values.mobile_number,
        otpCode: code
      }));

      if (verifyPhoneVerificationCode.fulfilled.match(result)) {
        toast.success("Phone number verified successfully!");
        dispatch(setPhoneVerificationField({ field: "verificationCode", value: "" }));
      } else {
        toast.error(result.payload || "Invalid verification code");
      }
    } catch (error) {
      toast.error("Failed to verify phone number");
    }
  };

  const handlePhoneVerificationCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    dispatch(setPhoneVerificationField({ field: "verificationCode", value }));

    if (phoneVerification.error) {
      dispatch(clearPhoneVerificationError());
    }
  };

  const handleResendPhoneCode = () => {
    handleSendPhoneVerificationCode();
  };

  // Progress calculation with validation check
  useEffect(() => {
    const calculateProgress = async () => {
      let filledFields = 0;
      let totalFields = 0;

      // Check each section
      for (let i = 0; i < formSections.length - 1; i++) {
        const sectionFields = getSectionFields(i, formik.values, shouldShowPurposeOfAccount, mandatoryFieldRules,
          shouldShowSSNField);

        // Filter OUT the optional fields from total calculation
        const requiredFields = sectionFields.filter(field =>
          field !== "customer_sending_countries" &&
          field !== "customer_receiving_funds_countries"
        );

        totalFields += requiredFields.length;

        // Check if each required field is filled and valid
        for (const field of requiredFields) {
          const value = formik.values[field];
          const isFilled = value && value.toString().trim() !== "";
          const hasError = formik.errors[field];

          if (isFilled && !hasError) {
            filledFields++;
          }
        }
      }

      // Add terms and conditions
      if (termsConditions.length > 0) {
        totalFields += 1;
        if (acceptedTerms.length > 0) {
          filledFields += 1;
        }
      }

      // Calculate percentage
      const percentage = totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;
      return percentage;
    };

    calculateProgress().then(setProgress);
  }, [
    formik.values,
    formik.errors,
    acceptedTerms,
    isNamedAccount,
    isRemit,
    termsConditions.length,
    shouldShowPurposeOfAccount,
  ]);

  // Options for selects with safe defaults
  const countryOptions = countries.map((country) => ({
    value: country.id,
    label: country.name,
    flag_url: country.flag_url,
    phoneCode: country.phone_code,
    country_code: country.country_code,
  }));

  const nationalityOptions = nationalities.map((nat) => ({
    value: nat.id,
    label: nat.name,
  }));

  const genderOptions = [
    { value: "1", label: "Male" },
    { value: "2", label: "Female" },
    { value: "3", label: "Other" },
  ];

  // Custom styles for react-select
  const customStyles = {
    control: (provided, state) => ({
      ...provided,
      backgroundColor: "white",
      border: state.isFocused ? "1px solid #3b82f6" : "1px solid #d1d5db",
      borderRadius: "0.375rem",
      padding: "0px",
      fontSize: "0.875rem",
      color: "#111827",
      boxShadow: state.isFocused ? "0 0 0 3px rgba(59, 130, 246, 0.1)" : "none",
      minHeight: "44px",
      "&:hover": { borderColor: "#3b82f6" },
    }),
    menu: (provided) => ({
      ...provided,
      borderRadius: "0.375rem",
      boxShadow:
        "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)",
      zIndex: 20,
    }),
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isSelected ? "#dbeafe" : "white",
      color: state.isSelected ? "#1e40af" : "#111827",
      "&:hover": { backgroundColor: "#eff6ff", color: "#1e40af" },
    }),
    placeholder: (provided) => ({
      ...provided,
      color: "#9ca3af",
    }),
  };

  // Handle cancel
  const handleCancel = () => {
    setIsCancelling(true);
    navigate(-1);
  };

  // Render section errors
  const renderSectionErrors = (sectionIndex) => {
    const errors = sectionErrors[sectionIndex];
    if (!errors || errors.length === 0) return null;

    return (
      <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center mb-2">
          <FontAwesomeIcon
            icon={faExclamationCircle}
            className="text-red-500 mr-2"
          />
          <h4 className="text-red-700 font-semibold">
            Please fix the following errors:
          </h4>
        </div>
        <ul className="text-red-600 text-sm list-disc pl-5">
          {errors.map((err, index) => (
            <li key={index} className="mb-1">
              <span className="font-medium">
                {err.field.replace(/_/g, " ")}:
              </span>{" "}
              {err.error}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  // Check if form has errors
  const hasFormErrors = () => {
    return Object.keys(formik.errors).length > 0;
  };

  // Render all form errors in the last section
  const renderAllFormErrors = () => {
    if (!showAllErrors || !hasFormErrors()) return null;

    const allErrors = [];
    for (let i = 0; i < formSections.length - 1; i++) {
      const sectionFields = getSectionFields(i, formik.values, shouldShowPurposeOfAccount, mandatoryFieldRules,
        shouldShowSSNField);
      const sectionErrors = sectionFields
        .filter((field) => formik.errors[field])
        .map((field) => ({
          field,
          error: formik.errors[field],
          section: i,
        }));

      if (sectionErrors.length > 0) {
        allErrors.push({
          section: i,
          sectionName: formSections[i],
          errors: sectionErrors,
        });
      }
    }

    if (allErrors.length === 0) return null;

    return (
      <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center mb-3">
          <FontAwesomeIcon
            icon={faExclamationCircle}
            className="text-red-500 mr-2 text-lg"
          />
          <h4 className="text-red-700 font-semibold text-lg">
            Form Validation Errors
          </h4>
        </div>
        <p className="text-red-600 mb-3">
          Please fix the following errors in the indicated sections:
        </p>
        {allErrors.map((sectionError, idx) => (
          <div key={idx} className="mb-3 last:mb-0">
            <button
              type="button"
              onClick={() => setActiveSection(sectionError.section)}
              className="text-blue-600 hover:text-blue-800 font-medium mb-2 flex items-center"
            >
              {sectionError.sectionName}
              <svg
                className="w-4 h-4 ml-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </button>
            <ul className="text-red-600 text-sm list-disc pl-5">
              {sectionError.errors.map((err, errorIdx) => (
                <li key={errorIdx} className="mb-1">
                  <span className="font-medium">
                    {err.field.replace(/_/g, " ")}:
                  </span>{" "}
                  {err.error}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  };

  // Return loading state during SSR
  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="max-w-4xl w-full bg-white p-8 rounded-xl shadow-lg text-center flex flex-col items-center">
          <RingLoader color="#3b82f6" size={50} />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show initialization error
  if (initializationError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="max-w-4xl w-full bg-white p-8 rounded-xl shadow-lg text-center">
          <div className="text-yellow-500 mb-4">
            <svg
              className="w-16 h-16 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2">Initialization Error</h3>
          <p className="text-gray-600 mb-4">{initializationError}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Reload Page
            </button>
            <button
              onClick={() => navigate("/")}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isClient || initialDataLoading) {
    return (
      <div className="fixed inset-0 bg-white z-[60] flex flex-col justify-center items-center">
        <RingLoader color="#3b82f6" size={60} loading={true} />
        <p className="mt-4 text-gray-600 font-medium text-lg">
          Loading registration form...
        </p>
      </div>
    );
  }

  return (
    <RegistrationLayout>
      <div className="min-h-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50/30">
        {showFullScreenLoader && (
          <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm z-50 flex justify-center items-center">
            <div className="bg-white p-8 rounded-xl shadow-2xl flex flex-col items-center">
              <RingLoader
                color="#3b82f6"
                size={80}
                loading={showFullScreenLoader}
              />
              <p className="mt-6 text-gray-700 font-medium text-lg">
                Creating your account...
              </p>
              <p className="mt-2 text-gray-500 text-sm">
                This may take a few moments
              </p>
            </div>
          </div>
        )}
        <div className="max-w-6xl w-full bg-white rounded-2xl shadow-lg overflow-hidden relative border border-gray-100">
          {/* Progress Bar */}
          <div className="w-full bg-gray-100 h-1.5">
            <div
              className="bg-gradient-to-r from-blue-500 to-indigo-600 h-1.5 transition-all duration-700 ease-out rounded-full"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <div className="p-6 md:p-8" ref={formTopRef}>
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 space-y-4 md:space-y-0">
              <div className="flex items-start sm:items-center space-x-3 sm:space-x-4">
                {/* Icon container - responsive sizing */}
                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2 sm:p-3 rounded-xl shadow-sm flex-shrink-0">
                  <svg
                    className="w-5 h-5 sm:w-6 sm:h-6 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>

                {/* Text content - responsive adjustments */}
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight break-words">
                    Create Your Individual Account
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    Complete your profile to get started with our platform
                  </p>
                </div>
              </div>
              <div className="bg-blue-50/60 px-4 py-2.5 rounded-xl border border-blue-100">
                <p className="text-blue-700 text-sm font-semibold flex items-center">
                  <span className="inline-block w-2 h-2 rounded-full bg-blue-600 mr-2 animate-pulse"></span>
                  Progress: {progress}% complete
                </p>
              </div>
            </div>

            {/* Navigation Tabs - WITH CLICKABLE SWIPE HINT */}
            <div className="mb-4">
              {/* Swipe hint text - Only shows on mobile */}
              <div className="flex justify-end mb-2 px-1 sm:hidden">
                <button
                  type="button"
                  onClick={() => {
                    // Find the tabs container and scroll to the end
                    const tabsContainer = document.querySelector('.tabs-scroll-container');
                    if (tabsContainer) {
                      tabsContainer.scrollTo({
                        left: tabsContainer.scrollWidth,
                        behavior: 'smooth'
                      });
                    }
                  }}
                  className="text-xs text-blue-600 flex items-center gap-1 hover:text-blue-700 transition-colors"
                >
                  <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                  Swipe to see more
                </button>
              </div>

              {/* Scrollable tabs */}
              <div className="tabs-scroll-container flex overflow-x-auto overflow-y-hidden scroll-smooth gap-1 md:gap-2 pb-2 hide-scrollbar">
                {formSections.map((section, idx) => {
                  const isSectionValid = sectionErrors[idx]?.length === 0;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        // Block jumping to contact, ID, security, terms tabs if unverified
                        if (idx > 0 && !checkEmailVerifiedOrRedirect()) {
                          return;
                        }

                        // Only allow navigation if previous sections are valid
                        let canNavigate = true;
                        for (let i = 0; i < idx; i++) {
                          if (sectionErrors[i]?.length > 0) {
                            canNavigate = false;
                            toast.error(`Please complete section ${i + 1} first`);
                            break;
                          }
                        }
                        if (canNavigate) {
                          setActiveSection(idx);
                        }
                      }}
                      className={`flex-shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-3 text-xs md:text-sm font-medium transition-all duration-300 relative ${activeSection === idx
                        ? "border-b-2 border-blue-500 text-blue-600 bg-blue-50/50 rounded-t-lg"
                        : "text-gray-500 hover:text-gray-700 border-b-2 border-transparent"
                        } ${!isSectionValid ? "border-b-2 border-red-500" : ""}`}
                    >
                      {/* Show full text on tablet/desktop, abbreviated on mobile */}
                      <span className="hidden sm:inline">{section}</span>
                      <span className="sm:hidden">
                        {idx === 0 && "Personal"}
                        {idx === 1 && "Contact"}
                        {idx === 2 && "Identity"}
                        {idx === 3 && "Security"}
                        {idx === 4 && "Terms"}
                      </span>

                      {activeSection === idx && (
                        <span className="ml-1 md:ml-2 bg-blue-100 text-blue-800 text-xs px-1.5 md:px-2 py-0.5 rounded-full">
                          {idx + 1}
                        </span>
                      )}
                      {!isSectionValid && (
                        <span className="absolute -top-1 -right-1">
                          <FontAwesomeIcon
                            icon={faExclamationCircle}
                            className="text-red-500 text-xs"
                          />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Form */}
            {/* Form */}
            <form
              onSubmit={formik.handleSubmit}
              className="space-y-6"
              noValidate
              onFocusCapture={(e) => {
                if (isEmailVerified) return;

                const allowedInitialFields = [
                  "first_name",
                  "middle_name",
                  "last_name",
                  "dob",
                  "email"
                ];

                const isTargetAllowed =
                  allowedInitialFields.includes(e.target.id) ||
                  allowedInitialFields.includes(e.target.name) ||
                  emailVerificationRef.current?.contains(e.target);

                if (!isTargetAllowed) {
                  e.preventDefault();
                  e.stopPropagation(); // Stops event bubbling to parent containers
                  e.target.blur();
                  checkEmailVerifiedOrRedirect();
                }
              }}
            >
              {/* Add verification banners here - after form opening tag */}
              {/* {registrationDataLoaded && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-start">
                      <FontAwesomeIcon icon={faCheckCircle} className="text-green-500 mt-0.5 mr-3" />
                      <div>
                        <h4 className="text-green-800 font-medium">Email & Mobile Verified</h4>
                        <p className="text-green-700 text-sm">
                          Your email <strong>{formik.values.email}</strong> and mobile number   <strong>{formik.values.mobile_number}</strong> have been populated form previous step.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedCountry && registrationDataLoaded && (
                  <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start">
                      <svg className="w-5 h-5 text-blue-500 mt-0.5 mr-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                      <div>
                        <h4 className="text-blue-800 font-medium">Country Pre-selected</h4>
                        <p className="text-blue-700 text-sm">
                          Country: <strong>{selectedCountry.label}</strong> from previous step.
                        </p>
                      </div>
                    </div>
                  </div>
                )} */}


              {/* Personal Information Section */}
              <section className={`${activeSection !== 0 ? "hidden" : ""}`}>
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <span className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg w-8 h-8 flex items-center justify-center text-sm mr-3 shadow-sm">
                    1
                  </span>
                  Personal Information
                </h3>

                {renderSectionErrors(0)}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    {
                      id: "first_name",
                      label: <>First Name{reqMark("first_name", true)}</>,
                      type: "text",
                      placeholder: "Enter your first name",
                    },
                    {
                      id: "middle_name",
                      label: <>Middle Name{reqMark("middle_name", false)}</>,
                      type: "text",
                      placeholder: "Enter your middle name (optional)",
                    },
                    {
                      id: "last_name",
                      label: <>Last Name{reqMark("last_name", true)}</>,
                      type: "text",
                      placeholder: "Enter your last name",
                    },
                    // {
                    //   id: "email",
                    //   label: "Email Address *",
                    //   type: "email",
                    //   placeholder: "your.email@example.com",
                    // },
                    {
                      id: "dob",
                      label: <>Date of Birth{reqMark("dob", true)}</>,
                      type: "date",
                      max: new Date(
                        new Date().setFullYear(new Date().getFullYear() - 18),
                      )
                        .toISOString()
                        .split("T")[0],
                    },
                  ].map(({ id, label, type, placeholder, max }) => (
                    <div key={id} className="relative">
                      <label
                        htmlFor={id}
                        className="block text-sm font-medium text-gray-700 mb-2.5"
                      >
                        {label}
                      </label>
                      <input
                        id={id}
                        name={id}
                        type={type}
                        placeholder={placeholder}
                        max={max}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        value={formik.values[id]}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched[id] && formik.errors[id]
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                      />
                      {formik.touched[id] && formik.errors[id] ? (
                        <p className="text-red-500 text-xs mt-2 flex items-center">
                          <svg
                            className="w-3.5 h-3.5 mr-1"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formik.errors[id]}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {/* Unified Email & OTP Verification Container */}
                  <div ref={emailVerificationRef} className="relative rounded-xl p-1 transition-all duration-300">
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2.5">
                      Email Address{reqMark("email", true)}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex-1 relative">
                        <input
                          id="email"
                          name="email"
                          type="email"
                          placeholder="your.email@example.com"
                          onChange={(e) => {
                            formik.handleChange(e);
                            if (isEmailVerified) {
                              dispatch(resetEmailVerification());
                            }
                          }}
                          onBlur={formik.handleBlur}
                          value={formik.values.email}
                          disabled={false}
                          className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 
          ${isEmailVerified ? 'bg-green-50 border-green-300' : ''}
          ${formik.touched.email && formik.errors.email && !isEmailVerified
                              ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                              : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                            } shadow-sm`}
                        />
                      </div>

                      {/* Verify / Resend Button */}
                      {!isEmailVerified && (
                        <button
                          type="button"
                          onClick={showVerificationInput ? handleResendCode : handleSendVerificationCode}
                          disabled={
                            isSendingCode ||
                            isResending ||
                            !formik.values.email ||
                            Boolean(formik.errors.email) ||
                            (showVerificationInput && resendCountdown > 0)
                          }
                          className="w-full sm:w-auto px-4 py-3.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 whitespace-nowrap min-w-[95px] flex items-center justify-center"
                        >
                          {isSendingCode || isResending ? (
                            <div className="flex items-center gap-2">
                              <RingLoader size={16} color="#ffffff" />
                              <span>Sending...</span>
                            </div>
                          ) : showVerificationInput ? (
                            resendCountdown > 0 ? `Resend (${resendCountdown}s)` : "Resend"
                          ) : (
                            "Verify"
                          )}
                        </button>
                      )}

                      {/* Verified Badge */}
                      {isEmailVerified && (
                        <button
                          type="button"
                          onClick={() => dispatch(resetEmailVerification())}
                          className="w-full sm:w-auto px-4 py-3.5 bg-green-100 text-green-700 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap hover:bg-green-200"
                        >
                          <FontAwesomeIcon icon={faCheckCircle} className="text-green-600" />
                          <span className="font-medium">Verified</span>
                        </button>
                      )}
                    </div>

                    {/* Email field error */}
                    {formik.touched.email && formik.errors.email && !isEmailVerified && (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {formik.errors.email}
                      </p>
                    )}

                    {/* Verification Code Input (Moved INSIDE this div) */}
                    {showVerificationInput && !isEmailVerified && (
                      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Enter Verification Code
                        </label>
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <input
                              type="text"
                              value={emailVerification.verificationCode}
                              onChange={handleVerificationCodeChange}
                              placeholder="Enter 6-digit code"
                              maxLength={6}
                              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm text-center text-lg tracking-wider"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleVerifyEmailCode}
                            disabled={isVerifying || !emailVerification.verificationCode || emailVerification.verificationCode.length !== 6}
                            className="px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 whitespace-nowrap"
                          >
                            {isVerifying ? (
                              <div className="flex items-center gap-2">
                                <RingLoader size={16} color="#ffffff" />
                                <span>Verifying...</span>
                              </div>
                            ) : (
                              'Submit'
                            )}
                          </button>
                        </div>

                        {/* Resend link with countdown */}
                        <div className="mt-3 text-center">
                          <button
                            type="button"
                            onClick={handleResendCode}
                            disabled={isResending || resendCountdown > 0}
                            className="text-sm text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isResending
                              ? "Sending..."
                              : resendCountdown > 0
                                ? `Didn't receive code? Resend in ${resendCountdown}s`
                                : "Didn't receive code? Resend"}
                          </button>
                        </div>

                        {/* Error message */}
                        {emailVerification.error && (
                          <p className="text-red-500 text-xs mt-3 flex items-center">
                            <FontAwesomeIcon icon={faExclamationCircle} className="mr-1" />
                            {emailVerification.error}
                          </p>
                        )}

                        {/* Success message */}
                        {emailVerification.success && !isEmailVerified && (
                          <p className="text-green-600 text-xs mt-3 flex items-center">
                            <FontAwesomeIcon icon={faCheckCircle} className="mr-1" />
                            {emailVerification.success}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="nationality"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Nationality{reqMark("nationality", true)}
                    </label>

                    {isLoadingNationalities ? (
                      <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                        <RingLoader size={20} color="#3b82f6" />
                        <span className="ml-2 text-gray-600">
                          Loading nationalities...
                        </span>
                      </div>
                    ) : (
                      <Select
                        id="nationality"
                        name="nationality"
                        options={nationalityOptions}
                        onChange={handleNationalityChange}
                        onBlur={formik.handleBlur}
                        className="basic-single"
                        classNamePrefix="select"
                        placeholder="Select Nationality"
                        styles={{
                          ...customStyles,
                          control: (provided, state) => ({
                            ...provided,
                            minHeight: "52px",
                            borderRadius: "12px",
                            borderColor:
                              formik.touched.nationality &&
                                formik.errors.nationality
                                ? "#f87171"
                                : "#e5e7eb",
                            boxShadow: state.isFocused
                              ? formik.touched.nationality &&
                                formik.errors.nationality
                                ? "0 0 0 3px rgba(248, 113, 113, 0.1)"
                                : "0 0 0 3px rgba(59, 130, 246, 0.1)"
                              : "none",
                            "&:hover": {
                              borderColor:
                                formik.touched.nationality &&
                                  formik.errors.nationality
                                  ? "#ef4444"
                                  : "#3b82f6",
                            },
                          }),
                        }}
                        value={
                          nationalityOptions.find(
                            (opt) => opt.value === formik.values.nationality,
                          ) || null
                        }
                      />
                    )}

                    {formik.touched.nationality && formik.errors.nationality ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.nationality}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="gender"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Gender{reqMark("gender", true)}
                    </label>
                    <Select
                      id="gender"
                      name="gender"
                      options={genderOptions}
                      onChange={handleGenderChange}
                      onBlur={formik.handleBlur}
                      className="basic-single"
                      classNamePrefix="select"
                      placeholder="Select Gender"
                      styles={{
                        ...customStyles,
                        control: (provided, state) => ({
                          ...provided,
                          minHeight: "52px",
                          borderRadius: "12px",
                          borderColor:
                            formik.touched.gender && formik.errors.gender
                              ? "#f87171"
                              : "#e5e7eb",
                          boxShadow: state.isFocused
                            ? formik.touched.gender && formik.errors.gender
                              ? "0 0 0 3px rgba(248, 113, 113, 0.1)"
                              : "0 0 0 3px rgba(59, 130, 246, 0.1)"
                            : "none",
                          "&:hover": {
                            borderColor:
                              formik.touched.gender && formik.errors.gender
                                ? "#ef4444"
                                : "#3b82f6",
                          },
                        }),
                      }}
                      value={
                        genderOptions.find(
                          (opt) => opt.value === formik.values.gender,
                        ) || null
                      }
                    />
                    {formik.touched.gender && formik.errors.gender ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.gender}
                      </p>
                    ) : null}
                  </div>

                  {/* Purpose of Account - Textarea Field */}
                  {shouldShowPurposeOfAccount && (
                    <div className="md:col-span-2">
                      <label
                        htmlFor="purpose_of_account"
                        className="block text-sm font-medium text-gray-700 mb-2.5"
                      >
                        Purpose of Account{reqMark("purpose_of_account", shouldShowPurposeOfAccount)}
                      </label>
                      <textarea
                        id="purpose_of_account"
                        name="purpose_of_account"
                        rows={5}
                        placeholder="e.g., Personal savings, Business transactions, Investment"
                        onChange={handlePurposeOfAccountChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.purpose_of_account}
                        className={`w-full min-h-[140px] px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y ${formik.touched.purpose_of_account && formik.errors.purpose_of_account
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                      />
                      {formik.touched.purpose_of_account && formik.errors.purpose_of_account ? (
                        <p className="text-red-500 text-xs mt-2 flex items-center">
                          <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formik.errors.purpose_of_account}
                        </p>
                      ) : null}
                    </div>
                  )}

                  {/* Occupation Group */}
                  <div className="md:col-span-2 pb-6 border-b border-gray-200">
                    <h4 className="text-base font-semibold text-blue-600 mb-3 pb-1 border-b border-gray-200">
                      Occupation
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Occupation */}
                      <div>
                        <label
                          htmlFor="occupation"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Occupation{reqMark("occupation", false)}
                        </label>

                        {occupationsLoading ? (
                          <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                            <RingLoader size={20} color="#3b82f6" />
                            <span className="ml-2 text-gray-600">Loading occupations...</span>
                          </div>
                        ) : (
                          <Select
                            id="occupation"
                            name="occupation"
                            options={occupations.map((occ) => ({
                              value: occ.id,
                              label: occ.name,
                            }))}
                            onChange={handleOccupationChange}
                            onBlur={formik.handleBlur}
                            className="basic-single"
                            classNamePrefix="select"
                            placeholder="Select your occupation"
                            isClearable={true}
                            styles={customStyles}
                            value={selectedOccupation}
                          />
                        )}
                      </div>

                      {/* Occupation Code (ISCO) */}
                      <div>
                        <label
                          htmlFor="isco_code_id"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Occupation Code (ISCO){reqMark("isco_code_id", false)}
                        </label>

                        {iscoCodesLoading ? (
                          <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                            <RingLoader size={20} color="#3b82f6" />
                            <span className="ml-2 text-gray-600">Loading ISCO codes...</span>
                          </div>
                        ) : (
                          <Select
                            id="isco_code_id"
                            name="isco_code_id"
                            options={iscoCodes.map((item) => ({
                              value: item.id,
                              label:
                                item.name || item.title || item.description || String(item.id),
                            }))}
                            onChange={handleIscoCodeChange}
                            onBlur={formik.handleBlur}
                            className="basic-single"
                            classNamePrefix="select"
                            placeholder="Select ISCO code"
                            isClearable={true}
                            styles={customStyles}
                            value={selectedIscoCode}
                          />
                        )}
                      </div>

                      {/* Source of Income */}
                      <div>
                        <label
                          htmlFor="source_of_income_id"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Source of Income{reqMark("source_of_income_id", false)}
                        </label>

                        {sourceOfIncomesLoading ? (
                          <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                            <RingLoader size={20} color="#3b82f6" />
                            <span className="ml-2 text-gray-600">
                              Loading sources of income...
                            </span>
                          </div>
                        ) : (
                          <Select
                            id="source_of_income_id"
                            name="source_of_income_id"
                            options={[
                              ...sourceOfIncomes.map((item) => ({
                                value: item.id,
                                label: item.name || item.title || String(item.id),
                              })),
                              { value: "other", label: "Other" },
                            ]}
                            onChange={handleSourceOfIncomeChange}
                            onBlur={() => formik.setFieldTouched("source_of_income_id", true)}
                            className="basic-single"
                            classNamePrefix="select"
                            placeholder="Select source of income"
                            isClearable={true}
                            styles={customStyles}
                            value={
                              [
                                ...sourceOfIncomes.map((item) => ({
                                  value: item.id,
                                  label: item.name || item.title || String(item.id),
                                })),
                                { value: "other", label: "Other" },
                              ].find((opt) => opt.value === formik.values.source_of_income_id) ||
                              null
                            }
                          />
                        )}
                      </div>

                      {/* Conditional Source of Income (Other) */}
                      {formik.values.source_of_income_id === "other" && (
                        <div>
                          <label
                            htmlFor="source_of_income_other"
                            className="block text-sm font-medium text-gray-700 mb-2.5"
                          >
                            Specify Source of Income
                          </label>
                          <input
                            id="source_of_income_other"
                            name="source_of_income_other"
                            type="text"
                            placeholder="Specify your source of income"
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            value={formik.values.source_of_income_other}
                            className="w-full px-4 py-3.5 border border-gray-200 rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm"
                          />
                        </div>
                      )}

                      {/* Employment Status */}
                      <div>
                        <label
                          htmlFor="employment_status_id"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Employment Status{reqMark("employment_status_id", false)}
                        </label>

                        {employmentStatusesLoading ? (
                          <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                            <RingLoader size={20} color="#3b82f6" />
                            <span className="ml-2 text-gray-600">
                              Loading employment status...
                            </span>
                          </div>
                        ) : (
                          <Select
                            id="employment_status_id"
                            name="employment_status_id"
                            options={employmentStatuses.map((item) => ({
                              value: item.id,
                              label: item.name || item.title || String(item.id),
                            }))}
                            onChange={handleEmploymentStatusChange}
                            onBlur={() => formik.setFieldTouched("employment_status_id", true)}
                            className="basic-single"
                            classNamePrefix="select"
                            placeholder="Select employment status"
                            isClearable={true}
                            styles={customStyles}
                            value={
                              employmentStatuses
                                .map((item) => ({
                                  value: item.id,
                                  label: item.name || item.title || String(item.id),
                                }))
                                .find(
                                  (opt) => opt.value === formik.values.employment_status_id,
                                ) || null
                            }
                          />
                        )}
                      </div>

                      {/* Employer Name */}
                      <div>
                        <label
                          htmlFor="employer_name"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Employer Name{reqMark("employer_name", false)}
                        </label>
                        <input
                          id="employer_name"
                          name="employer_name"
                          type="text"
                          placeholder="Enter your employer name"
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          value={formik.values.employer_name}
                          className="w-full px-4 py-3.5 border border-gray-200 rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm"
                        />
                      </div>
                      {/* Industry Type Vertical */}
                      <div>
                        <label
                          htmlFor="industry_type_vertical"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Industry Type Vertical{reqMark("industry_type_vertical", false)}
                        </label>

                        {industryTypeVerticalsLoading ? (
                          <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                            <RingLoader size={20} color="#3b82f6" />
                            <span className="ml-2 text-gray-600">
                              Loading industry type verticals...
                            </span>
                          </div>
                        ) : (
                          <Select
                            id="industry_type_vertical"
                            name="industry_type_vertical"
                            options={industryTypeVerticals.map((item) => ({
                              value: item.id,
                              label:
                                item.name ||
                                item.title ||
                                item.label ||
                                String(item.id),
                            }))}
                            onChange={handleIndustryTypeVerticalChange}
                            onBlur={() =>
                              formik.setFieldTouched(
                                "industry_type_vertical",
                                true
                              )
                            }
                            className="basic-single"
                            classNamePrefix="select"
                            placeholder="Select industry type vertical"
                            isClearable={true}
                            styles={customStyles}
                            value={
                              industryTypeVerticals
                                .map((item) => ({
                                  value: item.id,
                                  label:
                                    item.name ||
                                    item.title ||
                                    item.label ||
                                    String(item.id),
                                }))
                                .find(
                                  (opt) =>
                                    opt.value ===
                                    formik.values.industry_type_vertical
                                ) || null
                            }
                          />
                        )}
                      </div>

                      {/* Industry Type (Always visible; data switches when vertical is selected) */}
                      <div>
                        <label
                          htmlFor="industry_type"
                          className="block text-sm font-medium text-gray-700 mb-2.5"
                        >
                          Industry Type{reqMark("industry_type", false)}
                        </label>

                        {industryTypesByVerticalLoading ? (
                          <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                            <RingLoader size={20} color="#3b82f6" />
                            <span className="ml-2 text-gray-600">
                              Loading industry types...
                            </span>
                          </div>
                        ) : (
                          (() => {
                            const currentIndustryList =
                              formik.values.industry_type_vertical
                                ? filteredIndustryTypes
                                : industryTypes;

                            const currentIndustryOptions =
                              currentIndustryList.map((item) => ({
                                value: item.id,
                                label:
                                  item.name ||
                                  item.title ||
                                  item.label ||
                                  String(item.id),
                              }));

                            return (
                              <Select
                                id="industry_type"
                                name="industry_type"
                                options={currentIndustryOptions}
                                onChange={handleIndustryTypeChange}
                                onBlur={() =>
                                  formik.setFieldTouched("industry_type", true)
                                }
                                className="basic-single"
                                classNamePrefix="select"
                                placeholder="Select industry type"
                                isClearable={true}
                                styles={customStyles}
                                value={
                                  currentIndustryOptions.find(
                                    (opt) =>
                                      opt.value === formik.values.industry_type
                                  ) || null
                                }
                              />
                            );
                          })()
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Monthly Expected Activity - Textarea Field */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="monthly_expected_activity"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Monthly Expected Activity{reqMark("monthly_expected_activity", false)}
                    </label>
                    <textarea
                      id="monthly_expected_activity"
                      name="monthly_expected_activity"
                      rows={5}
                      placeholder="e.g., $1,000 - $5,000, 10-20 transactions"
                      onChange={handleMonthlyExpectedActivityChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.monthly_expected_activity}
                      className={`w-full min-h-[140px] px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y ${formik.touched.monthly_expected_activity && formik.errors.monthly_expected_activity
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.monthly_expected_activity && formik.errors.monthly_expected_activity ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.monthly_expected_activity}
                      </p>
                    ) : null}
                  </div>

                  {/* Multi-select for Sending Countries */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="customer_sending_countries"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Customer Sending Countries
                    </label>
                    <Select
                      id="customer_sending_countries"
                      name="customer_sending_countries"
                      options={countryOptions}
                      isMulti={true}
                      onChange={handleSendingCountriesChange}
                      onBlur={formik.handleBlur}
                      className="basic-multi-select"
                      classNamePrefix="select"
                      placeholder="Select countries you will send from..."
                      styles={{
                        ...customStyles,
                        control: (provided, state) => ({
                          ...provided,
                          minHeight: "52px",
                          borderRadius: "12px",
                          borderColor: formik.touched.customer_sending_countries && formik.errors.customer_sending_countries
                            ? "#f87171"
                            : "#e5e7eb",
                          boxShadow: state.isFocused ? "0 0 0 3px rgba(59, 130, 246, 0.1)" : "none",
                        }),
                      }}
                      value={selectedSendingCountries}
                    />
                    {formik.touched.customer_sending_countries && formik.errors.customer_sending_countries ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {formik.errors.customer_sending_countries}
                      </p>
                    ) : null}
                    <p className="text-xs text-gray-500 mt-1">
                      Select all countries from which you will be sending funds
                    </p>
                  </div>

                  {/* Multi-select for Receiving Countries */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="customer_receiving_funds_countries"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Customer Receiving Funds Countries
                    </label>
                    <Select
                      id="customer_receiving_funds_countries"
                      name="customer_receiving_funds_countries"
                      options={countryOptions}
                      isMulti={true}
                      onChange={handleReceivingCountriesChange}
                      onBlur={formik.handleBlur}
                      className="basic-multi-select"
                      classNamePrefix="select"
                      placeholder="Select countries you will receive funds from..."
                      styles={{
                        ...customStyles,
                        control: (provided, state) => ({
                          ...provided,
                          minHeight: "52px",
                          borderRadius: "12px",
                          borderColor: formik.touched.customer_receiving_funds_countries && formik.errors.customer_receiving_funds_countries
                            ? "#f87171"
                            : "#e5e7eb",
                          boxShadow: state.isFocused ? "0 0 0 3px rgba(59, 130, 246, 0.1)" : "none",
                        }),
                      }}
                      value={selectedReceivingCountries}
                    />
                    {formik.touched.customer_receiving_funds_countries && formik.errors.customer_receiving_funds_countries ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {formik.errors.customer_receiving_funds_countries}
                      </p>
                    ) : null}
                    <p className="text-xs text-gray-500 mt-1">
                      Select all countries where recipients will receive funds
                    </p>
                  </div>

                </div>

                <div className="flex justify-end mt-10">
                  <button
                    type="button"
                    onClick={() => handleNextSection(0)}
                    className="px-6 py-3.5 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all duration-300 shadow-md hover:shadow-lg flex items-center group"
                  >
                    Next: Contact Information
                    <svg
                      className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </section>

              {/* Contact Information Section - REORDERED ADDRESS FIELDS */}
              <section className={`${activeSection !== 1 ? "hidden" : ""}`}>
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <span className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg w-8 h-8 flex items-center justify-center text-sm mr-3 shadow-sm">
                    2
                  </span>
                  Contact Information
                </h3>

                {renderSectionErrors(1)}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Country Dropdown - FIRST as per requirements */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="country"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Country{reqMark("country", true)}
                    </label>
                    <Select
                      id="country"
                      name="country"
                      options={countryOptions}
                      onChange={handleCountrySelect}
                      onBlur={formik.handleBlur}
                      className="basic-single"
                      classNamePrefix="select"
                      styles={customStyles}
                      placeholder="Select Country"
                      value={selectedCountry}
                      isLoading={loadingCountries}
                    />

                    {formik.touched.country && formik.errors.country ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.country}
                      </p>
                    ) : null}
                  </div>

                  {/* ZIP Code - SECOND as per requirements */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="zip_code"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      ZIP/Postal Code{reqMark("zip_code", true)}

                    </label>
                    <div className="relative">
                      <input
                        id="zip_code"
                        name="zip_code"
                        type="text"
                        placeholder={
                          selectedCountry?.label === "United States"
                            ? "e.g., 10155"
                            : "Postal code"
                        }
                        onChange={handleZipCodeChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.zip_code}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 pr-12 ${formik.touched.zip_code && formik.errors.zip_code
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                      />

                      {/* Loading indicator for ZIP lookup */}
                      {zipLookup.loading && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center justify-center">
                          <RingLoader size={16} color="#3b82f6" />
                        </div>
                      )}

                      {/* Success indicator */}
                      {!zipLookup.loading &&
                        formik.values.state &&
                        formik.values.city && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500">
                            <FontAwesomeIcon icon={faCheckCircle} />
                          </div>
                        )}
                    </div>

                    {formik.touched.zip_code && formik.errors.zip_code ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.zip_code}
                      </p>
                    ) : null}

                    {/* {zipLookup.error && (
                      <p className="text-yellow-600 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {zipLookup.error.message}
                      </p>
                    )} */}

                    {selectedCountry && (
                      <p className="text-xs text-gray-500 mt-1">
                        Enter your {selectedCountry.label} ZIP/postal code to
                        auto-fill state and city
                      </p>
                    )}
                  </div>

                  {/* Street Address 1 - THIRD as per requirements */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="street_address_1"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Street Address{reqMark("street_address_1", true)}
                    </label>
                    <input
                      id="street_address_1"
                      name="street_address_1"
                      type="text"
                      placeholder="123 Main St"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.street_address_1}
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.street_address_1 &&
                        formik.errors.street_address_1
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.street_address_1 &&
                      formik.errors.street_address_1 ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.street_address_1}
                      </p>
                    ) : null}
                  </div>

                  {/* Street Address 2 (Optional) - FOURTH as per requirements */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="street_address_2"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Street Address 2/Suite Address (Optional)
                    </label>
                    <input
                      id="street_address_2"
                      name="street_address_2"
                      type="text"
                      placeholder="Apt, suite, unit, etc."
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.street_address_2}
                      className="w-full px-4 py-3.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm"
                    />
                  </div>

                  {/* House Number */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="house_number"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      House Number{reqMark("house_number", false)}
                    </label>
                    <input
                      id="house_number"
                      name="house_number"
                      type="text"
                      placeholder="Enter house/building number"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.house_number}
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.house_number && formik.errors.house_number
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.house_number && formik.errors.house_number ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.house_number}
                      </p>
                    ) : null}
                  </div>

                  {/* City - FIFTH as per requirements */}
                  <div>
                    <label
                      htmlFor="city"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      City{reqMark("city", true)}
                      {formik.values.city && zipLookup.data && (
                        <span className="ml-2 text-xs text-green-600 font-normal">
                          ✓ Auto-filled
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="city"
                        name="city"
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.city}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.city && formik.errors.city
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                        placeholder="City"
                        readOnly={false}
                      />
                      {zipLookup.loading && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center justify-center">
                          <RingLoader size={16} color="#3b82f6" />
                        </div>
                      )}
                    </div>

                    {formik.touched.city && formik.errors.city ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.city}
                      </p>
                    ) : null}
                  </div>

                  {/* State - SIXTH as per requirements */}
                  <div>
                    <label
                      htmlFor="state"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      State/Province{reqMark("state", true)}
                      {formik.values.state && zipLookup.data && (
                        <span className="ml-2 text-xs text-green-600 font-normal">
                          ✓ Auto-filled
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="state"
                        name="state"
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.state}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.state && formik.errors.state
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                        placeholder="State"
                        readOnly={false}
                      />
                      {zipLookup.loading && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center justify-center">
                          <RingLoader size={16} color="#3b82f6" />
                        </div>
                      )}
                    </div>

                    {formik.touched.state && formik.errors.state ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.state}
                      </p>
                    ) : null}
                  </div>

                  {/* Phone Number - SEVENTH as per requirements */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="mobile_number"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Phone Number{reqMark("mobile_number", true)}
                    </label>
                    <div className="flex flex-col md:flex-row gap-3">
                      {/* Country Code Dropdown */}
                      <div className="w-full md:w-1/3">
                        <Select
                          id="mobilenumber_countrycode"
                          name="mobilenumber_countrycode"
                          options={countryOptions}
                          onChange={(selectedOption) => {
                            const phoneCode = selectedOption?.phoneCode || "";
                            formik.setFieldValue("mobilenumber_countrycode", phoneCode);
                            formik.setFieldValue("flag_url", selectedOption?.flag_url || "");
                            setSelectedPhoneCode(selectedOption || null);
                            // Reset phone verification when country code changes
                            // if (isPhoneVerified) {
                            //   dispatch(resetPhoneVerification());
                            //   formik.setFieldValue("phone_verified", false);
                            // }
                          }}
                          onBlur={formik.handleBlur}
                          className="basic-single"
                          classNamePrefix="select"
                          styles={customStyles}
                          placeholder="Country Code"
                          value={selectedPhoneCode}
                          formatOptionLabel={({ phoneCode, label }) => (
                            <div className="flex items-center">
                              <span className="text-gray-600 mr-2">
                                {phoneCode}
                              </span>
                              <span>{label}</span>
                            </div>
                          )}
                        />
                        {formik.touched.mobilenumber_countrycode &&
                          formik.errors.mobilenumber_countrycode ? (
                          <p className="text-red-500 text-xs mt-2 flex items-center">
                            <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            {formik.errors.mobilenumber_countrycode}
                          </p>
                        ) : null}
                      </div>

                      {/* Phone Number Input with Verify Button */}
                      <div className="w-full md:w-2/3">
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <input
                              type="text"
                              id="mobile_number"
                              name="mobile_number"
                              onChange={(e) => {
                                const rawValue = e.target.value.replace(/\D/g, "").slice(0, 15);
                                formik.setFieldValue("mobile_number", rawValue);
                                // Reset phone verification when number changes
                                // if (isPhoneVerified) {
                                //   dispatch(resetPhoneVerification());
                                //   formik.setFieldValue("phone_verified", false);
                                // }
                              }}
                              onKeyPress={(e) => {
                                if (!/[0-9]/.test(e.key)) {
                                  e.preventDefault();
                                }
                              }}
                              onBlur={formik.handleBlur}
                              value={formik.values.mobile_number}
                              // disabled={isPhoneVerified}
                              className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 
                ${isPhoneVerified ? 'bg-green-50 border-green-300' : ''}
                ${formik.touched.mobile_number && formik.errors.mobile_number && !isPhoneVerified
                                  ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                                  : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                                } shadow-sm`}
                              placeholder="9813017273"
                              maxLength={15}
                            />
                          </div>

                          {/* Verify Button - Only show when not verified */}
                          {/* {!isPhoneVerified && (
                            <button
                              type="button"
                              onClick={handleSendPhoneVerificationCode}
                              disabled={isPhoneSendingCode || !formik.values.mobile_number || formik.errors.mobile_number}
                              className="px-4 py-3.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 whitespace-nowrap"
                            >
                              {isPhoneSendingCode ? (
                                <div className="flex items-center gap-2">
                                  <RingLoader size={16} color="#ffffff" />
                                  <span>Sending...</span>
                                </div>
                              ) : (
                                'Verify'
                              )}
                            </button>
                          )} */}

                          {/* Verified Badge - Show when verified */}
                          {/* {isPhoneVerified && (
                            <div className="px-4 py-3.5 bg-green-100 text-green-700 rounded-xl flex items-center gap-2 whitespace-nowrap">
                              <FontAwesomeIcon icon={faCheckCircle} className="text-green-600" />
                              <span className="font-medium">Verified</span>
                            </div>
                          )} */}
                        </div>

                        {/* Phone number error */}
                        {formik.touched.mobile_number && formik.errors.mobile_number && !isPhoneVerified && (
                          <p className="text-red-500 text-xs mt-2 flex items-center">
                            <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            {formik.errors.mobile_number}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Verification Code Input (shown after clicking Verify) */}
                    {/* {showPhoneVerificationInput && !isPhoneVerified && (
                      <div className="mt-3 p-4 bg-blue-50 border border-blue-200 rounded-xl max-w-md">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Enter Verification Code
                        </label>
                        <div className="flex gap-3 items-center">
                          <div className="flex-1">
                            <input
                              type="text"
                              value={phoneVerification?.verificationCode || ""}
                              onChange={handlePhoneVerificationCodeChange}
                              placeholder="6-digit code"
                              maxLength={6}
                              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm text-center text-base tracking-[0.3em]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleVerifyPhoneCode}
                            disabled={isPhoneVerifying || !phoneVerification?.verificationCode || phoneVerification?.verificationCode?.length !== 6}
                            className="px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 whitespace-nowrap text-sm font-medium"
                          >
                            {isPhoneVerifying ? (
                              <div className="flex items-center gap-2">
                                <RingLoader size={16} color="#ffffff" />
                                <span>Verifying...</span>
                              </div>
                            ) : (
                              'Submit'
                            )}
                          </button>
                        </div> */}

                    {/* Resend link */}
                    {/* <div className="mt-3 text-center">
                          <button
                            type="button"
                            onClick={handleResendPhoneCode}
                            disabled={isPhoneSendingCode}
                            className="text-sm text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isPhoneSendingCode ? 'Sending...' : "Didn't receive? Resend"}
                          </button>
                        </div> */}

                    {/* Success message */}
                    {/* {phoneVerification?.success && !isPhoneVerified && (
                          <p className="text-green-600 text-sm mt-2 flex items-center justify-center gap-1.5">
                            <FontAwesomeIcon icon={faCheckCircle} className="text-green-500" />
                            {phoneVerification.success}
                          </p>
                        )} */}

                    {/* Error message */}
                    {/* {phoneVerification?.error && (
                          <p className="text-red-500 text-sm mt-2 flex items-center justify-center gap-1.5">
                            <FontAwesomeIcon icon={faExclamationCircle} className="text-red-500" />
                            {typeof phoneVerification.error === 'string'
                              ? phoneVerification.error
                              : phoneVerification.error?.message || 'Verification failed'}
                          </p>
                        )} */}
                  </div>
                  {/* )} */}
                  {/* </div> */}

                  {/* Note below the phone number section */}
                  <p className="text-xs text-amber-600 mt-2 flex items-center font-medium">
                    <FontAwesomeIcon icon={faExclamationCircle} className="mr-1.5 text-amber-500" />
                    Please double-check your phone number before proceeding.
                  </p>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between mt-10 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePreviousSection(1)}
                    className="px-4 sm:px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-300 shadow-sm flex items-center justify-center group w-full sm:w-auto"
                  >
                    <svg
                      className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextSection(1)}
                    className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center group w-full sm:w-auto"
                  >
                    Next: Identity Verification
                    <svg
                      className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </section>

              {/* Identity Verification Section */}
              <section className={`${activeSection !== 2 ? "hidden" : ""}`}>
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <span className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg w-8 h-8 flex items-center justify-center text-sm mr-3 shadow-sm">
                    3
                  </span>
                  Identity Verification
                </h3>

                {renderSectionErrors(2)}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {shouldShowSSNField && (
                    <div className="md:col-span-2">
                      <label
                        htmlFor="ssn"
                        className="block text-sm font-medium text-gray-700 mb-2.5"
                      >
                        Social Security Number (SSN) *
                        <span className="text-gray-500 text-xs ml-2">
                          {isNamedAccount
                            ? "(Required for USD Named Accounts with US registration)"
                            : "(Required for Remittance Services with US registration)"}
                        </span>
                      </label>

                      <div className="relative">
                        <input
                          type={showSSN ? "text" : "password"}
                          id="ssn"
                          name="ssn"
                          onChange={handleSSNChange}
                          onBlur={formik.handleBlur}
                          value={formik.values.ssn}
                          className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 pr-12 ${(formik.touched.ssn && formik.errors.ssn) || ssnError
                            ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                            : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                            } shadow-sm`}
                          placeholder="XXX-XX-XXXX"
                          maxLength={11}
                        />

                        <button
                          type="button"
                          className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
                          onClick={() => setShowSSN(!showSSN)}
                          tabIndex={-1}
                          aria-label={showSSN ? "Hide SSN" : "Show SSN"}
                        >
                          <FontAwesomeIcon icon={showSSN ? faEyeSlash : faEye} />
                        </button>
                      </div>

                      {(formik.touched.ssn && formik.errors.ssn) || ssnError ? (
                        <p className="text-red-500 text-xs mt-2 flex items-center">
                          <svg
                            className="w-3.5 h-3.5 mr-1"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formik.errors.ssn || ssnError}
                        </p>
                      ) : null}

                      <p className="text-xs text-gray-500 mt-1">
                        {isNamedAccount
                          ? "Social Security Number is required for USD Named Accounts with United States as registered country."
                          : "Social Security Number is required for Remittance Services with United States as registered country."}
                      </p>
                    </div>
                  )}

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID Document Type{reqMark("idDocumentType", true)}
                    </label>

                    {isLoadingDocumentTypes ? (
                      <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                        <RingLoader size={20} color="#3b82f6" />
                        <span className="ml-2 text-gray-600">
                          Loading document types...
                        </span>
                      </div>
                    ) : (
                      <select
                        name="idDocumentType" // This name must match Formik field
                        value={formik.values.idDocumentType}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${!formik.values.idDocumentType &&
                          formik.touched.idDocumentType
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                      >
                        <option value="">-- Select ID Document Type --</option>
                        {idDocumentTypes.map((docType, index) => (
                          <option
                            key={docType.id ?? `${docType.name}-${index}`}
                            value={docType.id ?? docType.name}
                          >
                            {docType.name}
                          </option>
                        ))}
                        <option value="other">Other</option>
                      </select>
                    )}
                    {formik.touched.idDocumentType &&
                      formik.errors.idDocumentType ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.idDocumentType}
                      </p>
                    ) : null}
                  </div>

                  {/* Other Document Type Input */}
                  {formik.values.idDocumentType === "other" && (
                    <div className="md:col-span-2">
                      <label
                        htmlFor="idDocumentTypeOther"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        ID Document Type (Other) *
                      </label>
                      <input
                        type="text"
                        id="idDocumentTypeOther"
                        name="idDocumentTypeOther"
                        value={formik.values.idDocumentTypeOther}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        className="w-full px-4 py-3.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm"
                        placeholder="Specify document type"
                      />
                      {formik.touched.idDocumentTypeOther &&
                        formik.errors.idDocumentTypeOther && (
                          <p className="text-red-500 text-xs mt-2">
                            {formik.errors.idDocumentTypeOther}
                          </p>
                        )}
                    </div>
                  )}

                  {/* Document Number */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID Document Number{reqMark("idDocumentNumber", true)}
                    </label>
                    <input
                      type="text"
                      name="idDocumentNumber"
                      value={formik.values.idDocumentNumber}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${!formik.values.idDocumentNumber &&
                        formik.touched.idDocumentNumber
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                      placeholder="Enter document number"
                    />
                    {formik.touched.idDocumentNumber &&
                      formik.errors.idDocumentNumber ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.idDocumentNumber}
                      </p>
                    ) : null}
                  </div>

                  {/* Issuing Country - Using react-select */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID Issuing Country{reqMark("idIssuedCountryCode", true)}
                    </label>
                    <Select
                      id="idIssuedCountryCode"
                      name="idIssuedCountryCode"
                      options={countries.map((country) => ({
                        value: country.id,
                        label: country.name,
                      }))}
                      onChange={(selectedOption) => {
                        formik.setFieldValue(
                          "idIssuedCountryCode",
                          selectedOption?.value || "",
                        );
                      }}
                      onBlur={formik.handleBlur}
                      value={
                        countries
                          .map((country) => ({
                            value: country.id,
                            label: country.name,
                          }))
                          .find(
                            (option) =>
                              option.value ===
                              formik.values.idIssuedCountryCode,
                          ) || null
                      }
                      className="basic-single"
                      classNamePrefix="select"
                      placeholder="Select Issuing Country"
                      styles={{
                        ...customStyles,
                        control: (provided, state) => ({
                          ...provided,
                          minHeight: "52px",
                          borderRadius: "12px",
                          borderColor:
                            formik.touched.idIssuedCountryCode &&
                              formik.errors.idIssuedCountryCode
                              ? "#f87171"
                              : "#e5e7eb",
                          boxShadow: state.isFocused
                            ? formik.touched.idIssuedCountryCode &&
                              formik.errors.idIssuedCountryCode
                              ? "0 0 0 3px rgba(248, 113, 113, 0.1)"
                              : "0 0 0 3px rgba(59, 130, 246, 0.1)"
                            : "none",
                          "&:hover": {
                            borderColor:
                              formik.touched.idIssuedCountryCode &&
                                formik.errors.idIssuedCountryCode
                                ? "#ef4444"
                                : "#3b82f6",
                          },
                        }),
                      }}
                    />
                    {formik.touched.idIssuedCountryCode &&
                      formik.errors.idIssuedCountryCode && (
                        <p className="text-red-500 text-xs mt-2 flex items-center">
                          <svg
                            className="w-3.5 h-3.5 mr-1"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formik.errors.idIssuedCountryCode}
                        </p>
                      )}
                  </div>

                  <div>
                    <label
                      htmlFor="document_issue_state"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      ID Issuing State{reqMark("document_issue_state", false)}
                    </label>
                    <input
                      type="text"
                      id="document_issue_state"
                      name="document_issue_state"
                      value={formik.values.document_issue_state}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="Enter issuing state/province"
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.document_issue_state &&
                        formik.errors.document_issue_state
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.document_issue_state &&
                      formik.errors.document_issue_state && (
                        <p className="text-red-500 text-xs mt-2 flex items-center">
                          <svg
                            className="w-3.5 h-3.5 mr-1"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formik.errors.document_issue_state}
                        </p>
                      )}
                  </div>

                  {/* ID Issued Date */}
                  <div>
                    <label
                      htmlFor="idIssuedDate"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      ID Issued Date{reqMark("idIssuedDate", false)}
                    </label>
                    <input
                      type="date"
                      id="idIssuedDate"
                      name="idIssuedDate"
                      max={new Date().toISOString().split("T")[0]}
                      value={formik.values.idIssuedDate}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.idIssuedDate && formik.errors.idIssuedDate
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.idIssuedDate && formik.errors.idIssuedDate && (
                      <p className="text-red-500 text-xs mt-2">{formik.errors.idIssuedDate}</p>
                    )}
                  </div>

                  {/* ID Expiry Date */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID Expiry Date{reqMark("expiryDate", true)}
                    </label>
                    <input
                      type="date"
                      name="expiryDate"
                      value={formik.values.expiryDate}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${!formik.values.expiryDate && formik.touched.expiryDate
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.expiryDate && formik.errors.expiryDate && (
                      <p className="text-red-500 text-xs mt-2">
                        {formik.errors.expiryDate}
                      </p>
                    )}
                  </div>

                  {/* Document Tag ID */}
                  <div>
                    <label
                      htmlFor="id_document_tag_id"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Document Tag{reqMark("id_document_tag_id", false)}
                    </label>

                    {documentUploadTagsLoading ? (
                      <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                        <RingLoader size={20} color="#3b82f6" />
                        <span className="ml-2 text-gray-600">Loading document tags...</span>
                      </div>
                    ) : (
                      <Select
                        id="id_document_tag_id"
                        name="id_document_tag_id"
                        options={documentUploadTags.map((tag) => ({
                          value: tag.id,
                          label: tag.name || tag.title || tag.label || String(tag.id),
                        }))}
                        onChange={(selectedOption) => {
                          formik.setFieldValue("id_document_tag_id", selectedOption?.value ?? "");
                        }}
                        onBlur={() => formik.setFieldTouched("id_document_tag_id", true)}
                        value={
                          documentUploadTags
                            .map((tag) => ({
                              value: tag.id,
                              label: tag.name || tag.title || tag.label || String(tag.id),
                            }))
                            .find((opt) => opt.value === formik.values.id_document_tag_id) || null
                        }
                        isClearable={true}
                        className="basic-single"
                        classNamePrefix="select"
                        placeholder="Select Document Tag"
                        styles={{
                          ...customStyles,
                          control: (provided, state) => ({
                            ...provided,
                            minHeight: "52px",
                            borderRadius: "12px",
                            borderColor:
                              formik.touched.id_document_tag_id && formik.errors.id_document_tag_id
                                ? "#f87171"
                                : "#e5e7eb",
                            boxShadow: state.isFocused
                              ? "0 0 0 3px rgba(59, 130, 246, 0.1)"
                              : "none",
                          }),
                        }}
                      />
                    )}
                    {formik.touched.id_document_tag_id && formik.errors.id_document_tag_id && (
                      <p className="text-red-500 text-xs mt-2">{formik.errors.id_document_tag_id}</p>
                    )}
                  </div>

                  {/* Document Description */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="id_document_description"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Document Description{reqMark("id_document_description", false)}
                    </label>
                    <input
                      type="text"
                      id="id_document_description"
                      name="id_document_description"
                      value={formik.values.id_document_description}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="Enter document description"
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.id_document_description && formik.errors.id_document_description
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.id_document_description && formik.errors.id_document_description && (
                      <p className="text-red-500 text-xs mt-2">{formik.errors.id_document_description}</p>
                    )}
                  </div>

                  {/* Document Image */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="document_image"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Document Image{reqMark("document_image", false)}
                    </label>
                    <input
                      type="file"
                      id="document_image"
                      name="document_image"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        const file = e.currentTarget.files?.[0] || null;
                        formik.setFieldValue("document_image", file);
                      }}
                      onBlur={() => formik.setFieldTouched("document_image", true)}
                      className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 ${formik.touched.document_image && formik.errors.document_image
                        ? "border-red-400"
                        : "border-gray-200"
                        } shadow-sm`}
                    />
                    {formik.values.document_image && (
                      <p className="text-xs text-green-600 mt-1.5">
                        Selected: {formik.values.document_image.name}
                      </p>
                    )}
                    {formik.touched.document_image && formik.errors.document_image && (
                      <p className="text-red-500 text-xs mt-2">{formik.errors.document_image}</p>
                    )}
                  </div>

                  {/* 1. Tax Type Dropdown (Always Column 1) */}
                  <div>
                    <label
                      htmlFor="taxType"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Tax Type{reqMark("taxType", true)}
                    </label>

                    {taxIdTypesLoading ? (
                      <div className="flex items-center justify-center py-3 border border-gray-200 rounded-xl bg-gray-50">
                        <RingLoader size={20} color="#3b82f6" />
                        <span className="ml-2 text-gray-600">Loading tax types...</span>
                      </div>
                    ) : (
                      <Select
                        id="taxType"
                        name="taxType"
                        menuPortalTarget={document.body}
                        menuPosition="fixed"
                        options={[
                          ...taxIdTypes.map((type) => ({
                            value: type.id ?? type.code ?? type.name,
                            label: type.name || type.label || type.code,
                          })),
                          { value: "other", label: "Other" },
                        ]}
                        onChange={(selectedOption) => {
                          const selectedValue = selectedOption?.value ?? "";
                          formik.setFieldValue("taxType", selectedValue);
                          if (selectedValue !== "other") {
                            formik.setFieldValue("taxTypeOther", "");
                          }
                        }}
                        onBlur={() => formik.setFieldTouched("taxType", true)}
                        value={
                          [
                            ...taxIdTypes.map((type) => ({
                              value: type.id ?? type.code ?? type.name,
                              label: type.name || type.label || type.code,
                            })),
                            { value: "other", label: "Other" },
                          ].find((option) => option.value === formik.values.taxType) || null
                        }
                        className="basic-single"
                        classNamePrefix="select"
                        placeholder="Select Tax Type"
                        styles={{
                          ...customStyles,
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                          control: (provided, state) => ({
                            ...provided,
                            minHeight: "52px",
                            borderRadius: "12px",
                            borderColor:
                              formik.touched.taxType && formik.errors.taxType
                                ? "#f87171"
                                : "#e5e7eb",
                            boxShadow: state.isFocused
                              ? formik.touched.taxType && formik.errors.taxType
                                ? "0 0 0 3px rgba(248, 113, 113, 0.1)"
                                : "0 0 0 3px rgba(59, 130, 246, 0.1)"
                              : "none",
                            "&:hover": {
                              borderColor:
                                formik.touched.taxType && formik.errors.taxType
                                  ? "#ef4444"
                                  : "#3b82f6",
                            },
                          }),
                        }}
                      />
                    )}

                    {formik.touched.taxType && formik.errors.taxType && (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.taxType}
                      </p>
                    )}
                  </div>

                  {/* 2. Conditional "Other" Tax Type Input (Sits to the right of Tax Type in Column 2) */}
                  {formik.values.taxType === "other" && (
                    <div>
                      <label
                        htmlFor="taxTypeOther"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        Specify Tax Type *
                      </label>
                      <input
                        type="text"
                        id="taxTypeOther"
                        name="taxTypeOther"
                        value={formik.values.taxTypeOther}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        placeholder="Specify tax type"
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.taxTypeOther && formik.errors.taxTypeOther
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                      />
                      {formik.touched.taxTypeOther && formik.errors.taxTypeOther && (
                        <p className="text-red-500 text-xs mt-2 flex items-center">
                          <svg
                            className="w-3.5 h-3.5 mr-1"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formik.errors.taxTypeOther}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 3. Tax ID Input (Sits beside Tax Type by default; shifts to next row below when "Other" is active) */}
                  <div>
                    <label
                      htmlFor="taxId"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Tax ID{reqMark("taxId", true)}
                    </label>
                    <input
                      type="text"
                      id="taxId"
                      name="taxId"
                      value={formik.values.taxId}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="Enter your Tax ID"
                      className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${formik.touched.taxId && formik.errors.taxId
                        ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                        : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                        } shadow-sm`}
                    />
                    {formik.touched.taxId && formik.errors.taxId && (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.taxId}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between mt-10 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePreviousSection(2)}
                    className="px-4 sm:px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-300 shadow-sm flex items-center justify-center group w-full sm:w-auto"
                  >
                    <svg
                      className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextSection(2)}
                    className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center group w-full sm:w-auto"
                  >
                    Next: Security
                    <svg
                      className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </section>

              {/* Security Section */}
              <section className={`${activeSection !== 3 ? "hidden" : ""}`}>
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <span className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg w-8 h-8 flex items-center justify-center text-sm mr-3 shadow-sm">
                    4
                  </span>
                  Security
                </h3>

                {renderSectionErrors(3)}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Password{reqMark("password", true)}
                    </label>
                    <div className="relative">
                      <input
                        type={passwordVisible ? "text" : "password"}
                        id="password"
                        name="password"
                        onChange={handlePasswordChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.password}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 pr-12 ${formik.touched.password && formik.errors.password
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                        placeholder="Create a strong password"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
                        onClick={() => setPasswordVisible(!passwordVisible)}
                        tabIndex={-1}
                      >
                        <FontAwesomeIcon
                          icon={passwordVisible ? faEyeSlash : faEye}
                        />
                      </button>
                    </div>
                    {formik.touched.password && formik.errors.password && (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.password}
                      </p>
                    )}

                    <div className="mt-6 bg-blue-50/60 p-5 rounded-xl border border-blue-100">
                      <p className="text-sm font-medium text-gray-700 mb-3">
                        Password Requirements:
                      </p>
                      <ul className="text-sm text-gray-600 space-y-2.5">
                        {validationRules.map((rule, idx) => (
                          <li
                            key={idx}
                            className={`flex items-center ${isRuleMet(rule.regex)
                              ? "text-green-600"
                              : "text-gray-500"
                              }`}
                          >
                            {isRuleMet(rule.regex) ? (
                              <FontAwesomeIcon
                                icon={faCheckCircle}
                                className="mr-2.5 text-green-500"
                              />
                            ) : (
                              <svg
                                className="w-4 h-4 mr-2.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                              </svg>
                            )}
                            {rule.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-sm font-medium text-gray-700 mb-2.5"
                    >
                      Confirm Password{reqMark("confirmPassword", true)}
                    </label>
                    <div className="relative">
                      <input
                        type={confirmPasswordVisible ? "text" : "password"}
                        id="confirmPassword"
                        name="confirmPassword"
                        onChange={handleConfirmPasswordChange}
                        onBlur={formik.handleBlur}
                        value={formik.values.confirmPassword}
                        className={`w-full px-4 py-3.5 border rounded-xl transition-all duration-200 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 pr-12 ${formik.touched.confirmPassword &&
                          formik.errors.confirmPassword
                          ? "border-red-400 focus:ring-red-500/30 focus:border-red-500"
                          : formik.values.confirmPassword &&
                            formik.values.password ===
                            formik.values.confirmPassword
                            ? "border-green-400 focus:ring-green-500/30 focus:border-green-500"
                            : "border-gray-200 focus:ring-blue-500/30 focus:border-blue-500"
                          } shadow-sm`}
                        placeholder="Confirm your password"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
                        onClick={() =>
                          setConfirmPasswordVisible(!confirmPasswordVisible)
                        }
                        tabIndex={-1}
                      >
                        <FontAwesomeIcon
                          icon={confirmPasswordVisible ? faEyeSlash : faEye}
                        />
                      </button>

                      {/* Show green checkmark when passwords match */}
                      {formik.values.password &&
                        formik.values.confirmPassword &&
                        !formik.errors.confirmPassword &&
                        formik.values.password ===
                        formik.values.confirmPassword && (
                          <div className="absolute right-10 top-1/2 transform -translate-y-1/2 text-green-500">
                            <FontAwesomeIcon icon={faCheckCircle} />
                          </div>
                        )}
                    </div>

                    {/* Only show errors when passwords don't match */}
                    {formik.touched.confirmPassword &&
                      formik.errors.confirmPassword ? (
                      <p className="text-red-500 text-xs mt-2 flex items-center">
                        <svg
                          className="w-3.5 h-3.5 mr-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formik.errors.confirmPassword}
                      </p>
                    ) : null}

                    {/* Show green success message when passwords match and both fields have values */}
                    {formik.values.password &&
                      formik.values.confirmPassword &&
                      !formik.errors.confirmPassword &&
                      formik.values.password ===
                      formik.values.confirmPassword && (
                        <p className="text-green-600 text-xs mt-2 flex items-center">
                          <FontAwesomeIcon
                            icon={faCheckCircle}
                            className="mr-1"
                          />
                          Passwords match
                        </p>
                      )}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between mt-10 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePreviousSection(3)}
                    className="px-4 sm:px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-300 shadow-sm flex items-center justify-center group w-full sm:w-auto"
                  >
                    <svg
                      className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextSection(3)}
                    className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center group w-full sm:w-auto"
                  >
                    Next: Terms & Conditions
                    <svg
                      className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </section>

              {/* Terms & Conditions Section */}
              <section className={`${activeSection !== 4 ? "hidden" : ""}`}>
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <span className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg w-8 h-8 flex items-center justify-center text-sm mr-3 shadow-sm">
                    5
                  </span>
                  Terms & Conditions
                </h3>

                {/* Show all form errors if any */}
                {renderAllFormErrors()}

                {termsLoading ? (
                  <div className="flex justify-center items-center py-8">
                    <RingLoader color="#3b82f6" size={30} />
                    <span className="ml-3 text-gray-600">
                      Loading terms and conditions...
                    </span>
                  </div>
                ) : termsError ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                    <div className="flex items-center">
                      <svg
                        className="w-5 h-5 text-yellow-600 mr-2"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <div>
                        <p className="text-yellow-700 text-sm font-medium">
                          Unable to load terms and conditions
                        </p>
                        <p className="text-yellow-600 text-xs mt-1">
                          You can still proceed with registration. Please
                          contact support if you need to review the terms.
                        </p>
                        <button
                          onClick={() => dispatch(fetchTermsAndConditions())}
                          className="text-yellow-700 underline text-xs mt-2"
                        >
                          Try Again
                        </button>
                      </div>
                    </div>
                  </div>
                ) : termsConditions.length > 0 ? (
                  <>
                    <div className="max-h-96 overflow-auto space-y-4 mb-8 p-1 border border-gray-200 rounded-xl bg-gray-50/30">
                      {termsConditions.map((term) => (
                        <div
                          key={term.id}
                          className="flex items-start bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
                        >
                          <input
                            type="checkbox"
                            id={`term-${term.id}`}
                            checked={acceptedTerms.some(
                              (item) => item.id === term.id,
                            )}
                            onChange={() => handleCheckboxChange(term.id)}
                            className="mt-1 mr-4 h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label
                            htmlFor={`term-${term.id}`}
                            className="text-sm text-gray-700 flex-1"
                          >
                            <span className="font-medium">{term.title}</span> -{" "}
                            <a
                              href={term.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                            >
                              View Details
                            </a>
                          </label>
                        </div>
                      ))}
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg mb-6">
                      <p className="text-blue-700 text-sm">
                        <strong>Note:</strong> You must accept all terms and
                        conditions to continue with registration.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="bg-green-50 p-4 rounded-lg mb-6">
                    <p className="text-green-700 text-sm">
                      <strong>No additional terms required:</strong> You can
                      proceed with registration.
                    </p>
                  </div>
                )}

                <div className="flex flex-col md:flex-row justify-between gap-4 md:gap-0">
                  <button
                    type="button"
                    onClick={() => handlePreviousSection(4)}
                    className="px-4 md:px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all duration-300 shadow-sm flex items-center justify-center group order-2 md:order-1 w-full md:w-auto"
                  >
                    <svg
                      className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Previous
                  </button>

                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 order-1 md:order-2 w-full md:w-auto">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isSubmitting}
                      className="px-4 md:px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center group w-full sm:w-auto"
                    >
                      {isCancelling ? (
                        <>
                          <RingLoader
                            size={20}
                            color="#ffffff"
                            className="mr-2"
                          />
                          Cancelling...
                        </>
                      ) : (
                        <>
                          <svg
                            className="w-5 h-5 mr-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                          Cancel
                        </>
                      )}
                    </button>

                    <button
                      type="submit"
                      disabled={
                        isSubmitting ||
                        progress < 95 ||
                        (termsConditions.length > 0 && acceptedTerms.length !== termsConditions.length) ||
                        (shouldShowSSNField && (!formik.values.ssn || formik.values.ssn.replace(/-/g, "").length !== 9))
                      }
                      className="px-4 md:px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl hover:from-blue-700 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center group w-full sm:w-auto"
                    >
                      {isSubmitting ? (
                        <>
                          <RingLoader
                            size={20}
                            color="#ffffff"
                            className="mr-2"
                          />
                          Processing...
                        </>
                      ) : (
                        <>
                          <svg
                            className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          Create Account
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </section>
            </form>

            <ToastContainer
              position="top-right"
              autoClose={1000}
              hideProgressBar={false}
              newestOnTop={false}
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="colored"
            />

            {isModalOpen && (
              <ErrorModal
                message={
                  typeof errorMessage === "string"
                    ? errorMessage
                    : JSON.stringify(errorMessage)
                }
                onClose={() => setIsModalOpen(false)}
                onConfirm={() => navigate("/")}
              />
            )}

            {isSuccessModalOpen && (
              <SuccessModal
                message={successMessage}
                onClose={() => setIsSuccessModalOpen(false)}
              />
            )}

            {showSSNConfirmation && (
              <SSNConfirmationPopup
                onClose={() => handleSSNConfirmation(false)}
                onConfirm={() => handleSSNConfirmation(true)}
              />
            )}
          </div>
        </div>
      </div>
    </RegistrationLayout>
  );
}

// Main export with Error Boundary
export default function SignUpIndividual() {
  return (
    <ErrorBoundary>
      <SignUpIndividualContent />
    </ErrorBoundary>
  );
}