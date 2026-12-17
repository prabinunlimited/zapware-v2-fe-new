import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faInfoCircle,
  faEye,
  faEyeSlash,
  faCheckCircle,
  faTimesCircle,
  faExclamationCircle,
  faUserPlus
} from "@fortawesome/free-solid-svg-icons";
import { Formik, Form, Field, FieldArray } from "formik";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { RingLoader } from "react-spinners";
import Select from "react-select";
import SSNConfirmationPopup from "../../../components/PopupModal/SSNConfirmationPopup";

import InstitutionPopup from "../../../components/PopupModal/InstitutionPopup";
import FormField from "./FormFields/FormField";
import PasswordField from "./FormFields/PasswordField";
import SelectField from "./FormFields/SelectField";
import BenefitsSection from "./FormFields/BenefitsSection";
import institutionSchema from "../../../components/Schema/InstitutionSchema";

import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
  fetchCountries,
  selectCountriesOptions,
  selectCountriesLoading,
  fetchLocationByZip,
  selectZipLookup,
  selectLocationLoading,
  clearZipLookupData,
} from "../../../features/Auth/slices/countrySlice";

import {
  selectIsNamedAccount,
  selectSelectedAccounts,
  selectAccountOptions,
  selectHasAnyNamedAccounts,
} from "../SignUp/SelectCurrencyAccount/currencyAccountsSelectors";

import {
  fetchInstitutionData,
  submitInstitutionForm,
  setCurrentStep,
  setShowPopup,
  setErrorMessage,
  selectInstitutionRegistration,
  fetchGenders,
  fetchNationalities,
  setLocationStateData,
  setAccountType,
  fetchIndustryTypesByVerticalAndBankAccounts,
  fetchIndustryTypeVerticals,
  clearFilteredIndustryTypes,
  selectIndustryTypeVerticals,
  selectIndustryTypeVerticalsLoading,
  selectFilteredIndustryTypes,
  selectIndustryTypesByVerticalLoading,
  setPackageCurrencies,
  setKycRequirements,
  setDocumentRequirements,
  setReferralData,
  setSsnRequired,
  setEinRequired,
  setWhiteLabelInfo,
  togglePasswordVisibility,
  toggleConfirmPasswordVisibility,
  fetchTermsAndConditions,
  selectTermsConditions,
  selectTermsLoading,
  selectTermsFetched,
  setFormField,
  setBusinessInstitutionName,
  setBusinessInstitutionEIN,
  setBusinessInstitutionNAICS,
  setBusinessInstitutionBusinessType,
  setResponsiblePersonFirstName,
  setResponsiblePersonMiddleName,
  setResponsiblePersonLastName,
  setResponsiblePersonEmail,
  setResponsiblePersonPassword,
  setControllerFirstName,
  setControllerMiddleName,
  setControllerLastName,
  setControllerEmail,
  fetchNAICSCodes,
  fetchBusinessTypes,
  fetchOwnerRoles,
  fetchDocumentTypes,
  fetchIdDocumentTypes,
  setBusinessAlias,
  setOwnerAdd,
  fetchEmployeesNumberTypes,
  setEmployeesNumber,
  selectEmployeesNumberTypes,
  selectEmployeesNumberLoading,
  fetchDirectorRoles,
  selectDirectorRoles,
  selectDirectorRolesLoading,
  setDirectorRoleId,
  fetchInstitutionAccountTypes,
  selectInstitutionAccountTypes,
  selectInstitutionAccountTypesLoading,
  selectSelectedInstitutionAccountTypeId,
  setSelectedInstitutionAccountTypeId,
  fetchInstitutionTypes,
  selectInstitutionTypes,
  fetchTransactionCurrencies,
  selectTransactionCurrencies,
  selectTransactionCurrenciesLoading,
  setSelectedTransactionCurrency,
  fetchStatesByCountry,
  selectStates,
  selectStatesLoading,
  selectStatesError,
  clearStates,
  validateInstitutionStep,
  fetchOccupation,
  selectOccupation,
  selectOccupationLoading,
  fetchRegions,
  selectRegions,
  selectRegionsLoading,
  fetchTaxIdTypes,
  selectTaxIdTypes,
  selectTaxIdTypesLoading,
  fetchIscoCodes,
  selectIscoCodes,
  selectIscoCodesLoading,
  fetchDocumentUploadTags,
  selectDocumentUploadTags,
  selectDocumentUploadTagsLoading,
} from "../slices/institutionRegistrationSlice";

import {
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
  setPhoneVerified,
} from "../slices/signupSlice";

import OwnerInfo from "./Steps/OwnerInfo";

const API_URL = import.meta.env.VITE_API_URL;

// ===================== DOB VALIDATION FUNCTIONS =====================
const validateAge = (dateOfBirth) => {
  if (!dateOfBirth) return false;

  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return age >= 18;
};

const getMaxDateForDOB = () => {
  const today = new Date();
  const maxDate = new Date(today.setFullYear(today.getFullYear() - 18));
  return maxDate.toISOString().split('T')[0];
};

// CustomSelect Component
const CustomSelect = ({
  id,
  label,
  name,
  value,
  onChange,
  onBlur,
  options = [],
  touched,
  error,
  required = false,
  disabled = false,
  isLoading = false,
  placeholder = "Select...",
  isMulti = false,
  isCountryField = false,
  showPhoneCode = false,
  className = "",
  ...props
}) => {
  const customStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: "50px",
      borderColor: touched && error ? "#ef4444" : "#d1d5db",
      borderRadius: "0.5rem",
      padding: "0.25rem 0.5rem",
      fontSize: "0.875rem",
      "&:hover": {
        borderColor: touched && error ? "#ef4444" : "#9ca3af",
      },
      backgroundColor: disabled ? "#f3f4f6" : "white",
      opacity: disabled ? 0.6 : 1,
    }),
    placeholder: (base) => ({
      ...base,
      fontSize: "0.875rem",
      color: "#6b7280",
    }),
    menu: (base) => ({
      ...base,
      fontSize: "0.875rem",
      zIndex: 9999,
    }),
    singleValue: (base) => ({
      ...base,
      fontSize: "0.875rem",
    }),
    option: (base, state) => ({
      ...base,
      fontSize: "0.875rem",
      backgroundColor: state.isSelected
        ? "#3b82f6"
        : state.isFocused
          ? "#eff6ff"
          : "white",
      color: state.isSelected ? "white" : "#1f2937",
      "&:hover": {
        backgroundColor: "#eff6ff",
      },
    }),
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <Select
        inputId={id}
        name={name}
        options={options}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        isDisabled={disabled}
        isLoading={isLoading}
        isMulti={isMulti}
        placeholder={placeholder}
        isSearchable={true}
        className="basic-single"
        classNamePrefix="select"
        styles={customStyles}
        {...(isCountryField && {
          formatOptionLabel: formatOptionLabel,
          filterOption: filterOption,
        })}
        {...props}
      />
      {touched && error && (
        <div className="text-red-500 text-xs mt-1 flex items-center">
          <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
          {error}
        </div>
      )}
    </div>
  );
};

const CustomPlaceholder = ({ children }) => (
  <div className="flex items-center text-gray-500 text-sm">
    <i className="fas fa-flag mr-2"></i>
    {children}
  </div>
);

const formatOptionLabel = (option) => (
  <div className="flex items-center justify-between w-full">
    <div className="flex items-center space-x-2">
      {option.flag && option.flag.startsWith("http") ? (
        <img
          src={option.flag}
          alt={`${option.label} flag`}
          className="w-6 h-4 object-cover rounded"
          onError={(e) => {
            e.target.style.display = "none";
            e.target.nextSibling.style.display = "inline";
          }}
        />
      ) : (
        <span className="text-base">{option.flag || "🏳️"}</span>
      )}
      <span className="font-medium text-gray-900 text-sm">{option.label}</span>
    </div>
    <span className="text-gray-500 text-sm font-medium bg-gray-100 px-2 py-1 rounded">
      {option.phoneCode || option.phone_code}
    </span>
  </div>
);

const filterOption = (option, inputValue) => {
  const searchTerm = inputValue.toLowerCase();
  const countryName = (option.label || "").toLowerCase();
  const countryCode = (
    option.country_code ||
    option.countryCode ||
    ""
  ).toLowerCase();
  const phoneCode = (option.phoneCode || option.phone_code || "").toLowerCase();

  // Search by country name, country code, or phone code
  return (
    countryName.includes(searchTerm) ||
    countryCode.includes(searchTerm) ||
    phoneCode.includes(searchTerm) ||
    `+${phoneCode}`.includes(searchTerm)
  );
};

const convertFileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
};

const FormHeader = ({ title, subtitle, icon }) => {
  return (
    <div className="text-center mb-8">
      <div className="flex justify-center items-center mb-4">
        <div className="bg-blue-100 p-3 rounded-full">
          {icon || <i className="fas fa-building text-blue-600 text-xl"></i>}
        </div>
      </div>
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{title}</h1>
      <p className="text-lg text-gray-600">{subtitle}</p>
    </div>
  );
};

const SSNInfoPopup = () => {
  const [showSSNInfo, setShowSSNInfo] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setShowSSNInfo(!showSSNInfo)}
        className="ml-2 text-blue-600 hover:text-blue-800"
      >
        <FontAwesomeIcon icon={faInfoCircle} />
      </button>
      {showSSNInfo && (
        <div className="absolute z-10 w-64 p-3 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm text-gray-700">
            SSN is required for US residents for tax reporting purposes. Your
            information is secured with bank-level encryption.
          </p>
          <button
            type="button"
            onClick={() => setShowSSNInfo(false)}
            className="mt-2 text-xs text-blue-600 hover:text-blue-800"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};

const PEPPopup = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl shadow-2xl max-w-md w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-red-100 p-2 rounded-full">
            <FontAwesomeIcon icon={faExclamationCircle} className="text-red-600 text-xl" />
          </div>
          <h3 className="text-xl font-bold text-red-600">PEP Association Detected</h3>
        </div>

        <div className="mb-6">
          <p className="text-gray-700 mb-3">
            We  do not accept PEP (Politically Exposed Person) associated institutions.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
        >
          Understood
        </button>
      </div>
    </div>
  );
};

const stepVariants = {
  hidden: { opacity: 0, x: 100 },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -100 },
};

// Enhanced form field styling constants
const FIELD_STYLES = {
  base: "w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200",
  disabled: "bg-gray-100 opacity-60 cursor-not-allowed",
  error: "border-red-500 focus:ring-red-500",
  success: "border-green-500 focus:ring-green-500",
};

const BACKUP_KEY = "institution_registration_backup";
const BACKUP_EXPIRY_MINUTES = 5;

const loadBackup = () => {
  try {
    const raw = sessionStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const diffMinutes = (new Date() - new Date(parsed.timestamp)) / (1000 * 60);
    if (diffMinutes >= BACKUP_EXPIRY_MINUTES) {
      sessionStorage.removeItem(BACKUP_KEY);
      return null;
    }
    return parsed;
  } catch (e) {
    return null;
  }
};

