import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../../services/api";

const API_URL = import.meta.env.VITE_API_URL;

// ✅ Helper: detect coordination/cancellation artifacts — never show these as real errors
const isCancellationError = (payload) => {
  if (!payload) return false;
  const msg = typeof payload === "string" ? payload : String(payload);
  return (
    msg.includes("Duplicate request") ||
    msg.includes("globally coordinated") ||
    msg.includes("throttled") ||
    msg.includes("cancelled") ||
    msg.includes("Cancel") ||
    msg.includes("already in progress")
  );
};

const getFxSignature = () => {
  const isWhiteLabelled = localStorage.getItem("iswhitelabelledpartner");
  console.log("headerslice isWhiteLabelled", isWhiteLabelled);
  const partnerId =
    isWhiteLabelled === "1"
      ? localStorage.getItem("whitelabelledpartnerid") || "9"
      : "9";
  return `POST-${API_URL}/partner-fxcurrencies-{"partner_id":"${partnerId}"}`;
};

const getChargesSignature = (customerId) => {
  return `GET-${API_URL}/get-charges/${customerId}-{}`;
};

// FX currencies thunk with coordination
export const fetchPartnerFxCurrencies = createAsyncThunk(
  "header/fetchPartnerFxCurrencies",
  async (bearertoken, { rejectWithValue }) => {
    try {
      if (!bearertoken) throw new Error("Bearer token missing");

      const isWhiteLabelled = localStorage.getItem("iswhitelabelledpartner");
      const partnerId =
        isWhiteLabelled === "1"
          ? localStorage.getItem("whitelabelledpartnerid") || "9"
          : "9";

      const response = await api.post(
        `/partner-fxcurrencies?partner_id=${partnerId}`,
        {},
        {
          headers: { Authorization: `Bearer ${bearertoken}` },
          timeout: 30000, // ✅ increased from 10000
        }
      );

      if (response?.__cancelled) return [];

      return response.data.rates || [];
    } catch (error) {
      console.error("❌ fetchPartnerFxCurrencies error:", error);
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchUserProfile = createAsyncThunk(
  "header/fetchUserProfile",
  async ({ customerId, bearertoken }, { rejectWithValue }) => {
    try {
      const customerUuid = localStorage.getItem("customer_uuid");

      if (!bearertoken || !customerUuid)
        throw new Error("Missing token or customer UUID");

      const response = await api.get(`/customers/get-profile/${customerUuid}`, {
        headers: { Authorization: `Bearer ${bearertoken}` },
        timeout: 30000, // ✅ increased from 10000
      });

      // ✅ Silently cancelled (Header duplicate) — return null, not an error
      if (response?.__cancelled) return null;
      if (response.data.status === "success") {
        const rawProfile = response.data.profile || response.data.data;
        if (!rawProfile) {
          throw new Error("Profile object missing in API response");
        }

        const profile = {
          ...rawProfile,
          gender_id: rawProfile.gender_id ?? rawProfile.gender ?? "",
          country_id: rawProfile.country_id ?? rawProfile.country ?? "",
          country_name:
            rawProfile.country_name ?? rawProfile.responsiblecountryname ?? "",
          resident_country_id:
            rawProfile.resident_country_id ?? rawProfile.resident_country ?? "",
          nationality_id:
            rawProfile.nationality_id ?? rawProfile.nationality ?? "",
          nationality:
            rawProfile.nationalityname ?? rawProfile.nationality ?? "",
          dob: rawProfile.dob ? rawProfile.dob.replace(/\//g, "-") : "",
          occupation_id:
            rawProfile.occupation_id ?? rawProfile.occupation ?? "",
          id_document_type_id:
            rawProfile.id_document_type_id ?? rawProfile.document_id ?? "",
          id_document_number:
            rawProfile.id_document_number ?? rawProfile.identityNumber ?? "",
          id_document_type_country_id:
            rawProfile.id_document_type_country_id ??
            rawProfile.identityCountry ??
            "",
          id_document_issue_date:
            rawProfile.id_document_issue_date ?? rawProfile.issueDate ?? "",
          id_document_expiry_date:
            rawProfile.id_document_expiry_date ?? rawProfile.expiryDate ?? "",
          active_status:
            rawProfile.active_status === 1
              ? "Active"
              : rawProfile.active_status === 0
                ? "Inactive"
                : rawProfile.active_status,
          kyc_status:
            rawProfile.kyc_status === 1
              ? "Completed"
              : rawProfile.kyc_status === 0
                ? "Pending"
                : rawProfile.kyc_status,
          tax_id_type_name:
            rawProfile.tax_id_type_name ?? rawProfile.tax_id_type_other ?? "",
        };

        if (profile.profile_image) {
          localStorage.setItem("profilePicture", profile.profile_image);
        }

        localStorage.setItem("firstName", profile.first_name || "");
        localStorage.setItem("lastName", profile.last_name || "");
        localStorage.setItem("middleName", profile.middle_name || "");
        localStorage.setItem("countryId", profile.country_id ?? "");
        return profile;
      }
      else {
        throw new Error(response.data.message || "Failed to fetch profile");
      }
    } catch (error) {
      console.error("❌ fetchUserProfile error:", error);
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch profile"
      );
    }

  }
);

export const fetchChargesData = createAsyncThunk(
  "header/fetchChargesData",
  async ({ customerId, authtoken }, { rejectWithValue }) => {
    try {
      if (!authtoken || !customerId)
        throw new Error("Missing authentication token or customer ID");

      const response = await api.get(`/get-charges/${customerId}`, {
        headers: { Authorization: `Bearer ${authtoken}` },
        timeout: 30000, // ✅ increased from 8000
      });

      if (response?.__cancelled) return [];

      const chargesData =
        response.data.charge_details ||
        response.data.charges ||
        response.data.data ||
        [];

      if (chargesData.length > 0) {
        return chargesData;
      } else {
        throw new Error("No charges data available");
      }
    } catch (error) {
      console.error("❌ fetchChargesData error:", error);
      let errorMessage = "Failed to fetch charges data";
      if (error.response) {
        errorMessage =
          error.response.data?.message ||
          `Server error: ${error.response.status}`;
      } else if (error.request) {
        errorMessage = "Network error: Unable to connect to server";
      } else {
        errorMessage = error.message || "Unknown error occurred";
      }
      return rejectWithValue(errorMessage);
    }
  }
);

const initialState = {
  partnerFxCurrencies: [],
  hasFxData: false,
  profileData: null,
  profileLoading: false,
  profileError: null,
  chargesData: [],
  chargesLoading: false,
  chargesError: null,
  chargesLastFetched: null,
  loading: false,
  error: null,
  isDropdownOpen: false,
  fetchStatus: {
    fx: "idle",
    profile: "idle",
    charges: "idle",
  },
  headerColor: localStorage.getItem("header_color") || "bg-sky-800",
  isWhitelabelledCustomer:
    localStorage.getItem("isWhitelabelledCustomer") || "N",
  authtoken: localStorage.getItem("authtoken"),
  isStaffLogin: localStorage.getItem("is_staff_login"),
  staffRole: localStorage.getItem("staff_role"),
  isOwnerLogin: localStorage.getItem("is_owner_login"),
  ownerId: localStorage.getItem("owner_id"),
  ownerRoleName: localStorage.getItem("owner_role_name"),
  staffId: localStorage.getItem("staff_id"),
  isRemittanceOnlyCustomer: localStorage.getItem("isRemittanceOnlyCustomer"),
  isWhitelabelledCustomerPartnerId: localStorage.getItem(
    "whitelabelled_customer_partnerid"
  ),
  logoutTime: localStorage.getItem("logoutTime")
    ? parseInt(localStorage.getItem("logoutTime"), 10)
    : 180000,
};

const headerSlice = createSlice({
  name: "header",
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    openDropdown: (state) => {
      state.isDropdownOpen = true;
    },
    closeDropdown: (state) => {
      state.isDropdownOpen = false;
    },
    setHeaderColor: (state, action) => {
      state.headerColor = action.payload;
    },
    updateLocalStorageState: (state) => {
      state.headerColor = localStorage.getItem("header_color") || "bg-sky-800";
      state.isWhitelabelledCustomer =
        localStorage.getItem("isWhitelabelledCustomer") || "N";
      state.authtoken = localStorage.getItem("authtoken");
      state.isStaffLogin = localStorage.getItem("is_staff_login");
      state.staffRole = localStorage.getItem("staff_role");
      state.isOwnerLogin = localStorage.getItem("is_owner_login");
      state.ownerId = localStorage.getItem("owner_id");
      state.ownerRoleName = localStorage.getItem("owner_role_name");
      state.staffId = localStorage.getItem("staff_id");
      state.isRemittanceOnlyCustomer = localStorage.getItem(
        "isRemittanceOnlyCustomer"
      );
      state.isWhitelabelledCustomerPartnerId = localStorage.getItem(
        "whitelabelled_customer_partnerid"
      );
    },
    clearAuthData: (state) => {
      state.authtoken = null;
      state.error = null;
      state.loading = false;
      state.isDropdownOpen = false;
      state.fetchStatus = { fx: "idle", profile: "idle", charges: "idle" };
    },
    clearProfileData: (state) => {
      state.profileData = null;
      state.profileLoading = false;
      state.profileError = null;
      state.fetchStatus.profile = "idle";
    },
    clearChargesData: (state) => {
      state.chargesData = [];
      state.chargesLoading = false;
      state.chargesError = null;
      state.chargesLastFetched = null;
      state.fetchStatus.charges = "idle";
    },
    setChargesLoading: (state, action) => {
      state.chargesLoading = action.payload;
    },
    resetChargesError: (state) => {
      state.chargesError = null;
    },
    resetFetchStatus: (state) => {
      state.fetchStatus = { fx: "idle", profile: "idle", charges: "idle" };
    },
    resetHeaderState: () => initialState,
    clearApiCache: () => { },
    forceRefreshProfile: (state) => {
      state.fetchStatus.profile = "idle";
      state.profileData = null;
      state.profileError = null; // ✅ also clear error so retry works
      state.profileLoading = false;
    },
    forceRefreshFx: (state) => {
      state.fetchStatus.fx = "idle";
      state.partnerFxCurrencies = [];
      state.hasFxData = false;
    },
    forceRefreshCharges: (state) => {
      state.fetchStatus.charges = "idle";
      state.chargesData = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // ── FX ──────────────────────────────────────────────────────────────
      .addCase(fetchPartnerFxCurrencies.pending, (state) => {
        state.loading = true;
        state.fetchStatus.fx = "loading";
        state.error = null;
      })
      .addCase(fetchPartnerFxCurrencies.fulfilled, (state, action) => {
        state.loading = false;
        state.partnerFxCurrencies = action.payload || [];
        state.hasFxData = (action.payload || []).length > 0;
        state.fetchStatus.fx = "succeeded";
        state.error = null;
      })
      .addCase(fetchPartnerFxCurrencies.rejected, (state, action) => {
        state.loading = false;
        state.hasFxData = false;
        if (isCancellationError(action.payload)) {
          state.fetchStatus.fx = "idle";
        } else {
          state.error = action.payload;
          state.fetchStatus.fx = "failed";
        }
      })

      // ── PROFILE ─────────────────────────────────────────────────────────
      .addCase(fetchUserProfile.pending, (state) => {
        state.profileLoading = true;
        state.fetchStatus.profile = "loading";
        state.profileError = null;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profileError = null;

        // ✅ ADD THIS: Cache customer type in localStorage
        const customerType = state.profileData?.customer_type;
        if (customerType) {
          localStorage.setItem('customer_type', customerType);
        }

        if (action.payload !== null) {
          console.log(
            "✅ REDUX: Profile data received:",
            action.payload?.first_name
          );
          state.profileData = action.payload;
          state.fetchStatus.profile = "succeeded";
          state.isWhitelabelledCustomer =
            localStorage.getItem("isWhitelabelledCustomer") || "N";
        } else {
          // null = silently cancelled, keep existing data
          console.log(
            "⚠️ REDUX: Profile fetch cancelled (coordination) — keeping existing data"
          );
          state.fetchStatus.profile = "idle";
        }
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.profileLoading = false;
        if (isCancellationError(action.payload)) {
          // ✅ Never surface coordination errors to the UI
          console.log(
            "⚠️ REDUX: Profile duplicate/throttled — ignoring silently"
          );
          state.fetchStatus.profile = "idle";
        } else {
          state.profileError = action.payload;
          state.fetchStatus.profile = "failed";
          console.error(
            "❌ Profile fetch rejected in reducer:",
            action.payload
          );
        }
      })

      // ── CHARGES ─────────────────────────────────────────────────────────
      .addCase(fetchChargesData.pending, (state) => {
        state.chargesLoading = true;
        state.chargesError = null;
        state.fetchStatus.charges = "loading";
      })
      .addCase(fetchChargesData.fulfilled, (state, action) => {
        state.chargesLoading = false;
        state.chargesData = action.payload || [];
        state.chargesError = null;
        state.chargesLastFetched = new Date().toISOString();
        state.fetchStatus.charges = "succeeded";
      })
      .addCase(fetchChargesData.rejected, (state, action) => {
        state.chargesLoading = false;
        state.chargesData = [];
        if (isCancellationError(action.payload)) {
          state.fetchStatus.charges = "idle";
        } else {
          state.chargesError = action.payload;
          state.fetchStatus.charges = "failed";
          console.error("❌ Charges fetch failed:", action.payload);
        }
      });
  },
});

export const selectHeader = (state) => state.header;
export const selectHeaderLoading = (state) => state.header.loading;
export const selectHeaderError = (state) => state.header.error;
export const selectIsDropdownOpen = (state) => state.header.isDropdownOpen;
export const selectHeaderColor = (state) => state.header.headerColor;
export const selectFetchStatus = (state) => state.header.fetchStatus;
export const selectPartnerFxCurrencies = (state) =>
  state.header.partnerFxCurrencies;
export const selectHasFxData = (state) => state.header.hasFxData;
export const selectProfileData = (state) => state.header.profileData;
export const selectProfileLoading = (state) => state.header.profileLoading;
export const selectProfileError = (state) => state.header.profileError;
export const selectChargesData = (state) => state.header.chargesData;
export const selectChargesLoading = (state) => state.header.chargesLoading;
export const selectChargesError = (state) => state.header.chargesError;
export const selectChargesLastFetched = (state) =>
  state.header.chargesLastFetched;
export const selectChargesFetchStatus = (state) =>
  state.header.fetchStatus.charges;
export const selectIsStaffLogin = (state) => state.header.isStaffLogin;
export const selectStaffRole = (state) => state.header.staffRole;
export const selectIsOwnerLogin = (state) => state.header.isOwnerLogin;
export const selectOwnerId = (state) => state.header.ownerId;
export const selectOwnerRoleName = (state) => state.header.ownerRoleName;
export const selectStaffId = (state) => state.header.staffId;
export const selectIsRemittanceOnlyCustomer = (state) =>
  state.header.isRemittanceOnlyCustomer;
export const selectIsWhitelabelledCustomerPartnerId = (state) =>
  state.header.isWhitelabelledCustomerPartnerId;

export const {
  setLoading,
  setError,
  openDropdown,
  closeDropdown,
  setHeaderColor,
  updateLocalStorageState,
  clearAuthData,
  clearProfileData,
  clearChargesData,
  setChargesLoading,
  resetChargesError,
  resetFetchStatus,
  resetHeaderState,
  clearApiCache,
  forceRefreshProfile,
  forceRefreshFx,
  forceRefreshCharges,
} = headerSlice.actions;

export default headerSlice.reducer;