const Institution = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeField, setActiveField] = useState("");
  const [businessAliasValid, setBusinessAliasValid] = useState(null);
  const [localFormData, setLocalFormData] = useState(() => {
    const backup = loadBackup();
    return backup?.data || {};
  });
  const [showSSNConfirmation, setShowSSNConfirmation] = useState(false);
  const [pendingNextStep, setPendingNextStep] = useState(false);
  const [formValues, setFormValues] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFullScreenLoader, setShowFullScreenLoader] = useState(false);
  const [initialDataLoading, setInitialDataLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [purposeOfAccount, setPurposeOfAccount] = useState("");

  const initialLoadRef = React.useRef(false);
  const prevRegisteredCountryRef = useRef(undefined);
  const prevResponsiblePersonCountryRef = useRef(undefined);
  const prevControllerCountryRef = useRef(undefined);
  const controllerSyncFromPrimaryRef = useRef(false);
  const institutionState = useSelector(selectInstitutionRegistration);
  const countries = useSelector(selectCountriesOptions);
  const countriesLoading = useSelector(selectCountriesLoading);
  const zipLookup = useSelector(selectZipLookup);
  const locationLoading = useSelector(selectLocationLoading);

  const isNamedAccount = useSelector(selectIsNamedAccount);
  const selectedAccounts = useSelector(selectSelectedAccounts);
  const accountOptions = useSelector(selectAccountOptions);

  const termsConditions = useSelector(selectTermsConditions);
  const termsLoading = useSelector(selectTermsLoading);
  const termsFetched = useSelector(selectTermsFetched);

  const employeesNumberTypes = useSelector(selectEmployeesNumberTypes);
  const employeesNumberLoading = useSelector(selectEmployeesNumberLoading);

  const directorRoles = useSelector(selectDirectorRoles);
  const directorRolesLoading = useSelector(selectDirectorRolesLoading);

  const institutionAccountTypes = useSelector(selectInstitutionAccountTypes);
  const institutionAccountTypesLoading = useSelector(selectInstitutionAccountTypesLoading);
  const selectedInstitutionAccountTypeId = useSelector(selectSelectedInstitutionAccountTypeId);

  const institutionTypes = useSelector(selectInstitutionTypes);

  const transactionCurrencies = useSelector(selectTransactionCurrencies);
  const transactionCurrenciesLoading = useSelector(selectTransactionCurrenciesLoading);

  const states = useSelector(selectStates);
  const statesLoading = useSelector(selectStatesLoading);
  const statesError = useSelector(selectStatesError);

  const [principalStates, setPrincipalStates] = useState([]);
  const [principalStatesLoading, setPrincipalStatesLoading] = useState(false);

  const [responsiblePersonStates, setResponsiblePersonStates] = useState([]);
  const [responsiblePersonStatesLoading, setResponsiblePersonStatesLoading] = useState(false);

  const [controllerStates, setControllerStates] = useState([]);
  const [controllerStatesLoading, setControllerStatesLoading] = useState(false);

  const [hasNominees, setHasNominees] = useState("0"); // "1" for Yes, "0" for No
  const [nomineeFirstName, setNomineeFirstName] = useState("");
  const [nomineeMiddleName, setNomineeMiddleName] = useState("");
  const [nomineeLastName, setNomineeLastName] = useState("");

  const [pepAssociated, setPepAssociated] = useState("0"); // "1" for Yes, "0" for No
  const [showPepPopup, setShowPepPopup] = useState(false);

  const occupations = useSelector(selectOccupation);
  const occupationLoading = useSelector(selectOccupationLoading);

  const regions = useSelector(selectRegions);
  const regionsLoading = useSelector(selectRegionsLoading);

  const taxIdTypes = useSelector(selectTaxIdTypes);
  const taxIdTypesLoading = useSelector(selectTaxIdTypesLoading);

  const iscoCodes = useSelector(selectIscoCodes);
  const iscoCodesLoading = useSelector(selectIscoCodesLoading);
  const documentUploadTags = useSelector(selectDocumentUploadTags);
  const documentUploadTagsLoading = useSelector(selectDocumentUploadTagsLoading);
  const industryTypeVerticals = useSelector(selectIndustryTypeVerticals);
  const industryTypeVerticalsLoading = useSelector(selectIndustryTypeVerticalsLoading);
  const filteredIndustryTypes = useSelector(selectFilteredIndustryTypes);
  const industryTypesByVerticalLoading = useSelector(selectIndustryTypesByVerticalLoading);

  // ADD THESE STATE VARIABLES:
  const [zipDebounceTimer, setZipDebounceTimer] = useState(null);
  const [isZipLoading, setIsZipLoading] = useState(false);
  const [zipApiError, setZipApiError] = useState(null);
  const countryCodeRef = useRef("");
  const [clientMeta, setClientMeta] = useState({
    ip: "Unknown",
    location: "Unknown",
  });

  const emailVerification = useSelector(selectEmailVerification);
  const isResponsiblePersonEmailVerified = useSelector(selectIsEmailVerified);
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

  // === ADD SelectorDebug RIGHT HERE ===
  const SelectorDebug = () => {
    const isNamedAccount = useSelector(selectIsNamedAccount);
    const selectedAccounts = useSelector(selectSelectedAccounts);
    const accountOptions = useSelector(selectAccountOptions);

    console.log("🔍 SelectorDebug:", {
      isNamedAccount,
      selectedAccountsCount: selectedAccounts?.length || 0,
      accountOptionsCount: accountOptions?.length || 0,
    });

    return null;
  };

  const {
    currentStep,
    formData,
    loading,
    naicsCodes,
    businessTypes,
    industryTypes,
    genders,
    nationalities,
    roles,
    documents,
    idDocumentTypes,
    showEINField,
    showNAICSField,
    showBusinessTypeField,
    showIndustryTypeField,
    showBusinessEmailField,
    showBusinessWebsiteField,
    totalOwnershipPercentage,
    showPassword,
    showConfirmPassword,
    showPopup,
    errorMessage,
    accountType,
    packageCurrencies,
    kycVerify,
    documentUpload,
    ownerAdd,
    referralCode,
    agentCode,
    defaultCurrency,
    showSSNField,
    showBusinessAliasField,
  } = institutionState;

  const getInitialFormData = useCallback(() => {
    const mergedData = { ...formData, ...localFormData };
    const safeData = {
      institution_account_type_id: mergedData.institution_account_type_id || "",
      institution_type_id: mergedData.institution_type_id || "",
      owner_details: [
        {
          id: Date.now(),
          owner_type: "",
          owner_first_name: "",
          owner_middle_name: "",
          owner_last_name: "",
          owner_email: "",
          owner_phone_number: "",
          owner_phone_number_country_code: "",
          owner_country_id: "",
          owner_street_address_1: "",
          owner_apartment_unit: "",
          owner_city: "",
          owner_doc_state: "",
          ownership_percentage: 0,
          owner_dob: "",
          ssn: "",
          doc_type: "",
          doc_id: "",
          doc_country: "",
          doc_state: "",
          owner_doc_file: null,
          owner_doc_tag_id: "",
          owner_doc_description: "",
          owner_doc_type: "",
          owner_doc_id: "",
          owner_tax_id_type: "",
          owner_tax_id: "",
          owner_if: "",
          owner_needs_access_to_system: "",
          owner_role_id: "",
        },
      ],
      terms_and_conditions: [],
      terms_agreement: false,
      user_image: {},

      industry_type_vertical: mergedData.industry_type_vertical || "",
      industry_type: "",

      controller_first_name: "",
      controller_middle_name: "",
      controller_last_name: "",
      controller_email: "",
      controller_password: "",
      controller_confirm_password: "",
      controller_resident_country: "",
      controller_mobilenumber_countrycode: "",
      controller_mobile_number: "",
      controller_nationality: "",
      controller_country: "",
      controller_state: "",
      controller_city: "",
      controller_street_address_1: "",
      controller_street_address_2: "",
      controller_zip_code: "",
      controller_gender: "",
      controller_dob: "",
      controller_designation: "",
      controller_ssn: "",
      is_controller: "",
      controllerHouseNumber: mergedData.controllerHouseNumber || "",
      percentage_of_shares: mergedData.percentage_of_shares || "",
      suburb: mergedData.suburb || "",
      controller_past_nationalities: mergedData.controller_past_nationalities || [],
      aliases: mergedData.aliases || "",
      purpose_of_account: mergedData.purpose_of_account || "",
      employees_number: mergedData.employees_number || "",

      responsible_person_occupation: mergedData.responsible_person_occupation || "",
      isco_code_id: mergedData.isco_code_id || "",

      // New business payment fields
      business_model_overview: mergedData.business_model_overview || "",
      business_size: mergedData.business_size || "",
      high_risk_countries: mergedData.high_risk_countries || 0,
      specify_high_risk_countries: mergedData.specify_high_risk_countries || [],
      conducting_payment_activities: mergedData.conducting_payment_activities || "",
      reason_for_payments: mergedData.reason_for_payments || "",
      product_services_required: mergedData.product_services_required || "",
      beneficiary_types: mergedData.beneficiary_types || "",
      beneficiary_types_other: mergedData.beneficiary_types_other || "",
      beneficiary_industries_top_5: mergedData.beneficiary_industries_top_5 || "",
      expected_frequency_payments_out: mergedData.expected_frequency_payments_out || "",
      expected_avg_payments_out_currency: mergedData.expected_avg_payments_out_currency || "",
      expected_avg_payments_out_amount: mergedData.expected_avg_payments_out_amount || "",
      sender_types: mergedData.sender_types || "",
      sender_types_other: mergedData.sender_types_other || "",
      sender_industries_top_5: mergedData.sender_industries_top_5 || "",
      customer_receiving_funds_countries: mergedData.customer_receiving_funds_countries || [],
      customer_sending_countries: mergedData.customer_sending_countries || [],
      expected_frequency_payments_in: mergedData.expected_frequency_payments_in || "",
      expected_avg_payments_in_currency: mergedData.expected_avg_payments_in_currency || "",
      expected_avg_payments_in_amount: mergedData.expected_avg_payments_in_amount || "",
      annual_equivalent_amount_currency: mergedData.annual_equivalent_amount_currency || "",
      annual_equivalent_amount: mergedData.annual_equivalent_amount || "",
      business_website_social_media: mergedData.business_website_social_media || "",
      trust_purpose: mergedData.trust_purpose || "",
      tax_id_type_id: mergedData.tax_id_type_id || "",
      tax_id_type_other: mergedData.tax_id_type_other || "",
      tax_id: mergedData.tax_id || "",
      document_issue_state: mergedData.document_issue_state || "",

      registered_business_address_apartment_unit_no: mergedData.registered_business_address_apartment_unit_no || "",
      registered_business_address_suburb: mergedData.registered_business_address_suburb || "",

      principal_business_address_region_id: mergedData.principal_business_address_region_id || "",
      principal_business_address_country: mergedData.principal_business_address_country || "",
      principal_business_address_postal_code: mergedData.principal_business_address_postal_code || "",
      principal_business_street: mergedData.principal_business_street || "",
      principal_business_address_city: mergedData.principal_business_address_city || "",
      principal_business_address_state: mergedData.principal_business_address_state || "",
      same_as_registered_address: mergedData.same_as_registered_address !== undefined ? mergedData.same_as_registered_address : "",

      // Add dob_error state
      dob_error: "",

      pep_associated: mergedData.pep_associated || "0",

      ...mergedData,
    };
    return safeData;
  }, [formData, localFormData]);

  useEffect(
    () => {
      if (
        Object.keys(formData).length > 0 &&
        Object.keys(localFormData).length === 0
      ) {
        setLocalFormData(formData);
      }
    },
    [formData, localFormData],
  );

  const enhancedHandleChange = useCallback(
    (fieldName, setFieldValue, actionCreator = null) => {
      return (e) => {
        const value = e?.target?.value ?? e?.value ?? e;
        setFieldValue(fieldName, value);
        setLocalFormData((prev) => ({
          ...prev,
          [fieldName]: value,
        }));
        if (actionCreator) {
          dispatch(actionCreator(value));
        } else {
          dispatch(setFormField({ field: fieldName, value }));
        }
      };
    },
    [dispatch],
  );

  const enhancedSelectChange = useCallback(
    (fieldName, setFieldValue, actionCreator = null) => {
      return (option) => {
        const value = option?.value ?? option;
        setFieldValue(fieldName, value);
        setLocalFormData((prev) => ({
          ...prev,
          [fieldName]: value,
        }));
        if (actionCreator) {
          dispatch(actionCreator(value));
        } else {
          dispatch(setFormField({ field: fieldName, value }));
        }
      };
    },
    [dispatch],
  );

  const enhancedPasswordChange = useCallback(
    (fieldName, setFieldValue, actionCreator = null) => {
      return (e) => {
        const value = e.target.value;
        setFieldValue(fieldName, value);
        setLocalFormData((prev) => ({
          ...prev,
          [fieldName]: value,
        }));
        if (actionCreator) {
          dispatch(actionCreator(value));
        } else {
          dispatch(setFormField({ field: fieldName, value }));
        }
      };
    },
    [dispatch],
  );

  const getSafeCountryOptions = useCallback(() => {
    if (countries && countries.length > 0) {
      return countries.map((country) => {
        const countryName =
          country.name ||
          country.label ||
          country.country_name ||
          country.country_code ||
          "Unknown Country";
        const phoneCode = country.phone_code || country.phoneCode || "";

        return {
          value: country.id || country.country_id || countryName,
          label: countryName,
          phoneCode: phoneCode,
          country_code: country.country_code,
          id: country.id,
          flag: country.flag_url || "🏳️",
          originalData: country,
        };
      });
    }
    return [];
  }, [countries]);

  const countryOptions = useMemo(
    () => getSafeCountryOptions(),
    [getSafeCountryOptions],
  );

  // Restore the saved step before paint, so we don't flash Step 1 first
  useLayoutEffect(() => {
    const backup = loadBackup();
    if (backup?.step) {
      dispatch(setCurrentStep(backup.step));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced save on every change to form data or step
  useEffect(() => {
    if (Object.keys(localFormData).length === 0) return;

    const timer = setTimeout(() => {
      try {
        const { user_image, ...persistable } = localFormData; // files aren't JSON-serializable
        if (Array.isArray(persistable.owner_details)) {
          persistable.owner_details = persistable.owner_details.map(
            ({ owner_doc_file, ...restOwner }) => restOwner
          );
        }
        sessionStorage.setItem(
          BACKUP_KEY,
          JSON.stringify({
            data: persistable,
            timestamp: new Date().toISOString(),
            step: currentStep,
          }),
        );
      } catch (e) {
        // storage full/unavailable — fail silently
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [localFormData, currentStep]);

  useEffect(() => {
    if (termsFetched && termsConditions && termsConditions.length > 0) {
      if (!localFormData.terms_and_conditions) {
        setLocalFormData((prev) => ({
          ...prev,
          terms_and_conditions: [],
        }));
      }
    }
  }, [termsFetched, termsConditions, localFormData]);

  const locationStateData = location.state || {};

  const loadIndustryTypes = useCallback(
    (verticalId = null) => {
      const bankAccountTypes =
        locationStateData?.service_provide_ids?.length > 0
          ? locationStateData.service_provide_ids
          : localFormData?.service_provide_ids?.length > 0
            ? localFormData.service_provide_ids
            : null;

      dispatch(
        fetchIndustryTypesByVerticalAndBankAccounts({
          industry_type_vertical_id:
            verticalId !== "" && verticalId !== null && verticalId !== undefined
              ? String(verticalId)
              : null,
          bank_account_types: bankAccountTypes,
        }),
      );
    },
    [dispatch, locationStateData?.service_provide_ids, localFormData?.service_provide_ids],
  );

  const {
    service_provide_ids = [],
    referral_code = "",
    agent_code = "",
    package_currencies = [],
    kyc_verify = [],
    document_upload = null,
    owner_add = "Y",
    ssn_required = "N",
    ein_required = "N",
    remit_customer = 0,
  } = locationStateData;

  const remittanceOnlyAccepted =
    remit_customer === 1 || remit_customer === true;

  const [mandatoryFieldsMap, setMandatoryFieldsMap] = useState({});
  const [mandatoryFieldsLoading, setMandatoryFieldsLoading] = useState(true);

  const ONBOARDING_TYPE_BY_STEP = {
    1: "institution_customer_business_information",
    2: "institution_customer_responsible_person",
    3: "institution_customer_director",
    4: "institution_customer_owner",
    5: "institution_customer_document_upload",
  };

  const fetchOnboardingMandatoryFields = useCallback(
    async (onboardingType, formikValues) => {
      setMandatoryFieldsLoading(true);
      try {
        const isPartnerPackageModule =
          localStorage.getItem("ismonthlypackage") === "Y" ? "Y" : "N";

        let payload = { onboarding_type: onboardingType };

        if (onboardingType === "institution_customer_document_upload") {
          payload.institution_type_id =
            formikValues.institution_type_id ||
            localFormData.institution_type_id ||
            formData.institution_type_id ||
            "";

          payload.principal_business_address_region_id =
            formikValues.principal_business_address_region_id ||
            localFormData.principal_business_address_region_id ||
            formData.principal_business_address_region_id ||
            "";
        }

        if (isPartnerPackageModule === "Y") {
          const packageselectedcurrencyids = JSON.parse(
            localStorage.getItem("packageselectedcurrencyids") || "[]",
          );
          payload = {
            ...payload,
            isPartnerPackageModule: "Y",
            packageselectedcurrencyids,
          };
        } else {
          const bankAccountOptions = remittanceOnlyAccepted
            ? ["28-named-USD"]
            : locationStateData?.service_provide_ids ||
            localFormData?.service_provide_ids ||
            [];
          payload = {
            ...payload,
            bank_account_options: bankAccountOptions,
          };
        }

        // Get the token from localStorage - try multiple possible keys
        const token = localStorage.getItem("bearertoken");

        const headers = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(
          `${API_URL}/onboarding-mandatory-fields`,
          {
            method: "POST",
            headers: headers,
            body: JSON.stringify(payload),
          },
        );

        // Check if response is ok
        if (!response.ok) {
          console.error(`❌ API Error: ${response.status} - ${response.statusText}`);
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        console.log("📦 API Response:", result);
        const fieldsForType = result?.data
          ? Object.values(result.data).flat()
          : [];

        const map = {};
        fieldsForType.forEach((field) => {
          // Handle Step 5 Document Upload response (match by document ID and Name)
          if (field.institution_upload_document_types_id !== undefined) {
            const docId = String(field.institution_upload_document_types_id);
            map[`doc_id_${docId}`] = { hasDependency: false };
            map[docId] = { hasDependency: false };
            if (field.institution_upload_document_type_name) {
              map[field.institution_upload_document_type_name.toLowerCase().trim()] = { hasDependency: false };
            }
          } else if (field.field_name) {
            //  Handle Steps 1 to 4 standard field responses
            map[field.field_name] = {
              hasDependency: field.has_dependency === 1,
              dependencyFieldName: field.dependency_field_name,
              dependencyFieldValue: field.dependency_field_value,
              minimumLength: field.minimum_length,
              maximumLength: field.maximum_length,
            };
          }
        });

        setMandatoryFieldsMap(map);
      } catch (error) {
        console.error("❌ Failed to fetch onboarding mandatory fields:", error);
        setMandatoryFieldsMap({});
      } finally {
        setMandatoryFieldsLoading(false);
      }
    },
    [locationStateData],
  );

  const isFieldMandatory = useCallback(
    (fieldName, values = {}, currentOwner = null) => {
      const config = mandatoryFieldsMap[fieldName];

      if (!config) return false;
      if (config.hasDependency !== 1 && config.hasDependency !== true) return true;

      let depFieldName = config.dependencyFieldName;

      // Step 3 Controller dependency resolution
      if (
        currentStep === 3 &&
        depFieldName === "nationality" &&
        values.controller_nationality !== undefined
      ) {
        depFieldName = "controller_nationality";
      }

      // Step 4 Owner dependency resolution
      let dependencyValue;
      if (currentStep === 4 && currentOwner) {
        if (depFieldName === "nationality") {
          depFieldName = "owner_nationality_id";
        }
        dependencyValue = currentOwner[depFieldName];
      } else {
        dependencyValue = values ? values[depFieldName] : undefined;
      }

      const expected = config.dependencyFieldValue;

      if (dependencyValue === undefined || dependencyValue === null || dependencyValue === "") {
        return false;
      }

      if (Array.isArray(expected)) {
        return expected.some((v) => String(v) === String(dependencyValue));
      }

      return String(expected) === String(dependencyValue);
    },
    [mandatoryFieldsMap, currentStep],
  );

  useEffect(() => {
    console.log("🔍 locationStateData check:", {
      hasData: !!locationStateData,
      remit_customer: locationStateData?.remit_customer,
      remittanceOnlyAccepted,
      accountOptions: locationStateData?.accountOptions,
      service_provide_ids: locationStateData?.service_provide_ids,
    });
  }, [locationStateData, remittanceOnlyAccepted]);

  const processLocationState = useCallback(
    (data) => {
      if (data && Object.keys(data).length > 0) {
        dispatch(setLocationStateData(data));

        if (data.service_provide_ids) {
          console.log("📦 Service Provider IDs:", data.service_provide_ids);

          setLocalFormData((prev) => ({
            ...prev,
            service_provide_ids: data.service_provide_ids,
          }));
        }

        if (data.package_currencies) {
          dispatch(setPackageCurrencies(data.package_currencies));
        }
        if (data.kyc_verify !== undefined) {
          dispatch(setKycRequirements(data.kyc_verify));
        }
        if (data.document_upload !== undefined) {
          dispatch(setDocumentRequirements(data.document_upload));
        }
        if (data.owner_add !== undefined) {
          dispatch(setOwnerAdd(data.owner_add));
        }
        if (data.referral_code) {
          dispatch(
            setReferralData({
              referralCode: data.referral_code,
              agentCode: data.agent_code,
            }),
          );
        }
        if (data.ssn_required !== undefined) {
          dispatch(setSsnRequired(data.ssn_required));
        }
        if (data.ein_required !== undefined) {
          dispatch(setEinRequired(data.ein_required));
        }

        const isWhiteLabelled =
          localStorage.getItem("iswhitelabelledpartner") === "Y";
        const partnerId = localStorage.getItem("whitelabelledpartnerid");
        const packageModule = localStorage.getItem("isPartnerPackageModule");

        console.log("PartnerPackageModule:", packageModule);

        dispatch(
          setWhiteLabelInfo({
            isWhiteLabelledPartner: isWhiteLabelled,
            whiteLabelledPartnerId: partnerId,
            partnerPackageModule: packageModule,
          }),
        );
      }
    },
    [dispatch],
  );

  // Email verification handlers for Responsible Person
  const handleSendVerificationCode = async (email, setFieldValue) => {
    if (!email) {
      toast.error("Please enter your email address first");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    try {
      const result = await dispatch(sendEmailVerificationPasscode(email));
      if (sendEmailVerificationPasscode.fulfilled.match(result)) {
        toast.success(result.payload?.message || "Verification code sent to your email!");

        // Get resend_minutes from response
        const resendMinutes = result.payload?.data?.resend_minutes ?? 1;
        setResendCountdown(resendMinutes * 60);
      } else {
        toast.error(result.payload || "Failed to send verification code");
      }
    } catch (error) {
      toast.error("Failed to send verification code");
    }
  };

  const handleVerifyEmailCode = async (email, setFieldValue) => {
    const code = emailVerification.verificationCode;

    if (!code || code.length !== 6) {
      toast.error("Please enter a valid 6-digit verification code");
      return;
    }

    try {
      const result = await dispatch(validateEmailVerificationPasscode({
        email: email,
        passcode: code
      }));

      if (validateEmailVerificationPasscode.fulfilled.match(result)) {
        toast.success("Email verified successfully!");
        dispatch(setEmailVerificationField({ field: "verificationCode", value: "" }));
        setFieldValue("email_verified", true);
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

  const handleResendCode = async (email) => {
    if (resendCountdown > 0 || isResending) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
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

      const response = await fetch(`${API_URL}/resend-passcode-registration`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok && (data?.status === "success" || data?.success === true)) {
        toast.success(data?.message || "Passcode resent successfully!");
        const resendMinutes = data?.data?.resend_minutes ?? 1;
        setResendCountdown(resendMinutes * 60);
      } else {
        toast.error(data?.message || "Failed to resend passcode");
      }
    } catch (error) {
      console.error("Resend passcode error:", error);
      toast.error("An error occurred while resending the code.");
    } finally {
      setIsResending(false);
    }
  };

  const handleSendPhoneVerificationCode = async (countryCode, mobileNumber, setFieldValue) => {
    if (!mobileNumber) {
      toast.error("Please enter your phone number first");
      return;
    }

    const phoneRegex = /^[0-9]{7,15}$/;
    if (!phoneRegex.test(mobileNumber.replace(/\s/g, ''))) {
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
        mobileNumber: mobileNumber.replace(/\s/g, ''),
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

  const handleVerifyPhoneCode = async (mobileNumber, countryCode, setFieldValue) => {
    const code = phoneVerification.verificationCode;

    if (!code || code.length !== 6) {
      toast.error("Please enter a valid 6-digit verification code");
      return;
    }

    try {
      const result = await dispatch(verifyPhoneVerificationCode({
        countryCode: countryCode,
        mobileNumber: mobileNumber.replace(/\s/g, ''),
        otpCode: code
      }));

      if (verifyPhoneVerificationCode.fulfilled.match(result)) {
        toast.success("Phone number verified successfully!");
        dispatch(setPhoneVerificationField({ field: "verificationCode", value: "" }));
        setFieldValue("phone_verified", true);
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

  const handleResendPhoneCode = (countryCode, mobileNumber) => {
    handleSendPhoneVerificationCode(countryCode, mobileNumber);
  };

  useEffect(() => {
    if (locationStateData && Object.keys(locationStateData).length > 0) {
      processLocationState(locationStateData);

      // Check SSN requirement from the actual API response
      if (
        locationStateData.service_provide_ids &&
        locationStateData.accountOptions &&
        Array.isArray(locationStateData.service_provide_ids) &&
        Array.isArray(locationStateData.accountOptions)
      ) {
        // Find if any selected account requires SSN
        let selectedAccountNeedsSSN = false;

        try {
          selectedAccountNeedsSSN = locationStateData.service_provide_ids.some((idWithType) => {
            // Skip invalid entries
            if (!idWithType || typeof idWithType !== 'string') return false;

            const parts = idWithType.split("-");
            if (parts.length < 2) return false;

            const [serviceId, type] = parts;
            if (!serviceId || !type) return false;

            // Find matching account with safe property access
            const account = locationStateData.accountOptions.find((a) => {
              // SAFE CHECK: Ensure a and a.service_provide_id exist
              if (!a || a.service_provide_id === undefined || a.service_provide_id === null) {
                return false;
              }
              return a.service_provide_id.toString() === serviceId && a.accountType === type;
            });

            return account && account.ssn_required === "Y";
          });
        } catch (error) {
          console.error("Error checking SSN requirement:", error);
          selectedAccountNeedsSSN = false;
        }

        console.log("🔍 SSN Requirement Check:", {
          selectedAccountNeedsSSN,
          accountOptions: locationStateData.accountOptions,
          selectedIds: locationStateData.service_provide_ids,
          selectedAccounts: locationStateData.service_provide_ids.map((id) => {
            try {
              const [serviceId, type] = id.split("-");
              const account = locationStateData.accountOptions.find((a) => {
                if (!a || a.service_provide_id === undefined) return false;
                return a.service_provide_id.toString() === serviceId && a.accountType === type;
              });
              return {
                id,
                currency: account?.currency,
                type: account?.accountType,
                ssn_required: account?.ssn_required,
              };
            } catch (err) {
              return { id, error: "Invalid format" };
            }
          }),
        });

        // Store this in Redux
        dispatch(
          setFormField({
            field: "ssnRequiredForSelectedAccount",
            value: selectedAccountNeedsSSN,
          }),
        );
      }
    }
  }, [locationStateData, processLocationState, dispatch]);

  useEffect(() => {
    if (
      locationStateData?.service_provide_ids &&
      locationStateData?.accountOptions &&
      Array.isArray(locationStateData.service_provide_ids) &&
      Array.isArray(locationStateData.accountOptions)
    ) {
      const serviceProviderIds = locationStateData.service_provide_ids;
      const accountOptions = locationStateData.accountOptions;

      let hasNamed = false;
      let hasUSD = false;
      let hasUSDNamed = false;

      try {
        hasNamed =
          serviceProviderIds.some((idWithType) => {
            if (!idWithType || typeof idWithType !== 'string') return false;
            const parts = idWithType.split("-");
            return parts.length > 1 && parts[1] === "named";
          }) || false;

        hasUSD =
          serviceProviderIds.some((idWithType) => {
            if (!idWithType || typeof idWithType !== 'string') return false;
            const parts = idWithType.split("-");
            if (parts.length === 0) return false;
            const id = parseInt(parts[0]);
            const account = accountOptions.find((opt) => {
              if (!opt || opt.service_provide_id === undefined || opt.service_provide_id === null) {
                return false;
              }
              return opt.service_provide_id === id;
            });
            return account && account.currency === "USD";
          }) || false;

        hasUSDNamed =
          serviceProviderIds.some((idWithType) => {
            if (!idWithType || typeof idWithType !== 'string') return false;
            const parts = idWithType.split("-");
            if (parts.length > 1 && parts[1] === "named") {
              const id = parseInt(parts[0]);
              const account = accountOptions.find((opt) => {
                if (!opt || opt.service_provide_id === undefined || opt.service_provide_id === null) {
                  return false;
                }
                return opt.service_provide_id === id;
              });
              return account && account.currency === "USD";
            }
            return false;
          }) || false;
      } catch (error) {
        console.error("❌ Error determining institution account types:", error);
      }

      console.log("🏢 Institution Account Analysis:", {
        hasNamed,
        hasUSD,
        hasUSDNamed,
        serviceProviderIds,
        accountOptions,
        remittanceOnlyAccepted,
      });

      // CRITICAL FIX: Set the showField flags based on conditions
      const shouldShowFields = hasUSDNamed || remittanceOnlyAccepted;

      console.log("🎯 Setting field visibility:", {
        shouldShowFields,
        hasUSDNamed,
        remittanceOnlyAccepted,
        isNamedAccount: hasUSDNamed,
      });

      // Store in Redux
      dispatch(setFormField({ field: "hasNamedAccounts", value: hasNamed }));
      dispatch(setFormField({ field: "isUSDSelected", value: hasUSD }));
      dispatch(setFormField({ field: "isNamedAccount", value: hasUSDNamed }));

      // SET THE FIELD VISIBILITY FLAGS
      dispatch(
        setFormField({
          field: "showBusinessAliasField",
          value: shouldShowFields,
        }),
      );
      dispatch(
        setFormField({
          field: "showBusinessTypeField",
          value: shouldShowFields,
        }),
      );
      dispatch(
        setFormField({
          field: "showEINField",
          value: shouldShowFields,
        }),
      );
      dispatch(
        setFormField({
          field: "showNAICSField",
          value: shouldShowFields,
        }),
      );

      dispatch(
        setFormField({
          field: "service_provide_ids",
          value: serviceProviderIds,
        }),
      );
    }
  }, [locationStateData, dispatch, remittanceOnlyAccepted]);

  useEffect(() => {
    if (!initialLoadRef.current) {
      initialLoadRef.current = true;

      const primaryFetches = [
        dispatch(fetchCountries()),
        dispatch(fetchGenders()),
        dispatch(fetchNationalities()),
        loadIndustryTypes(localFormData.industry_type_vertical || null),
        dispatch(fetchIndustryTypeVerticals()),
        dispatch(fetchTermsAndConditions()),
        dispatch(fetchInstitutionData()),
        dispatch(fetchEmployeesNumberTypes()),
        dispatch(fetchDirectorRoles()),
        dispatch(fetchInstitutionAccountTypes()),
        dispatch(fetchInstitutionTypes()),
        dispatch(fetchTransactionCurrencies()),
        dispatch(fetchOccupation()),
        dispatch(fetchRegions()),
        dispatch(fetchTaxIdTypes()),
        dispatch(fetchIscoCodes()),
        dispatch(fetchDocumentUploadTags()),
      ];

      const secondaryFetches = new Promise((resolve) => {
        setTimeout(() => {
          Promise.allSettled([
            dispatch(fetchNAICSCodes()),
            dispatch(fetchBusinessTypes()),
            dispatch(fetchOwnerRoles()),
            dispatch(fetchDocumentTypes()),
            dispatch(fetchIdDocumentTypes()),
          ]).finally(resolve);
        }, 1000);
      });

      Promise.allSettled([...primaryFetches, secondaryFetches]).finally(() => {
        setInitialDataLoading(false);
      });
    }
  }, [dispatch]);

  useEffect(() => {
    fetch("https://ipapi.co/json/")
      .then((res) => res.json())
      .then((data) => {
        setClientMeta({
          ip: data.ip || "Unknown",
          location:
            [data.city, data.region, data.country_name]
              .filter(Boolean)
              .join(", ") || "Unknown",
        });
      })
      .catch(() => {
        setClientMeta({ ip: "Unknown", location: "Unknown" });
      });
  }, []);

  useEffect(() => {
    return () => {
      if (zipDebounceTimer) {
        clearTimeout(zipDebounceTimer);
      }
    };
  }, [zipDebounceTimer]);

  useEffect(() => {
    const onboardingType = ONBOARDING_TYPE_BY_STEP[currentStep];
    if (onboardingType) {
      fetchOnboardingMandatoryFields(onboardingType, formValues);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, fetchOnboardingMandatoryFields]);

  const validateEIN = useCallback(
    (ein) => {
      if (
        (isNamedAccount || remittanceOnlyAccepted) && // Check both
        (!ein || ein.trim() === "")
      ) {
        return isNamedAccount
          ? "EIN is required for USD Named Accounts"
          : "EIN is required for Remittance Services Only";
      }
      if (ein && ein.trim() !== "") {
        const cleanEIN = ein.replace(/-/g, "");
        if (cleanEIN.length !== 9 || !/^\d+$/.test(cleanEIN)) {
          return "EIN must be 9 digits";
        }
      }
      return "";
    },
    [isNamedAccount, remittanceOnlyAccepted],
  );

  const validateSSN = useCallback(
    (ssn, currentCountry = "") => {
      const hasUSDNamedAccount = isNamedAccount;
      const isRemittanceOnly = remittanceOnlyAccepted;
      const isUSCountry =
        currentCountry === "United States" || currentCountry === 186;

      // Validate SSN if EITHER condition is met AND country is NOT US:
      const shouldValidate =
        (hasUSDNamedAccount || isRemittanceOnly) && !isUSCountry;

      if (shouldValidate) {
        if (!ssn || ssn.trim() === "") {
          return hasUSDNamedAccount
            ? "SSN is required for USD Named Accounts"
            : "SSN is required for Remittance Services Only accounts";
        }
        const cleanSSN = ssn.replace(/-/g, "");
        if (cleanSSN.length !== 9 || !/^\d+$/.test(cleanSSN)) {
          return "SSN must be 9 digits";
        }
      }
      return "";
    },
    [isNamedAccount, remittanceOnlyAccepted],
  );

  const validateBusinessAliasField = useCallback(
    (businessAlias) => {
      if (
        (isNamedAccount || remittanceOnlyAccepted) && // Check both
        (!businessAlias || businessAlias.trim() === "")
      ) {
        return isNamedAccount
          ? "Business alias is required for USD Named Accounts"
          : "Business alias is required for Remittance Services Only";
      }
      return "";
    },
    [isNamedAccount, remittanceOnlyAccepted],
  );

  const formatTaxId = useCallback((value, type) => {
    if (!value) return value;
    const cleanValue = value.replace(/\D/g, "");
    if (type === "ein") {
      if (cleanValue.length <= 2) return cleanValue;
      return `${cleanValue.slice(0, 2)}-${cleanValue.slice(2, 9)}`;
    } else if (type === "ssn") {
      if (cleanValue.length <= 3) return cleanValue;
      if (cleanValue.length <= 5)
        return `${cleanValue.slice(0, 3)}-${cleanValue.slice(3)}`;
      return `${cleanValue.slice(0, 3)}-${cleanValue.slice(
        3,
        5,
      )}-${cleanValue.slice(5, 9)}`;
    }
    return value;
  }, []);

  const isStepComplete = (step, values, errors, touched) => {
    const validationValues = { ...getInitialFormData(), ...values };

    switch (step) {
      case 1: {
        const hasValidationErrors = Object.keys(errors).some((key) => {
          const error = errors[key];
          return error && typeof error === "string" && error.length > 0;
        });

        return !hasValidationErrors;
      }

      case 2: {
        const hasValidationErrors = Object.keys(errors).some((key) => {
          const error = errors[key];
          return error && typeof error === "string" && error.length > 0;
        });

        return !hasValidationErrors;
      }

      case 3: {
        const hasValidationErrors = Object.keys(errors).some((key) => {
          const error = errors[key];
          return error && typeof error === "string" && error.length > 0;
        });

        return !hasValidationErrors;
      }

      case 4: {
        if (
          !validationValues.owner_details ||
          validationValues.owner_details.length === 0
        )
          return false;

        const totalOwnership = validationValues.owner_details.reduce(
          (total, owner) =>
            total + (parseFloat(owner.ownership_percentage) || 0),
          0,
        );

        return Math.abs(totalOwnership - 100) < 0.01;
      }

      case 5: {
        const termsAccepted = validationValues.terms_agreement === true;
        let documentsValid = true;
        if (documentUpload) {
          const requiredDocs = documents.filter((doc) => doc.required);
          documentsValid = requiredDocs.every(
            (doc) =>
              validationValues.user_image &&
              validationValues.user_image[doc.id],
          );
        }
        return termsAccepted && documentsValid;
      }
      default:
        return true;
    }
  };

  const getStepFields = useCallback(
    (step, values) => {
      switch (step) {
        case 1: {
          const step1Fields = [
            "institution_account_type_id",
            "institution_type_id",
            "principal_business_address_region_id",
            "institution_name",
            "registration_number",
            "registered_address_street_country",
            "registered_address_street_state",
            "registered_address_street_city",
            "registered_address_street_1",
            "registered_address_street_2",
            "registered_address_street_zip",
            "date_incorporation",
            "industry_type_vertical",
            "industry_type",
            "pep_associated",
            "annual_equivalent_amount_currency",
            "annual_equivalent_amount",
            "purpose_of_account",
            "no_of_trading_names",
            "trading_names_list",
            "business_website_social_media",
            "trust_purpose",
            "tax_id_type_id",
            "tax_id_type_other",
            "tax_id",
            "business_model_overview",
            "business_size",
            "high_risk_countries",
            "specify_high_risk_countries",
            "conducting_payment_activities",
            "employees_number",
            "reason_for_payments",
            "product_services_required",
            "beneficiary_types",
            "beneficiary_types_other",
            "beneficiary_industries_top_5",
            "expected_frequency_payments_out",
            "expected_avg_payments_out_currency",
            "expected_avg_payments_out_amount",
            "sender_types",
            "sender_types_other",
            "sender_industries_top_5",
            "customer_sending_countries",
            "customer_receiving_funds_countries",
            "expected_frequency_payments_in",
            "expected_avg_payments_in_currency",
            "expected_avg_payments_in_amount",
            "registered_business_address_apartment_unit_no",
            "registered_business_address_suburb",
            "same_as_registered_address",
            "principal_business_address_country",
            "principal_business_address_postal_code",
            "principal_business_street",
            "principal_business_address_city",
            "principal_business_address_state",
            "principal_business_address_apartment_unit_no",
            "principal_business_address_suburb",
          ];

          // Conditional fields — only included when the account type requires them
          if (isNamedAccount || remittanceOnlyAccepted) {
            step1Fields.push(
              "business_alias",
              "business_type",
              "ein",
              "naice_code",
            );
          }

          if (showBusinessEmailField) step1Fields.push("business_email");
          if (showBusinessWebsiteField) step1Fields.push("business_website");

          return step1Fields;
        }
        case 2:
          const step2Fields = [
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "password",
            "confirm_password",
            "resident_country",
            "mobilenumber_countrycode",
            "mobile_number",
            "nationality",
            "country",
            "state",
            "city",
            "street_address_1",
            "zip_code",
            "gender",
            "dob",
            "designation",
            "responsible_person_occupation",
            "isco_code_id",
            "doc_type",
            "doc_id",
            "doc_country",
            "document_issue_state",
            "id_issue_state",
            "id_issued_date",
            "terms_and_conditions",
          ];

          // Add SSN field if (USD named account OR remittance only) AND country is NOT US
          const hasUSDNamedAccount = isNamedAccount;
          const isRemittanceOnly = remittanceOnlyAccepted;
          const isUSCountry =
            values.country === "United States" || values.country === 186;

          // Show SSN only when NOT US country
          if ((hasUSDNamedAccount || isRemittanceOnly) && !isUSCountry) {
            step2Fields.push("ssn");
          }
          return step2Fields;

        case 3: {
          const step3Fields = ["is_controller"];

          step3Fields.push(
            "controller_first_name",
            "controller_middle_name",
            "controller_last_name",
            "controller_email",
            "controller_resident_country",
            "controller_mobilenumber_countrycode",
            "controller_mobile_number",
            "controller_nationality",
            "controller_country",
            "controller_state",
            "controller_city",
            "controller_street_address_1",
            "controller_zip_code",
            "controller_gender",
            "controller_dob",
            "controller_designation",
            "controller_doc_type",
            "controller_doc_id",
            "controller_doc_country",
            "director_role_id",
            "percentage_of_shares",
            "controllerHouseNumber",
            "has_nominees",
            "nominee_first_name",
            "nominee_middle_name",
            "nominee_last_name",
          );

          const isUSDNamedForController = isNamedAccount;
          const isControllerUSCountry =
            values.controller_country === "United States" ||
            values.controller_country === 186;

          if (
            (isUSDNamedForController && isControllerUSCountry) ||
            (remittanceOnlyAccepted && isControllerUSCountry)
          ) {
            step3Fields.push("controller_ssn");
          }

          return step3Fields;
        }

        case 4:
          const ownerFields = [];
          if (values.owner_details && values.owner_details.length > 0) {
            values.owner_details.forEach((owner, index) => {
              const isInstitutionOwner = owner.owner_type === "institution";

              // Common fields
              ownerFields.push(
                `owner_details[${index}].owner_type`,
                `owner_details[${index}].owner_role_id`,
                `owner_details[${index}].owner_email`,
                `owner_details[${index}].owner_phone_number`,
                `owner_details[${index}].owner_phone_number_country_code`,
                `owner_details[${index}].owner_resident_country_id`,
                `owner_details[${index}].owner_country_id`,
                `owner_details[${index}].owner_state`,
                `owner_details[${index}].owner_city`,
                `owner_details[${index}].owner_street_address_1`,
                `owner_details[${index}].owner_apartment_unit`,
                `owner_details[${index}].owner_zip_code`,
                `owner_details[${index}].ownership_percentage`,
                `owner_details[${index}].owner_if`,
                `owner_details[${index}].doc_country`,
                `owner_details[${index}].owner_doc_state`,
                `owner_details[${index}].owner_doc_file`,
                `owner_details[${index}].owner_doc_tag_id`,
                `owner_details[${index}].owner_doc_description`,
                `owner_details[${index}].owner_doc_type`,
                `owner_details[${index}].owner_doc_id`,
                `owner_details[${index}].owner_tax_id_type`,
                `owner_details[${index}].owner_tax_id`,
              );

              if (isInstitutionOwner) {
                ownerFields.push(`owner_details[${index}].owner_name`);
              } else {
                ownerFields.push(
                  `owner_details[${index}].owner_first_name`,
                  `owner_details[${index}].owner_middle_name`,
                  `owner_details[${index}].owner_last_name`,
                  `owner_details[${index}].owner_nationality_id`,
                  `owner_details[${index}].owner_gender_id`,
                  `owner_details[${index}].owner_dob`,
                );
              }

              if (
                (isNamedAccount || remittanceOnlyAccepted) &&
                ssn_required === "Y" &&
                !isInstitutionOwner
              ) {
                ownerFields.push(
                  `owner_details[${index}].ssn`,
                  `owner_details[${index}].doc_type`,
                );
              }
            });
          }
          return ownerFields;

        case 5:
          const step5Fields = ["terms_agreement"];
          if (documentUpload) {
            const requiredDocs = documents.filter((doc) => doc.required);
            requiredDocs.forEach((doc) =>
              step5Fields.push(`user_image.${doc.id}`),
            );
          }
          return step5Fields;
        default:
          return [];
      }
    },
    [
      showBusinessEmailField,
      showBusinessWebsiteField,
      showSSNField,
      documentUpload,
      isNamedAccount,
      documents,
      remittanceOnlyAccepted,
      ssn_required,
    ],
  );

  const getFirstErrorMessage = useCallback(
    (errors, values = {}, currentStep = 1) => {
      if (currentStep === 2) {
        // Check for age validation error
        if (values.dob && !validateAge(values.dob)) {
          return "You must be at least 18 years old to register";
        }

        const allTermsAccepted =
          termsConditions && termsConditions.length > 0
            ? values.terms_and_conditions?.length === termsConditions.length
            : true;
        if (!allTermsAccepted)
          return "Please accept all Terms and Conditions to continue.";
      }
      if (currentStep === 5 && values.terms_agreement !== true)
        return "Please accept the Final Agreement to complete registration.";
      if (currentStep === 4 && errors.owner_details) {
        const ownershipError = Object.values(errors.owner_details).find(
          (error) =>
            error && typeof error === "string" && error.includes("ownership"),
        );
        if (ownershipError) return ownershipError;
      }
      if (currentStep === 5 && errors.user_image) {
        const docError = Object.values(errors.user_image).find(
          (error) => error && typeof error === "string",
        );
        if (docError) return `Document required: ${docError}`;
      }

      for (const [key, value] of Object.entries(errors)) {
        if (value) {
          if (typeof value === "string") {
            if (key === "_form") continue;
            return value;
          } else if (Array.isArray(value)) {
            const firstArrayError = value.find(
              (item) => item && typeof item === "string",
            );
            if (firstArrayError) return firstArrayError;
          } else if (typeof value === "object") {
            const nestedError = getFirstErrorMessage(value);
            if (nestedError) return nestedError;
          }
        }
      }

      const stepSpecificMessages = {
        1: "Please complete all business information fields.",
        2: "Please complete all contact information and accept the terms.",
        3: "Please complete controller information.",
        4: "Please complete owner details and ensure ownership totals 100%.",
        5: "Please upload required documents and accept the final agreement.",
      };

      return (
        stepSpecificMessages[currentStep] || "Please check all required fields."
      );
    },
    [],
  );

  const proceedToNextStep = useCallback(() => {
    let nextStep = currentStep + 1;
    if (currentStep === 4 && ownerAdd !== "Y") {
      nextStep = currentStep + 1;
    }
    dispatch(setCurrentStep(nextStep));
    dispatch(setErrorMessage(""));
    dispatch(setShowPopup(false));
    setPendingNextStep(false);
  }, [currentStep, dispatch, ownerAdd]);

  const buildStepPayload = useCallback((fields, values) => {
    const payload = {};
    fields.forEach((field) => {
      if (field.includes("[") && field.includes("]")) {
        const baseField = field.split("[")[0];
        const index = field.match(/\[(\d+)\]/)?.[1];
        const subField = field.split(".")[1];
        if (index !== undefined && subField) {
          if (!payload[baseField]) payload[baseField] = [];
          if (!payload[baseField][index]) payload[baseField][index] = {};
          payload[baseField][index][subField] =
            values[baseField]?.[index]?.[subField] ?? "";
        }
      } else {
        const value = values[field];
        payload[field] = value === undefined || value === null ? "" : value;
      }
    });

    if ("pep_associated" in payload) {
      payload.is_pep_associated = payload.pep_associated;
      delete payload.pep_associated;
    }

    if ("responsible_person_occupation" in payload) {
      payload.responsiblePersonOccupation = payload.responsible_person_occupation;
      delete payload.responsible_person_occupation;
    }

    if ("terms_and_conditions" in payload) {
      payload.terms = payload.terms_and_conditions;
      delete payload.terms_and_conditions;
    }

    if ("doc_type" in payload) {
      payload.document_id = payload.doc_type;
      delete payload.doc_type;
    }

    if ("industry_type_vertical" in payload) {
      if (payload.industry_type_vertical !== "" && payload.industry_type_vertical !== null) {
        payload.industry_type_vertical_id = Number(payload.industry_type_vertical);
      }
      delete payload.industry_type_vertical;
    }

    const controllerFieldMap = {
      controller_first_name: "controllerFirstName",
      controller_middle_name: "controllerMiddleName",
      controller_last_name: "controllerLastName",
      controller_email: "controllerEmail",
      controller_dob: "dob",
      controller_resident_country: "resident_country",
      controller_mobilenumber_countrycode: "phone_code",
      controller_mobile_number: "phone_number",
      controller_nationality: "controllerNationality",
      controller_country: "country",
      controller_state: "state",
      controller_city: "city",
      controller_street_address_1: "street_address_1",
      controller_zip_code: "controllerZipCode",
      controller_gender: "gender",
      controller_designation: "designation",
      controller_doc_country: "id_issue_country_id",
      controller_ssn: "ssn",
    };

    const controllerKeys = Object.keys(payload).filter((k) =>
      k.startsWith("controller_"),
    );
    if (controllerKeys.length > 0) {
      const controllerObj = {};
      controllerKeys.forEach((k) => {
        const mappedKey = controllerFieldMap[k] || k;
        controllerObj[mappedKey] = payload[k];
        delete payload[k];
      });

      if ("director_role_id" in payload) {
        controllerObj.director_role_id = payload.director_role_id;
        delete payload.director_role_id;
      }
      if ("percentage_of_shares" in payload) {
        controllerObj.controller_percentage_of_shares = payload.percentage_of_shares;
        delete payload.percentage_of_shares;
      }
      if ("controllerHouseNumber" in payload) {
        controllerObj.controllerApartmentUnitNumber = payload.controllerHouseNumber;
        delete payload.controllerHouseNumber;
      }

      payload.officeControllers = [controllerObj];
    }

    // Step 3: nominees flag (numeric) + customer_controller_nominees array
    if ("has_nominees" in payload) {
      payload.nominees = payload.has_nominees === "1" ? 1 : 0;
      delete payload.has_nominees;
    }

    const nomineeNameFields = [
      "nominee_first_name",
      "nominee_middle_name",
      "nominee_last_name",
    ];
    if (nomineeNameFields.some((f) => f in payload)) {
      const firstName = payload.nominee_first_name || null;
      const middleName = payload.nominee_middle_name || null;
      const lastName = payload.nominee_last_name || null;

      nomineeNameFields.forEach((f) => delete payload[f]);

      payload.customer_controller_nominees =
        payload.nominees === 1
          ? [
            {
              nomineeFirstName: firstName,
              nomineeMiddleName: middleName,
              nomineeLastName: lastName,
            },
          ]
          : [];
    }

    if (payload.owner_details && Array.isArray(payload.owner_details)) {
      payload.owner_details = payload.owner_details.map((owner) => ({
        ...owner,
        owner_country_id: owner.owner_country_id || owner.owner_resident_country_id || "",
        owner_resident_country_id: owner.owner_resident_country_id || owner.owner_country_id || "",
        owner_street_address_1: owner.owner_street_address_1 || "",
        owner_city: owner.owner_city || "",
        owner_apartment_unit: owner.owner_apartment_unit || owner.apartment_unit || "",
        owner_doc_state: owner.owner_doc_state || "",
      }));
    }

    return payload;
  }, []);

  const handleNextStep = useCallback(
    async (values, { setErrors, setTouched, validateForm }) => {
      try {
        // Check age validation for step 2
        if (currentStep === 2 && values.dob && !validateAge(values.dob)) {
          dispatch(setErrorMessage("You must be at least 18 years old to register"));
          dispatch(setShowPopup(true));
          return;
        }

        if (currentStep === 2 && !isResponsiblePersonEmailVerified && !values.email_verified) {
          dispatch(setErrorMessage("Please verify your email address before proceeding"));
          dispatch(setShowPopup(true));
          return;
        }

        // if (currentStep === 2 && !isPhoneVerified && !values.phone_verified) {
        //   dispatch(setErrorMessage("Please verify your phone number before proceeding"));
        //   dispatch(setShowPopup(true));
        //   return;
        // }

        // SSN confirmation check
        // if (
        //   currentStep === 2 &&
        //   (isNamedAccount || remittanceOnlyAccepted) &&
        //   !(values.country === "United States" || values.country === 186)
        // ) {
        //   setPendingNextStep(true);
        //   setShowSSNConfirmation(true);
        //   return;
        // }

        if (currentStep === 2) {
          validateStepDataFlow(2, 4, values);
        }

        setFormValues(values);
        setLocalFormData((prev) => ({ ...prev, ...values }));

        const stepFields = getStepFields(currentStep, values);
        const touchedFields = {};
        stepFields.forEach((field) => {
          if (field.includes("[") && field.includes("]")) {
            const baseField = field.split("[")[0];
            const index = field.match(/\[(\d+)\]/)?.[1];
            const subField = field.split(".")[1];
            if (index !== undefined) {
              if (!touchedFields[baseField]) touchedFields[baseField] = [];
              if (!touchedFields[baseField][index])
                touchedFields[baseField][index] = {};
              touchedFields[baseField][index][subField] = true;
            }
          } else {
            touchedFields[field] = true;
          }
        });
        setTouched(touchedFields);

        let formErrors = {};
        try {
          formErrors = await validateForm();
        } catch (validationError) {
          formErrors = {
            _form:
              "Validation error occurred. Please check all required fields are filled correctly.",
          };
        }

        if (formErrors && typeof formErrors === "object" && !formErrors.then) {
          const stepComplete = isStepComplete(
            currentStep,
            values,
            formErrors,
            touchedFields,
          );

          if (!stepComplete || Object.keys(formErrors).length > 0) {
            const firstError = getFirstErrorMessage(
              formErrors,
              values,
              currentStep,
            );

            dispatch(setErrorMessage(firstError));
            dispatch(setShowPopup(true));
            return;
          }
          const stepPayload = buildStepPayload(stepFields, values);
          const validationPayload = {
            step: currentStep,
            ...stepPayload,
            bank_account_options: locationStateData.service_provide_ids || [],
          };

          try {
            await dispatch(validateInstitutionStep(validationPayload)).unwrap();
          } catch (apiError) {
            // validateInstitutionStep.rejected already sets showPopup/errorMessage
            // in the slice, so we just stop here without advancing the step.
            return;
          }

          proceedToNextStep();
        } else {
          dispatch(
            setErrorMessage(
              "Validation system error. Please refresh and try again.",
            ),
          );
          dispatch(setShowPopup(true));
        }
      } catch (error) {
        dispatch(
          setErrorMessage("An unexpected error occurred. Please try again."),
        );
        dispatch(setShowPopup(true));
      }
    },
    [
      currentStep,
      dispatch,
      getStepFields,
      isStepComplete,
      getFirstErrorMessage,
      isNamedAccount,
      remittanceOnlyAccepted,
      proceedToNextStep,
      buildStepPayload,        // ADD
      locationStateData,
    ],
  );

  const handleSSNConfirm = useCallback(() => {
    setShowSSNConfirmation(false);
    if (pendingNextStep) {
      console.log(
        `SSN confirmed for ${isNamedAccount
          ? "USD Named Account"
          : "Remittance Services Only account"
        }`,
      );
      proceedToNextStep();
    }
  }, [
    pendingNextStep,
    proceedToNextStep,
    isNamedAccount,
    remittanceOnlyAccepted,
  ]);

  const handleSSNCancel = useCallback(() => {
    setShowSSNConfirmation(false);
    setPendingNextStep(false);
  }, []);

  const handlePurposeOfAccountChange = (e, setFieldValue) => {
    const value = e.target.value;
    setPurposeOfAccount(value);
    setFieldValue("purpose_of_account", value);
    dispatch(setFormField({ field: "purpose_of_account", value }));
  };

  const handleSubmit = useCallback(
    async (values, { setSubmitting, setErrors }) => {
      try {
        setIsSubmitting(true);
        setShowFullScreenLoader(true);

        const packageselectedcurrencyids = JSON.parse(localStorage.getItem("packageselectedcurrencyids") || "[]");
        const isPartnerPackageModule = localStorage.getItem("ismonthlypackage") || "N";

        const finalFormData = { ...getInitialFormData(), ...values };

        const serviceProviderIds = locationStateData.service_provide_ids || [];

        const userImagesArray = [];

        if (
          finalFormData.user_image &&
          typeof finalFormData.user_image === "object"
        ) {
          for (const [documentId, file] of Object.entries(
            finalFormData.user_image,
          )) {
            if (file && file instanceof File) {
              try {
                const base64Data = await new Promise((resolve, reject) => {
                  const reader = new FileReader();
                  reader.readAsDataURL(file);
                  reader.onload = () => resolve(reader.result);
                  reader.onerror = (error) => reject(error);
                });

                userImagesArray.push({
                  document_id: documentId,
                  file_name: file.name,
                  file_data: base64Data,
                  file_type: file.type,
                  file_size: file.size,
                  tag_id: finalFormData.document_tags?.[documentId] || "",
                  description: finalFormData.document_descriptions?.[documentId] || "",
                });
              } catch (error) {
                continue;
              }
            } else if (file && file.base64) {
              userImagesArray.push({
                document_id: documentId,
                file_name: file.name,
                file_data: file.base64,
                file_type: file.type,
                file_size: file.size,
                tag_id: finalFormData.document_tags?.[documentId] || "",
                description: finalFormData.document_descriptions?.[documentId] || "",
              });
            }
          }
        }

        const finalErrors = await institutionSchema(5, {
          isNamedAccount,
          country: finalFormData.country_of_registration,
          currency: defaultCurrency?.code || defaultCurrency?.currency_code,
          kycVerify,
          documentUpload,
          ssnRequired: isNamedAccount,
          einRequired: isNamedAccount,
          accountType,
          showNAICSField: isNamedAccount,
          showEINField: isNamedAccount,
          showBusinessTypeField: isNamedAccount,
          showIndustryTypeField: true,
          showBusinessAliasField: isNamedAccount,
          showBusinessEmailField,
          showBusinessWebsiteField,
        })
          .validate(finalFormData, { abortEarly: false })
          .then(() => ({}))
          .catch((err) => {
            const validationErrors = {};
            err.inner.forEach((error) => {
              validationErrors[error.path] = error.message;
            });
            return validationErrors;
          });

        if (Object.keys(finalErrors).length > 0) {
          setErrors(finalErrors);
          setIsSubmitting(false);
          setShowFullScreenLoader(false);
          return;
        }

        const findCountryId = (countryName) => {
          if (!countryName) return null;
          const country = countryOptions.find(
            (opt) => opt.label === countryName,
          );
          return country?.value || countryName;
        };

        const findStateName = (stateId) => {
          if (!stateId) return "";

          // Combine all state lists
          const allStates = [
            ...states,
            ...principalStates,
            ...responsiblePersonStates,
            ...controllerStates
          ];

          // Find state by ID (handle both string and number IDs)
          const state = allStates.find(s =>
            s.id === stateId ||
            s.id === parseInt(stateId) ||
            s.id === String(stateId)
          );

          return state?.name || stateId;
        };

        const {
          industry_type_vertical,
          has_nominees,
          nominee_first_name,
          nominee_middle_name,
          nominee_last_name,
          trading_names_list,
          controller_first_name,
          controller_middle_name,
          controller_last_name,
          controller_city,
          controller_confirm_password,
          controller_gender,
          controller_state,
          controller_street_address_1,
          controller_street_address_2,
          controller_resident_country,
          controller_nationality,
          controller_zip_code,
          controller_ssn,
          controller_dob,
          controller_password,
          controller_country,
          controller_mobile_number,
          controller_mobilenumber_countrycode,
          controller_designation,
          controllerHouseNumber,
          percentage_of_shares,
          suburb,
          controller_past_nationalities,
          aliases,
          ...restFormData
        } = finalFormData;

        const finalData = {
          ...restFormData,
          ...(industry_type_vertical !== "" &&
            industry_type_vertical !== null &&
            industry_type_vertical !== undefined && {
            industry_type_vertical_id: Number(industry_type_vertical),
          }),
          ...(remittanceOnlyAccepted && { remit_customer: 1 }),
          institution_account_type_id: finalFormData.institution_account_type_id,
          institution_type_id: finalFormData.institution_type_id,
          agent_code: agentCode,
          referral_code: referralCode,
          ein: finalFormData.ein,
          naice_code: finalFormData.naice_code,
          business_type: finalFormData.business_type,
          business_alias: finalFormData.business_alias,
          purpose_of_account: finalFormData.purpose_of_account || "",
          employees_number: finalFormData.employees_number || "",
          director_role_id: finalFormData.director_role_id || "",
          company_phone_number: finalFormData.company_phone_number,
          companyphone_countrycode: finalFormData.companyphone_countrycode,
          business_email: finalFormData.business_email,
          business_website: finalFormData.business_website,
          business_website_social_media: finalFormData.business_website_social_media || "",
          service_providers: serviceProviderIds,
          no_of_trading_names: values.no_of_trading_names || 0,
          trading_names_list: values.trading_names_list?.filter(name => name && name.trim() !== "") || [],
          trust_purpose: finalFormData.trust_purpose || "",
          tax_id_type_id:
            finalFormData.tax_id_type_id === "other" || !finalFormData.tax_id_type_id
              ? null
              : Number(finalFormData.tax_id_type_id),
          ...(finalFormData.tax_id_type_id === "other" && finalFormData.tax_id_type_other
            ? { tax_id_type_other: finalFormData.tax_id_type_other }
            : {}),
          tax_id: finalFormData.tax_id || "",

          isPartnerPackageModule: isPartnerPackageModule,
          packageselectedcurrencyids: packageselectedcurrencyids,

          responsiblePersonOccupation: finalFormData.responsible_person_occupation || "",
          isco_code_id: finalFormData.isco_code_id ? Number(finalFormData.isco_code_id) : "",

          // CONVERT STATE IDS TO NAMES - ADD THESE LINES (around line 1680-1690):
          registered_address_street_state: findStateName(finalFormData.registered_address_street_state),
          principal_business_address_state: findStateName(finalFormData.principal_business_address_state),
          state: findStateName(finalFormData.state),
          controller_state: findStateName(finalFormData.controller_state),

          registered_business_address_apartment_unit_no: finalFormData.registered_business_address_apartment_unit_no || "",
          registered_business_address_suburb: finalFormData.registered_business_address_suburb || "",

          principal_business_address_region_id: finalFormData.principal_business_address_region_id || "",
          principal_business_address_country: findCountryId(finalFormData.principal_business_address_country),
          same_as_registered_address: finalFormData.same_as_registered_address || 0,
          principal_business_address_postal_code: finalFormData.principal_business_address_postal_code,
          principal_business_street: finalFormData.principal_business_street,
          principal_business_address_city: finalFormData.principal_business_address_city,
          principal_business_address_state: finalFormData.principal_business_address_state,

          nominees: hasNominees,
          customer_controller_nominees: hasNominees === "1"
            ? [{
              nominee_first_name: nomineeFirstName || "",
              nominee_middle_name: nomineeMiddleName || "",
              nominee_last_name: nomineeLastName || "",
            }]
            : [],

          specify_high_risk_countries: finalFormData.specify_high_risk_countries?.length
            ? finalFormData.specify_high_risk_countries
            : [],

          customer_receiving_funds_countries: finalFormData.customer_receiving_funds_countries?.length
            ? finalFormData.customer_receiving_funds_countries
            : [],
          customer_sending_countries: finalFormData.customer_sending_countries?.length
            ? finalFormData.customer_sending_countries
            : [],

          user_images: userImagesArray,

          country_of_registration: findCountryId(
            finalFormData.country_of_registration,
          ),
          country_of_operation: findCountryId(
            finalFormData.country_of_operation,
          ),
          registered_address_street_country: findCountryId(
            finalFormData.registered_address_street_country,
          ),
          resident_country: findCountryId(finalFormData.resident_country),
          country: findCountryId(finalFormData.country),
          doc_country: findCountryId(finalFormData.doc_country),

          // controllerResidentCountry: findCountryId(
          //   finalFormData.controller_resident_country,
          // ),
          // controllerCountry: findCountryId(finalFormData.controller_country),

          mobilenumber_countrycode: finalFormData.mobilenumber_countrycode,
          hostname: window.location.hostname,
          terms_and_conditions: finalFormData.terms_and_conditions || [],

          // controllerFirstName: finalFormData.controller_first_name,
          // controllerMiddleName: finalFormData.controller_middle_name,
          // controllerLastName: finalFormData.controller_last_name,
          // controllerCity: finalFormData.controller_city,
          // controllerZipCode: finalFormData.controller_zip_code,
          // controllerState: finalFormData.controller_state,
          // controllerDesignation: finalFormData.controller_designation,
          // controllerDob: finalFormData.controller_dob,
          // controllerEmail: finalFormData.controller_email,
          // controllerPassword: finalFormData.controller_password,
          // controllerPhoneCode:
          //   finalFormData.controller_mobilenumber_countrycode,
          // controllerPhoneNumber: finalFormData.controller_mobile_number,
          // controllerNationality: finalFormData.controller_nationality,
          // controllerStreetAddress1: finalFormData.controller_street_address_1,
          // controllerStreetAddress2:
          //   finalFormData.controller_street_address_2 || "",
          // controllerGender: finalFormData.controller_gender,
          // controllerSsn: finalFormData.controller_ssn,
          // controllerHouseNumber: controllerHouseNumber || "",
          // percentage_of_shares: percentage_of_shares || "",
          // suburb: suburb || "",
          // controller_past_nationalities: controller_past_nationalities?.length
          //   ? JSON.stringify(controller_past_nationalities)
          //   : "",
          // aliases: aliases || "",

          officeControllers: [{
            controllerFirstName: finalFormData.controller_first_name || "",
            controllerMiddleName: finalFormData.controller_middle_name || "",
            controllerLastName: finalFormData.controller_last_name || "",
            controllerEmail: finalFormData.controller_email || "",
            controllerPassword: finalFormData.controller_password || "",
            phone_code: finalFormData.controller_mobilenumber_countrycode || "",
            phone_number: finalFormData.controller_mobile_number || "",
            nationality: finalFormData.controller_nationality || "",
            resident_country: finalFormData.controller_resident_country || "",
            country: finalFormData.controller_country || "",
            state: finalFormData.controller_state || "",
            city: finalFormData.controller_city || "",
            street_address_1: finalFormData.controller_street_address_1 || "",
            street_address_2: finalFormData.controller_street_address_2 || "",
            controllerZipCode: finalFormData.controller_zip_code || "",
            gender: finalFormData.controller_gender || "",
            dob: finalFormData.controller_dob || "",
            controllerDesignation: finalFormData.controller_designation || "",
            controllerSsn: finalFormData.controller_ssn || "",
            controllerApartmentUnitNumber: controllerHouseNumber || "",
            controller_percentage_of_shares: percentage_of_shares || "",
            controller_doc_type: finalFormData.controller_doc_type || "",
            controller_doc_id: finalFormData.controller_doc_id || "",
            id_issue_country_id: findCountryId(finalFormData.controller_doc_country),
            director_role_id: finalFormData.director_role_id || "",
          }],

          document_id: finalFormData.doc_type,
          doc_id: finalFormData.doc_id,
          doc_state: finalFormData.doc_state,
          document_issue_state: finalFormData.document_issue_state || "",
          // isPartnerPackageModule: institutionState.partnerPackageModule || "N",
          package_currencies: packageCurrencies,
          whitelabelledpartnerid: institutionState.whiteLabelledPartnerId,
          kycVerify: kycVerify,
          documentType: finalFormData.selectedIdDocumentType,
          idDocumentTypeOther: finalFormData.idDocumentTypeOther,
          ssnIssuedState: finalFormData.ssnIssuedState,
          issuingCountryCode: finalFormData.idIssuedCountryCode,
          documentNumber: finalFormData.idDocumentNumber,
          idIssuedDate: finalFormData.idIssuedDate,
          ownerAdd: ownerAdd,

          owner_details: finalFormData.owner_details?.map((owner) => {
            const isInstitutionOwner = owner.owner_type === "institution";
            const processedOwner = {
              ...owner,
              owner_type: owner.owner_type || "individual",
              owner_role_id: owner.owner_role_id || "",
              owner_country_id: findCountryId(owner.owner_country_id || owner.owner_resident_country_id) || "",
              owner_resident_country_id: findCountryId(owner.owner_resident_country_id || owner.owner_country_id) || "",
              owner_institution_name: isInstitutionOwner ? owner.owner_name || "" : "",
              owner_first_name: isInstitutionOwner ? "" : owner.owner_first_name || "",
              owner_middle_name: isInstitutionOwner ? "" : owner.owner_middle_name || "",
              owner_last_name: isInstitutionOwner ? "" : owner.owner_last_name || "",
              owner_nationality_id: isInstitutionOwner ? "" : owner.owner_nationality_id || "",
              owner_gender_id: isInstitutionOwner ? "" : owner.owner_gender_id || "",
              owner_dob: isInstitutionOwner
                ? ""
                : institutionState.isOwner === "yes"
                  ? finalFormData.dob
                  : owner.owner_dob || "",
              owner_email: owner.owner_email || "",
              owner_phone_number: owner.owner_phone_number || "",
              owner_phone_number_country_code: owner.owner_phone_number_country_code || "",
              owner_state: findStateName(owner.owner_state),
              owner_city: owner.owner_city || "",
              owner_street_address_1: owner.owner_street_address_1 || "",
              owner_apartment_unit: owner.owner_apartment_unit || owner.apartment_unit || "",
              owner_zip_code: owner.owner_zip_code || "",
              ownership_percentage: parseFloat(owner.ownership_percentage) || 0,
              doc_country: findCountryId(owner.doc_country),
              owner_doc_state: owner.owner_doc_state || "",
              doc_id: owner.doc_id || "",
              ssn: owner.ssn || "",
              doc_type: owner.doc_type || "",
            };

            return processedOwner;
          }),

          bank_account_options: service_provide_ids,
          is_named_account: isNamedAccount,
          has_usd_named_account: isNamedAccount,
          customer_type: "institution",
          selected_accounts: selectedAccounts,
        };

        delete finalData.user_image;

        const result = await dispatch(
          submitInstitutionForm(finalData),
        ).unwrap();

        if (result && result.status === "error") {
          dispatch(setErrorMessage(result.message || "Registration failed"));
          dispatch(setShowPopup(true));
          setIsSubmitting(false);
          setShowFullScreenLoader(false);
          setSubmitting(false);
          return;
        }

        if (
          result &&
          (result.status === "success" || result.success === true)
        ) {
          sessionStorage.removeItem(BACKUP_KEY);
          localStorage.removeItem("uploadedFiles");

          const mobileNumber = `${finalData.mobilenumber_countrycode} ${finalData.mobile_number}`;

          // Check for SSN in responsible person (step 2)
          const hasResponsiblePersonSSN = !!finalFormData.ssn;

          // Check for SSN in controller (step 3)
          const hasControllerSSN = !!finalFormData.controller_ssn;

          // Check for SSN in owner details (step 4)
          const hasOwnerSSN =
            finalFormData.owner_details?.some((owner) => !!owner.ssn) || false;

          // Overall SSN status: if ANY SSN was collected
          const hasSSN =
            hasResponsiblePersonSSN || hasControllerSSN || hasOwnerSSN;

          console.log("🔍 Institution SSN Status:", {
            hasResponsiblePersonSSN,
            hasControllerSSN,
            hasOwnerSSN,
            overallHasSSN: hasSSN,
            responsiblePersonSSN: finalFormData.ssn
              ? "Provided"
              : "Not provided",
            controllerSSN: finalFormData.controller_ssn
              ? "Provided"
              : "Not provided",
            ownerSSNs:
              finalFormData.owner_details?.map((owner) => ({
                name: owner.owner_first_name,
                hasSSN: !!owner.ssn,
              })) || [],
          });

          const resendMinutes = result.data?.resend_minutes;
          localStorage.setItem("otp_resend_minutes", resendMinutes);

          navigate("/phoneverification", {
            state: {
              mobileNumber: mobileNumber,
              kyc_verify: kycVerify,
              customerData: result.data || null,
              customer_id: result.data?.customer_id,
              institution_name: finalData.institution_name,
              customer_type: "institution",
              resendMinutes: resendMinutes,
              hasSSN: hasSSN,
            },
          });
        } else {
          if (result.message) {
            dispatch(setErrorMessage(result.message || "Registration failed"));
            dispatch(setShowPopup(true));
          } else if (result.errors) {
            const formattedErrors = {};
            Object.keys(result.errors).forEach((key) => {
              formattedErrors[key] = Array.isArray(result.errors[key])
                ? result.errors[key].join(", ")
                : result.errors[key];
            });

            setErrors(formattedErrors);

            const firstError = Object.values(formattedErrors)[0];
            dispatch(
              setErrorMessage(firstError || "Please check the form for errors"),
            );
            dispatch(setShowPopup(true));
          } else {
            dispatch(setErrorMessage("Registration failed. Please try again."));
            dispatch(setShowPopup(true));
          }
        }
      } catch (error) {
        // THIS IS WHERE YOU NEED TO CHANGE THE CODE
        if (error.response && error.response.data) {
          const errorData = error.response.data;
          if (errorData.message) {
            dispatch(setErrorMessage(errorData.message));
          } else if (errorData.errors) {
            const firstError = Object.values(errorData.errors)[0];
            dispatch(
              setErrorMessage(
                Array.isArray(firstError) ? firstError[0] : firstError,
              ),
            );
          } else {
            dispatch(setErrorMessage("Registration failed. Please try again."));
          }
        } else {
          dispatch(
            setErrorMessage(
              error.message ||
              "An unexpected error occurred. Please try again.",
            ),
          );
        }
        dispatch(setShowPopup(true));
      } finally {
        setIsSubmitting(false);
        setShowFullScreenLoader(false);
        setSubmitting(false);
      }
    },
    [
      dispatch,
      navigate,
      referralCode,
      agentCode,
      isNamedAccount,
      selectedAccounts,
      packageCurrencies,
      kycVerify,
      documentUpload,
      ownerAdd,
      getInitialFormData,
      defaultCurrency,
      accountType,
      showBusinessEmailField,
      showBusinessWebsiteField,
      institutionState,
      countryOptions,
      locationStateData,

    ],
  );

  const validateStepDataFlow = useCallback((fromStep, toStep, values) => {
    if (fromStep === 2 && toStep === 4) {
      const criticalFields = [
        "first_name",
        "last_name",
        "email",
        "country",
        "mobile_number",
        "mobilenumber_countrycode",
        "dob",
      ];
      const missingFields = criticalFields.filter((field) => !values[field]);
      if (missingFields.length > 0) {
        // Validation happens silently
      }
    }
  }, []);

  useEffect(() => {
    if (currentStep === 4) {
      validateStepDataFlow(2, 4, formValues);
    }
  }, [currentStep, formValues, validateStepDataFlow]);

  const naicsOptions = useMemo(
    () =>
      naicsCodes.map((code) => ({
        value: code.id || code.code,
        label: `${code.code} - ${code.description || `${code.category} - ${code.subcategory}`
          }`,
      })),
    [naicsCodes],
  );

  const institutionAccountTypeOptions = useMemo(() => {
    if (!institutionAccountTypes || !Array.isArray(institutionAccountTypes)) {
      return [];
    }
    return institutionAccountTypes.map((type) => ({
      value: type.id,
      label: type.name,
    }));
  }, [institutionAccountTypes]);

  const institutionTypeOptions = useMemo(() => {
    if (!institutionTypes || !Array.isArray(institutionTypes)) {
      return [];
    }
    return institutionTypes.map((type) => ({
      value: type.id,
      label: type.name,
    }));
  }, [institutionTypes]);

  const currencyOptions = useMemo(() => {
    if (!transactionCurrencies || !Array.isArray(transactionCurrencies)) {
      return [];
    }
    return transactionCurrencies.map((currency) => ({
      value: currency.currency_code,
      label: currency.currency_code
    }));
  }, [transactionCurrencies]);

  const businessTypeOptions = useMemo(
    () =>
      businessTypes.map((type) => ({
        value: type.name,
        label: type.label || type.name,
      })),
    [businessTypes],
  );
  const industryTypeOptions = useMemo(
    () =>
      industryTypes.map((type) => ({
        value: type.id.toString(),
        label: type.name,
      })),
    [industryTypes],
  );
  const industryTypeVerticalOptions = useMemo(
    () =>
      (industryTypeVerticals || []).map((item) => ({
        value: item.id,
        label: item.name || item.title || item.label || String(item.id),
      })),
    [industryTypeVerticals],
  );
  const activeIndustryTypeOptions = useMemo(() => {
    const sourceList = localFormData.industry_type_vertical
      ? filteredIndustryTypes
      : industryTypes;

    return (sourceList || []).map((type) => ({
      value: type.id.toString(),
      label: type.name,
    }));
  }, [localFormData.industry_type_vertical, filteredIndustryTypes, industryTypes]);
  const genderOptions = useMemo(
    () => genders.map((gender) => ({ value: gender.id, label: gender.name })),
    [genders],
  );
  const nationalityOptions = useMemo(
    () =>
      nationalities.map((nationality) => ({
        value: nationality.id,
        label: nationality.name,
      })),
    [nationalities],
  );
  const roleOptions = useMemo(
    () => roles.map((role) => ({ value: role.id, label: role.name })),
    [roles],
  );
  const idDocumentTypeOptions = useMemo(
    () => idDocumentTypes.map((doc) => ({ value: doc.id, label: doc.name })),
    [idDocumentTypes],
  );

  const occupationOptions = useMemo(() => {
    if (!occupations || !Array.isArray(occupations)) return [];
    return occupations.map((occ) => ({
      value: occ.id,
      label: occ.name || occ.occupation_name || occ.title,
    }));
  }, [occupations]);

  const iscoCodeOptions = useMemo(() => {
    if (!iscoCodes || !Array.isArray(iscoCodes)) return [];
    return iscoCodes.map((item) => ({
      value: item.id,
      label: item.name || item.title || item.description || String(item.id),
    }));
  }, [iscoCodes]);

  const regionOptions = useMemo(() => {
    if (!regions || !Array.isArray(regions)) return [];
    return regions.map((item) => ({
      value: item.id || item.code || item.name,
      label: item.name || item.region_name || item.title || item.code,
    }));
  }, [regions]);

  const documentUploadTagOptions = useMemo(() => {
    if (!documentUploadTags || !Array.isArray(documentUploadTags)) return [];
    return documentUploadTags.map((tag) => ({
      value: tag.id ?? tag.value ?? tag.name,
      label: tag.name ?? tag.tag_name ?? tag.title ?? tag.label ?? String(tag.id),
    }));
  }, [documentUploadTags]);

  const passwordValidationRules = useMemo(
    () => [
      { label: "At least 12 characters", regex: /^.{12,}$/ },
      { label: "At least one uppercase letter", regex: /[A-Z]/ },
      { label: "At least one lowercase letter", regex: /[a-z]/ },
      { label: "At least one number", regex: /\d/ },
      {
        label: "At least one special character",
        regex: /[!@#$%^&*(),.?":{}|<>]/,
      },
    ],
    [],
  );

  const ControllerSection = React.useMemo(
    () =>
      React.memo(
        ({
          values,
          setFieldValue,
          handleBlur,
          touched,
          errors,
          countryOptions,
          countriesLoading,
          nationalityOptions,
          genderOptions,
          showPassword,
          showConfirmPassword,
          institutionState,
          showSSNField,
          enhancedHandleChange,
          enhancedPasswordChange,
          enhancedSelectChange,
          passwordValidationRules,
          formatTaxId,
          handleControllerZipLookup,
          isZipLoading,
          activeField,
          directorRoles,
          directorRolesLoading,
          hasNominees,
          nomineeFirstName,
          nomineeMiddleName,
          nomineeLastName,
          setHasNominees,
          setNomineeFirstName,
          setNomineeMiddleName,
          setNomineeLastName,
          RequiredFormField,
          RequiredCustomSelect,
          RequiredMark,
          isFieldMandatory,
          resolveApiFieldName,
          controllerStates,
          controllerStatesLoading,
          controllerSyncRef,
        }) => {
          console.log("🎯 Formik Render - SSN Debug:", {
            currentStep,
            country: values.country,
            isUS: values.country === "United States",
            institutionStateSSN: institutionState.ssnRequiredForSelectedAccount,
            locationStateDataSSNCheck: (() => {
              if (
                !locationStateData.accountOptions ||
                !locationStateData.service_provide_ids
              ) {
                return "No data";
              }
              const needsSSN = locationStateData.accountOptions.some(
                (account) =>
                  locationStateData.service_provide_ids.includes(
                    `${account.service_provide_id}-${account.accountType}`,
                  ) && account.ssn_required === "Y",
              );
              return needsSSN ? "YES" : "NO";
            })(),
            shouldShowSSN:
              institutionState.ssnRequiredForSelectedAccount &&
              values.country === "United States",
          });
          const dispatch = useDispatch();

          const directorRoleOptions = useMemo(() => {
            if (!directorRoles || !Array.isArray(directorRoles)) {
              return [];
            }
            return directorRoles.map(role => ({
              value: role.id,
              label: role.name
            }));
          }, [directorRoles]);

          const syncControllerFromPrimary = useCallback(() => {
            if (controllerSyncRef) controllerSyncRef.current = true;
            const primaryContactFields = {
              controller_first_name: values.first_name,
              controller_middle_name: values.middle_name,
              controller_last_name: values.last_name,
              controller_email: values.email,
              controller_password: values.password,
              controller_confirm_password: values.confirm_password,
              controller_resident_country: values.resident_country,
              controller_nationality: values.nationality,
              controller_mobilenumber_countrycode: values.mobilenumber_countrycode,
              controller_mobile_number: values.mobile_number,
              controller_country: values.country,
              controller_state: values.state,
              controller_city: values.city,
              controller_street_address_1: values.street_address_1,
              controller_street_address_2: values.street_address_2,
              controller_zip_code: values.zip_code,
              controller_gender: values.gender,
              controller_dob: values.dob,
              controller_designation: values.designation,
              controller_ssn: values.ssn,
              director_role_id: "",
              controller_doc_type: values.doc_type,
              controller_doc_id: values.doc_id,
              controller_doc_country: values.doc_country,
            };
            Object.entries(primaryContactFields).forEach(([field, value]) => {
              if (value !== undefined && value !== null && value !== "") {
                setFieldValue(field, value);
                dispatch(setFormField({ field, value }));
              }
            });
          }, [values, setFieldValue, dispatch]);

          const handleControllerCheckboxChange = (e) => {
            const isController = e.target.checked;
            setFieldValue("is_controller", isController ? "yes" : "no");
            if (controllerSyncRef) controllerSyncRef.current = false;
            if (isController) {
              syncControllerFromPrimary();
            } else {
              const controllerFields = [
                "controller_first_name",
                "controller_middle_name",
                "controller_last_name",
                "controller_email",
                "controller_password",
                "controller_confirm_password",
                "controller_resident_country",
                "controller_mobilenumber_countrycode",
                "controller_mobile_number",
                "controller_nationality",
                "controller_country",
                "controller_state",
                "controller_city",
                "controller_street_address_1",
                "controller_street_address_2",
                "controller_zip_code",
                "controller_gender",
                "controller_dob",
                "controller_designation",
                "controller_ssn",
                "director_role_id",
                "controller_doc_type",
                "controller_doc_id",
                "controller_doc_country",
              ];
              controllerFields.forEach((field) => {
                setFieldValue(field, "");
                dispatch(setFormField({ field, value: "" }));
              });
            }
          };


          return (
            <div className="mt-8 border-t pt-6">
              <h3 className="text-lg font-medium mb-4 text-blue-600">
                Controller Information
              </h3>
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <label className="flex items-center">
                  <Field
                    type="checkbox"
                    name="is_controller"
                    className="mr-3 h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
                    onChange={handleControllerCheckboxChange}
                    checked={values.is_controller === "yes"}
                  />
                  <span className="text-lg font-medium text-gray-900">
                    I am the controller of this institution
                  </span>
                </label>
                <p className="text-sm text-gray-600 mt-2 ml-8">
                  {values.is_controller === "yes"
                    ? "✓ You have indicated that you are the controller. Your primary contact information has been automatically filled in the controller fields below."
                    : "If you are not the controller, please provide the controller's details below."}
                </p>
              </div>

              <div
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Row 1: First Name & Middle Name */}
                  <RequiredFormField
                    id="controller_first_name"
                    label="First Name"
                    name="controller_first_name"
                    value={values.controller_first_name || ""}
                    onChange={enhancedHandleChange(
                      "controller_first_name",
                      setFieldValue,
                      setControllerFirstName,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_first_name}
                    error={errors.controller_first_name}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_first_name"), values)}
                    fieldStyles={FIELD_STYLES}
                  />
                  <FormField
                    id="controller_middle_name"
                    label="Middle Name (Optional)"
                    name="controller_middle_name"
                    value={values.controller_middle_name || ""}
                    onChange={enhancedHandleChange(
                      "controller_middle_name",
                      setFieldValue,
                      setControllerMiddleName,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_middle_name}
                    error={errors.controller_middle_name}
                    fieldStyles={FIELD_STYLES}
                  />

                  {/* Row 2: Last Name & Email */}
                  <RequiredFormField
                    id="controller_last_name"
                    label="Last Name"
                    name="controller_last_name"
                    value={values.controller_last_name || ""}
                    onChange={enhancedHandleChange(
                      "controller_last_name",
                      setFieldValue,
                      setControllerLastName,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_last_name}
                    error={errors.controller_last_name}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_last_name"), values)}
                    fieldStyles={FIELD_STYLES}
                  />
                  <RequiredFormField
                    id="controller_email"
                    label="Email"
                    name="controller_email"
                    type="email"
                    value={values.controller_email || ""}
                    onChange={enhancedHandleChange(
                      "controller_email",
                      setFieldValue,
                      setControllerEmail,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_email}
                    error={errors.controller_email}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_email"), values)}
                    fieldStyles={FIELD_STYLES}
                  />

                  {/* Row 3: Password & Confirm Password */}
                  <PasswordField
                    id="controller_password"
                    label="Password"
                    name="controller_password"
                    value={values.controller_password || ""}
                    onChange={enhancedPasswordChange(
                      "controller_password",
                      setFieldValue,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_password}
                    error={errors.controller_password}
                    required={isFieldMandatory(resolveApiFieldName("controller_password"), values)}
                    visible={showPassword}
                    onToggleVisibility={() => dispatch(togglePasswordVisibility())}
                    validationRules={passwordValidationRules}
                    fieldStyles={FIELD_STYLES}
                  />
                  <PasswordField
                    id="controller_confirm_password"
                    label="Confirm Password"
                    name="controller_confirm_password"
                    value={values.controller_confirm_password || ""}
                    onChange={enhancedPasswordChange(
                      "controller_confirm_password",
                      setFieldValue,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_confirm_password}
                    error={errors.controller_confirm_password}
                    required={isFieldMandatory(resolveApiFieldName("controller_confirm_password"), values)}
                    visible={showConfirmPassword}
                    onToggleVisibility={() =>
                      dispatch(toggleConfirmPasswordVisibility())
                    }
                    fieldStyles={FIELD_STYLES}
                  />

                  {/* Row 4: Resident Country & Nationality */}
                  <RequiredCustomSelect
                    id="controller_resident_country"
                    label="Resident Country"
                    options={countryOptions || []}
                    onChange={(option) => {
                      if (option) {
                        setFieldValue("controller_resident_country", option.value);
                        dispatch(
                          setFormField({
                            field: "controller_resident_country",
                            value: option.value,
                          }),
                        );
                      }
                    }}
                    value={(countryOptions || []).find(
                      (opt) => opt.value === values.controller_resident_country,
                    )}
                    touched={touched.controller_resident_country}
                    error={errors.controller_resident_country}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_resident_country"), values)}
                    isLoading={countriesLoading || countryOptions.length === 0}
                    isCountryField={true}
                    showPhoneCode={false}
                  />
                  <RequiredCustomSelect
                    id="controller_nationality"
                    label="Nationality"
                    options={nationalityOptions}
                    onChange={(option) => {
                      if (option) {
                        setFieldValue("controller_nationality", option.value);
                        dispatch(
                          setFormField({
                            field: "controller_nationality",
                            value: option.value,
                          }),
                        );
                      }
                    }}
                    value={nationalityOptions.find(
                      (opt) => opt.value === values.controller_nationality,
                    )}
                    touched={touched.controller_nationality}
                    error={errors.controller_nationality}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_nationality"), values)}
                    isCountryField={false}
                    showPhoneCode={false}
                  />

                  {/* Row 5: Phone Number (Full Width) */}
                  <div className="md:col-span-2">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Phone Number
                      </label>
                      <div className="flex space-x-3">
                        <div className="w-1/2 min-w-[180px]">
                          <RequiredCustomSelect
                            id="controller_mobilenumber_countrycode"
                            label="Country Code"
                            options={countryOptions}
                            value={countryOptions.find(
                              (opt) =>
                                opt.phoneCode ===
                                values.controller_mobilenumber_countrycode ||
                                opt.phone_code ===
                                values.controller_mobilenumber_countrycode,
                            )}
                            onChange={(option) => {
                              if (option) {
                                setFieldValue(
                                  "controller_mobilenumber_countrycode",
                                  option.phoneCode || option.phone_code || "",
                                );
                                if (
                                  option.value &&
                                  option.value !== values.controller_country
                                ) {
                                  setFieldValue("controller_country", option.value);
                                }
                              }
                            }}
                            onBlur={handleBlur}
                            touched={touched.controller_mobilenumber_countrycode}
                            error={errors.controller_mobilenumber_countrycode}
                            isMandatory={isFieldMandatory(resolveApiFieldName("controller_mobilenumber_countrycode"), values)}
                            isLoading={countriesLoading}
                            isCountryField={true}
                            showPhoneCode={true}
                          />
                        </div>
                        <div className="w-1/2">
                          <RequiredFormField
                            id="controller_mobile_number"
                            label="Phone Number"
                            name="controller_mobile_number"
                            value={values.controller_mobile_number || ""}
                            onChange={enhancedHandleChange(
                              "controller_mobile_number",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            touched={touched.controller_mobile_number}
                            error={errors.controller_mobile_number}
                            isMandatory={isFieldMandatory(resolveApiFieldName("controller_mobile_number"), values)}
                            placeholder="e.g., 1234567890"
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 6: Country & Zip */}
                  <RequiredCustomSelect
                    id="controller_country"
                    label="Country"
                    options={countryOptions}
                    onChange={(option) => {
                      if (option) {
                        setFieldValue("controller_country", option.value);
                        dispatch(
                          setFormField({
                            field: "controller_country",
                            value: option.value,
                          }),
                        );
                      }
                    }}
                    value={countryOptions.find(
                      (opt) => opt.value === values.controller_country,
                    )}
                    touched={touched.controller_country}
                    error={errors.controller_country}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_country"), values)}
                    isLoading={countriesLoading}
                    isCountryField={true}
                    showPhoneCode={false}
                  />

                  {/* ZIP/Postal Code - With lookup */}
                  <div className="relative">
                    <RequiredFormField
                      id="controller_zip_code"
                      label="ZIP/Postal Code"
                      name="controller_zip_code"
                      value={values.controller_zip_code || ""}
                      onChange={(e) => {
                        const zipCode = e.target.value;
                        enhancedHandleChange(
                          "controller_zip_code",
                          setFieldValue,
                        )(e);

                        // Clear previous timer
                        if (zipDebounceTimer) {
                          clearTimeout(zipDebounceTimer);
                        }

                        // Set debounced lookup
                        const timer = setTimeout(() => {
                          const countryId = values.controller_country;
                          if (
                            zipCode &&
                            countryId &&
                            zipCode.replace(/\s+/g, "").length >= 3
                          ) {
                            handleControllerZipLookup(zipCode, countryId);
                          }
                        }, 1000);

                        setZipDebounceTimer(timer);
                      }}
                      onBlur={handleBlur}
                      onFocus={() => setActiveField("controller_zip_code")}
                      touched={touched.controller_zip_code}
                      error={errors.controller_zip_code}
                      isMandatory={isFieldMandatory(resolveApiFieldName("controller_zip_code"), values)}
                      fieldStyles={FIELD_STYLES}
                    />
                    {isZipLoading && activeField === "controller_zip_code" && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <RingLoader size={16} color="#3b82f6" />
                      </div>
                    )}
                  </div>

                  {/* Controller State/Province with Dynamic Dropdown */}
                  <div className="space-y-2">
                    <label htmlFor="controller_state" className="block text-sm font-medium text-gray-700">
                      State/Province
                      <RequiredMark fieldName="controller_state" />
                    </label>

                    {controllerStates && controllerStates.length > 0 ? (
                      <Select
                        id="controller_state"
                        name="controller_state"
                        options={controllerStates.map(state => ({
                          value: state.id || state.name,
                          label: state.name
                        }))}
                        value={(() => {
                          // First check if we have a selected state from the dropdown
                          const selectedState = controllerStates.find(s =>
                            s.id === values.controller_state ||
                            s.name === values.controller_state
                          );

                          if (selectedState) {
                            return {
                              value: selectedState.id || selectedState.name,
                              label: selectedState.name
                            };
                          }

                          // If there's a text value (auto-filled or manually entered), show it
                          if (values.controller_state) {
                            return {
                              value: values.controller_state,
                              label: values.controller_state
                            };
                          }

                          return null;
                        })()}
                        onChange={(option) => {
                          if (option) {
                            const value = option.label;
                            setFieldValue("controller_state", value);
                            setLocalFormData((prev) => ({
                              ...prev,
                              controller_state: value,
                            }));
                            dispatch(setFormField({
                              field: "controller_state",
                              value: value
                            }));
                          } else {
                            setFieldValue("controller_state", "");
                            setLocalFormData((prev) => ({
                              ...prev,
                              controller_state: "",
                            }));
                            dispatch(setFormField({
                              field: "controller_state",
                              value: ""
                            }));
                          }
                        }}
                        onBlur={handleBlur}
                        isDisabled={controllerStatesLoading || !values.controller_country}
                        isLoading={controllerStatesLoading}
                        placeholder={controllerStatesLoading ? "Loading states..." : "Select state/province..."}
                        isClearable={true}
                        styles={{
                          control: (base, state) => ({
                            ...base,
                            minHeight: "50px",
                            borderColor: touched.controller_state && errors.controller_state ? "#ef4444" : "#d1d5db",
                            borderRadius: "0.5rem",
                            padding: "0.25rem 0.5rem",
                            fontSize: "0.875rem",
                            backgroundColor: (!values.controller_country || controllerStatesLoading) ? "#f3f4f6" : "white",
                            opacity: (!values.controller_country || controllerStatesLoading) ? 0.6 : 1,
                            "&:hover": {
                              borderColor: touched.controller_state && errors.controller_state ? "#ef4444" : "#9ca3af",
                            },
                          }),
                          placeholder: (base) => ({
                            ...base,
                            fontSize: "0.875rem",
                            color: "#6b7280",
                          }),
                          menu: (base) => ({
                            ...base,
                            fontSize: "0.875rem",
                            zIndex: 9999,
                          }),
                          singleValue: (base) => ({
                            ...base,
                            fontSize: "0.875rem",
                          }),
                          option: (base, state) => ({
                            ...base,
                            fontSize: "0.875rem",
                            backgroundColor: state.isSelected ? "#3b82f6" : state.isFocused ? "#eff6ff" : "white",
                            color: state.isSelected ? "white" : "#1f2937",
                            "&:hover": {
                              backgroundColor: "#eff6ff",
                            },
                          }),
                        }}
                      />
                    ) : (
                      <input
                        type="text"
                        id="controller_state"
                        name="controller_state"
                        value={values.controller_state || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          setFieldValue("controller_state", value);
                          setLocalFormData((prev) => ({
                            ...prev,
                            controller_state: value,
                          }));
                          dispatch(setFormField({
                            field: "controller_state",
                            value: value
                          }));
                        }}
                        onBlur={handleBlur}
                        onFocus={() => setActiveField("controller_state")}
                        disabled={controllerStatesLoading || !values.controller_country}
                        placeholder={controllerStatesLoading ? "Loading states..." : !values.controller_country ? "Please select country first" : "Enter state/province..."}
                        className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 
          ${(!values.controller_country || controllerStatesLoading) ? "bg-gray-100 opacity-60 cursor-not-allowed" : ""}
          ${touched.controller_state && errors.controller_state
                            ? "border-red-500 focus:ring-red-500"
                            : "border-gray-300 focus:ring-blue-500"
                          }`}
                      />
                    )}

                    {touched.controller_state && errors.controller_state && (
                      <div className="text-red-500 text-xs mt-1 flex items-center">
                        <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                        {errors.controller_state}
                      </div>
                    )}

                    {controllerStates && controllerStates.length === 0 && values.controller_country && !controllerStatesLoading && (
                      <p className="text-xs text-gray-500 mt-1">
                        No states available for the selected country. Please enter the state manually.
                      </p>
                    )}
                  </div>

                  {/* City & Street Address 1 */}
                  <RequiredFormField
                    id="controller_city"
                    label="City"
                    name="controller_city"
                    value={values.controller_city || ""}
                    onChange={enhancedHandleChange(
                      "controller_city",
                      setFieldValue,
                    )}
                    onBlur={handleBlur}
                    onFocus={() => setActiveField("controller_city")}
                    touched={touched.controller_city}
                    error={errors.controller_city}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_city"), values)}
                    fieldStyles={FIELD_STYLES}
                  />
                  <RequiredFormField
                    id="controller_street_address_1"
                    label="Street Address 1"
                    name="controller_street_address_1"
                    value={values.controller_street_address_1 || ""}
                    onChange={enhancedHandleChange(
                      "controller_street_address_1",
                      setFieldValue,
                    )}
                    onBlur={handleBlur}
                    onFocus={() => setActiveField("controller_street_address_1")}
                    touched={touched.controller_street_address_1}
                    error={errors.controller_street_address_1}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_street_address_1"), values)}
                    fieldStyles={FIELD_STYLES}
                  />

                  {/* Street Address 2 (Optional) */}
                  <RequiredFormField
                    id="controller_street_address_2"
                    label="Street Address 2/ Suite Address (Optional)"
                    name="controller_street_address_2"
                    value={values.controller_street_address_2 || ""}
                    onChange={enhancedHandleChange(
                      "controller_street_address_2",
                      setFieldValue,
                    )}
                    onBlur={handleBlur}
                    onFocus={() => setActiveField("controller_street_address_2")}
                    touched={touched.controller_street_address_2}
                    error={errors.controller_street_address_2}
                    fieldStyles={FIELD_STYLES}
                  />

                  {/* Row 9: Gender */}
                  <RequiredCustomSelect
                    id="controller_gender"
                    label="Gender"
                    options={genderOptions}
                    onChange={(option) => {
                      if (option) {
                        setFieldValue("controller_gender", option.value);
                        dispatch(
                          setFormField({
                            field: "controller_gender",
                            value: option.value,
                          }),
                        );
                      }
                    }}
                    value={genderOptions.find(
                      (opt) => opt.value === values.controller_gender,
                    )}
                    touched={touched.controller_gender}
                    error={errors.controller_gender}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_gender"), values)}
                  />

                  {/* Row 10: Date of Birth & Designation */}
                  <RequiredFormField
                    id="controller_dob"
                    label="Date of Birth"
                    name="controller_dob"
                    type="date"
                    value={values.controller_dob || ""}
                    onChange={enhancedHandleChange("controller_dob", setFieldValue)}
                    onBlur={handleBlur}
                    touched={touched.controller_dob}
                    error={errors.controller_dob}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_dob"), values)}
                    fieldStyles={FIELD_STYLES}
                  />
                  <RequiredFormField
                    id="controller_designation"
                    label="Designation"
                    name="controller_designation"
                    value={values.controller_designation || ""}
                    onChange={enhancedHandleChange(
                      "controller_designation",
                      setFieldValue,
                    )}
                    onBlur={handleBlur}
                    touched={touched.controller_designation}
                    error={errors.controller_designation}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_designation"), values)}
                    fieldStyles={FIELD_STYLES}
                  />

                  <RequiredCustomSelect
                    id="controller_doc_type"
                    label="ID Document Type"
                    options={idDocumentTypeOptions}
                    onChange={(option) => {
                      if (option) {
                        setFieldValue("controller_doc_type", option.value);
                        dispatch(
                          setFormField({
                            field: "controller_doc_type",
                            value: option.value,
                          })
                        );
                      }
                    }}
                    value={idDocumentTypeOptions.find(
                      (opt) => opt.value === values.controller_doc_type
                    )}
                    touched={touched.controller_doc_type}
                    error={errors.controller_doc_type}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_doc_type"), values)}
                  />

                  {(function () {
                    // Check if either USD named account OR remittance only is selected
                    const hasUSDNamedAccount = isNamedAccount;
                    const isRemittanceOnly = remittanceOnlyAccepted;

                    // Check if country is United States
                    const isUSCountry =
                      values.country === "United States" || values.country === 186;

                    // Show SSN field if EITHER condition is true AND country is US
                    const shouldShowSSNField =
                      (hasUSDNamedAccount || isRemittanceOnly) && isUSCountry;

                    console.log("🔍 Step 2 SSN Field Conditions Check:", {
                      hasUSDNamedAccount,
                      isRemittanceOnly,
                      isUSCountry,
                      shouldShowSSNField,
                      countryValue: values.country,
                      isNamedAccount,
                      remittanceOnlyAccepted,
                    });

                    return shouldShowSSNField ? (
                      <div className="md:col-span-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <FormField
                              id="ssn"
                              label="Social Security Number (SSN)"
                              name="ssn"
                              value={values.ssn || ""}
                              onChange={(e) => {
                                const formatted = formatTaxId(
                                  e.target.value,
                                  "ssn",
                                );
                                enhancedHandleChange(
                                  "ssn",
                                  setFieldValue,
                                )({
                                  target: { value: formatted },
                                });
                              }}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("ssn")}
                              touched={touched.ssn}
                              error={errors.ssn}
                              required={true}
                              placeholder="XXX-XX-XXXX"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          </div>
                          <div className="mt-6">
                            <SSNInfoPopup />
                          </div>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          {hasUSDNamedAccount
                            ? "Required for USD Named Accounts with United States as registered country."
                            : "Required for Remittance Services Only accounts with United States as registered country."}
                        </p>
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <RequiredFormField
                    id="controller_doc_id"
                    label="ID Document Number"
                    name="controller_doc_id"
                    value={values.controller_doc_id || ""}
                    onChange={enhancedHandleChange("controller_doc_id", setFieldValue)}
                    onBlur={handleBlur}
                    onFocus={() => setActiveField("controller_doc_id")}
                    touched={touched.controller_doc_id}
                    error={errors.controller_doc_id}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_doc_id"), values)}
                    fieldStyles={FIELD_STYLES}
                    placeholder="Enter ID document number"
                  />
                  <RequiredCustomSelect
                    id="controller_doc_country"
                    label="ID Issuing Country"
                    options={countryOptions}
                    onChange={(option) => {
                      if (option) {
                        setFieldValue("controller_doc_country", option.value);
                        dispatch(
                          setFormField({
                            field: "controller_doc_country",
                            value: option.value,
                          })
                        );
                      }
                    }}
                    value={countryOptions.find(
                      (opt) => opt.value === values.controller_doc_country
                    )}
                    touched={touched.controller_doc_country}
                    error={errors.controller_doc_country}
                    isMandatory={isFieldMandatory(resolveApiFieldName("controller_doc_country"), values)}
                    isLoading={countriesLoading}
                    isCountryField={true}
                    showPhoneCode={false}
                  />
                </div>
              </div>
            </div>

          );
        },
      ),
    [currentStep, locationStateData],
  );

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      {/* ADD FULL SCREEN LOADER */}
      {showFullScreenLoader && (
        <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm z-50 flex justify-center items-center">
          <div className="bg-white p-8 rounded-xl shadow-2xl flex flex-col items-center">
            <RingLoader
              color="#3b82f6"
              size={80}
              loading={showFullScreenLoader}
            />
            <p className="mt-6 text-gray-700 font-medium text-lg">
              Setting up your business account...
            </p>
            <p className="mt-2 text-gray-500 text-sm">
              This may take a few moments
            </p>
          </div>
        </div>
      )}

      {/* ADD SUBMITTING LOADER */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm z-50 flex justify-center items-center">
          <div className="bg-white p-6 rounded-xl shadow-xl flex flex-col items-center">
            <RingLoader color="#3b82f6" size={50} loading={isSubmitting} />
            <p className="mt-4 text-gray-600 font-medium">
              Processing your business registration...
            </p>
          </div>
        </div>
      )}

      {initialDataLoading && (
        <div className="fixed inset-0 bg-white z-[60] flex flex-col justify-center items-center">
          <RingLoader color="#3b82f6" size={60} loading={initialDataLoading} />
          <p className="mt-4 text-gray-600 font-medium">Loading registration form...</p>
        </div>
      )}

      <SelectorDebug />
      {loading && (
        <>
          <div className="fixed inset-0 bg-gray-900 bg-opacity-60 z-50"></div>
          <div className="absolute inset-0 flex justify-center items-center z-50">
            <RingLoader color="#36d7b7" loading={loading} size={50} />
          </div>
        </>
      )}

      <FormHeader
        title="Business Account Registration"
        subtitle="Complete your business account setup in a few simple steps"
        icon={<i className="fas fa-building text-blue-600 text-xl"></i>}
      />

      <BenefitsSection />

      <Formik
        initialValues={getInitialFormData()}
        validationSchema={institutionSchema(currentStep, {
          isNamedAccount,
          remittanceOnlyAccepted,
          country: getInitialFormData().country_of_registration,
          currency: defaultCurrency?.code || defaultCurrency?.currency_code,
          kycVerify,
          documentUpload,
          ssnRequired: ssn_required,
          einRequired: isNamedAccount || remittanceOnlyAccepted,
          accountType,
          showNAICSField: isNamedAccount || remittanceOnlyAccepted,
          showEINField: isNamedAccount || remittanceOnlyAccepted,
          showBusinessTypeField: isNamedAccount || remittanceOnlyAccepted,
          showIndustryTypeField,
          showBusinessAliasField: isNamedAccount || remittanceOnlyAccepted,
          showBusinessEmailField,
          showBusinessWebsiteField,
          ssn_required: ssn_required,
        })}
        validateOnBlur={true}
        validateOnChange={false}
        onSubmit={handleSubmit}
        enableReinitialize={false}
      >
        {({
          values,
          setFieldValue,
          handleBlur,
          handleChange,
          errors,
          touched,
          validateForm,
          setErrors,
          setTouched,
          isSubmitting,
        }) => {
          const emailIsVerified = isResponsiblePersonEmailVerified || values.email_verified === true;
          const phoneIsVerified = isPhoneVerified || values.phone_verified === true;

          React.useEffect(() => {
            setFormValues(values);
          }, [values]);

          // Mirror ALL Formik values into localFormData so nothing (dob, checkboxes,
          // terms_and_conditions, etc.) is lost on refresh
          React.useEffect(() => {
            const timer = setTimeout(() => {
              setLocalFormData((prev) => ({ ...prev, ...values }));
            }, 300);
            return () => clearTimeout(timer);
          }, [values]);

          React.useEffect(() => {
            const prevCountry = prevRegisteredCountryRef.current;
            prevRegisteredCountryRef.current = values.registered_address_street_country;

            if (!values.registered_address_street_country) {
              dispatch(clearStates());
              if (prevCountry !== undefined && prevCountry) {
                setFieldValue("registered_address_street_state", "");
                setLocalFormData((prev) => ({ ...prev, registered_address_street_state: "" }));
                dispatch(setFormField({ field: "registered_address_street_state", value: "" }));
              }
              return;
            }

            if (prevCountry !== undefined && prevCountry !== values.registered_address_street_country) {
              setFieldValue("registered_address_street_state", "");
              setLocalFormData((prev) => ({ ...prev, registered_address_street_state: "" }));
              dispatch(setFormField({ field: "registered_address_street_state", value: "" }));
            }

            const timer = setTimeout(() => {
              dispatch(fetchStatesByCountry(values.registered_address_street_country));
            }, 500);

            return () => clearTimeout(timer);
          }, [values.registered_address_street_country, dispatch]);

          React.useEffect(() => {
            const fetchPrincipalStates = async () => {
              if (!values.principal_business_address_country) {
                setPrincipalStates([]);
                return;
              }

              setPrincipalStatesLoading(true);

              try {
                const result = await dispatch(
                  fetchStatesByCountry(values.principal_business_address_country)
                ).unwrap();

                setPrincipalStates(result || []);
              } catch (error) {
                setPrincipalStates([]);
              } finally {
                setPrincipalStatesLoading(false);
              }
            };

            const timer = setTimeout(fetchPrincipalStates, 500);
            return () => clearTimeout(timer);
          }, [values.principal_business_address_country, dispatch]);

          // useEffect for Responsible Person states
          React.useEffect(() => {
            const prevCountry = prevResponsiblePersonCountryRef.current;
            prevResponsiblePersonCountryRef.current = values.country;

            const fetchResponsiblePersonStates = async () => {
              if (!values.country) {
                setResponsiblePersonStates([]);
                if (prevCountry !== undefined && prevCountry) {
                  setFieldValue("state", "");
                  setLocalFormData((prev) => ({ ...prev, state: "" }));
                  dispatch(setFormField({ field: "state", value: "" }));
                }
                return;
              }

              if (prevCountry !== undefined && prevCountry !== values.country) {
                setFieldValue("state", "");
                setLocalFormData((prev) => ({ ...prev, state: "" }));
                dispatch(setFormField({ field: "state", value: "" }));
              }

              setResponsiblePersonStatesLoading(true);
              try {
                const result = await dispatch(fetchStatesByCountry(values.country)).unwrap();
                setResponsiblePersonStates(result || []);
              } catch (error) {
                setResponsiblePersonStates([]);
              } finally {
                setResponsiblePersonStatesLoading(false);
              }
            };

            const timer = setTimeout(fetchResponsiblePersonStates, 500);
            return () => clearTimeout(timer);
          }, [values.country, dispatch]);

          // useEffect for Controller states
          React.useEffect(() => {
            const prevCountry = prevControllerCountryRef.current;
            prevControllerCountryRef.current = values.controller_country;

            if (!values.controller_country) {
              setControllerStates([]);
              if (prevCountry !== undefined && prevCountry) {
                setFieldValue("controller_state", "");
                setLocalFormData((prev) => ({ ...prev, controller_state: "" }));
                dispatch(setFormField({ field: "controller_state", value: "" }));
              }
              return;
            }

            // Country actually changed (not just initial mount/auto-fill) — clear stale options/value,
            // unless this change came from "I am the controller" syncing responsible-person data
            if (prevCountry !== undefined && prevCountry !== values.controller_country) {
              setControllerStates([]);
              if (!controllerSyncFromPrimaryRef.current) {
                setFieldValue("controller_state", "");
                setLocalFormData((prev) => ({ ...prev, controller_state: "" }));
                dispatch(setFormField({ field: "controller_state", value: "" }));
              }
            }

            const fetchControllerStates = async () => {
              setControllerStatesLoading(true);

              try {
                const result = await dispatch(
                  fetchStatesByCountry(values.controller_country)
                ).unwrap();

                setControllerStates(result?.data || result || []);
              } catch (error) {
                setControllerStates([]);
              } finally {
                setControllerStatesLoading(false);
                controllerSyncFromPrimaryRef.current = false;
              }
            };

            const timer = setTimeout(fetchControllerStates, 500);
            return () => clearTimeout(timer);
          }, [values.controller_country, dispatch]);

          // DEFINE THE ZIP LOOKUP FUNCTIONS HERE where setFieldValue is available:
          const handleBusinessZipLookup = useCallback(
            async (zipCode, countryId) => {
              const country = countryOptions.find(
                (opt) => opt.value === countryId,
              );
              if (!country || !country.country_code) {
                console.log("❌ Country code not found for ID:", countryId);
                return;
              }

              setIsZipLoading(true);
              setZipApiError(null);

              try {
                const result = await dispatch(
                  fetchLocationByZip({
                    countryCode: country.country_code,
                    zipCode: zipCode,
                  }),
                ).unwrap();

                // ✅ ADD DEBUG LOG
                console.log("🔍 ZIP Lookup Result:", result);

                if (result.success) {
                  // ✅ Check if city and state exist in the response
                  if (result.city) {
                    console.log("✅ Setting city to:", result.city);
                    setFieldValue(
                      "registered_address_street_city",
                      result.city,
                    );
                    toast.success(`City auto-filled: ${result.city}`, {
                      autoClose: 2000,
                    });
                  } else {
                    console.log("⚠️ No city found in response");
                  }

                  if (result.state) {
                    console.log("✅ Setting state to:", result.state);
                    setFieldValue(
                      "registered_address_street_state",
                      result.state,
                    );
                    toast.success(`State auto-filled: ${result.state}`, {
                      autoClose: 2000,
                    });
                  } else {
                    console.log("⚠️ No state found in response");
                  }

                  // Optional: Show a combined toast
                  if (result.city && result.state) {
                    toast.success(
                      `Auto-filled: ${result.city}, ${result.state}`,
                      { autoClose: 2000 },
                    );
                  }
                } else {
                  console.log("❌ ZIP lookup failed:", result.message);
                  toast.warning(
                    `Could not auto-fill location for ZIP code: ${zipCode}`,
                    { autoClose: 3000 },
                  );
                }
              } catch (error) {
                console.log("❌ ZIP lookup failed:", error);
                // toast.warning(`Invalid ZIP code or service unavailable`, {
                //   autoClose: 3000,
                // });
              } finally {
                setIsZipLoading(false);
              }
            },
            [dispatch, countryOptions, setFieldValue],
          );

          const handlePrincipalZipLookup = useCallback(
            async (zipCode, countryId) => {
              const country = countryOptions.find(
                (opt) => opt.value === countryId,
              );
              if (!country || !country.country_code) return;

              setIsZipLoading(true);
              setZipApiError(null);

              try {
                const result = await dispatch(
                  fetchLocationByZip({
                    countryCode: country.country_code,
                    zipCode: zipCode,
                  }),
                ).unwrap();

                if (result.success) {
                  if (result.city) {
                    setFieldValue("principal_business_address_city", result.city);
                    toast.success(`City auto-filled: ${result.city}`, { autoClose: 2000 });
                  }
                  if (result.state) {
                    setFieldValue("principal_business_address_state", result.state);
                    toast.success(`State auto-filled: ${result.state}`, { autoClose: 2000 });
                  }
                } else {
                  toast.warning(`Could not auto-fill location for ZIP code: ${zipCode}`, { autoClose: 3000 });
                }
              } catch (error) {
                // toast.warning(`Invalid ZIP code or service unavailable`, { autoClose: 3000 });
              } finally {
                setIsZipLoading(false);
              }
            },
            [dispatch, countryOptions, setFieldValue],
          );

          const handleResponsiblePersonZipLookup = useCallback(
            async (zipCode, countryId) => {
              const country = countryOptions.find(
                (opt) => opt.value === countryId,
              );
              if (!country || !country.country_code) return;

              setIsZipLoading(true);
              setZipApiError(null);

              try {
                const result = await dispatch(
                  fetchLocationByZip({
                    countryCode: country.country_code,
                    zipCode: zipCode,
                  }),
                ).unwrap();

                console.log("🔍 Responsible Person ZIP Lookup Result:", result);

                if (result.success) {
                  if (result.city) {
                    setFieldValue("city", result.city);
                    toast.success(`City auto-filled: ${result.city}`, {
                      autoClose: 2000,
                    });
                  }
                  if (result.state) {
                    setFieldValue("state", result.state);
                    toast.success(`State auto-filled: ${result.state}`, {
                      autoClose: 2000,
                    });
                  }
                  if (result.city && result.state) {
                    toast.success(
                      `Auto-filled: ${result.city}, ${result.state}`,
                      {
                        autoClose: 2000,
                      },
                    );
                  }
                } else {
                  toast.warning(
                    `Could not auto-fill location for ZIP code: ${zipCode}`,
                    {
                      autoClose: 3000,
                    },
                  );
                }
              } catch (error) {
                console.log("❌ ZIP lookup failed:", error);
                // toast.warning(`Invalid ZIP code or service unavailable`, {
                //   autoClose: 3000,
                // });
              } finally {
                setIsZipLoading(false);
              }
            },
            [dispatch, countryOptions, setFieldValue],
          );

          const handleControllerZipLookup = useCallback(
            async (zipCode, countryId) => {
              const country = countryOptions.find(
                (opt) => opt.value === countryId,
              );
              if (!country || !country.country_code) return;

              setIsZipLoading(true);
              setZipApiError(null);

              try {
                const result = await dispatch(
                  fetchLocationByZip({
                    countryCode: country.country_code,
                    zipCode: zipCode,
                  }),
                ).unwrap();

                console.log("🔍 Controller ZIP Lookup Result:", result);

                if (result.success) {
                  if (result.city) {
                    setFieldValue("controller_city", result.city);
                    toast.success(
                      `Controller city auto-filled: ${result.city}`,
                      {
                        autoClose: 2000,
                      },
                    );
                  }
                  if (result.state) {
                    setFieldValue("controller_state", result.state);
                    toast.success(
                      `Controller state auto-filled: ${result.state}`,
                      {
                        autoClose: 2000,
                      },
                    );
                  }
                  if (result.city && result.state) {
                    toast.success(
                      `Controller address auto-filled: ${result.city}, ${result.state}`,
                      { autoClose: 2000 },
                    );
                  }
                } else {
                  toast.warning(
                    `Could not auto-fill location for controller ZIP code: ${zipCode}`,
                    { autoClose: 3000 },
                  );
                }
              } catch (error) {
                console.log("❌ ZIP lookup failed:", error);
                // toast.warning(`Invalid ZIP code or service unavailable`, {
                //   autoClose: 3000,
                // });
              } finally {
                setIsZipLoading(false);
              }
            },
            [dispatch, countryOptions, setFieldValue],
          );

          React.useEffect(() => {
            setFormValues(values);
          }, [values]);

          const shouldShowSSNField = isNamedAccount && values.country === 186;

          const resolveApiFieldName = useCallback((fieldId) => {
            const fieldMapping = {
              // Step 1 - Business Information
              institution_account_type_id: 'institution_account_type_id',
              institution_type_id: 'institution_type_id',
              institution_name: 'institution_name',
              registration_number: 'registration_number',
              business_alias: 'business_alias',
              business_type: 'business_type',
              industry_type_vertical: "industry_type_vertical_id",
              industry_type: 'industry_type',
              ein: 'ein',
              naice_code: 'naice_code',
              business_email: 'business_email',
              business_website: 'business_website',
              date_incorporation: 'date_incorporation',
              annual_equivalent_amount: 'annual_equivalent_amount',
              annual_equivalent_amount_currency: 'annual_equivalent_amount_currency',
              purpose_of_account: 'purpose_of_account',
              no_of_trading_names: 'no_of_trading_names',
              trading_names_list: 'trading_names_list',
              business_website_social_media: 'business_website_social_media',
              trust_purpose: 'trust_purpose',
              tax_id_type_id: 'tax_id_type_id',
              tax_id_type_other: 'tax_id_type_other',
              tax_id: 'tax_id',
              business_model_overview: 'business_model_overview',
              business_size: 'business_size',
              high_risk_countries: 'high_risk_countries',
              specify_high_risk_countries: 'specify_high_risk_countries',
              conducting_payment_activities: 'conducting_payment_activities',
              employees_number: 'employees_number',
              reason_for_payments: 'reason_for_payments',
              product_services_required: 'product_services_required',
              beneficiary_types: 'beneficiary_types',
              beneficiary_types_other: 'beneficiary_types_other',
              beneficiary_industries_top_5: 'beneficiary_industries_top_5',
              expected_frequency_payments_out: 'expected_frequency_payments_out',
              expected_avg_payments_out_currency: 'expected_avg_payments_out_currency',
              expected_avg_payments_out_amount: 'expected_avg_payments_out_amount',
              sender_types: 'sender_types',
              sender_types_other: 'sender_types_other',
              sender_industries_top_5: 'sender_industries_top_5',
              customer_receiving_funds_countries: 'customer_receiving_funds_countries',
              customer_sending_countries: 'customer_sending_countries',
              expected_frequency_payments_in: 'expected_frequency_payments_in',
              expected_avg_payments_in_currency: 'expected_avg_payments_in_currency',
              expected_avg_payments_in_amount: 'expected_avg_payments_in_amount',
              registered_address_street_country: 'registered_address_street_country',
              registered_address_street_zip: 'registered_address_street_zip',
              registered_address_street_1: 'registered_address_street_1',
              registered_address_street_2: 'registered_address_street_2',
              registered_address_street_city: 'registered_address_street_city',
              registered_address_street_state: 'registered_address_street_state',
              registered_business_address_apartment_unit_no: 'registered_business_address_apartment_unit_no',
              registered_business_address_suburb: 'registered_business_address_suburb',
              same_as_registered_address: 'same_as_registered_address',
              principal_business_address_region_id: 'principal_business_address_region_id',
              principal_business_address_country: 'principal_business_address_country',
              principal_business_address_postal_code: 'principal_business_address_postal_code',
              principal_business_street: 'principal_business_street',
              principal_business_address_city: 'principal_business_address_city',
              principal_business_address_state: 'principal_business_address_state',
              principal_business_address_apartment_unit_no: 'principal_business_address_apartment_unit_no',
              principal_business_address_suburb: 'principal_business_address_suburb',
              pep_associated: 'is_pep_associated',

              // Step 2 - Responsible Person Information
              first_name: 'first_name',
              last_name: 'last_name',
              email: 'email',
              mobilenumber_countrycode: 'mobilenumber_countrycode',
              mobile_number: 'mobile_number',
              password: 'password',
              confirm_password: 'confirm_password',
              resident_country: 'resident_country',
              nationality: 'nationality',
              country: 'country',
              state: 'state',
              city: 'city',
              street_address_1: 'street_address_1',
              zip_code: 'zip_code',
              gender: 'gender',
              dob: 'dob',
              designation: 'designation',
              responsible_person_occupation: 'responsible_person_occupation',
              isco_code_id: 'isco_code_id',
              doc_type: 'doc_type',
              doc_id: 'doc_id',
              doc_country: 'doc_country',
              document_issue_state: 'document_issue_state',
              id_issued_date: 'id_issued_date',
              terms_and_conditions: 'terms',

              // Step 3 - Controller Information
              controller_first_name: 'controllerFirstName',
              controller_middle_name: 'controller_middle_name',
              controller_last_name: 'controllerLastName',
              controller_email: 'controller_email',
              controller_password: 'controller_password',
              controller_confirm_password: 'controller_confirm_password',
              controller_resident_country: 'resident_country',
              controller_nationality: 'controllerNationality',
              controller_mobilenumber_countrycode: 'controller_mobilenumber_countrycode',
              controller_mobile_number: 'controller_mobile_number',
              controller_country: 'controller_  country',
              controller_zip_code: 'controllerZipCode',
              controller_state: 'state',
              controller_city: 'city',
              controller_street_address_1: 'street_address_1',
              controller_street_address_2: 'controller_street_address_2',
              controller_gender: 'gender',
              controller_dob: 'dob',
              controller_designation: 'controller_designation',
              controller_doc_type: 'controller_doc_type',
              controller_doc_id: 'controller_doc_id',
              controller_doc_country: 'id_issue_country_id',
              doc_state: 'doc_state',
              controllerHouseNumber: 'controllerApartmentUnitNumber',
              percentage_of_shares: 'controller_percentage_of_shares',
              suburb: 'suburb',
              controller_past_nationalities: 'controller_past_nationalities',
              aliases: 'aliases',
              director_role_id: 'director_role_id',
              has_nominees: 'nominees',
              customer_controller_nominees: 'customer_controller_nominees',

              // Step 4 - Owner Information
              owner_role_id: 'owner_role_id',
              owner_nationality_id: 'owner_nationality_id',
              owner_phone_number: 'owner_phone_number',
              owner_first_name: 'owner_first_name',
              owner_last_name: 'owner_last_name',
              doc_country: 'doc_country',
              doc_id: 'doc_id',
              ownership_percentage: 'ownership_percentage',
              owner_dob: 'owner_dob',
              owner_resident_country_id: 'owner_resident_country_id',
              owner_apartment_unit: 'owner_apartment_unit',
              owner_zip_code: 'owner_zip_code',
              owner_gender_id: 'owner_gender_id',
              owner_state: 'owner_state',
              owner_city: 'owner_city',
              owner_street_address_1: 'owner_street_address_1',
              owner_doc_state: 'owner_doc_state',
              owner_email: 'owner_email',
              owner_phone_number_country_code: 'owner_phone_number_country_code',
              owner_if: 'owner_if',
              owner_type: 'owner_type',

            };

            const mappedField = fieldMapping[fieldId] || fieldId;
            return mappedField;
          }, []);
          const valuesRef = useRef(values);
          valuesRef.current = values;

          const RequiredFormField = useCallback(
            (props) => {
              const apiKey = resolveApiFieldName(props.id);
              const fieldConfig = mandatoryFieldsMap[apiKey];
              const isMandatory = isFieldMandatory(apiKey, valuesRef.current);

              const minLen = fieldConfig?.minimumLength ?? undefined;
              const maxLen = fieldConfig?.maximumLength ?? undefined;

              return (
                <FormField
                  {...props}
                  required={isMandatory}
                  minLength={minLen || undefined}
                  maxLength={maxLen || undefined}
                  // If min or max length is configured, pass an indicator:
                  lengthHint={
                    minLen || maxLen
                      ? [
                        minLen ? `Min: ${minLen}` : null,
                        maxLen ? `Max: ${maxLen}` : null,
                      ]
                        .filter(Boolean)
                        .join(" | ")
                      : null
                  }
                />
              );
            },
            [isFieldMandatory, resolveApiFieldName, mandatoryFieldsMap],
          );

          const RequiredCustomSelect = useCallback(
            (props) => (
              <CustomSelect
                {...props}
                required={isFieldMandatory(resolveApiFieldName(props.id), valuesRef.current)}
              />
            ),
            [isFieldMandatory, resolveApiFieldName],
          );

          const RequiredMark = useCallback(
            ({ fieldName }) =>
              isFieldMandatory(resolveApiFieldName(fieldName), valuesRef.current) ? (
                <span className="text-red-500 ml-1">*</span>
              ) : null,
            [isFieldMandatory, resolveApiFieldName],
          );

          // Debug log for field visibility
          console.log("🎯 FIELD VISIBILITY DEBUG:", {
            isNamedAccount,
            remittanceOnlyAccepted,
            shouldShowBusinessFields: isNamedAccount || remittanceOnlyAccepted,
            showBusinessAliasField,
            showBusinessTypeField,
            showEINField,
            showNAICSField,
            valuesHasBusinessAlias: !!values.business_alias,
            valuesHasBusinessType: !!values.business_type,
            valuesHasEIN: !!values.ein,
            valuesHasNAICS: !!values.naice_code,
          });

          return (
            <Form className="space-y-6">
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <div key={step} className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= step
                          ? "bg-blue-600 text-white"
                          : "bg-gray-200 text-gray-600"
                          }`}
                      >
                        {step}
                      </div>
                      <span className="text-xs mt-1">Step {step}</span>
                    </div>
                  ))}
                </div>
                <div className="w-full bg-gray-200 h-2 rounded-full">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(currentStep / 5) * 100}%` }}
                  ></div>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {currentStep === 1 && (
                  <motion.div
                    key="step1"
                    variants={stepVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ duration: 0.5 }}
                    className="bg-white p-6 rounded-lg shadow-sm"
                  >
                    <h2 className="text-xl font-semibold mb-4">
                      Business Information
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      {/* Institution Account Type */}
                      <div>
                        <RequiredCustomSelect
                          id="institution_account_type_id"
                          label="Institution Account Type"
                          name="institution_account_type_id"
                          options={institutionAccountTypeOptions}
                          onChange={(option) => {
                            if (option) {
                              const value = option.value;
                              setFieldValue("institution_account_type_id", value);
                              setLocalFormData((prev) => ({
                                ...prev,
                                institution_account_type_id: value,
                              }));
                              dispatch(setSelectedInstitutionAccountTypeId(value));
                              dispatch(
                                setFormField({
                                  field: "institution_account_type_id",
                                  value: value,
                                })
                              );
                            }
                          }}
                          value={institutionAccountTypeOptions.find(
                            (opt) => opt.value === values.institution_account_type_id
                          )}
                          onBlur={handleBlur}
                          touched={touched.institution_account_type_id}
                          error={errors.institution_account_type_id}
                          isLoading={institutionAccountTypesLoading}
                          placeholder="Select institution account type..."
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Select the account type that best describes your institution
                        </p>
                      </div>

                      {/* Institution Type - Side by side */}
                      <div>
                        <RequiredCustomSelect
                          id="institution_type_id"
                          label="Institution Type"
                          name="institution_type_id"
                          options={institutionTypeOptions}
                          onChange={(option) => {
                            if (option) {
                              const value = option.value;
                              setFieldValue("institution_type_id", value);
                              setLocalFormData((prev) => ({
                                ...prev,
                                institution_type_id: value,
                              }));
                              dispatch(
                                setFormField({
                                  field: "institution_type_id",
                                  value: value,
                                })
                              );
                            }
                          }}
                          value={institutionTypeOptions.find(
                            (opt) => opt.value === values.institution_type_id
                          )}
                          onBlur={handleBlur}
                          touched={touched.institution_type_id}
                          error={errors.institution_type_id}
                          isLoading={!institutionTypes || institutionTypes.length === 0}
                          placeholder="Select institution type..."
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Select the type that best describes your institution
                        </p>
                      </div>
                    </div>

                    {/* Business Name and Registration Number on same row */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <RequiredFormField
                        id="institution_name"
                        label="Business Name"
                        name="institution_name"
                        value={values.institution_name || ""}
                        onChange={enhancedHandleChange(
                          "institution_name",
                          setFieldValue,
                          setBusinessInstitutionName,
                        )}
                        onBlur={handleBlur}
                        onFocus={() => setActiveField("institution_name")}
                        touched={touched.institution_name}
                        error={errors.institution_name}
                        activeField={activeField}
                        fieldStyles={FIELD_STYLES}
                      />
                      <RequiredFormField
                        id="registration_number"
                        label="Registration Number"
                        name="registration_number"
                        value={values.registration_number || ""}
                        onChange={enhancedHandleChange(
                          "registration_number",
                          setFieldValue,
                        )}
                        onBlur={handleBlur}
                        onFocus={() => setActiveField("registration_number")}
                        touched={touched.registration_number}
                        error={errors.registration_number}
                        activeField={activeField}
                        fieldStyles={FIELD_STYLES}
                      />
                    </div>

                    {/* Business Alias and Business Type on same row - FIXED CONDITION */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* Business Alias - Always show if either condition is true */}
                      {(isNamedAccount || remittanceOnlyAccepted) && (
                        <RequiredFormField
                          id="business_alias"
                          label="Business Alias"
                          name="business_alias"
                          value={values.business_alias || ""}
                          onChange={enhancedHandleChange(
                            "business_alias",
                            setFieldValue,
                            setBusinessAlias,
                          )}
                          onBlur={handleBlur}
                          onFocus={() => setActiveField("business_alias")}
                          touched={touched.business_alias}
                          error={errors.business_alias}
                          activeField={activeField}
                          placeholder="Unique business identifier"
                          fieldStyles={FIELD_STYLES}
                        />
                      )}

                      {/* Business Type - Always show if either condition is true */}
                      {(isNamedAccount || remittanceOnlyAccepted) && (
                        <RequiredCustomSelect
                          id="business_type"
                          label="Business Type"
                          options={businessTypeOptions}
                          onChange={enhancedSelectChange(
                            "business_type",
                            setFieldValue,
                            setBusinessInstitutionBusinessType,
                          )}
                          value={businessTypeOptions.find(
                            (opt) => opt.value === values.business_type,
                          )}
                          touched={touched.business_type}
                          error={errors.business_type}
                        />
                      )}
                    </div>

                    {/* Industry Type Vertical and Industry Type - Side by side */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <RequiredCustomSelect
                        id="industry_type_vertical"
                        label="Industry Type Vertical"
                        name="industry_type_vertical"
                        value={
                          industryTypeVerticalOptions.find(
                            (opt) =>
                              String(opt.value) ===
                              String(values.industry_type_vertical)
                          ) || null
                        }
                        onChange={(option) => {
                          const verticalId = option?.value ?? "";
                          setFieldValue("industry_type_vertical", verticalId);
                          setFieldValue("industry_type", "");
                          setLocalFormData((prev) => ({
                            ...prev,
                            industry_type_vertical: verticalId,
                            industry_type: "",
                          }));
                          dispatch(
                            setFormField({
                              field: "industry_type_vertical",
                              value: verticalId,
                            })
                          );
                          dispatch(
                            setFormField({
                              field: "industry_type",
                              value: "",
                            })
                          );

                          loadIndustryTypes(
                            verticalId !== "" ? verticalId : null,
                          );
                        }}
                        onBlur={handleBlur}
                        options={industryTypeVerticalOptions}
                        isLoading={industryTypeVerticalsLoading}
                        isClearable={true}
                        touched={touched.industry_type_vertical}
                        error={errors.industry_type_vertical}
                        placeholder="Select Industry Type Vertical"
                      />

                      <RequiredCustomSelect
                        id="industry_type"
                        label="Industry Type"
                        name="industry_type"
                        value={
                          industryTypesByVerticalLoading
                            ? null
                            : (values.industry_type_vertical
                              ? activeIndustryTypeOptions
                              : industryTypeOptions
                            ).find(
                              (opt) =>
                                opt.value === values.industry_type?.toString()
                            ) || null
                        }
                        onChange={enhancedSelectChange(
                          "industry_type",
                          setFieldValue,
                        )}
                        onBlur={handleBlur}
                        options={
                          industryTypesByVerticalLoading
                            ? []
                            : values.industry_type_vertical
                              ? activeIndustryTypeOptions
                              : industryTypeOptions
                        }
                        isDisabled={industryTypesByVerticalLoading}
                        isLoading={industryTypesByVerticalLoading}
                        isClearable={true}
                        touched={touched.industry_type}
                        error={errors.industry_type}
                        placeholder={
                          industryTypesByVerticalLoading
                            ? "Loading industry types..."
                            : "Select Industry Type"
                        }
                      />
                    </div>

                    {/* Annual Equivalent Amount Currency */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <RequiredCustomSelect
                        id="annual_equivalent_amount_currency"
                        label="Annual Equivalent Amount Currency"
                        options={currencyOptions}
                        onChange={(option) => {
                          if (option) {
                            setFieldValue("annual_equivalent_amount_currency", option.value);
                            setLocalFormData((prev) => ({
                              ...prev,
                              annual_equivalent_amount_currency: option.value,
                            }));
                            dispatch(setSelectedTransactionCurrency(option.value));
                          }
                        }}
                        value={currencyOptions.find(
                          (opt) => opt.value === values.annual_equivalent_amount_currency
                        )}
                        onBlur={handleBlur}
                        touched={touched.annual_equivalent_amount_currency}
                        error={errors.annual_equivalent_amount_currency}
                        placeholder="Select currency"
                        isLoading={transactionCurrenciesLoading}
                      />
                    </div>

                    {/* Annual Equivalent Amount and Purpose of Account - Side by side */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <RequiredFormField
                        id="annual_equivalent_amount"
                        label="Annual Equivalent Amount"
                        name="annual_equivalent_amount"
                        type="text"
                        value={values.annual_equivalent_amount || ""}
                        onChange={enhancedHandleChange(
                          "annual_equivalent_amount",
                          setFieldValue,
                        )}
                        onBlur={handleBlur}
                        onFocus={() => setActiveField("annual_equivalent_amount")}
                        touched={touched.annual_equivalent_amount}
                        error={errors.annual_equivalent_amount}
                        placeholder="e.g., 1000000.00"
                        activeField={activeField}
                        fieldStyles={FIELD_STYLES}
                      />

                      <RequiredFormField
                        id="purpose_of_account"
                        label="Purpose of Account"
                        name="purpose_of_account"
                        as="textarea"
                        rows={4}
                        value={values.purpose_of_account || ""}
                        onChange={(e) => handlePurposeOfAccountChange(e, setFieldValue)}
                        onBlur={handleBlur}
                        onFocus={() => setActiveField("purpose_of_account")}
                        touched={touched.purpose_of_account}
                        error={errors.purpose_of_account}
                        placeholder="e.g., Business transactions, International payments, Investment management"
                        activeField={activeField}
                        fieldStyles={FIELD_STYLES}
                      />

                      <div>
                        <RequiredCustomSelect
                          id="no_of_trading_names"
                          label="Number of Trading Names"
                          options={[
                            { value: 0, label: "0" },
                            { value: 1, label: "1" },
                            { value: 2, label: "2" },
                            { value: 3, label: "3" },
                            { value: 4, label: "4" },
                            { value: 5, label: "5" },
                            { value: 6, label: "6" },
                            { value: 7, label: "7" },
                            { value: 8, label: "8" },
                            { value: 9, label: "9" },
                            { value: 10, label: "10" },
                          ]}
                          onChange={(option) => {
                            const count = option ? Number(option.value) : 0;
                            const tradingList = count > 0 ? Array(count).fill("") : [];

                            setFieldValue("no_of_trading_names", count);
                            setFieldValue("trading_names_list", tradingList);
                            setLocalFormData((prev) => ({
                              ...prev,
                              no_of_trading_names: count,
                              trading_names_list: tradingList,
                            }));
                          }}
                          value={
                            values.no_of_trading_names !== undefined && values.no_of_trading_names !== null && values.no_of_trading_names !== ""
                              ? { value: Number(values.no_of_trading_names), label: values.no_of_trading_names.toString() }
                              : null
                          }
                          onBlur={handleBlur}
                          touched={touched.no_of_trading_names}
                          error={errors.no_of_trading_names}
                          placeholder="Select number of trading names..."
                          isLoading={false}
                          isClearable={true}
                        />
                        {/* <p className="text-xs text-gray-500 mt-1">
                            Select how many trading names your business operates under 
                          </p> */}
                      </div>

                      {/* Dynamic Trading Names Input Fields - Plain text fields, no icons */}
                      {values.no_of_trading_names > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: -20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200"
                        >
                          <h4 className="text-md font-medium text-gray-800 mb-4">
                            Trading Names
                          </h4>

                          <div className="space-y-3">
                            {[...Array(values.no_of_trading_names)].map((_, index) => (
                              <motion.div
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.2, delay: index * 0.05 }}
                              >
                                <FormField
                                  id={`trading_name_${index}`}
                                  label={`Trading Name ${index + 1}`}
                                  name={`trading_names_list[${index}]`}
                                  value={values.trading_names_list?.[index] || ""}
                                  onChange={(e) => {
                                    const updatedList = [...(values.trading_names_list || [])];
                                    updatedList[index] = e.target.value;
                                    setFieldValue("trading_names_list", updatedList);
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      trading_names_list: updatedList,
                                    }));
                                  }}
                                  onBlur={handleBlur}
                                  onFocus={() => setActiveField(`trading_name_${index}`)}
                                  touched={touched.trading_names_list?.[index]}
                                  error={errors.trading_names_list?.[index]}
                                  required={false}
                                  placeholder={`Enter trading name ${index + 1}`}
                                  activeField={activeField}
                                  fieldStyles={FIELD_STYLES}
                                />
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      <div>
                        <RequiredFormField
                          id="business_website_social_media"
                          label="Social Media or Website "
                          name="business_website_social_media"
                          value={values.business_website_social_media || ""}
                          onChange={enhancedHandleChange("business_website_social_media", setFieldValue)}
                          onBlur={handleBlur}
                          onFocus={() => setActiveField("business_website_social_media")}
                          touched={touched.business_website_social_media}
                          error={errors.business_website_social_media}
                          placeholder="https://www.example.com or @socialmediahandle"
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                        {/* <p className="text-xs text-gray-500 mt-1">
                            Enter your company website URL or social media profile link
                          </p> */}
                      </div>

                      {values.institution_type_id && (
                        (() => {
                          const selectedInstitutionType = institutionTypeOptions.find(
                            opt => opt.value === values.institution_type_id
                          );
                          const isTrustType = selectedInstitutionType?.label?.toLowerCase() === 'trust';

                          return isTrustType ? (
                            <div>
                              <RequiredFormField
                                id="trust_purpose"
                                label="Purpose of the Trust Account"
                                name="trust_purpose"
                                as="textarea"
                                rows={3}
                                value={values.trust_purpose || ""}
                                onChange={enhancedHandleChange("trust_purpose", setFieldValue)}
                                onBlur={handleBlur}
                                onFocus={() => setActiveField("trust_purpose")}
                                touched={touched.trust_purpose}
                                error={errors.trust_purpose}
                                placeholder="Please describe the purpose of this trust account"
                                activeField={activeField}
                                fieldStyles={FIELD_STYLES}
                              />
                              {/* <p className="text-xs text-gray-500 mt-1">
                                    Provide information about the trust's purpose, beneficiaries, and intended use 
                                  </p> */}
                            </div>
                          ) : null;
                        })()
                      )}

                      {/* Tax Type, Optional "Other", and Tax ID */}
                      <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                        {/* 1. Tax Type Dropdown (Always Column 1) */}
                        <div className="space-y-2">
                          <label
                            htmlFor="tax_id_type_id"
                            className="block text-sm font-medium text-gray-700"
                          >
                            Tax Type
                            <RequiredMark fieldName="tax_id_type_id" />
                          </label>
                          <Select
                            inputId="tax_id_type_id"
                            name="tax_id_type_id"
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            isLoading={taxIdTypesLoading}
                            options={[
                              ...taxIdTypes.map((type) => ({
                                value: type.id ?? type.code ?? type.name,
                                label: type.name || type.label || type.code,
                              })),
                              { value: "other", label: "Other" },
                            ]}
                            value={
                              [
                                ...taxIdTypes.map((type) => ({
                                  value: type.id ?? type.code ?? type.name,
                                  label: type.name || type.label || type.code,
                                })),
                                { value: "other", label: "Other" },
                              ].find(
                                (opt) =>
                                  String(opt.value) === String(values.tax_id_type_id)
                              ) || null
                            }
                            onChange={(option) => {
                              const val = option?.value ?? "";
                              setFieldValue("tax_id_type_id", val);
                              setLocalFormData((prev) => ({
                                ...prev,
                                tax_id_type_id: val,
                                ...(val !== "other" ? { tax_id_type_other: "" } : {}),
                              }));
                              dispatch(setFormField({ field: "tax_id_type_id", value: val }));
                              if (val !== "other") {
                                setFieldValue("tax_id_type_other", "");
                                dispatch(setFormField({ field: "tax_id_type_other", value: "" }));
                              }
                            }}
                            onBlur={handleBlur}
                            placeholder={
                              taxIdTypesLoading ? "Loading tax types..." : "Select Tax Type..."
                            }
                            styles={{
                              control: (base) => ({
                                ...base,
                                minHeight: "50px",
                                borderColor:
                                  touched.tax_id_type_id && errors.tax_id_type_id
                                    ? "#ef4444"
                                    : "#d1d5db",
                                borderRadius: "0.5rem",
                                padding: "0.25rem 0.5rem",
                                fontSize: "0.875rem",
                                "&:hover": {
                                  borderColor:
                                    touched.tax_id_type_id && errors.tax_id_type_id
                                      ? "#ef4444"
                                      : "#9ca3af",
                                },
                              }),
                              placeholder: (base) => ({
                                ...base,
                                fontSize: "0.875rem",
                                color: "#6b7280",
                              }),
                              menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                              option: (base, state) => ({
                                ...base,
                                fontSize: "0.875rem",
                                backgroundColor: state.isSelected
                                  ? "#3b82f6"
                                  : state.isFocused
                                    ? "#eff6ff"
                                    : "white",
                                color: state.isSelected ? "white" : "#1f2937",
                              }),
                            }}
                          />
                          {touched.tax_id_type_id && errors.tax_id_type_id && (
                            <div className="text-red-500 text-xs mt-1 flex items-center">
                              <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                              {errors.tax_id_type_id}
                            </div>
                          )}
                        </div>

                        {/* 2. Conditional "Other" Input (Sits to the right of Tax Type in Column 2) */}
                        {values.tax_id_type_id === "other" && (
                          <RequiredFormField
                            id="tax_id_type_other"
                            label="Specify Tax Type"
                            name="tax_id_type_other"
                            value={values.tax_id_type_other || ""}
                            onChange={enhancedHandleChange("tax_id_type_other", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("tax_id_type_other")}
                            touched={touched.tax_id_type_other}
                            error={errors.tax_id_type_other}
                            placeholder="Enter tax type"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        )}

                        {/* 3. Tax ID (Sits beside Tax Type by default; drops below when "Other" is active) */}
                        <div>
                          <RequiredFormField
                            id="tax_id"
                            label="Tax ID"
                            name="tax_id"
                            value={values.tax_id || ""}
                            onChange={enhancedHandleChange("tax_id", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("tax_id")}
                            touched={touched.tax_id}
                            error={errors.tax_id}
                            placeholder="Enter your Tax ID"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>
                      </div>

                      {/* NEW: PEP Associated Field */}
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Are you PEP (Politically Exposed Person) associated?
                          <RequiredMark fieldName="pep_associated" />
                        </label>
                        <div className="flex items-center space-x-6">
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="pep_associated"
                              value="1"
                              checked={pepAssociated === "1"}
                              onChange={(e) => {
                                const value = e.target.value;
                                setPepAssociated(value);
                                setFieldValue("pep_associated", value);

                                if (value === "1") {
                                  setShowPepPopup(true);
                                }
                              }}
                              className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm text-gray-700">Yes</span>
                          </label>
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="pep_associated"
                              value="0"
                              checked={pepAssociated === "0"}
                              onChange={(e) => {
                                const value = e.target.value;
                                setPepAssociated(value);
                                setFieldValue("pep_associated", value);
                                setShowPepPopup(false);
                              }}
                              className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm text-gray-700">No</span>
                          </label>
                        </div>
                        {touched.pep_associated && errors.pep_associated && (
                          <div className="text-red-500 text-xs mt-1 flex items-center">
                            <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                            {errors.pep_associated}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Business Payment Information */}
                    <div className="mt-8">
                      <h3 className="text-lg font-medium mb-4 text-blue-600 border-b border-blue-200 pb-2">
                        Business Payment Information
                      </h3>

                      <div className="space-y-6">
                        {/* Business Model Overview */}
                        <div>
                          <RequiredFormField
                            id="business_model_overview"
                            label="Business Model Overview"
                            name="business_model_overview"
                            as="textarea"
                            rows={4}
                            value={values.business_model_overview || ""}
                            onChange={enhancedHandleChange(
                              "business_model_overview",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("business_model_overview")}
                            touched={touched.business_model_overview}
                            error={errors.business_model_overview}
                            activeField={activeField}
                            placeholder="Describe your business model"
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>

                        {/* Business Size and High Risk Countries */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <RequiredCustomSelect
                            id="business_size"
                            label="Business Size"
                            options={[
                              { value: "startup", label: "Startup" },
                              { value: "small", label: "Small" },
                              { value: "medium", label: "Medium" },
                              { value: "large", label: "Large" },
                              { value: "enterprise", label: "Enterprise" },
                            ]}
                            onChange={enhancedSelectChange("business_size", setFieldValue)}
                            value={[
                              { value: "startup", label: "Startup" },
                              { value: "small", label: "Small" },
                              { value: "medium", label: "Medium" },
                              { value: "large", label: "Large" },
                              { value: "enterprise", label: "Enterprise" },
                            ].find((opt) => opt.value === values.business_size)}
                            touched={touched.business_size}
                            error={errors.business_size}
                            placeholder="Select business size"
                          />

                          {/* High Risk Countries Involved */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              High Risk Countries Involved
                              <RequiredMark fieldName="high_risk_countries" />
                            </label>
                            <div className="flex items-center space-x-4 mb-4">
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="radio"
                                  name="high_risk_countries"
                                  value="1"
                                  checked={values.high_risk_countries === 1}
                                  onChange={(e) => {
                                    const value = parseInt(e.target.value);
                                    setFieldValue("high_risk_countries", value);
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      high_risk_countries: value,
                                      specify_high_risk_countries:
                                        value === 0 ? [] : prev.specify_high_risk_countries,
                                    }));
                                    dispatch(
                                      setFormField({
                                        field: "high_risk_countries",
                                        value,
                                      }),
                                    );
                                  }}
                                  className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="ml-2 text-sm text-gray-700">Yes</span>
                              </label>
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="radio"
                                  name="high_risk_countries"
                                  value="0"
                                  checked={values.high_risk_countries === 0}
                                  onChange={(e) => {
                                    const value = parseInt(e.target.value);
                                    setFieldValue("high_risk_countries", value);
                                    setFieldValue("specify_high_risk_countries", []);
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      high_risk_countries: value,
                                      specify_high_risk_countries: [],
                                    }));
                                    dispatch(
                                      setFormField({
                                        field: "high_risk_countries",
                                        value,
                                      }),
                                    );
                                    dispatch(
                                      setFormField({
                                        field: "specify_high_risk_countries",
                                        value: [],
                                      }),
                                    );
                                  }}
                                  className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="ml-2 text-sm text-gray-700">No</span>
                              </label>
                            </div>

                            {/* Conditional multi-select for specifying high risk countries */}
                            {values.high_risk_countries === 1 && (
                              <div className="mt-3">
                                <RequiredCustomSelect
                                  id="specify_high_risk_countries"
                                  label="Specify High Risk Countries"
                                  options={countryOptions}
                                  isMulti={true}
                                  onChange={(selectedOptions) => {
                                    // Extract just the IDs/values from selected options
                                    const selectedIds = selectedOptions
                                      ? selectedOptions.map((opt) => opt.value)
                                      : [];

                                    // Set the field value as an array of IDs
                                    setFieldValue("specify_high_risk_countries", selectedIds);

                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      specify_high_risk_countries: selectedIds,
                                    }));

                                    dispatch(
                                      setFormField({
                                        field: "specify_high_risk_countries",
                                        value: selectedIds,
                                      }),
                                    );
                                  }}
                                  value={countryOptions.filter((opt) =>
                                    values.specify_high_risk_countries?.includes(opt.value),
                                  )}
                                  onBlur={handleBlur}
                                  touched={touched.specify_high_risk_countries}
                                  error={errors.specify_high_risk_countries}
                                  placeholder="Select high risk countries..."
                                  isLoading={countriesLoading}
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Conducting Payment Activities */}
                        <div>
                          <RequiredFormField
                            id="conducting_payment_activities"
                            label="Conducting Payment Activities"
                            name="conducting_payment_activities"
                            as="textarea"
                            rows={3}
                            value={values.conducting_payment_activities || ""}
                            onChange={enhancedHandleChange(
                              "conducting_payment_activities",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("conducting_payment_activities")}
                            touched={touched.conducting_payment_activities}
                            error={errors.conducting_payment_activities}
                            activeField={activeField}
                            placeholder="Describe your payment activities"
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>

                        {/* Employees Number - USING YOUR DYNAMIC API */}
                        <div>
                          <RequiredCustomSelect
                            id="employees_number"
                            label="Number of Employees"
                            options={employeesNumberTypes.map(type => ({
                              value: type,
                              label: type
                            }))}
                            onChange={(option) => {
                              if (option) {
                                const value = option.value;
                                setFieldValue("employees_number", value);
                                setLocalFormData(prev => ({ ...prev, employees_number: value }));
                                dispatch(setEmployeesNumber(value));
                              }
                            }}
                            value={values.employees_number ? {
                              value: values.employees_number,
                              label: values.employees_number
                            } : null}
                            onBlur={handleBlur}
                            touched={touched.employees_number}
                            error={errors.employees_number}
                            placeholder="Select number of employees"
                            isLoading={employeesNumberLoading}
                          />
                        </div>

                        {/* Reason for Payments */}
                        <div>
                          <RequiredFormField
                            id="reason_for_payments"
                            label="Reason for Payments"
                            name="reason_for_payments"
                            as="textarea"
                            rows={3}
                            value={values.reason_for_payments || ""}
                            onChange={enhancedHandleChange(
                              "reason_for_payments",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("reason_for_payments")}
                            touched={touched.reason_for_payments}
                            error={errors.reason_for_payments}
                            placeholder="Explain the reason for payment processing"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>

                        {/* Product Services Required */}
                        <div>
                          <RequiredCustomSelect
                            id="product_services_required"
                            label="Product Services Required"
                            options={[
                              { value: "incoming", label: "Incoming" },
                              { value: "outgoing", label: "Outgoing" },
                              { value: "incoming,outgoing", label: "Incoming,Outgoing" },
                              // { value: "virtual_accounts", label: "Virtual Accounts" },
                              // { value: "fx_services", label: "FX Services" },
                              // { value: "other", label: "Other" },
                            ]}
                            onChange={enhancedSelectChange("product_services_required", setFieldValue)}
                            value={[
                              { value: "payment_processing", label: "Payment Processing" },
                              { value: "cross_border", label: "Cross Border Payments" },
                              { value: "mass_payouts", label: "Mass Payouts" },
                              { value: "virtual_accounts", label: "Virtual Accounts" },
                              { value: "fx_services", label: "FX Services" },
                              { value: "other", label: "Other" },
                            ].find((opt) => opt.value === values.product_services_required)}
                            touched={touched.product_services_required}
                            error={errors.product_services_required}
                            placeholder="Select product services required"
                          />
                        </div>

                        {/* Beneficiary Types */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <RequiredCustomSelect
                              id="beneficiary_types"
                              label="Beneficiary Types"
                              options={[
                                { value: "Individual", label: "Individual" },
                                { value: "Business", label: "Business" },
                                { value: "Both", label: "Both" },
                                { value: "Other", label: "Other" },
                              ]}
                              onChange={enhancedSelectChange("beneficiary_types", setFieldValue)}
                              value={[
                                { value: "Individual", label: "Individual" },
                                { value: "Business", label: "Business" },
                                { value: "Both", label: "Both" },
                                { value: "Other", label: "Other" },
                              ].find((opt) => opt.value === values.beneficiary_types)}
                              touched={touched.beneficiary_types}
                              error={errors.beneficiary_types}
                              placeholder="Select beneficiary types"
                            />
                          </div>

                          {values.beneficiary_types === "Other" && (
                            <RequiredFormField
                              id="beneficiary_types_other"
                              label="Other Beneficiary Types"
                              name="beneficiary_types_other"
                              value={values.beneficiary_types_other || ""}
                              onChange={enhancedHandleChange(
                                "beneficiary_types_other",
                                setFieldValue,
                              )}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("beneficiary_types_other")}
                              touched={touched.beneficiary_types_other}
                              error={errors.beneficiary_types_other}
                              placeholder="Specify other beneficiary types"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          )}
                        </div>

                        {/* Beneficiary Industries Top 5 */}
                        <div>
                          <RequiredFormField
                            id="beneficiary_industries_top_5"
                            label="Beneficiary Industries Top 5"
                            name="beneficiary_industries_top_5"
                            as="textarea"
                            rows={3}
                            value={values.beneficiary_industries_top_5 || ""}
                            onChange={enhancedHandleChange(
                              "beneficiary_industries_top_5",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("beneficiary_industries_top_5")}
                            touched={touched.beneficiary_industries_top_5}
                            error={errors.beneficiary_industries_top_5}
                            placeholder="List top 5 beneficiary industries (comma separated)"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>

                        {/* Expected Frequency Payments Out */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <RequiredCustomSelect
                            id="expected_frequency_payments_out"
                            label="Expected Frequency of Payments Out"
                            options={[
                              { value: "daily", label: "Daily" },
                              { value: "weekly", label: "Weekly" },
                              { value: "monthly", label: "Monthly" },
                              { value: "quarterly", label: "Quarterly" },
                              { value: "yearly", label: "Yearly" },
                            ]}
                            onChange={enhancedSelectChange("expected_frequency_payments_out", setFieldValue)}
                            value={[
                              { value: "daily", label: "Daily" },
                              { value: "weekly", label: "Weekly" },
                              { value: "monthly", label: "Monthly" },
                              { value: "quarterly", label: "Quarterly" },
                              { value: "yearly", label: "Yearly" },
                            ].find((opt) => opt.value === values.expected_frequency_payments_out)}
                            touched={touched.expected_frequency_payments_out}
                            error={errors.expected_frequency_payments_out}
                            placeholder="Select frequency"
                          />

                          <RequiredCustomSelect
                            id="expected_avg_payments_out_currency"
                            label="Expected Avg Payments Out Currency"
                            options={[
                              { value: "USD", label: "USD - US Dollar" },
                              { value: "EUR", label: "EUR - Euro" },
                              { value: "GBP", label: "GBP - British Pound" },
                              { value: "CAD", label: "CAD - Canadian Dollar" },
                              { value: "AUD", label: "AUD - Australian Dollar" },
                            ]}
                            onChange={(option) => {
                              if (option) {
                                setFieldValue("expected_avg_payments_out_currency", option.value);
                                setLocalFormData((prev) => ({
                                  ...prev,
                                  expected_avg_payments_out_currency: option.value,
                                }));
                                dispatch(
                                  setFormField({
                                    field: "expected_avg_payments_out_currency",
                                    value: option.value,
                                  }),
                                );
                              }
                            }}
                            value={[
                              { value: "USD", label: "USD - US Dollar" },
                              { value: "EUR", label: "EUR - Euro" },
                              { value: "GBP", label: "GBP - British Pound" },
                              { value: "CAD", label: "CAD - Canadian Dollar" },
                              { value: "AUD", label: "AUD - Australian Dollar" },
                            ].find((opt) => opt.value === values.expected_avg_payments_out_currency)}
                            touched={touched.expected_avg_payments_out_currency}
                            error={errors.expected_avg_payments_out_currency}
                            placeholder="Select currency"
                          />

                          <RequiredFormField
                            id="expected_avg_payments_out_amount"
                            label="Expected Avg Payments Out Amount"
                            name="expected_avg_payments_out_amount"
                            type="number"
                            step="0.01"
                            value={values.expected_avg_payments_out_amount || ""}
                            onChange={enhancedHandleChange(
                              "expected_avg_payments_out_amount",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("expected_avg_payments_out_amount")}
                            touched={touched.expected_avg_payments_out_amount}
                            error={errors.expected_avg_payments_out_amount}
                            placeholder="e.g., 10000.00"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>

                        {/* Sender Types */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <RequiredCustomSelect
                              id="sender_types"
                              label="Sender Types"
                              options={[
                                { value: "Individual", label: "Individual" },
                                { value: "Business", label: "Business" },
                                { value: "Both", label: "Both" },
                                { value: "Other", label: "Other" },
                              ]}
                              onChange={enhancedSelectChange("sender_types", setFieldValue)}
                              value={[
                                { value: "Individual", label: "Individual" },
                                { value: "Business", label: "Business" },
                                { value: "Both", label: "Both" },
                                { value: "Other", label: "Other" },
                              ].find((opt) => opt.value === values.sender_types)}
                              touched={touched.sender_types}
                              error={errors.sender_types}
                              placeholder="Select sender types"
                            />
                          </div>

                          {values.sender_types === "Other" && (
                            <RequiredFormField
                              id="sender_types_other"
                              label="Other Sender Types"
                              name="sender_types_other"
                              value={values.sender_types_other || ""}
                              onChange={enhancedHandleChange(
                                "sender_types_other",
                                setFieldValue,
                              )}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("sender_types_other")}
                              touched={touched.sender_types_other}
                              error={errors.sender_types_other}
                              placeholder="Specify other sender types"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          )}
                        </div>

                        {/* Sender Industries Top 5 */}
                        <div>
                          <RequiredFormField
                            id="sender_industries_top_5"
                            label="Sender Industries Top 5"
                            name="sender_industries_top_5"
                            as="textarea"
                            rows={3}
                            value={values.sender_industries_top_5 || ""}
                            onChange={enhancedHandleChange(
                              "sender_industries_top_5",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("sender_industries_top_5")}
                            touched={touched.sender_industries_top_5}
                            error={errors.sender_industries_top_5}
                            placeholder="List top 5 sender industries (comma separated)"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>

                        {/* Countries to Receive Funds From - ADD THIS SECTION */}
                        <div>
                          <RequiredCustomSelect
                            id="customer_receiving_funds_countries"
                            label="Customer Receiving Countries"
                            options={countryOptions}
                            isMulti={true}
                            onChange={(selectedOptions) => {
                              const selectedIds = selectedOptions
                                ? selectedOptions.map((opt) => opt.value)
                                : [];
                              setFieldValue("customer_receiving_funds_countries", selectedIds);
                              setLocalFormData((prev) => ({
                                ...prev,
                                customer_receiving_funds_countries: selectedIds,
                              }));
                              dispatch(
                                setFormField({
                                  field: "customer_receiving_funds_countries",
                                  value: selectedIds,
                                }),
                              );
                            }}
                            value={countryOptions.filter((opt) =>
                              values.customer_receiving_funds_countries?.includes(opt.value),
                            )}
                            onBlur={handleBlur}
                            touched={touched.customer_receiving_funds_countries}
                            error={errors.customer_receiving_funds_countries}
                            placeholder="Select customer receiving countries..."
                            isLoading={countriesLoading}

                          />
                        </div>

                        {/* Countries Sending  */}
                        <div>
                          <RequiredCustomSelect
                            id="customer_sending_countries"
                            label="Customer Sending Countries"
                            options={countryOptions}
                            isMulti={true}
                            onChange={(selectedOptions) => {
                              const selectedIds = selectedOptions
                                ? selectedOptions.map((opt) => opt.value)
                                : [];
                              setFieldValue("customer_sending_countries", selectedIds);
                              setLocalFormData((prev) => ({
                                ...prev,
                                customer_sending_countries: selectedIds,
                              }));
                              dispatch(
                                setFormField({
                                  field: "customer_sending_countries",
                                  value: selectedIds,
                                }),
                              );
                            }}
                            value={countryOptions.filter((opt) =>
                              values.customer_sending_countries?.includes(opt.value),
                            )}
                            onBlur={handleBlur}
                            touched={touched.countries_to_send_funds_to}
                            error={errors.countries_to_send_funds_to}
                            placeholder="Select customer sending countries..."
                            isLoading={countriesLoading}
                          />
                        </div>

                        {/* Expected Frequency Payments In */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <RequiredCustomSelect
                            id="expected_frequency_payments_in"
                            label="Expected Frequency of Payments In"
                            options={[
                              { value: "daily", label: "Daily" },
                              { value: "weekly", label: "Weekly" },
                              { value: "monthly", label: "Monthly" },
                              { value: "quarterly", label: "Quarterly" },
                              { value: "yearly", label: "Yearly" },
                            ]}
                            onChange={enhancedSelectChange("expected_frequency_payments_in", setFieldValue)}
                            value={[
                              { value: "daily", label: "Daily" },
                              { value: "weekly", label: "Weekly" },
                              { value: "monthly", label: "Monthly" },
                              { value: "quarterly", label: "Quarterly" },
                              { value: "yearly", label: "Yearly" },
                            ].find((opt) => opt.value === values.expected_frequency_payments_in)}
                            touched={touched.expected_frequency_payments_in}
                            error={errors.expected_frequency_payments_in}
                            placeholder="Select frequency"
                          />

                          <RequiredCustomSelect
                            id="expected_avg_payments_in_currency"
                            label="Expected Avg Payments IN Currency"
                            options={[
                              { value: "USD", label: "USD - US Dollar" },
                              { value: "EUR", label: "EUR - Euro" },
                              { value: "GBP", label: "GBP - British Pound" },
                              { value: "CAD", label: "CAD - Canadian Dollar" },
                              { value: "AUD", label: "AUD - Australian Dollar" },
                            ]}
                            onChange={(option) => {
                              if (option) {
                                setFieldValue("expected_avg_payments_in_currency", option.value);
                                setLocalFormData((prev) => ({
                                  ...prev,
                                  expected_avg_payments_in_currency: option.value,
                                }));
                                dispatch(
                                  setFormField({
                                    field: "expected_avg_payments_in_currency",
                                    value: option.value,
                                  }),
                                );
                              }
                            }}
                            value={[
                              { value: "USD", label: "USD - US Dollar" },
                              { value: "EUR", label: "EUR - Euro" },
                              { value: "GBP", label: "GBP - British Pound" },
                              { value: "CAD", label: "CAD - Canadian Dollar" },
                              { value: "AUD", label: "AUD - Australian Dollar" },
                            ].find((opt) => opt.value === values.expected_avg_payments_in_currency)}
                            touched={touched.expected_avg_payments_in_currency}
                            error={errors.expected_avg_payments_in_currency}
                            placeholder="Select currency"
                          />

                          <RequiredFormField
                            id="expected_avg_payments_in_amount"
                            label="Expected Avg Payments In Amount"
                            name="expected_avg_payments_in_amount"
                            type="number"
                            step="0.01"
                            value={values.expected_avg_payments_in_amount || ""}
                            onChange={enhancedHandleChange(
                              "expected_avg_payments_in_amount",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("expected_avg_payments_in_amount")}
                            touched={touched.expected_avg_payments_in_amount}
                            error={errors.expected_avg_payments_in_amount}
                            placeholder="e.g., 10000.00"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                        </div>
                      </div>
                    </div>

                    {/* EIN and NAICS Code on same row - FIXED CONDITION */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 mt-4">
                      {/* EIN Field - Always show if either condition is true */}
                      {(isNamedAccount || remittanceOnlyAccepted) && (
                        <RequiredFormField
                          id="ein"
                          label="EIN (Employer Identification Number)"
                          name="ein"
                          value={values.ein || ""}
                          onChange={(e) => {
                            const formatted = formatTaxId(
                              e.target.value,
                              "ein",
                            );
                            enhancedHandleChange(
                              "ein",
                              setFieldValue,
                              setBusinessInstitutionEIN,
                            )({
                              target: { value: formatted },
                            });
                          }}
                          onBlur={handleBlur}
                          onFocus={() => setActiveField("ein")}
                          touched={touched.ein}
                          error={errors.ein}
                          placeholder="XX-XXXXXXX"
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                      )}

                      {/* NAICS Code Field - Always show if either condition is true */}
                      {(isNamedAccount || remittanceOnlyAccepted) && (
                        <RequiredCustomSelect
                          id="naice_code"
                          label="NAICS Code (Required for USD Named Accounts)"
                          options={naicsOptions}
                          onChange={enhancedSelectChange(
                            "naice_code",
                            setFieldValue,
                            setBusinessInstitutionNAICS,
                          )}
                          value={naicsOptions.find(
                            (opt) => opt.value === values.naice_code,
                          )}
                          touched={touched.naice_code}
                          error={errors.naice_code}
                        />
                      )}
                    </div>

                    <div className="mt-8">
                      <h3 className="text-lg font-medium mb-4 text-blue-600 border-b border-blue-200 pb-2">
                        Registered Address
                      </h3>

                      {/* 1. Country - MOVED TO TOP */}
                      <div className="mb-4">
                        <RequiredCustomSelect
                          id="registered_address_street_country"
                          label="Country"
                          options={countryOptions}
                          onChange={enhancedSelectChange(
                            "registered_address_street_country",
                            setFieldValue,
                          )}
                          value={countryOptions.find(
                            (opt) =>
                              opt.value ===
                              values.registered_address_street_country,
                          )}
                          touched={touched.registered_address_street_country}
                          error={errors.registered_address_street_country}
                          isLoading={countriesLoading}
                          isCountryField={true}
                          showPhoneCode={false}
                        />
                      </div>

                      {/* 2. ZIP/Postal Code - MOVED TO SECOND */}
                      <div className="mb-4">
                        <RequiredFormField
                          id="registered_address_street_zip"
                          label="ZIP/Postal Code"
                          name="registered_address_street_zip"
                          value={values.registered_address_street_zip || ""}
                          onChange={(e) => {
                            const zipCode = e.target.value;
                            enhancedHandleChange(
                              "registered_address_street_zip",
                              setFieldValue,
                            )(e);

                            // Clear previous timer
                            if (zipDebounceTimer) {
                              clearTimeout(zipDebounceTimer);
                            }

                            // Set debounced lookup
                            const timer = setTimeout(() => {
                              const countryId =
                                values.registered_address_street_country;
                              if (
                                zipCode &&
                                countryId &&
                                zipCode.replace(/\s+/g, "").length >= 3
                              ) {
                                handleBusinessZipLookup(zipCode, countryId);
                              }
                            }, 1000);

                            setZipDebounceTimer(timer);
                          }}
                          onBlur={handleBlur}
                          onFocus={() =>
                            setActiveField("registered_address_street_zip")
                          }
                          touched={touched.registered_address_street_zip}
                          error={errors.registered_address_street_zip}
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                        {isZipLoading &&
                          activeField === "registered_address_street_zip" && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <RingLoader size={16} color="#3b82f6" />
                            </div>
                          )}
                      </div>

                      {/* 3. Street Address 1 & 2 */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <RequiredFormField
                          id="registered_address_street_1"
                          label="Street Address"
                          name="registered_address_street_1"
                          value={values.registered_address_street_1 || ""}
                          onChange={enhancedHandleChange(
                            "registered_address_street_1",
                            setFieldValue,
                          )}
                          onBlur={handleBlur}
                          onFocus={() =>
                            setActiveField("registered_address_street_1")
                          }
                          touched={touched.registered_address_street_1}
                          error={errors.registered_address_street_1}
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                        <RequiredFormField
                          id="registered_address_street_2"
                          label="Street Address 2/ Suite Address (Optional)"
                          name="registered_address_street_2"
                          value={values.registered_address_street_2 || ""}
                          onChange={enhancedHandleChange(
                            "registered_address_street_2",
                            setFieldValue,
                          )}
                          onBlur={handleBlur}
                          onFocus={() =>
                            setActiveField("registered_address_street_2")
                          }
                          touched={touched.registered_address_street_2}
                          error={errors.registered_address_street_2}
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                      </div>

                      {/* 4. City */}
                      <div className="mb-4">
                        <RequiredFormField
                          id="registered_address_street_city"
                          label="City"
                          name="registered_address_street_city"
                          value={values.registered_address_street_city || ""}
                          onChange={enhancedHandleChange(
                            "registered_address_street_city",
                            setFieldValue,
                          )}
                          onBlur={handleBlur}
                          onFocus={() =>
                            setActiveField("registered_address_street_city")
                          }
                          touched={touched.registered_address_street_city}
                          error={errors.registered_address_street_city}
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                      </div>

                      {/* State/Province & Apartment Number - SIDE BY SIDE */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* State/Province with Dynamic Dropdown */}
                        <div className="mb-4">
                          <div className="space-y-2">
                            <label htmlFor="registered_address_street_state" className="block text-sm font-medium text-gray-700">
                              State/Province
                              <RequiredMark fieldName="registered_address_street_state" />
                            </label>

                            {states && states.length > 0 ? (
                              <Select
                                id="registered_address_street_state"
                                name="registered_address_street_state"
                                options={states.map(state => ({
                                  value: state.id || state.name,
                                  label: state.name
                                }))}
                                value={(() => {
                                  // Find the selected state by ID or name
                                  const selectedState = states.find(s =>
                                    s.id === values.registered_address_street_state ||
                                    s.name === values.registered_address_street_state
                                  );

                                  if (selectedState) {
                                    return {
                                      value: selectedState.id || selectedState.name,
                                      label: selectedState.name
                                    };
                                  }

                                  // If no state selected but there's a text value, show it
                                  if (values.registered_address_street_state) {
                                    return {
                                      value: values.registered_address_street_state,
                                      label: values.registered_address_street_state
                                    };
                                  }

                                  return null;
                                })()}
                                onChange={(option) => {
                                  if (option) {
                                    const value = option.label;
                                    setFieldValue("registered_address_street_state", value);
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      registered_address_street_state: value,
                                    }));
                                    dispatch(setFormField({
                                      field: "registered_address_street_state",
                                      value: value
                                    }));
                                  } else {
                                    setFieldValue("registered_address_street_state", "");
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      registered_address_street_state: "",
                                    }));
                                    dispatch(setFormField({
                                      field: "registered_address_street_state",
                                      value: ""
                                    }));
                                  }
                                }}
                                onBlur={handleBlur}
                                isDisabled={statesLoading || !values.registered_address_street_country}
                                isLoading={statesLoading}
                                placeholder={statesLoading ? "Loading states..." : "Select state/province..."}
                                isClearable={true}
                                styles={{
                                  control: (base, state) => ({
                                    ...base,
                                    minHeight: "50px",
                                    borderColor: touched.registered_address_street_state && errors.registered_address_street_state ? "#ef4444" : "#d1d5db",
                                    borderRadius: "0.5rem",
                                    padding: "0.25rem 0.5rem",
                                    fontSize: "0.875rem",
                                    backgroundColor: (!values.registered_address_street_country || statesLoading) ? "#f3f4f6" : "white",
                                    opacity: (!values.registered_address_street_country || statesLoading) ? 0.6 : 1,
                                    "&:hover": {
                                      borderColor: touched.registered_address_street_state && errors.registered_address_street_state ? "#ef4444" : "#9ca3af",
                                    },
                                  }),
                                  placeholder: (base) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                    color: "#6b7280",
                                  }),
                                  menu: (base) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                    zIndex: 9999,
                                  }),
                                  singleValue: (base) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                  }),
                                  option: (base, state) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                    backgroundColor: state.isSelected ? "#3b82f6" : state.isFocused ? "#eff6ff" : "white",
                                    color: state.isSelected ? "white" : "#1f2937",
                                    "&:hover": {
                                      backgroundColor: "#eff6ff",
                                    },
                                  }),
                                }}
                              />
                            ) : (
                              <input
                                type="text"
                                id="registered_address_street_state"
                                name="registered_address_street_state"
                                value={values.registered_address_street_state || ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setFieldValue("registered_address_street_state", value);
                                  setLocalFormData((prev) => ({
                                    ...prev,
                                    registered_address_street_state: value,
                                  }));
                                  dispatch(setFormField({
                                    field: "registered_address_street_state",
                                    value: value
                                  }));
                                }}
                                onBlur={handleBlur}
                                onFocus={() => setActiveField("registered_address_street_state")}
                                disabled={statesLoading || !values.registered_address_street_country}
                                placeholder={statesLoading ? "Loading states..." : !values.registered_address_street_country ? "Please select country first" : "Enter state/province..."}
                                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 
            ${(!values.registered_address_street_country || statesLoading) ? "bg-gray-100 opacity-60 cursor-not-allowed" : ""}
            ${touched.registered_address_street_state && errors.registered_address_street_state
                                    ? "border-red-500 focus:ring-red-500"
                                    : "border-gray-300 focus:ring-blue-500"
                                  }`}
                              />
                            )}

                            {touched.registered_address_street_state && errors.registered_address_street_state && (
                              <div className="text-red-500 text-xs mt-1 flex items-center">
                                <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                                {errors.registered_address_street_state}
                              </div>
                            )}

                            {states && states.length === 0 && values.registered_address_street_country && !statesLoading && (
                              <p className="text-xs text-gray-500 mt-1">
                                No states available for the selected country. Please enter the state manually.
                              </p>
                            )}
                          </div>
                        </div>
                        <RequiredFormField
                          id="registered_business_address_apartment_unit_no"
                          label="Apartment Number of the business"
                          name="registered_business_address_apartment_unit_no"
                          value={values.registered_business_address_apartment_unit_no || ""}
                          onChange={enhancedHandleChange(
                            "registered_business_address_apartment_unit_no",
                            setFieldValue,
                          )}
                          onBlur={handleBlur}
                          onFocus={() => setActiveField("registered_business_address_apartment_unit_no")}
                          touched={touched.registered_business_address_apartment_unit_no}
                          error={errors.registered_business_address_apartment_unit_no}
                          activeField={activeField}
                          placeholder="e.g., Apt 4B, Unit 12, Suite 100"
                          fieldStyles={FIELD_STYLES}
                        />

                      </div>

                      {/* Date of Incorporation & Suburb of the business - SIDE BY SIDE */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        <RequiredFormField
                          id="date_incorporation"
                          label="Date of Incorporation"
                          name="date_incorporation"
                          type="date"
                          value={values.date_incorporation || ""}
                          onChange={enhancedHandleChange("date_incorporation", setFieldValue)}
                          onBlur={handleBlur}
                          onFocus={() => setActiveField("date_incorporation")}
                          touched={touched.date_incorporation}
                          error={errors.date_incorporation}
                          activeField={activeField}
                          fieldStyles={FIELD_STYLES}
                        />
                        <RequiredFormField
                          id="registered_business_address_suburb"
                          label="Suburb of the business"
                          name="registered_business_address_suburb"
                          value={values.registered_business_address_suburb || ""}
                          onChange={enhancedHandleChange("registered_business_address_suburb", setFieldValue)}
                          onBlur={handleBlur}
                          onFocus={() => setActiveField("registered_business_address_suburb")}
                          touched={touched.registered_business_address_suburb}
                          error={errors.registered_business_address_suburb}
                          activeField={activeField}
                          placeholder="Enter suburb/district"
                          fieldStyles={FIELD_STYLES}
                        />
                      </div>
                    </div>

                    {/* ========== PRINCIPAL ADDRESS ========== */}
                    <div className="mt-8">
                      <h3 className="text-lg font-medium mb-4 text-blue-600 border-b border-blue-200 pb-2">
                        Principal/Operating Address
                      </h3>

                      {/* Same as Registered Address Radio Buttons */}
                      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Is Principal Business Address same as Registered Address?
                          <RequiredMark fieldName="same_as_registered_address" />
                        </label>
                        <div className="flex items-center space-x-6">
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="same_as_registered_address"
                              value="1"
                              checked={values.same_as_registered_address === 1 || values.same_as_registered_address === "1"}
                              onChange={(e) => {
                                const value = parseInt(e.target.value);
                                setFieldValue("same_as_registered_address", value);
                                setLocalFormData((prev) => ({ ...prev, same_as_registered_address: value }));
                                dispatch(setFormField({ field: "same_as_registered_address", value }));

                                if (value === 1 || value === "1") {
                                  // Auto-fill principal address with registered address
                                  setFieldValue("principal_business_address_country", values.registered_address_street_country);
                                  setFieldValue("principal_business_address_postal_code", values.registered_address_street_zip);
                                  setFieldValue("principal_business_street", values.registered_address_street_1);
                                  setFieldValue("principal_business_address_city", values.registered_address_street_city);
                                  setFieldValue("principal_business_address_state", values.registered_address_street_state);
                                  setFieldValue("principal_business_address_apartment_unit_no", values.registered_business_address_apartment_unit_no || "");
                                  setFieldValue("principal_business_address_suburb", values.registered_business_address_suburb || "");

                                  setLocalFormData((prev) => ({
                                    ...prev,
                                    principal_business_address_country: values.registered_address_street_country,
                                    principal_business_address_postal_code: values.registered_address_street_zip,
                                    principal_business_street: values.registered_address_street_1,
                                    principal_business_address_city: values.registered_address_street_city,
                                    principal_business_address_state: values.registered_address_street_state,
                                    principal_business_address_apartment_unit_no: values.registered_business_address_apartment_unit_no || "",
                                    principal_business_address_suburb: values.registered_business_address_suburb || "",
                                  }));
                                }
                              }}
                              className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm text-gray-700">Yes</span>
                          </label>
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="same_as_registered_address"
                              value="0"
                              checked={values.same_as_registered_address === 0 || values.same_as_registered_address === "0"}
                              onChange={(e) => {
                                const value = parseInt(e.target.value);
                                setFieldValue("same_as_registered_address", value);
                                setLocalFormData((prev) => ({ ...prev, same_as_registered_address: value }));
                                dispatch(setFormField({ field: "same_as_registered_address", value }));

                                if (value === 0 || value === "0") {
                                  // Clear principal address fields
                                  setFieldValue("principal_business_address_country", "");
                                  setFieldValue("principal_business_address_postal_code", "");
                                  setFieldValue("principal_business_street", "");
                                  setFieldValue("principal_business_address_city", "");
                                  setFieldValue("principal_business_address_state", "");
                                  setFieldValue("principal_business_address_apartment_unit_no", "");
                                  setFieldValue("principal_business_address_suburb", "");

                                  setLocalFormData((prev) => ({
                                    ...prev,
                                    principal_business_address_country: "",
                                    principal_business_address_postal_code: "",
                                    principal_business_street: "",
                                    principal_business_address_city: "",
                                    principal_business_address_state: "",
                                    principal_business_address_apartment_unit_no: "",
                                    principal_business_address_suburb: "",
                                  }));
                                }
                              }}
                              className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm text-gray-700">No</span>
                          </label>
                        </div>
                      </div>

                      <div className="mb-4">
                        <RequiredCustomSelect
                          id="principal_business_address_region_id"
                          label="Region"
                          name="principal_business_address_region_id"
                          options={regionOptions}
                          onChange={(option) => {
                            if (option) {
                              const value = option.value;
                              setFieldValue("principal_business_address_region_id", value);
                              setLocalFormData((prev) => ({
                                ...prev,
                                principal_business_address_region_id: value,
                              }));
                              dispatch(
                                setFormField({
                                  field: "principal_business_address_region_id",
                                  value: value,
                                }),
                              );
                            } else {
                              setFieldValue("principal_business_address_region_id", "");
                              setLocalFormData((prev) => ({
                                ...prev,
                                principal_business_address_region_id: "",
                              }));
                              dispatch(
                                setFormField({
                                  field: "principal_business_address_region_id",
                                  value: "",
                                }),
                              );
                            }
                          }}

                          value={
                            regionOptions.find(
                              (opt) =>
                                opt.value === values.principal_business_address_region_id ||
                                String(opt.value) === String(values.principal_business_address_region_id)
                            ) || null
                          }
                          onBlur={handleBlur}
                          touched={touched.principal_business_address_region_id}
                          error={errors.principal_business_address_region_id}
                          isLoading={regionsLoading}
                          placeholder={regionsLoading ? "Loading regions..." : "Select region..."}
                          isClearable={true}
                        />
                      </div>

                      {/* Principal Address Fields */}
                      <div className={`space-y-4 ${values.same_as_registered_address === 1 ? "opacity-60" : ""}`}>
                        {/* Country */}
                        <div className="mb-4">
                          <RequiredCustomSelect
                            id="principal_business_address_country"
                            label=" Country"
                            options={countryOptions}
                            onChange={enhancedSelectChange("principal_business_address_country", setFieldValue)}
                            value={countryOptions.find((opt) => opt.value === values.principal_business_address_country)}
                            touched={touched.principal_business_address_country}
                            error={errors.principal_business_address_country}
                            isLoading={countriesLoading}
                            isCountryField={true}
                            showPhoneCode={false}
                            disabled={values.same_as_registered_address === 1}
                          />
                        </div>

                        {/* ZIP/Postal Code */}
                        <div className="mb-4">
                          <RequiredFormField
                            id="principal_business_address_postal_code"
                            label="ZIP/Postal Code"
                            name="principal_business_address_postal_code"
                            value={values.principal_business_address_postal_code || ""}
                            onChange={(e) => {
                              const zipCode = e.target.value;
                              enhancedHandleChange("principal_business_address_postal_code", setFieldValue)(e);
                              if (zipDebounceTimer) clearTimeout(zipDebounceTimer);
                              const timer = setTimeout(() => {
                                const countryId = values.principal_business_address_country;
                                if (zipCode && countryId && zipCode.replace(/\s+/g, "").length >= 3) {
                                  handlePrincipalZipLookup(zipCode, countryId);
                                }
                              }, 1000);
                              setZipDebounceTimer(timer);
                            }}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("principal_business_address_postal_code")}
                            touched={touched.principal_business_address_postal_code}
                            error={errors.principal_business_address_postal_code}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                            disabled={values.same_as_registered_address === 1}
                          />
                        </div>

                        {/* Street Address */}
                        <div className="mb-4">
                          <RequiredFormField
                            id="principal_business_street"
                            label=" Street Address"
                            name="principal_business_street"
                            value={values.principal_business_street || ""}
                            onChange={enhancedHandleChange("principal_business_street", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("principal_business_street")}
                            touched={touched.principal_business_street}
                            error={errors.principal_business_street}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                            disabled={values.same_as_registered_address === 1}
                          />
                        </div>

                        {/* City & State */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <RequiredFormField
                            id="principal_business_address_city"
                            label="City"
                            name="principal_business_address_city"
                            value={values.principal_business_address_city || ""}
                            onChange={enhancedHandleChange("principal_business_address_city", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("principal_business_address_city")}
                            touched={touched.principal_business_address_city}
                            error={errors.principal_business_address_city}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                            disabled={values.same_as_registered_address === 1}
                          />
                          {/* Principal Address State/Province with Dynamic Dropdown */}
                          <div className="mb-4">
                            <div className="space-y-2">
                              <label htmlFor="principal_business_address_state" className="block text-sm font-medium text-gray-700">
                                State/Province
                                <RequiredMark fieldName="principal_business_address_state" />
                              </label>

                              {principalStates && principalStates.length > 0 ? (
                                <Select
                                  id="principal_business_address_state"
                                  name="principal_business_address_state"
                                  options={principalStates.map(state => ({
                                    value: state.id || state.name,
                                    label: state.name
                                  }))}
                                  value={(() => {
                                    const selectedState = principalStates.find(s =>
                                      s.id === values.principal_business_address_state ||
                                      s.name === values.principal_business_address_state
                                    );

                                    if (selectedState) {
                                      return {
                                        value: selectedState.id || selectedState.name,
                                        label: selectedState.name
                                      };
                                    }

                                    if (values.principal_business_address_state) {
                                      return {
                                        value: values.principal_business_address_state,
                                        label: values.principal_business_address_state
                                      };
                                    }

                                    return null;
                                  })()}
                                  onChange={(option) => {
                                    if (option) {
                                      const value = option.label;
                                      setFieldValue("principal_business_address_state", value);
                                      setLocalFormData((prev) => ({
                                        ...prev,
                                        principal_business_address_state: value,
                                      }));
                                      dispatch(setFormField({
                                        field: "principal_business_address_state",
                                        value: value
                                      }));
                                    } else {
                                      setFieldValue("principal_business_address_state", "");
                                      setLocalFormData((prev) => ({
                                        ...prev,
                                        principal_business_address_state: "",
                                      }));
                                      dispatch(setFormField({
                                        field: "principal_business_address_state",
                                        value: ""
                                      }));
                                    }
                                  }}
                                  onBlur={handleBlur}
                                  isDisabled={principalStatesLoading || !values.principal_business_address_country || values.same_as_registered_address === 1}
                                  isLoading={principalStatesLoading}
                                  placeholder={principalStatesLoading ? "Loading states..." : "Select state/province..."}
                                  isClearable={true}
                                  styles={{
                                    control: (base, state) => ({
                                      ...base,
                                      minHeight: "50px",
                                      borderColor: touched.principal_business_address_state && errors.principal_business_address_state ? "#ef4444" : "#d1d5db",
                                      borderRadius: "0.5rem",
                                      padding: "0.25rem 0.5rem",
                                      fontSize: "0.875rem",
                                      backgroundColor: (!values.principal_business_address_country || principalStatesLoading || values.same_as_registered_address === 1) ? "#f3f4f6" : "white",
                                      opacity: (!values.principal_business_address_country || principalStatesLoading || values.same_as_registered_address === 1) ? 0.6 : 1,
                                      "&:hover": {
                                        borderColor: touched.principal_business_address_state && errors.principal_business_address_state ? "#ef4444" : "#9ca3af",
                                      },
                                    }),
                                    placeholder: (base) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                      color: "#6b7280",
                                    }),
                                    menu: (base) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                      zIndex: 9999,
                                    }),
                                    singleValue: (base) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                    }),
                                    option: (base, state) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                      backgroundColor: state.isSelected ? "#3b82f6" : state.isFocused ? "#eff6ff" : "white",
                                      color: state.isSelected ? "white" : "#1f2937",
                                      "&:hover": {
                                        backgroundColor: "#eff6ff",
                                      },
                                    }),
                                  }}
                                />
                              ) : (
                                <input
                                  type="text"
                                  id="principal_business_address_state"
                                  name="principal_business_address_state"
                                  value={values.principal_business_address_state || ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setFieldValue("principal_business_address_state", value);
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      principal_business_address_state: value,
                                    }));
                                    dispatch(setFormField({
                                      field: "principal_business_address_state",
                                      value: value
                                    }));
                                  }}
                                  onBlur={handleBlur}
                                  onFocus={() => setActiveField("principal_business_address_state")}
                                  disabled={principalStatesLoading || !values.principal_business_address_country || values.same_as_registered_address === 1}
                                  placeholder={principalStatesLoading ? "Loading states..." : !values.principal_business_address_country ? "Please select country first" : "Enter state/province..."}
                                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 
            ${(!values.principal_business_address_country || principalStatesLoading || values.same_as_registered_address === 1) ? "bg-gray-100 opacity-60 cursor-not-allowed" : ""}
            ${touched.principal_business_address_state && errors.principal_business_address_state
                                      ? "border-red-500 focus:ring-red-500"
                                      : "border-gray-300 focus:ring-blue-500"
                                    }`}
                                />
                              )}

                              {touched.principal_business_address_state && errors.principal_business_address_state && (
                                <div className="text-red-500 text-xs mt-1 flex items-center">
                                  <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                                  {errors.principal_business_address_state}
                                </div>
                              )}

                              {principalStates && principalStates.length === 0 && values.principal_business_address_country && !principalStatesLoading && (
                                <p className="text-xs text-gray-500 mt-1">
                                  No states available for the selected country. Please enter the state manually.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <RequiredFormField
                            id="principal_business_address_apartment_unit_no"
                            label="Number of the address of the business"
                            name="principal_business_address_apartment_unit_no"
                            value={values.principal_business_address_apartment_unit_no || ""}
                            onChange={enhancedHandleChange("principal_business_address_apartment_unit_no", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("principal_business_address_apartment_unit_no")}
                            touched={touched.principal_business_address_apartment_unit_no}
                            error={errors.principal_business_address_apartment_unit_no}
                            activeField={activeField}
                            placeholder="e.g., Apt 4B, Suite 100, Unit 12"
                            fieldStyles={FIELD_STYLES}
                            disabled={values.same_as_registered_address === 1}
                          />
                          <RequiredFormField
                            id="principal_business_address_suburb"
                            label="Suburb the business is located in"
                            name="principal_business_address_suburb"
                            value={values.principal_business_address_suburb || ""}
                            onChange={enhancedHandleChange("principal_business_address_suburb", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("principal_business_address_suburb")}
                            touched={touched.principal_business_address_suburb}
                            error={errors.principal_business_address_suburb}
                            activeField={activeField}
                            placeholder="Enter suburb/district"
                            fieldStyles={FIELD_STYLES}
                            disabled={values.same_as_registered_address === 1}
                          />
                        </div>

                      </div>
                    </div>

                  </motion.div>
                )}

                {currentStep === 2 && (
                  <motion.div
                    key="step2"
                    variants={stepVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ duration: 0.5 }}
                    className="bg-white p-6 rounded-lg shadow-sm"
                  >
                    {mandatoryFieldsLoading ? (
                      <div className="flex flex-col items-center justify-center py-16">
                        <RingLoader color="#3b82f6" size={50} loading={mandatoryFieldsLoading} />
                        <p className="mt-4 text-gray-600 font-medium">
                          Loading responsible person information...
                        </p>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-xl font-semibold mb-4">
                          Responsible Person Information
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <RequiredFormField
                            id="first_name"
                            label="First Name"
                            name="first_name"
                            value={values.first_name || ""}
                            onChange={enhancedHandleChange(
                              "first_name",
                              setFieldValue,
                              setResponsiblePersonFirstName,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("first_name")}
                            touched={touched.first_name}
                            error={errors.first_name}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                          <RequiredFormField
                            id="middle_name"
                            label="Middle Name (Optional)"
                            name="middle_name"
                            value={values.middle_name || ""}
                            onChange={enhancedHandleChange(
                              "middle_name",
                              setFieldValue,
                              setResponsiblePersonMiddleName,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("middle_name")}
                            touched={touched.middle_name}
                            error={errors.middle_name}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                          <RequiredFormField
                            id="last_name"
                            label="Last Name"
                            name="last_name"
                            value={values.last_name || ""}
                            onChange={enhancedHandleChange(
                              "last_name",
                              setFieldValue,
                              setResponsiblePersonLastName,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("last_name")}
                            touched={touched.last_name}
                            error={errors.last_name}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                          {/* Email Field with Verification */}
                          <div className="space-y-2">
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                              Email Address
                              <RequiredMark fieldName="email" />
                            </label>
                            <div className="flex gap-2">
                              <div className="flex-1 relative">
                                <input
                                  id="email"
                                  name="email"
                                  type="email"
                                  value={values.email || ""}
                                  onChange={(e) => {
                                    enhancedHandleChange("email", setFieldValue, setResponsiblePersonEmail)(e);
                                    if (isResponsiblePersonEmailVerified) {
                                      dispatch(resetEmailVerification());
                                      setFieldValue("email_verified", false);
                                    }
                                  }}
                                  onBlur={handleBlur}
                                  onFocus={() => setActiveField("email")}
                                  disabled={false}
                                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 
          ${emailIsVerified ? 'bg-green-50 border-green-300' : ''}
          ${touched.email && errors.email && !emailIsVerified
                                      ? "border-red-500 focus:ring-red-500"
                                      : "border-gray-300 focus:ring-blue-500"
                                    }`}
                                  placeholder="your.email@example.com"
                                />
                              </div>

                              {/* Verify / Resend Button */}
                              {!emailIsVerified && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    showVerificationInput
                                      ? handleResendCode(values.email)
                                      : handleSendVerificationCode(values.email, setFieldValue)
                                  }
                                  disabled={
                                    isSendingCode ||
                                    isResending ||
                                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email || "") ||
                                    (showVerificationInput && resendCountdown > 0)
                                  }
                                  className={`px-4 py-3 rounded-lg transition-all duration-300 whitespace-nowrap font-medium min-w-[95px] ${isSendingCode ||
                                    isResending ||
                                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email || "") ||
                                    (showVerificationInput && resendCountdown > 0)
                                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                                    : "bg-blue-600 text-white hover:bg-blue-700"
                                    }`}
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
                              {emailIsVerified && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    dispatch(resetEmailVerification());
                                    setFieldValue("email_verified", false);
                                  }}
                                  className="px-4 py-3 bg-green-100 text-green-700 rounded-lg flex items-center gap-2 whitespace-nowrap font-medium hover:bg-green-200"
                                >
                                  <FontAwesomeIcon icon={faCheckCircle} className="text-green-600" />
                                  <span>Verified</span>
                                </button>
                              )}
                            </div>

                            {/* Email field error */}
                            {touched.email && errors.email && !emailIsVerified && (
                              <div className="text-red-500 text-xs mt-1 flex items-center">
                                <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                                {errors.email}
                              </div>
                            )}
                          </div>

                          {/* Verification Code Input (shown after clicking Verify) */}
                          {showVerificationInput && !emailIsVerified && (
                            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Enter Verification Code
                              </label>
                              <div className="flex gap-2">
                                <div className="flex-1">
                                  <input
                                    type="text"
                                    value={emailVerification?.verificationCode || ""}
                                    onChange={handleVerificationCodeChange}
                                    placeholder="Enter 6-digit code"
                                    maxLength={6}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm text-center text-lg tracking-wider"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyEmailCode(values.email, setFieldValue)}
                                  disabled={
                                    isVerifying ||
                                    !emailVerification?.verificationCode ||
                                    emailVerification?.verificationCode?.length !== 6
                                  }
                                  className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 whitespace-nowrap"
                                >
                                  {isVerifying ? (
                                    <div className="flex items-center gap-2">
                                      <RingLoader size={16} color="#ffffff" />
                                      <span>Verifying...</span>
                                    </div>
                                  ) : (
                                    "Submit"
                                  )}
                                </button>
                              </div>

                              {/* Resend link with timer */}
                              <div className="mt-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleResendCode(values.email)}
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
                              {emailVerification?.error && (
                                <p className="text-red-500 text-xs mt-3 flex items-center">
                                  <FontAwesomeIcon icon={faExclamationCircle} className="mr-1" />
                                  {emailVerification.error}
                                </p>
                              )}

                              {/* Success message */}
                              {emailVerification?.success && !emailIsVerified && (
                                <p className="text-green-600 text-xs mt-3 flex items-center">
                                  <FontAwesomeIcon icon={faCheckCircle} className="mr-1" />
                                  {emailVerification.success}
                                </p>
                              )}
                            </div>
                          )}
                          <PasswordField
                            id="password"
                            label="Password"
                            name="password"
                            value={values.password || ""}
                            onChange={enhancedPasswordChange(
                              "password",
                              setFieldValue,
                              setResponsiblePersonPassword,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("password")}
                            touched={touched.password}
                            error={errors.password}
                            required={isFieldMandatory(resolveApiFieldName("password"), values)}
                            activeField={activeField}
                            visible={showPassword}
                            onToggleVisibility={() =>
                              dispatch(togglePasswordVisibility())
                            }
                            validationRules={passwordValidationRules}
                            fieldStyles={FIELD_STYLES}
                          />
                          <PasswordField
                            id="confirm_password"
                            label="Confirm Password"
                            name="confirm_password"
                            value={values.confirm_password || ""}
                            onChange={enhancedPasswordChange(
                              "confirm_password",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("confirm_password")}
                            touched={touched.confirm_password}
                            error={errors.confirm_password}
                            required={isFieldMandatory(resolveApiFieldName("confirm_password"), values)}
                            activeField={activeField}
                            visible={showConfirmPassword}
                            onToggleVisibility={() =>
                              dispatch(toggleConfirmPasswordVisibility())
                            }
                            fieldStyles={FIELD_STYLES}
                            // Add password match validation
                            showPasswordMatch={
                              values.password && values.confirm_password
                            }
                            passwordsMatch={
                              values.password === values.confirm_password
                            }
                          />

                          {/* Resident Country and Phone Number on same row */}
                          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <RequiredCustomSelect
                              id="resident_country"
                              label="Resident Country"
                              options={countryOptions}
                              onChange={(option) => {
                                if (option) {
                                  // Update resident country
                                  setFieldValue("resident_country", option.value);
                                  dispatch(setFormField({ field: "resident_country", value: option.value }));

                                  // 🔥 AUTO-FILL PHONE COUNTRY CODE based on selected resident country
                                  if (option.phoneCode || option.phone_code) {
                                    const phoneCode = option.phoneCode || option.phone_code;

                                    setFieldValue("mobilenumber_countrycode", phoneCode);

                                    // NEW
                                    setFieldValue("mobilenumber_country", option.value);

                                    dispatch(
                                      setFormField({
                                        field: "mobilenumber_countrycode",
                                        value: phoneCode,
                                      })
                                    );

                                    dispatch(
                                      setFormField({
                                        field: "mobilenumber_country",
                                        value: option.value,
                                      })
                                    );
                                  }
                                }
                              }}
                              value={
                                countryOptions.find(
                                  (opt) => opt.value === values.mobilenumber_country
                                ) ||
                                countryOptions.find(
                                  (opt) =>
                                    opt.phoneCode === values.mobilenumber_countrycode ||
                                    opt.phone_code === values.mobilenumber_countrycode
                                )
                              }
                              touched={touched.resident_country}
                              error={errors.resident_country}
                              isLoading={countriesLoading}
                              isCountryField={true}
                              showPhoneCode={false}
                            />

                            {/* Phone Number with Verification */}
                            <div className="md:col-span-2">
                              <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700">
                                  Phone Number
                                </label>

                                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3">
                                  {/* Country Code */}
                                  <div>
                                    <RequiredCustomSelect
                                      id="mobilenumber_countrycode"
                                      label="Country Code"
                                      options={countryOptions}
                                      value={countryOptions.find(
                                        (opt) => opt.value === values.mobilenumber_country
                                      )}
                                      onChange={(option) => {
                                        if (option) {
                                          const phoneCode =
                                            option.phoneCode || option.phone_code || "";
                                          setFieldValue(
                                            "mobilenumber_countrycode",
                                            phoneCode
                                          );
                                          setFieldValue(
                                            "mobilenumber_country",
                                            option.value
                                          );
                                          dispatch(
                                            setFormField({
                                              field: "mobilenumber_countrycode",
                                              value: phoneCode,
                                            })
                                          );
                                          dispatch(
                                            setFormField({
                                              field: "mobilenumber_country",
                                              value: option.value,
                                            })
                                          );

                                          // if (isPhoneVerified) {
                                          //   dispatch(resetPhoneVerification());
                                          //   setFieldValue("phone_verified", false);
                                          // }
                                        }
                                      }}
                                      onBlur={handleBlur}
                                      touched={touched.mobilenumber_countrycode}
                                      error={errors.mobilenumber_countrycode}
                                      isLoading={countriesLoading}
                                      isCountryField={true}
                                      showPhoneCode={true}
                                    />
                                  </div>

                                  {/* Phone + Verify */}
                                  <div className="flex gap-2 items-end md:col-span-2 md:col-start-2 md:row-start-1">
                                    <div className="flex-1">
                                      <RequiredFormField
                                        id="mobile_number"
                                        label="Phone Number"
                                        name="mobile_number"
                                        value={values.mobile_number || ""}
                                        onChange={(e) => {
                                          enhancedHandleChange(
                                            "mobile_number",
                                            setFieldValue
                                          )(e);

                                          // if (isPhoneVerified) {
                                          //   dispatch(resetPhoneVerification());
                                          //   setFieldValue("phone_verified", false);
                                          // }
                                        }}
                                        onBlur={handleBlur}
                                        onFocus={() => setActiveField("mobile_number")}
                                        touched={touched.mobile_number}
                                        error={errors.mobile_number}
                                        activeField={activeField}
                                        placeholder="e.g., 1234567890"
                                        fieldStyles={FIELD_STYLES}
                                      />
                                    </div>

                                    {/* {!phoneIsVerified ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSendPhoneVerificationCode(
                                          values.mobilenumber_countrycode,
                                          values.mobile_number,
                                          setFieldValue
                                        )
                                      }
                                      disabled={
                                        isPhoneSendingCode ||
                                        !/^[0-9]{7,15}$/.test((values.mobile_number || "").replace(/\s/g, ""))
                                      }
                                      className={`mt-6 px-4 py-3 rounded-lg whitespace-nowrap font-medium ${isPhoneSendingCode ||
                                        !/^[0-9]{7,15}$/.test((values.mobile_number || "").replace(/\s/g, ""))
                                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                                        : "bg-blue-600 text-white hover:bg-blue-700"
                                        }`}
                                    >
                                      {isPhoneSendingCode ? (
                                        <div className="flex items-center gap-2">
                                          <RingLoader size={16} color="#fff" />
                                          <span>Sending...</span>
                                        </div>
                                      ) : (
                                        "Verify"
                                      )}
                                    </button>
                                  ) : (
                                    <div className="mt-6 px-4 py-3 bg-green-100 text-green-700 rounded-lg flex items-center gap-2 whitespace-nowrap font-medium">
                                      <FontAwesomeIcon
                                        icon={faCheckCircle}
                                        className="text-green-600"
                                      />
                                      <span>Verified</span>
                                    </div>
                                  )} */}
                                  </div>
                                </div>

                                {touched.mobile_number &&
                                  errors.mobile_number &&
                                  // !phoneIsVerified && (
                                  <div className="text-red-500 text-xs mt-1 flex items-center">
                                    <FontAwesomeIcon
                                      icon={faInfoCircle}
                                      className="mr-1 w-3 h-3"
                                    />
                                    {errors.mobile_number}
                                  </div>
                                  // )
                                }
                              </div>
                            </div>
                            {/* Verification Code Input */}
                            {/* {showPhoneVerificationInput && !phoneIsVerified && (
                            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Enter Verification Code
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <div className="flex-1">
                                  <input
                                    type="text"
                                    value={phoneVerification?.verificationCode || ""}
                                    onChange={handlePhoneVerificationCodeChange}
                                    placeholder="Enter 6-digit code"
                                    maxLength={6}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-sm text-center text-lg tracking-wider"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyPhoneCode(
                                    values.mobile_number,
                                    values.mobilenumber_countrycode,
                                    setFieldValue
                                  )}
                                  disabled={isPhoneVerifying || !phoneVerification?.verificationCode || phoneVerification?.verificationCode?.length !== 6}
                                  className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 whitespace-nowrap"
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
                              </div>

                              <div className="mt-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleResendPhoneCode(
                                    values.mobilenumber_countrycode,
                                    values.mobile_number
                                  )}
                                  disabled={isPhoneSendingCode}
                                  className="text-sm text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isPhoneSendingCode ? 'Sending...' : "Didn't receive code? Resend"}
                                </button>
                              </div>

                              {phoneVerification?.error && (
                                <p className="text-red-500 text-xs mt-3 flex items-center">
                                  <FontAwesomeIcon icon={faExclamationCircle} className="mr-1" />
                                  {typeof phoneVerification.error === 'string'
                                    ? phoneVerification.error
                                    : phoneVerification.error?.message || 'Verification failed'}
                                </p>
                              )}

                              {phoneVerification?.success && !phoneIsVerified && (
                                <p className="text-green-600 text-xs mt-3 flex items-center">
                                  <FontAwesomeIcon icon={faCheckCircle} className="mr-1" />
                                  {phoneVerification.success}
                                </p>
                              )}
                            </div>
                          )} */}
                          </div>

                          {/* Nationality and Gender on same row */}
                          <RequiredCustomSelect
                            id="nationality"
                            label="Nationality"
                            options={nationalityOptions}
                            onChange={enhancedSelectChange(
                              "nationality",
                              setFieldValue,
                            )}
                            value={nationalityOptions.find(
                              (opt) => opt.value === values.nationality,
                            )}
                            touched={touched.nationality}
                            error={errors.nationality}
                            required
                          />
                          <CustomSelect
                            id="gender"
                            label="Gender"
                            options={genderOptions}
                            onChange={enhancedSelectChange("gender", setFieldValue)}
                            value={genderOptions.find(
                              (opt) => opt.value === values.gender,
                            )}
                            touched={touched.gender}
                            error={errors.gender}
                          />

                          {/* Date of Birth and Designation on same row - WITH AGE VALIDATION AND MESSAGE */}
                          <div className="space-y-2">
                            <label htmlFor="dob" className="block text-sm font-medium text-gray-700">
                              Date of Birth
                              <RequiredMark fieldName="dob" />
                            </label>
                            <Field
                              type="date"
                              id="dob"
                              name="dob"
                              max={getMaxDateForDOB()}  // This returns date 18 years ago
                              onChange={(e) => {
                                const selectedDate = e.target.value;
                                const maxDate = getMaxDateForDOB();
                                if (selectedDate > maxDate) {
                                  e.target.value = maxDate;
                                }
                                handleChange(e);
                              }}
                              className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${touched.dob && errors.dob
                                ? "border-red-500 focus:ring-red-500"
                                : touched.dob &&
                                  values.dob &&
                                  !validateAge(values.dob)
                                  ? "border-red-500 focus:ring-red-500"
                                  : "border-gray-300 focus:ring-blue-500"
                                }`}
                            />
                            {/* Age validation message */}
                            {touched.dob && values.dob && !validateAge(values.dob) && (
                              <div className="text-red-500 text-xs mt-1 flex items-center">
                                <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                                You must be at least 18 years old to register
                              </div>
                            )}

                            {/* Helpful message explaining why they can't select certain dates */}
                            <div className="text-xs text-gray-500 mt-1 flex items-center">
                              <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                              You must be at least 18 years old to register. Only dates before {getMaxDateForDOB()} are selectable.
                            </div>

                          </div>

                          <RequiredFormField
                            id="designation"
                            label="Designation"
                            name="designation"
                            value={values.designation || ""}
                            onChange={enhancedHandleChange(
                              "designation",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("designation")}
                            touched={touched.designation}
                            error={errors.designation}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />

                          <RequiredCustomSelect
                            id="responsible_person_occupation"
                            label="Occupation"
                            options={occupationOptions}
                            onChange={enhancedSelectChange("responsible_person_occupation", setFieldValue)}
                            value={occupationOptions.find(opt => opt.value === values.responsible_person_occupation)}
                            touched={touched.responsible_person_occupation}
                            error={errors.responsible_person_occupation}
                            isLoading={occupationLoading}
                            placeholder="Select occupation..."
                          />

                          <RequiredCustomSelect
                            id="isco_code_id"
                            label="Occupation Code (ISCO)"
                            options={iscoCodeOptions}
                            onChange={enhancedSelectChange("isco_code_id", setFieldValue)}
                            value={iscoCodeOptions.find(opt => opt.value === values.isco_code_id)}
                            touched={touched.isco_code_id}
                            error={errors.isco_code_id}
                            isLoading={iscoCodesLoading}
                            placeholder="Select ISCO code..."
                          />

                          {/* ID Document Type and ID Document Number on same row */}
                          <RequiredCustomSelect
                            id="doc_type"
                            label="ID Document Type"
                            options={idDocumentTypeOptions}
                            onChange={enhancedSelectChange(
                              "doc_type",
                              setFieldValue,
                            )}
                            value={idDocumentTypeOptions.find(
                              (opt) => opt.value === values.doc_type,
                            )}
                            touched={touched.doc_type}
                            error={errors.doc_type}
                          />
                          <RequiredFormField
                            id="doc_id"
                            label="ID Document Number"
                            name="doc_id"
                            value={values.doc_id || ""}
                            onChange={enhancedHandleChange("doc_id", setFieldValue)}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("doc_id")}
                            touched={touched.doc_id}
                            error={errors.doc_id}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />

                          {/* ID Issuing Country and ID Issue Date on same row */}
                          <RequiredCustomSelect
                            id="doc_country"
                            label="ID Issuing Country"
                            options={countryOptions}
                            onChange={enhancedSelectChange(
                              "doc_country",
                              setFieldValue,
                            )}
                            value={countryOptions.find(
                              (opt) => opt.value === values.doc_country,
                            )}
                            touched={touched.doc_country}
                            error={errors.doc_country}
                            isLoading={countriesLoading}
                            isCountryField={true}
                            showPhoneCode={false}
                          />
                          <RequiredFormField
                            id="document_issue_state"
                            label="ID Issuing State"
                            name="document_issue_state"
                            value={values.document_issue_state || ""}
                            onChange={enhancedHandleChange(
                              "document_issue_state",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("document_issue_state")}
                            touched={touched.document_issue_state}
                            error={errors.document_issue_state}
                            placeholder="Enter issuing state/province"
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />
                          <RequiredFormField
                            id="id_issued_date"
                            label="ID Issue Date"
                            name="id_issued_date"
                            type="date"
                            value={values.id_issued_date || ""}
                            onChange={enhancedHandleChange(
                              "id_issued_date",
                              setFieldValue,
                            )}
                            onBlur={handleBlur}
                            onFocus={() => setActiveField("id_issued_date")}
                            touched={touched.id_issued_date}
                            error={errors.id_issued_date}
                            activeField={activeField}
                            fieldStyles={FIELD_STYLES}
                          />

                          {/* SSN Field (conditional) */}
                          {(function () {
                            const hasUSDNamedAccount = isNamedAccount;
                            const isRemittanceOnly = remittanceOnlyAccepted;
                            const isUSCountry =
                              values.country === "United States" ||
                              values.country === 186;

                            const shouldShowSSNField =
                              (hasUSDNamedAccount || isRemittanceOnly) &&
                              isUSCountry;

                            return shouldShowSSNField ? (
                              <div className="md:col-span-2">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1">
                                    <FormField
                                      id="ssn"
                                      label="Social Security Number (SSN)"
                                      name="ssn"
                                      value={values.ssn || ""}
                                      onChange={(e) => {
                                        const formatted = formatTaxId(
                                          e.target.value,
                                          "ssn",
                                        );
                                        enhancedHandleChange(
                                          "ssn",
                                          setFieldValue,
                                        )({
                                          target: { value: formatted },
                                        });
                                      }}
                                      onBlur={handleBlur}
                                      onFocus={() => setActiveField("ssn")}
                                      touched={touched.ssn}
                                      error={errors.ssn}
                                      required={true}
                                      placeholder="XXX-XX-XXXX"
                                      activeField={activeField}
                                      fieldStyles={FIELD_STYLES}
                                    />
                                  </div>
                                  <div className="mt-6">
                                    <SSNInfoPopup />
                                  </div>
                                </div>
                                <p className="text-xs text-gray-600 mt-1">
                                  Required for{" "}
                                  {hasUSDNamedAccount
                                    ? "USD Named Accounts"
                                    : "Remittance Services Only accounts"}
                                </p>
                              </div>
                            ) : null;
                          })()}
                        </div>

                        {/* Terms and Conditions section remains the same */}
                        <div className="mt-8">
                          <h3 className="text-lg font-medium mb-4 text-blue-600 border-b border-blue-200 pb-2">
                            Contact Address
                          </h3>

                          {/* Address fields remain the same */}
                          <div className="mb-4">
                            <RequiredCustomSelect
                              id="country"
                              label="Country"
                              options={countryOptions}
                              onChange={enhancedSelectChange(
                                "country",
                                setFieldValue,
                              )}
                              value={countryOptions.find(
                                (opt) => opt.value === values.country,
                              )}
                              touched={touched.country}
                              error={errors.country}
                              isLoading={countriesLoading}
                              isCountryField={true}
                              showPhoneCode={false}
                            />
                          </div>

                          <div className="mb-4">
                            <RequiredFormField
                              id="zip_code"
                              label="ZIP/Postal Code"
                              name="zip_code"
                              value={values.zip_code || ""}
                              onChange={(e) => {
                                const zipCode = e.target.value;
                                enhancedHandleChange("zip_code", setFieldValue)(e);

                                if (zipDebounceTimer) {
                                  clearTimeout(zipDebounceTimer);
                                }

                                const timer = setTimeout(() => {
                                  const countryId = values.country;
                                  if (
                                    zipCode &&
                                    countryId &&
                                    zipCode.replace(/\s+/g, "").length >= 3
                                  ) {
                                    handleResponsiblePersonZipLookup(
                                      zipCode,
                                      countryId,
                                    );
                                  }
                                }, 1000);

                                setZipDebounceTimer(timer);
                              }}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("zip_code")}
                              touched={touched.zip_code}
                              error={errors.zip_code}
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                            {isZipLoading && activeField === "zip_code" && (
                              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                <RingLoader size={16} color="#3b82f6" />
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                            <RequiredFormField
                              id="street_address_1"
                              label="Street Address 1"
                              name="street_address_1"
                              value={values.street_address_1 || ""}
                              onChange={enhancedHandleChange(
                                "street_address_1",
                                setFieldValue,
                              )}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("street_address_1")}
                              touched={touched.street_address_1}
                              error={errors.street_address_1}
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                            <RequiredFormField
                              id="street_address_2"
                              label="Street Address 2/ Suite Address (Optional)"
                              name="street_address_2"
                              value={values.street_address_2 || ""}
                              onChange={enhancedHandleChange(
                                "street_address_2",
                                setFieldValue,
                              )}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("street_address_2")}
                              touched={touched.street_address_2}
                              error={errors.street_address_2}
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          </div>

                          <div className="mb-4">
                            <RequiredFormField
                              id="city"
                              label="City"
                              name="city"
                              value={values.city || ""}
                              onChange={enhancedHandleChange("city", setFieldValue)}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("city")}
                              touched={touched.city}
                              error={errors.city}
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          </div>

                          {/* State/Province with Dynamic Dropdown - RESPONSIBLE PERSON */}
                          <div className="mb-4">
                            <div className="space-y-2">
                              <label htmlFor="state" className="block text-sm font-medium text-gray-700">
                                State/Province
                              </label>

                              {responsiblePersonStates && responsiblePersonStates.length > 0 ? (
                                <Select
                                  id="state"
                                  name="state"
                                  options={responsiblePersonStates.map(state => ({
                                    value: state.id || state.name,
                                    label: state.name
                                  }))}
                                  value={(() => {
                                    const selectedState = responsiblePersonStates.find(s =>
                                      s.id === values.state ||
                                      s.name === values.state
                                    );

                                    if (selectedState) {
                                      return {
                                        value: selectedState.id || selectedState.name,
                                        label: selectedState.name
                                      };
                                    }

                                    if (values.state) {
                                      return {
                                        value: values.state,
                                        label: values.state
                                      };
                                    }

                                    return null;
                                  })()}
                                  onChange={(option) => {
                                    if (option) {
                                      const value = option.label;
                                      setFieldValue("state", value);
                                      setLocalFormData((prev) => ({
                                        ...prev,
                                        state: value,
                                      }));
                                      dispatch(setFormField({
                                        field: "state",
                                        value: value
                                      }));
                                    } else {
                                      setFieldValue("state", "");
                                      setLocalFormData((prev) => ({
                                        ...prev,
                                        state: "",
                                      }));
                                      dispatch(setFormField({
                                        field: "state",
                                        value: ""
                                      }));
                                    }
                                  }}
                                  onBlur={handleBlur}
                                  isDisabled={responsiblePersonStatesLoading || !values.country}
                                  isLoading={responsiblePersonStatesLoading}
                                  placeholder={responsiblePersonStatesLoading ? "Loading states..." : "Select state/province..."}
                                  isClearable={true}
                                  styles={{
                                    control: (base, state) => ({
                                      ...base,
                                      minHeight: "50px",
                                      borderColor: touched.state && errors.state ? "#ef4444" : "#d1d5db",
                                      borderRadius: "0.5rem",
                                      padding: "0.25rem 0.5rem",
                                      fontSize: "0.875rem",
                                      backgroundColor: (!values.country || responsiblePersonStatesLoading) ? "#f3f4f6" : "white",
                                      opacity: (!values.country || responsiblePersonStatesLoading) ? 0.6 : 1,
                                      "&:hover": {
                                        borderColor: touched.state && errors.state ? "#ef4444" : "#9ca3af",
                                      },
                                    }),
                                    placeholder: (base) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                      color: "#6b7280",
                                    }),
                                    menu: (base) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                      zIndex: 9999,
                                    }),
                                    singleValue: (base) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                    }),
                                    option: (base, state) => ({
                                      ...base,
                                      fontSize: "0.875rem",
                                      backgroundColor: state.isSelected ? "#3b82f6" : state.isFocused ? "#eff6ff" : "white",
                                      color: state.isSelected ? "white" : "#1f2937",
                                      "&:hover": {
                                        backgroundColor: "#eff6ff",
                                      },
                                    }),
                                  }}
                                />
                              ) : (
                                <input
                                  type="text"
                                  id="state"
                                  name="state"
                                  value={values.state || ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setFieldValue("state", value);
                                    setLocalFormData((prev) => ({
                                      ...prev,
                                      state: value,
                                    }));
                                    dispatch(setFormField({
                                      field: "state",
                                      value: value
                                    }));
                                  }}
                                  onBlur={handleBlur}
                                  onFocus={() => setActiveField("state")}
                                  disabled={responsiblePersonStatesLoading || !values.country}
                                  placeholder={responsiblePersonStatesLoading ? "Loading states..." : !values.country ? "Please select country first" : "Enter state/province..."}
                                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 
            ${(!values.country || responsiblePersonStatesLoading) ? "bg-gray-100 opacity-60 cursor-not-allowed" : ""}
            ${touched.state && errors.state
                                      ? "border-red-500 focus:ring-red-500"
                                      : "border-gray-300 focus:ring-blue-500"
                                    }`}
                                />
                              )}

                              {touched.state && errors.state && (
                                <div className="text-red-500 text-xs mt-1 flex items-center">
                                  <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                                  {errors.state}
                                </div>
                              )}

                              {responsiblePersonStates && responsiblePersonStates.length === 0 && values.country && !responsiblePersonStatesLoading && (
                                <p className="text-xs text-gray-500 mt-1">
                                  No states available for the selected country. Please enter the state manually.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Terms and Conditions section */}
                        <div className="mt-6 bg-blue-50 p-4 rounded-lg">
                          <h3 className="text-sm font-medium text-gray-700 mb-3">
                            Terms and Conditions
                            <RequiredMark fieldName="terms_and_conditions" />
                          </h3>
                          {termsLoading ? (
                            <div className="flex items-center">
                              <RingLoader
                                color="#0284c7"
                                size={16}
                                className="mr-2"
                              />
                              <p className="text-sm text-gray-500">
                                Loading terms...
                              </p>
                            </div>
                          ) : termsConditions && termsConditions.length > 0 ? (
                            <div className="space-y-3">
                              {termsConditions.map((term) => (
                                <div key={term.id} className="flex items-start">
                                  <div className="flex items-center h-5">
                                    <input
                                      id={`term-${term.id}`}
                                      name={`term-${term.id}`}
                                      type="checkbox"
                                      className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                                      checked={
                                        values.terms_and_conditions?.some(
                                          (t) => t.id === term.id,
                                        ) || false
                                      }
                                      onChange={(e) => {
                                        const isChecked = e.target.checked;
                                        const currentTerms =
                                          values.terms_and_conditions || [];
                                        if (isChecked) {
                                          const newTerm = {
                                            id: term.id,
                                            accepted_at:
                                              new Date().toLocaleString(),
                                            ip: clientMeta.ip,
                                            location: clientMeta.location,
                                            device: navigator.userAgent,
                                          };
                                          setFieldValue("terms_and_conditions", [
                                            ...currentTerms,
                                            newTerm,
                                          ]);
                                        } else {
                                          const updatedTerms = currentTerms.filter(
                                            (t) => t.id !== term.id,
                                          );
                                          setFieldValue(
                                            "terms_and_conditions",
                                            updatedTerms,
                                          );
                                        }
                                      }}
                                    />
                                  </div>
                                  <div className="ml-3 text-sm">
                                    <label
                                      htmlFor={`term-${term.id}`}
                                      className="font-medium text-gray-700"
                                    >
                                      I agree to the{" "}
                                      <a
                                        href={term.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:text-blue-500 hover:underline"
                                      >
                                        {term.title}
                                      </a>
                                    </label>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">
                              No terms available. Please contact support.
                            </p>
                          )}
                          {touched.terms_and_conditions &&
                            errors.terms_and_conditions && (
                              <div className="text-red-500 text-xs mt-2">
                                {errors.terms_and_conditions}
                              </div>
                            )}
                        </div>
                      </>
                    )}
                  </motion.div>
                )}

                {currentStep === 3 && (
                  <motion.div
                    key="step3"
                    variants={stepVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ duration: 0.5 }}
                    className="bg-white p-6 rounded-lg shadow-sm"
                  >
                    {mandatoryFieldsLoading ? (
                      <div className="flex flex-col items-center justify-center py-16">
                        <RingLoader color="#3b82f6" size={50} loading={mandatoryFieldsLoading} />
                        <p className="mt-4 text-gray-600 font-medium">
                          Loading controller information...
                        </p>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-xl font-semibold mb-4">
                          Controller Information
                        </h2>
                        <p className="text-gray-600 mb-6">
                          Please specify if you are the controller of this
                          institution or provide controller details.
                        </p>

                        <ControllerSection
                          values={values}
                          setFieldValue={setFieldValue}
                          handleBlur={handleBlur}
                          touched={touched}
                          errors={errors}
                          countryOptions={countryOptions}
                          countriesLoading={countriesLoading}
                          controllerStates={controllerStates}
                          controllerStatesLoading={controllerStatesLoading}
                          controllerSyncRef={controllerSyncFromPrimaryRef}
                          nationalityOptions={nationalityOptions}
                          genderOptions={genderOptions}
                          showPassword={showPassword}
                          showConfirmPassword={showConfirmPassword}
                          institutionState={institutionState}
                          showSSNField={showSSNField}
                          enhancedHandleChange={enhancedHandleChange}
                          enhancedPasswordChange={enhancedPasswordChange}
                          enhancedSelectChange={enhancedSelectChange}
                          passwordValidationRules={passwordValidationRules}
                          formatTaxId={formatTaxId}
                          handleControllerZipLookup={handleControllerZipLookup}
                          isZipLoading={isZipLoading}
                          activeField={activeField}
                          directorRoles={directorRoles}
                          directorRolesLoading={directorRolesLoading}
                          RequiredFormField={RequiredFormField}
                          RequiredCustomSelect={RequiredCustomSelect}
                          RequiredMark={RequiredMark}
                          isFieldMandatory={isFieldMandatory}
                          resolveApiFieldName={resolveApiFieldName}
                        />

                        {/* Director Dropdown */}
                        <div className="mt-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <RequiredFormField
                              id="doc_state"
                              label="ID Issuing State"
                              name="doc_state"
                              value={values.doc_state || ""}
                              onChange={enhancedHandleChange("doc_state", setFieldValue)}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("doc_state")}
                              touched={touched.doc_state}
                              error={errors.doc_state}
                              isMandatory={isFieldMandatory(resolveApiFieldName("doc_state"), values)}
                              placeholder="e.g., California, NY, London"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />

                            <RequiredFormField
                              id="controllerHouseNumber"
                              label="ApartmentUnit Number"
                              name="controllerHouseNumber"
                              value={values.controllerHouseNumber || ""}
                              onChange={enhancedHandleChange("controllerHouseNumber", setFieldValue)}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("controllerHouseNumber")}
                              touched={touched.controllerHouseNumber}
                              error={errors.controllerHouseNumber}
                              isMandatory={isFieldMandatory(resolveApiFieldName("controllerHouseNumber"), values)}
                              placeholder="e.g., 123, 45A, B-12"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            <RequiredFormField
                              id="percentage_of_shares"
                              label="Percentage of Shares"
                              name="percentage_of_shares"
                              type="number"
                              step="0.01"
                              min="0"
                              max="100"
                              value={values.percentage_of_shares || ""}
                              onChange={enhancedHandleChange("percentage_of_shares", setFieldValue)}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("percentage_of_shares")}
                              touched={touched.percentage_of_shares}
                              error={errors.percentage_of_shares}
                              isMandatory={isFieldMandatory(resolveApiFieldName("percentage_of_shares"), values)}
                              placeholder="e.g., 25.50"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />

                            <RequiredFormField
                              id="suburb"
                              label="Suburb"
                              name="suburb"
                              value={values.suburb || ""}
                              onChange={enhancedHandleChange("suburb", setFieldValue)}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("suburb")}
                              touched={touched.suburb}
                              error={errors.suburb}
                              isMandatory={isFieldMandatory(resolveApiFieldName("suburb"), values)}
                              placeholder="e.g., New Baneshwor"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          </div>

                          {/* Past Nationalities and Aliases - Side by Side */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                            {/* Past Nationalities - Multi-select */}
                            <div>
                              <RequiredCustomSelect
                                id="controller_past_nationalities"
                                label="Past Nationalities"
                                options={nationalityOptions}
                                isMulti={true}
                                onChange={(selectedOptions) => {
                                  const selectedIds = selectedOptions
                                    ? selectedOptions.map((opt) => opt.value)
                                    : [];
                                  setFieldValue("controller_past_nationalities", selectedIds);
                                  setLocalFormData((prev) => ({
                                    ...prev,
                                    controller_past_nationalities: selectedIds,
                                  }));
                                  dispatch(
                                    setFormField({
                                      field: "controller_past_nationalities",
                                      value: selectedIds,
                                    })
                                  );
                                }}
                                value={nationalityOptions.filter((opt) =>
                                  values.controller_past_nationalities?.includes(opt.value)
                                )}
                                onBlur={handleBlur}
                                touched={touched.controller_past_nationalities}
                                error={errors.controller_past_nationalities}
                                placeholder="Select past nationalities..."
                                isMandatory={isFieldMandatory(resolveApiFieldName("controller_past_nationalities"), values)}
                              />
                            </div>

                            <RequiredFormField
                              id="aliases"
                              label="Aliases"
                              name="aliases"
                              value={values.aliases || ""}
                              onChange={enhancedHandleChange("aliases", setFieldValue)}
                              onBlur={handleBlur}
                              onFocus={() => setActiveField("aliases")}
                              touched={touched.aliases}
                              error={errors.aliases}
                              isMandatory={isFieldMandatory(resolveApiFieldName("aliases"), values)}
                              placeholder="e.g., Alias Name"
                              activeField={activeField}
                              fieldStyles={FIELD_STYLES}
                            />
                          </div>


                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5">
                            {/* Left side - Director Role Dropdown */}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Role
                                <RequiredMark fieldName="director_role_id" />
                              </label>
                              <Select
                                id="director_role_id"
                                name="director_role_id"
                                options={directorRoles?.map(role => ({ value: role.id, label: role.name })) || []}
                                onChange={(option) => {
                                  if (option) {
                                    setFieldValue("director_role_id", option.value);
                                    dispatch(setDirectorRoleId(option.value));
                                    dispatch(
                                      setFormField({
                                        field: "director_role_id",
                                        value: option.value,
                                      })
                                    );
                                  } else {
                                    setFieldValue("director_role_id", "");
                                    dispatch(setDirectorRoleId(""));
                                    dispatch(
                                      setFormField({
                                        field: "director_role_id",
                                        value: "",
                                      })
                                    );
                                  }
                                }}
                                value={(directorRoles?.map(role => ({ value: role.id, label: role.name })) || []).find(
                                  (opt) => opt.value === values.director_role_id
                                )}
                                isDisabled={false}
                                isLoading={directorRolesLoading}
                                placeholder="Select director role"
                                isClearable={true}
                                styles={{
                                  control: (base) => ({
                                    ...base,
                                    minHeight: "38px",
                                    borderColor: "#d1d5db",
                                    borderRadius: "0.5rem",
                                    padding: "0.25rem 0.5rem",
                                    "&:hover": {
                                      borderColor: "#9ca3af",
                                    },
                                  }),
                                  placeholder: (base) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                    color: "#6b7280",
                                  }),
                                  menu: (base) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                    zIndex: 9999,
                                  }),
                                  singleValue: (base) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                  }),
                                  option: (base, state) => ({
                                    ...base,
                                    fontSize: "0.875rem",
                                    backgroundColor: state.isSelected
                                      ? "#3b82f6"
                                      : state.isFocused
                                        ? "#eff6ff"
                                        : "white",
                                    color: state.isSelected ? "white" : "#1f2937",
                                    "&:hover": {
                                      backgroundColor: "#eff6ff",
                                    },
                                  }),
                                }}
                              />
                              {touched.director_role_id && errors.director_role_id && (
                                <div className="text-red-500 text-xs mt-1 flex items-center">
                                  <FontAwesomeIcon icon={faInfoCircle} className="mr-1 w-3 h-3" />
                                  {errors.director_role_id}
                                </div>
                              )}
                            </div>

                            {/* Right side - Has Nominees Radio Buttons */}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Has Nominees?
                                <RequiredMark fieldName="has_nominees" />
                              </label>
                              <div className="flex items-center gap-4 pt-1">
                                <label className="flex items-center cursor-pointer">
                                  <input
                                    type="radio"
                                    name="has_nominees"
                                    value="1"
                                    checked={hasNominees === "1"}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setHasNominees(value);
                                      setFieldValue("has_nominees", value);
                                      if (value === "0") {
                                        setNomineeFirstName("");
                                        setNomineeMiddleName("");
                                        setNomineeLastName("");
                                        setFieldValue("nominee_first_name", "");
                                        setFieldValue("nominee_middle_name", "");
                                        setFieldValue("nominee_last_name", "");
                                      }
                                    }}
                                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-sm text-gray-700">Yes</span>
                                </label>
                                <label className="flex items-center cursor-pointer">
                                  <input
                                    type="radio"
                                    name="has_nominees"
                                    value="0"
                                    checked={hasNominees === "0"}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setHasNominees(value);
                                      setFieldValue("has_nominees", value);
                                      if (value === "0") {
                                        setNomineeFirstName("");
                                        setNomineeMiddleName("");
                                        setNomineeLastName("");
                                        setFieldValue("nominee_first_name", "");
                                        setFieldValue("nominee_middle_name", "");
                                        setFieldValue("nominee_last_name", "");
                                      }
                                    }}
                                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="text-sm text-gray-700">No</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Nominee Text Fields - Shows below when "Yes" is selected */}
                        {hasNominees === "1" && (
                          <div className="mt-6 pt-4 border-t border-gray-200">
                            <h4 className="text-md font-medium text-gray-800 mb-4 flex items-center gap-2">
                              <FontAwesomeIcon icon={faUserPlus} className="text-blue-500" />
                              Nominee Information
                              <RequiredMark fieldName="customer_controller_nominees" />
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  First Name
                                  <RequiredMark fieldName="customer_controller_nominees" />
                                </label>
                                <input
                                  type="text"
                                  value={nomineeFirstName}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setNomineeFirstName(value);
                                    setFieldValue("nominee_first_name", value);
                                  }}
                                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="Enter first name"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  Middle Name <span className="text-gray-400 text-xs">(Optional)</span>
                                </label>
                                <input
                                  type="text"
                                  value={nomineeMiddleName}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setNomineeMiddleName(value);
                                    setFieldValue("nominee_middle_name", value);
                                  }}
                                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="Enter middle name"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  Last Name
                                  <RequiredMark fieldName="customer_controller_nominees" />
                                </label>
                                <input
                                  type="text"
                                  value={nomineeLastName}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setNomineeLastName(value);
                                    setFieldValue("nominee_last_name", value);
                                  }}
                                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="Enter last name"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>
                )}

                {currentStep === 4 && (
                  <motion.div
                    key="step4"
                    variants={stepVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ duration: 0.5 }}
                    className="bg-white p-6 rounded-lg shadow-sm"
                  >
                    {mandatoryFieldsLoading ? (
                      <div className="flex flex-col items-center justify-center py-16">
                        <RingLoader color="#3b82f6" size={50} loading={mandatoryFieldsLoading} />
                        <p className="mt-4 text-gray-600 font-medium">
                          Loading owner information...
                        </p>
                      </div>
                    ) : (
                      <OwnerInfo
                        values={values}
                        setFieldValue={setFieldValue}
                        handleChange={handleChange}
                        handleBlur={handleBlur}
                        errors={errors}
                        touched={touched}
                        activeField={activeField}
                        setActiveField={setActiveField}
                        nationalityOptions={nationalityOptions}
                        genderOptions={genderOptions}
                        roleOptions={roleOptions}
                        idDocumentTypeOptions={idDocumentTypeOptions}
                        totalOwnershipPercentage={totalOwnershipPercentage}
                        dispatch={dispatch}
                        countryOptions={countryOptions}
                        countriesLoading={countriesLoading}
                        ownerAdd={ownerAdd}
                        isNamedAccount={isNamedAccount}
                        countries={countries}
                        selectedCurrency={defaultCurrency}
                        isFieldMandatory={isFieldMandatory}
                        resolveApiFieldName={resolveApiFieldName}
                        mandatoryFieldsMap={mandatoryFieldsMap}
                        documentUploadTagOptions={documentUploadTagOptions}
                        taxIdTypes={taxIdTypes}
                      />
                    )}
                  </motion.div>
                )}

                {currentStep === 5 && (
                  <motion.div
                    key="step5"
                    variants={stepVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ duration: 0.5 }}
                    className="bg-white p-6 rounded-lg shadow-sm"
                  >
                    {mandatoryFieldsLoading ? (
                      <div className="flex flex-col items-center justify-center py-16">
                        <RingLoader color="#3b82f6" size={50} loading={mandatoryFieldsLoading} />
                        <p className="mt-4 text-gray-600 font-medium">
                          Loading document requirements...
                        </p>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-xl font-semibold mb-4">
                          Document Upload & Final Review
                        </h2>
                        {documentUpload && (
                          <div className="mb-8">
                            <h3 className="text-lg font-medium mb-4 text-blue-600">
                              Required Documents
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {documents.map((doc) => {
                                //  Check if document is required in API response (by ID or name)
                                const isDocRequired =
                                  doc.required === true ||
                                  Boolean(mandatoryFieldsMap[String(doc.id)]) ||
                                  Boolean(mandatoryFieldsMap[`doc_id_${doc.id}`]) ||
                                  (doc.name && Boolean(mandatoryFieldsMap[doc.name.toLowerCase().trim()]));

                                return (
                                  <div
                                    key={doc.id}
                                    className="border border-gray-200 rounded-lg p-4"
                                  >
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                      {doc.name}{" "}
                                      {isDocRequired && (
                                        <span className="text-red-500 font-bold ml-1">*</span>
                                      )}
                                    </label>
                                    <input
                                      type="file"
                                      onChange={async (e) => {
                                        const file = e.target.files[0];
                                        if (file) {
                                          const base64Data =
                                            await convertFileToBase64(file);
                                          const fileData = {
                                            name: file.name,
                                            type: file.type,
                                            size: file.size,
                                            base64: base64Data,
                                          };

                                          setFieldValue(
                                            `user_image.${doc.id}`,
                                            fileData,
                                          );
                                        }
                                      }}
                                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                      accept=".jpg,.jpeg,.png,.pdf"
                                    />
                                    {values.user_image &&
                                      values.user_image[doc.id] && (
                                        <p className="text-sm text-green-600 mt-1">
                                          ✓ Document uploaded:{" "}
                                          {values.user_image[doc.id].name}
                                        </p>
                                      )}
                                    {touched.user_image?.[doc.id] &&
                                      errors.user_image?.[doc.id] && (
                                        <div className="text-red-500 text-xs mt-1">
                                          {errors.user_image[doc.id]}
                                        </div>
                                      )}
                                    {doc.description && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        {doc.description}
                                      </p>
                                    )}
                                    {/* Document Upload Tag Dropdown */}
                                    <div className="mt-3">
                                      <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Document Tag
                                      </label>
                                      <Select
                                        options={documentUploadTagOptions}
                                        isLoading={documentUploadTagsLoading}
                                        isClearable
                                        placeholder={
                                          documentUploadTagsLoading
                                            ? "Loading tags..."
                                            : "Select document tag..."
                                        }
                                        value={
                                          documentUploadTagOptions.find(
                                            (opt) =>
                                              String(opt.value) ===
                                              String(values.document_tags?.[doc.id])
                                          ) || null
                                        }
                                        onChange={(option) => {
                                          const tagVal = option ? option.value : "";
                                          setFieldValue(`document_tags.${doc.id}`, tagVal);
                                          setLocalFormData((prev) => ({
                                            ...prev,
                                            document_tags: {
                                              ...(prev.document_tags || {}),
                                              [doc.id]: tagVal,
                                            },
                                          }));
                                        }}
                                        styles={{
                                          control: (base) => ({
                                            ...base,
                                            minHeight: "38px",
                                            fontSize: "0.875rem",
                                            borderColor: "#d1d5db",
                                            borderRadius: "0.5rem",
                                          }),
                                          menu: (base) => ({
                                            ...base,
                                            fontSize: "0.875rem",
                                            zIndex: 9999,
                                          }),
                                        }}
                                      />
                                    </div>

                                    {/* Document Description Text Field */}
                                    <div className="mt-3">
                                      <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Description
                                      </label>
                                      <input
                                        type="text"
                                        value={values.document_descriptions?.[doc.id] || ""}
                                        onChange={(e) => {
                                          const descVal = e.target.value;
                                          setFieldValue(
                                            `document_descriptions.${doc.id}`,
                                            descVal
                                          );
                                          setLocalFormData((prev) => ({
                                            ...prev,
                                            document_descriptions: {
                                              ...(prev.document_descriptions || {}),
                                              [doc.id]: descVal,
                                            },
                                          }));
                                        }}
                                        placeholder="Enter document description..."
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="border-t pt-6">
                          <h3 className="text-lg font-medium mb-4">
                            Final Agreement
                          </h3>
                          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                            <label className="flex items-start space-x-3 cursor-pointer">
                              <Field
                                name="terms_agreement"
                                type="checkbox"
                                checked={values.terms_agreement || false}
                                className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">
                                I certify that all information provided is true and
                                accurate to the best of my knowledge. I agree to
                                abide by the terms and conditions of this
                                institution registration.
                              </span>
                            </label>
                            {touched.terms_agreement && errors.terms_agreement && (
                              <div className="text-red-500 text-xs mt-2 ml-7">
                                {errors.terms_agreement}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start space-x-3">
                          <i className="fas fa-check-circle text-green-600 mt-1"></i>
                          <div>
                            <h3 className="text-lg font-medium text-green-800 mb-1">
                              Ready to Submit!
                            </h3>
                            <p className="text-green-700 text-sm">
                              Please review all information before submitting. Once
                              submitted, your application will be processed and you
                              will receive a confirmation email.
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-8 flex items-center justify-between gap-4 md:gap-12">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => dispatch(setCurrentStep(currentStep - 1))}
                    className="flex items-center justify-center w-full md:w-auto gap-2 rounded-xl bg-gray-100 px-6 py-3 text-gray-700 shadow-sm hover:bg-gray-200 transition-all duration-200 font-medium"
                  >
                    ← Previous
                  </button>
                ) : (
                  <div />
                )}

                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleNextStep(values, {
                        setErrors,
                        setTouched,
                        validateForm,
                      })
                    }
                    disabled={loading || pepAssociated === "1"}
                    className="flex items-center justify-center w-full md:w-auto gap-2 rounded-xl bg-blue-600 px-8 py-3 text-white shadow-md hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 font-medium"
                  >
                    {loading ? <RingLoader size={20} color="#fff" /> : "Next →"}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={
                      loading ||
                      !isStepComplete(5, values, errors, touched) ||
                      isSubmitting ||
                      pepAssociated === "1"
                    }
                    className="flex items-center justify-center w-full md:w-auto gap-2 rounded-xl bg-green-600 px-8 py-3 text-white shadow-md hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 font-medium"
                  >
                    {isSubmitting ? (
                      <>
                        <RingLoader size={20} color="#fff" />
                        <span>Processing Registration...</span>
                      </>
                    ) : (
                      <>
                        <i className="fas fa-check"></i> Complete Registration
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="mt-4 border-t pt-4">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="w-full py-2 text-red-500 hover:text-red-700 text-sm transition-colors"
                >
                  Cancel Registration
                </button>
              </div>

              {showPopup && errorMessage && (
                <InstitutionPopup
                  onClose={() => dispatch(setShowPopup(false))}
                  message={errorMessage}
                  type="error"
                />
              )}
              {/* {showSSNConfirmation && (
                <SSNConfirmationPopup
                  onClose={handleSSNCancel}
                  onConfirm={handleSSNConfirm}
                  accountType={
                    isNamedAccount
                      ? "USD Named Account"
                      : "Remittance Services Only"
                  }
                />
              )} */}
              {showPepPopup && (
                <PEPPopup onClose={() => setShowPepPopup(false)} />
              )}

            </Form>
          );
        }}
      </Formik>
    </div>
  );
};

export default Institution;