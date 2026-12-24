import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import Select from "react-select";
import { RingLoader } from "react-spinners";
import { motion } from "framer-motion";
import {
    FaCheckCircle,
    FaTimesCircle,
    FaLock,
    FaPlus,
    FaEdit,
    FaFileAlt,
    FaArrowLeft,
} from "react-icons/fa";

import {
    fetchCountries,
    selectCountriesOptions,
} from "../../../features/Auth/slices/countrySlice";
import {
    fetchInstitutionAccountTypes,
    selectInstitutionAccountTypes,
    fetchInstitutionTypes,
    selectInstitutionTypes,
    fetchEmployeesNumberTypes,
    selectEmployeesNumberTypes,
    fetchIndustryTypes,
    selectIndustryTypes,
    fetchIndustryTypeVerticals,
    selectIndustryTypeVerticals,
    fetchIndustryTypesByVerticalAndBankAccounts,
    selectFilteredIndustryTypes,
    selectIndustryTypesByVerticalLoading,
    fetchTaxIdTypes,
    selectTaxIdTypes,
    fetchGenders,
    selectGenders,
    fetchNationalities,
    selectNationalities,
    fetchIdDocumentTypes,
    selectIdDocumentTypes,
    fetchDirectorRoles,
    selectDirectorRoles,
    fetchOwnerRoles,
    selectRoles,
    fetchOccupation,
    selectOccupation,
    fetchDocumentUploadTags,
    selectDocumentUploadTags,
} from "../../../features/Auth/slices/institutionRegistrationSlice";

const API_URL = import.meta.env.VITE_API_URL;

/* ===================== STYLES ===================== */
const inputCls =
    "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:cursor-not-allowed disabled:bg-slate-100";

const selectStyles = {
    control: (base, state) => ({
        ...base,
        minHeight: 42,
        borderRadius: 8,
        borderColor: state.isFocused ? "#0d9488" : "#cbd5e1",
        boxShadow: state.isFocused ? "0 0 0 2px rgba(13,148,136,.2)" : "none",
        "&:hover": { borderColor: state.isFocused ? "#0d9488" : "#94a3b8" },
        fontSize: 14,
    }),
    placeholder: (base) => ({ ...base, color: "#94a3b8" }),
    option: (base, state) => ({
        ...base,
        fontSize: 14,
        backgroundColor: state.isSelected ? "#0f766e" : state.isFocused ? "#f0fdfa" : "#fff",
        color: state.isSelected ? "#fff" : "#0f172a",
    }),
    multiValue: (base) => ({ ...base, backgroundColor: "#ccfbf1", borderRadius: 6 }),
    multiValueLabel: (base) => ({ ...base, color: "#115e59", fontSize: 12 }),
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
};

const TABS = [
    { id: "business", label: "Business Information" },
    { id: "responsible", label: "Responsible Person" },
    { id: "controllers", label: "Office Controllers" },
    { id: "owners", label: "Owners" },
    { id: "documents", label: "Documents" },
];

/* ===================== HELPERS ===================== */
const str = (v) => (v === null || v === undefined ? "" : v);
const int = (v) => (v !== "" && v !== null && v !== undefined ? parseInt(v, 10) : null);
const isYes = (v) => String(v) === "1";
const sameId = (a, b) => String(a) === String(b);

const optsOf = (arr) =>
    (arr || []).map((o) => ({
        value: o.id,
        label:
            o.code && (o.name || o.title || o.description)
                ? `${o.code} - ${o.name || o.title || o.description}`
                : o.name || o.label || o.title || o.description || o.code || String(o.id),
    }));

const errText = (m) => {
    if (!m) return null;
    if (typeof m === "string") return m;
    if (typeof m === "object") {
        const all = Object.values(m).flat();
        return all.length ? all.join(" ") : null;
    }
    return String(m);
};

const apiErr = (err) =>
    errText(err.response?.data?.errors) ||
    errText(err.response?.data?.message) ||
    err.message ||
    "Something went wrong. Please try again.";

const formatEin = (raw) => {
    const v = raw.replace(/\D/g, "");
    if (v.length <= 2) return v;
    return `${v.slice(0, 2)}-${v.slice(2, 9)}`;
};

const formatSsn = (raw) => {
    const v = raw.replace(/\D/g, "");
    if (v.length <= 3) return v;
    if (v.length <= 5) return `${v.slice(0, 3)}-${v.slice(3)}`;
    return `${v.slice(0, 3)}-${v.slice(3, 5)}-${v.slice(5, 9)}`;
};

const validate = () => ({});

/* ===================== UI PIECES ===================== */
const Card = ({ title, subtitle, children }) => (
    <section className="border-b border-slate-200 py-8 first:pt-2 last:border-b-0">
        <div className="mb-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">{children}</div>
    </section>
);


const Field = ({ label, required, full, error, hint, children }) => (
    <div className={full ? "md:col-span-2" : ""}>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
        </label>
        {children}
        {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
);

const FieldView = ({ f, form, onChange, error }) => {
    if (f.show && !f.show(form)) return null;
    const val = form[f.name];
    const disabled = typeof f.disabled === "function" ? f.disabled(form) : f.disabled;
    let control;

    if (f.type === "custom") {
        control = f.render(form, onChange);
    } else if (f.type === "select" || f.type === "multi") {
        const opts = f.options || [];
        const multi = f.type === "multi";
        control = (
            <Select
                isMulti={multi}
                options={opts}
                value={
                    multi
                        ? opts.filter((o) => (val || []).some((x) => sameId(x, o.value)))
                        : opts.find((o) => sameId(o.value, val)) || null
                }
                onChange={(o) =>
                    multi
                        ? onChange(f.name, (o || []).map((x) => x.value))
                        : onChange(f.name, o ? o.value : "")
                }
                placeholder={f.placeholder || `Select ${f.label.toLowerCase()}`}
                isSearchable
                isClearable
                isLoading={f.loading}
                isDisabled={disabled || f.loading}
                styles={selectStyles}
                menuPortalTarget={document.body}
            />
        );
    } else if (f.type === "yesno") {
        control = (
            <div className="flex h-[42px] items-center gap-6">
                {[
                    ["1", "Yes"],
                    ["0", "No"],
                ].map(([v, l]) => (
                    <label key={v} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                        <input
                            type="radio"
                            name={f.name}
                            checked={String(val) === v}
                            onChange={() => onChange(f.name, v)}
                            disabled={disabled}
                            className="h-4 w-4 accent-teal-600"
                        />
                        {l}
                    </label>
                ))}
            </div>
        );
    } else if (f.type === "textarea") {
        control = (
            <textarea
                rows={f.rows || 3}
                value={str(val)}
                onChange={(e) => onChange(f.name, e.target.value)}
                placeholder={f.placeholder}
                disabled={disabled}
                className={inputCls}
            />
        );
    } else {
        control = (
            <input
                type={f.type || "text"}
                step={f.type === "number" ? "0.01" : undefined}
                value={str(val)}
                onChange={(e) => onChange(f.name, e.target.value)}
                placeholder={f.placeholder}
                disabled={disabled}
                className={`${inputCls} ${error ? "!border-rose-500 !bg-rose-50" : ""}`}
            />
        );
    }

    return (
        <Field label={f.label} required={f.required} full={f.full} error={error} hint={f.hint}>
            {control}
        </Field>
    );
};

const Groups = ({ groups, form, onChange, errors }) =>
    groups.map((g) => (
        <Card key={g.title} title={g.title} subtitle={g.subtitle}>
            {g.fields.map((f) => (
                <FieldView key={f.name} f={f} form={form} onChange={onChange} error={errors?.[f.name]} />
            ))}
        </Card>
    ));

const SaveBar = ({ busy, label = "Save Changes", onCancel }) => (
    <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
        {onCancel && (
            <button
                type="button"
                onClick={onCancel}
                className="rounded-lg bg-slate-100 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
                Cancel
            </button>
        )}
        <button
            type="submit"
            disabled={busy}
            className="flex min-w-36 items-center justify-center gap-2 rounded-lg bg-teal-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
            {busy ? (
                <>
                    <RingLoader size={16} color="#ffffff" />
                    <span>Saving...</span>
                </>
            ) : (
                label
            )}
        </button>
    </div>
);

const Modal = ({ children }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
        <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            {children}
        </div>
    </div>
);

const EntityCard = ({ title, lines, badge, onEdit }) => (
    <div className="flex flex-col rounded-xl border border-slate-200 p-5">
        <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold text-slate-900">{title}</h4>
            {badge && (
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                    {badge}
                </span>
            )}
        </div>
        <div className="mt-2 space-y-0.5 text-sm text-slate-500">
            {lines.filter(Boolean).map((l, i) => (
                <p key={i} className="break-words">
                    {l}
                </p>
            ))}
        </div>
        <div className="mt-4 border-t border-slate-100 pt-3">
            <button
                type="button"
                onClick={onEdit}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700"
            >
                <FaEdit className="h-3 w-3" /> Edit
            </button>
        </div>
    </div>
);

const ListHeader = ({ title, count, addLabel, onAdd }) => (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {count}
            </span>
        </div>
        <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
            <FaPlus className="h-3 w-3" /> {addLabel}
        </button>
    </div>
);

const Empty = ({ text }) => (
    <div className="rounded-xl border-2 border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
        {text}
    </div>
);

/* ===================== INITIAL FORMS ===================== */
const emptyController = {
    controller_uuid: "", controller_first_name: "", controller_middle_name: "", controller_last_name: "",
    controller_email: "", controller_resident_country: "", controller_mobilenumber_countrycode: "",
    controller_mobile_number: "", controller_nationality: "", controller_country: "", controller_state: "",
    controller_city: "", controller_street_address_1: "", controller_street_address_2: "",
    controller_zip_code: "", controller_gender: "", controller_dob: "", controller_designation: "",
    controller_ssn: "", controller_doc_type: "", controller_doc_id: "", controller_doc_country: "",
    controller_doc_state: "", director_role_id: "",
    percentage_of_shares: "", apartment_unit: "", suburb: "", controller_past_nationalities: [],
    aliases: "", has_nominees: "0", nominee_first_name: "", nominee_middle_name: "", nominee_last_name: "",
};

const emptyOwner = {
    owner_uuid: "", owner_first_name: "", owner_middle_name: "", owner_last_name: "", owner_email: "",
    owner_phone_number: "", owner_phone_number_country_code: "", owner_country_id: "", ownership_percentage: "",
    owner_dob: "", ssn: "", owner_gender: "", owner_resident_country: "", owner_nationality: "", owner_zip_code: "",
    owner_street_address_1: "", owner_street_address_2: "", apartment_unit: "", owner_city: "", owner_state: "",
    owner_designation: "", tax_id_type: "", tax_id_type_other: "", tax_id: "", owner_doc_type: "",
    owner_doc_id: "", owner_doc_country: "", owner_id_issuing_state: "", id_document_file: null,
    existing_doc_url: "", doc_tag_id: "", doc_description: "", director_role_id: "", owner_role_id: "",
    is_responsible_person_owner: "1", needs_access_to_system: "0",
};

/* ===================== MAIN ===================== */
const EditBusinessCustomerDetails = () => {
    const { customerUuid, token } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();  

    const countriesRaw = useSelector(selectCountriesOptions) || [];
    const accountTypes = useSelector(selectInstitutionAccountTypes) || [];
    const institutionTypes = useSelector(selectInstitutionTypes) || [];
    const employeesTypes = useSelector(selectEmployeesNumberTypes) || [];
    const allIndustryTypes = useSelector(selectIndustryTypes) || [];
    const filteredIndustryTypes = useSelector(selectFilteredIndustryTypes) || [];
    const industryTypesLoading = useSelector(selectIndustryTypesByVerticalLoading);
    const verticals = useSelector(selectIndustryTypeVerticals) || [];
    const taxIdTypes = useSelector(selectTaxIdTypes) || [];
    const genders = useSelector(selectGenders) || [];
    const nationalities = useSelector(selectNationalities) || [];
    const idDocTypes = useSelector(selectIdDocumentTypes) || [];
    const directorRoles = useSelector(selectDirectorRoles) || [];
    const ownerRoles = useSelector(selectRoles) || [];
    const occupations = useSelector(selectOccupation) || [];
    const docTags = useSelector(selectDocumentUploadTags) || [];

    const [bearer, setBearer] = useState("");
    const [ready, setReady] = useState(false);
    const [done, setDone] = useState(false);  
    const [loadError, setLoadError] = useState("");
    const [tab, setTab] = useState("business");
    const [notice, setNotice] = useState(null);
    const [busy, setBusy] = useState("");

    const [biz, setBiz] = useState(null);
    const [resp, setResp] = useState(null);
    const [controllers, setControllers] = useState([]);
    const [owners, setOwners] = useState([]);
    const [docs, setDocs] = useState([]);
    const [docTypes, setDocTypes] = useState([]);

    const [bizErr, setBizErr] = useState({});
    const [respErr, setRespErr] = useState({});
    const [ctrlErr, setCtrlErr] = useState({});
    const [ownErr, setOwnErr] = useState({});

    const [ctrlForm, setCtrlForm] = useState(null);
    const [ownForm, setOwnForm] = useState(null);
    const [docModal, setDocModal] = useState(null); // {mode:"add"|"update", doc?}
    const [docForm, setDocForm] = useState({ typeId: "", tagId: "", description: "", file: null });

    const headers = useMemo(() => ({ Authorization: `Bearer ${bearer}` }), [bearer]);

    /* ---------- options ---------- */
    const countryOpts = useMemo(
        () =>
            countriesRaw.map((c) => ({
                value: c.id || c.country_id || c.value,
                label: c.name || c.label,
                phoneCode: c.phone_code || c.phoneCode,
            })),
        [countriesRaw]
    );
    const phoneOpts = useMemo(
        () => countryOpts.filter((c) => c.phoneCode).map((c) => ({ value: c.phoneCode, label: `${c.label} (${c.phoneCode})` })),
        [countryOpts]
    );
    const genderOpts = useMemo(() => optsOf(genders), [genders]);
    const nationalityOpts = useMemo(() => optsOf(nationalities), [nationalities]);
    const idDocTypeOpts = useMemo(() => optsOf(idDocTypes), [idDocTypes]);
    const directorRoleOpts = useMemo(() => optsOf(directorRoles), [directorRoles]);
    const ownerRoleOpts = useMemo(() => optsOf(ownerRoles), [ownerRoles]);
    const occupationOpts = useMemo(
        () => occupations.map((o) => ({ value: o.id, label: o.name || o.occupation_name || o.title })),
        [occupations]
    );
    const tagOpts = useMemo(() => optsOf(docTags), [docTags]);
    const accountTypeOpts = useMemo(() => optsOf(accountTypes), [accountTypes]);
    const institutionTypeOpts = useMemo(() => optsOf(institutionTypes), [institutionTypes]);
    const verticalOpts = useMemo(() => optsOf(verticals), [verticals]);
    const employeesOpts = useMemo(
        () => employeesTypes.map((t) => ({ value: t, label: t })),
        [employeesTypes]
    );
    const taxOpts = useMemo(() => {
        const base = optsOf(taxIdTypes);
        const hasOther = base.some((o) => ["other", "others"].includes(String(o.label).toLowerCase()));
        return hasOther ? base : [...base, { value: "other", label: "Others" }];
    }, [taxIdTypes]);
    const isOtherTax = (v) => {
        if (!v) return false;
        if (String(v).toLowerCase() === "other") return true;
        const o = taxOpts.find((x) => sameId(x.value, v));
        return ["other", "others"].includes(String(o?.label || "").toLowerCase());
    };
    const staticOpts = (arr) => arr.map((x) => (Array.isArray(x) ? { value: x[0], label: x[1] } : { value: x, label: x }));
    const currencyOpts = staticOpts([
        ["USD", "USD - US Dollar"], ["EUR", "EUR - Euro"], ["GBP", "GBP - British Pound"],
        ["CAD", "CAD - Canadian Dollar"], ["AUD", "AUD - Australian Dollar"],
    ]);
    const frequencyOpts = staticOpts([
        ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"], ["quarterly", "Quarterly"], ["yearly", "Yearly"],
    ]);
    const partyOpts = staticOpts(["Individual", "Business", "Both", "Other"]);

    /* ---------- initial load ---------- */
    useEffect(() => {
        if (!customerUuid || !token) return;
        (async () => {
            try {
                const login = await axios.post(`${API_URL}/partner-login`, {
                    client_id: "HK6V7709",
                    client_secret: "057d433a-2d02-437b-a265-56114567aa44",
                    hostname: window.location.hostname,
                });
                const bt = login.data?.token || login.data?.access_token || login.data?.data?.token;
                if (!bt) throw new Error("Unable to authorize this link.");

                localStorage.setItem("authtoken", bt);
                localStorage.setItem("bearertoken", bt);
                setBearer(bt);

                const h = { Authorization: `Bearer ${bt}` };
                const get = (p) => axios.get(`${API_URL}${p}`, { headers: h });

                const safe = async (name, fn) => {
                    try {
                        return await fn();
                    } catch (e) {
                        console.error(`Load failed: ${name}`, e);
                        return null;
                    }
                };

                const [b, r, c, o, d, dt] = await Promise.all([
                    get(`/customers/business-information/${customerUuid}`),
                    get(`/customers/responsible-person/${customerUuid}`),
                    get(`/customers/office-controllers/${customerUuid}`),
                    get(`/customers/owner-details/${customerUuid}`),
                    get(`/customers/uploaded-documents/${customerUuid}`),
                    safe("document types", () => get(`/institution-upload-document-types`)),
                    safe("countries", () => dispatch(fetchCountries())),
                    safe("account types", () => dispatch(fetchInstitutionAccountTypes())),
                    safe("institution types", () => dispatch(fetchInstitutionTypes())),
                    safe("employees number", () => dispatch(fetchEmployeesNumberTypes())),
                    safe("verticals", () => dispatch(fetchIndustryTypeVerticals())),
                    safe("industry types", () => dispatch(fetchIndustryTypes())),
                    safe("tax id types", () => dispatch(fetchTaxIdTypes())),
                    safe("genders", () => dispatch(fetchGenders())),
                    safe("nationalities", () => dispatch(fetchNationalities())),
                    safe("id document types", () => dispatch(fetchIdDocumentTypes())),
                    safe("director roles", () => dispatch(fetchDirectorRoles())),
                    safe("owner roles", () => dispatch(fetchOwnerRoles())),
                    safe("occupation", () => dispatch(fetchOccupation())),
                    safe("document tags", () => dispatch(fetchDocumentUploadTags())),
                ]);

                const bd = b.data?.data || {};
                const vertical = bd.industry_type_vertical_id || bd.industry_type_vertical || "";
                if (vertical) {
                    await safe("industry types by vertical", () =>
                        dispatch(
                            fetchIndustryTypesByVerticalAndBankAccounts({
                                industry_type_vertical_id: vertical,
                                bank_account_types: null,
                            })
                        )
                    );
                }

                setBiz({
                    institution_account_type_id: str(bd.institution_account_type_id),
                    institution_type_id: str(bd.institution_type_id),
                    institution_name: str(bd.institution_name),
                    registration_number: str(bd.registration_number),
                    business_alias: str(bd.business_alias),
                    business_type: str(bd.business_type),
                    industry_type_vertical: str(vertical),
                    industry_type: str(bd.industry_type_id || bd.industry_type),
                    annual_equivalent_amount_currency: str(bd.annual_equivalent_amount_currency),
                    annual_equivalent_amount: str(bd.annual_equivalent_amount),
                    purpose_of_account: str(bd.purpose_of_account),
                    no_of_trading_names: bd.no_of_trading_names || 0,
                    trading_names_list: (bd.trading_names_list || []).map((t) => (typeof t === "object" ? t.name : t)),
                    business_website_social_media: str(bd.business_website_social_media),
                    trust_purpose: str(bd.trust_purpose),
                    tax_id_type_id: bd.tax_id_type_id || (bd.tax_id_type_other ? "other" : ""),
                    tax_id_type_other: str(bd.tax_id_type_other),
                    tax_id: str(bd.tax_id),
                    pep_associated: String(bd.pep_associated ?? bd.is_pep_associated ?? "0"),
                    ein: str(bd.ein),
                    naice_code: str(bd.naice_code),
                    business_model_overview: str(bd.business_model_overview),
                    business_size: str(bd.business_size),
                    high_risk_countries: String(bd.high_risk_countries ? 1 : 0),
                    specify_high_risk_countries: (bd.high_risk_countries_lists || bd.specify_high_risk_countries || []).map((i) =>
                        typeof i === "object" ? i.id : i
                    ),
                    conducting_payment_activities: str(bd.conducting_payment_activities),
                    employees_number: str(bd.employees_number),
                    reason_for_payments: str(bd.reason_for_payments),
                    product_services_required: str(bd.product_services_required),
                    beneficiary_types: str(bd.beneficiary_types),
                    beneficiary_types_other: str(bd.beneficiary_types_other),
                    beneficiary_industries_top_5: str(bd.beneficiary_industries_top_5),
                    expected_frequency_payments_out: str(bd.expected_frequency_payments_out),
                    expected_avg_payments_out_currency: str(bd.expected_avg_payments_out_currency),
                    expected_avg_payments_out_amount: str(bd.expected_avg_payments_out_amount),
                    sender_types: str(bd.sender_types),
                    sender_types_other: str(bd.sender_types_other),
                    sender_industries_top_5: str(bd.sender_industries_top_5),
                    countries_to_receive_funds_from: (bd.customer_receiving_funds_countries || bd.countries_to_receive_funds_from || []).map((i) => (typeof i === "object" ? i.id : i)),
                    countries_to_send_funds_to: (bd.customer_sending_countries || bd.countries_to_send_funds_to || []).map((i) => (typeof i === "object" ? i.id : i)),
                    expected_frequency_payments_in: str(bd.expected_frequency_payments_in),
                    expected_avg_payments_in_currency: str(bd.expected_avg_payments_in_currency),
                    expected_avg_payments_in_amount: str(bd.expected_avg_payments_in_amount),
                    registered_address_street_country: str(bd.registered_address_street_country_id),
                    registered_address_street_zip: str(bd.registered_address_street_zip),
                    registered_address_street_1: str(bd.registered_address_street_1),
                    registered_address_street_2: str(bd.registered_address_street_2),
                    registered_address_street_city: str(bd.registered_address_street_city),
                    registered_address_street_state: str(bd.registered_address_street_state),
                    registered_business_address_apartment_unit_no: str(bd.registered_business_address_apartment_unit_no),
                    registered_business_address_suburb: str(bd.registered_business_address_suburb),
                    date_incorporation: str(bd.date_incorporation),
                    same_as_registered_address: String(bd.same_as_registered_address ? 1 : 0),
                    principal_business_address_country: str(bd.principal_business_address_country),
                    principal_business_address_postal_code: str(bd.principal_business_address_postal_code),
                    principal_business_street: str(bd.principal_business_street),
                    principal_business_address_city: str(bd.principal_business_address_city),
                    principal_business_address_state: str(bd.principal_business_address_state),
                    principal_business_address_apartment_unit_no: str(bd.principal_business_address_apartment_unit_no),
                    principal_business_address_suburb: str(bd.principal_business_address_suburb),
                });

                const rd = r.data?.data || {};
                setResp({
                    first_name: str(rd.first_name),
                    middle_name: str(rd.middle_name),
                    last_name: str(rd.last_name),
                    email: str(rd.email),
                    resident_country: str(rd.residentcountry_id),
                    nationality: str(rd.nationality_id),
                    country: str(rd.country_id),
                    state: str(rd.state),
                    city: str(rd.city),
                    street_address_1: str(rd.street_address_1),
                    street_address_2: str(rd.street_address_2),
                    zip_code: str(rd.zip_code),
                    gender: str(rd.genderid),
                    dob: str(rd.dob),
                    designation: str(rd.designation),
                    ssn: str(rd.ssn),
                    doc_type: str(rd.doc_type),
                    doc_id: str(rd.doc_id),
                    doc_country: str(rd.doc_country),
                    id_issued_date: str(rd.id_issued_date),
                    responsible_person_occupation: str(rd.responsible_person_occupation),
                });

                setControllers(c.data?.data || []);
                setOwners(o.data?.data || []);
                setDocs(d.data?.data || []);
                setDocTypes(Array.isArray(dt?.data) ? dt.data : dt?.data?.data || []);
                setReady(true);
            } catch (err) {
                setLoadError(err.response?.data?.message || err.message || "Failed to load your details.");
            }
        })();
    }, [customerUuid, token, dispatch]);

    const run = async (key, fn, okMsg) => {
        setBusy(key);
        setNotice(null);
        try {
            await fn();
            setNotice({ type: "success", msg: okMsg });
        } catch (err) {
            setNotice({ type: "error", msg: apiErr(err) });
        } finally {
            setBusy("");
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const mustSucceed = (res, fallback) => {
        if (res.data?.status !== "success") throw new Error(errText(res.data?.message) || fallback);
        return res;
    };

    const changeTab = (id) => {
        setTab(id);
        setNotice(null);
        setCtrlForm(null);
        setOwnForm(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    /* ===================== BUSINESS ===================== */
    const isTrust =
        institutionTypeOpts.find((o) => sameId(o.value, biz?.institution_type_id))?.label?.toLowerCase() === "trust";

    const industryOpts = biz?.industry_type_vertical
        ? optsOf(filteredIndustryTypes)
        : optsOf(allIndustryTypes);

    const changeBiz = (name, value) => {
        setBiz((p) => {
            const n = { ...p, [name]: value };
            if (name === "industry_type_vertical") n.industry_type = "";
            if (name === "tax_id_type_id" && !isOtherTax(value)) n.tax_id_type_other = "";
            if (name === "ein") n.ein = formatEin(String(value));
            if (name === "no_of_trading_names") n.no_of_trading_names = value === "" ? 0 : parseInt(value, 10);
            if (name === "high_risk_countries" && value === "0") n.specify_high_risk_countries = [];
            if (name === "same_as_registered_address") {
                const y = value === "1";
                n.principal_business_address_country = y ? p.registered_address_street_country : "";
                n.principal_business_address_postal_code = y ? p.registered_address_street_zip : "";
                n.principal_business_street = y ? p.registered_address_street_1 : "";
                n.principal_business_address_city = y ? p.registered_address_street_city : "";
                n.principal_business_address_state = y ? p.registered_address_street_state : "";
                n.principal_business_address_apartment_unit_no = y ? p.registered_business_address_apartment_unit_no : "";
                n.principal_business_address_suburb = y ? p.registered_business_address_suburb : "";
            }
            return n;
        });
        if (name === "industry_type_vertical") {
            dispatch(
                fetchIndustryTypesByVerticalAndBankAccounts({
                    industry_type_vertical_id: value || null,
                    bank_account_types: null,
                })
            );
        }
        setBizErr((e) => ({ ...e, [name]: undefined }));
    };

    const bizGroups = biz && [
        {
            title: "Institution",
            subtitle: "Basic details about the business",
            fields: [
                { name: "institution_account_type_id", label: "Institution Account Type", type: "select", options: accountTypeOpts, required: true },
                { name: "institution_type_id", label: "Institution Type", type: "select", options: institutionTypeOpts, required: true },
                { name: "institution_name", label: "Business Name", required: true },
                { name: "registration_number", label: "Registration Number", required: true },
                { name: "business_alias", label: "Business Alias" },
                { name: "business_type", label: "Business Type", type: "select", options: staticOpts(["Sole Proprietorship", "Partnership", "LLC", "Corporation", "Non-Profit", "Trust", "Other"]) },
                { name: "industry_type_vertical", label: "Industry Type Vertical", type: "select", options: verticalOpts, required: true },
                { name: "industry_type", label: "Industry Type", type: "select", options: industryOpts, required: true, loading: industryTypesLoading },
                { name: "annual_equivalent_amount_currency", label: "Annual Equivalent Amount Currency", type: "select", options: currencyOpts },
                { name: "annual_equivalent_amount", label: "Annual Equivalent Amount", type: "number" },
                { name: "purpose_of_account", label: "Purpose of Account", full: true },
                { name: "no_of_trading_names", label: "Number of Trading Names", type: "select", options: Array.from({ length: 11 }, (_, i) => ({ value: i, label: String(i) })) },
                { name: "business_website_social_media", label: "Social Media or Website" },
                {
                    name: "trading_names_list",
                    label: "Trading Names",
                    type: "custom",
                    full: true,
                    show: (f) => f.no_of_trading_names > 0,
                    render: (f) => (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {[...Array(f.no_of_trading_names)].map((_, i) => (
                                <input
                                    key={i}
                                    className={inputCls}
                                    placeholder={`Trading name ${i + 1}`}
                                    value={f.trading_names_list?.[i] || ""}
                                    onChange={(e) => {
                                        const list = [...(f.trading_names_list || [])];
                                        list[i] = e.target.value;
                                        changeBiz("trading_names_list", list);
                                    }}
                                />
                            ))}
                        </div>
                    ),
                },
                { name: "trust_purpose", label: "Purpose of the Trust Account", type: "textarea", full: true, show: () => isTrust, required: isTrust },
            ],
        },
        {
            title: "Tax & Compliance",
            fields: [
                { name: "tax_id_type_id", label: "Tax ID Type", type: "select", options: taxOpts },
                { name: "tax_id_type_other", label: "Specify Tax ID Type", required: true, show: (f) => isOtherTax(f.tax_id_type_id) },
                { name: "tax_id", label: "Tax ID" },
                { name: "pep_associated", label: "Is the business PEP associated?", type: "yesno" },
                { name: "ein", label: "EIN (Employer Identification Number)", placeholder: "XX-XXXXXXX" },
                { name: "naice_code", label: "NAICS Code" },
            ],
        },
        {
            title: "Business Payment Information",
            fields: [
                { name: "business_model_overview", label: "Business Model Overview", type: "textarea", rows: 4, full: true },
                { name: "business_size", label: "Business Size", type: "select", options: staticOpts([["startup", "Startup"], ["small", "Small"], ["medium", "Medium"], ["large", "Large"], ["enterprise", "Enterprise"]]) },
                { name: "high_risk_countries", label: "High Risk Countries Involved", type: "yesno" },
                { name: "specify_high_risk_countries", label: "Specify High Risk Countries", type: "multi", options: countryOpts, full: true, show: (f) => isYes(f.high_risk_countries) },
                { name: "conducting_payment_activities", label: "Conducting Payment Activities", type: "textarea", full: true },
                { name: "employees_number", label: "Number of Employees", type: "select", options: employeesOpts },
                { name: "product_services_required", label: "Product Services Required", type: "select", options: staticOpts([["incoming", "Incoming"], ["outgoing", "Outgoing"], ["incoming,outgoing", "Incoming,Outgoing"]]) },
                { name: "reason_for_payments", label: "Reason for Payments", type: "textarea", full: true },
                { name: "beneficiary_types", label: "Beneficiary Types", type: "select", options: partyOpts },
                { name: "beneficiary_types_other", label: "Other Beneficiary Types", show: (f) => f.beneficiary_types === "Other" },
                { name: "beneficiary_industries_top_5", label: "Beneficiary Industries Top 5", type: "textarea", full: true },
                { name: "expected_frequency_payments_out", label: "Expected Frequency of Payments Out", type: "select", options: frequencyOpts },
                { name: "expected_avg_payments_out_currency", label: "Avg Payments Out Currency", type: "select", options: currencyOpts },
                { name: "expected_avg_payments_out_amount", label: "Avg Payments Out Amount", type: "number" },
                { name: "sender_types", label: "Sender Types", type: "select", options: partyOpts },
                { name: "sender_types_other", label: "Other Sender Types", show: (f) => f.sender_types === "Other" },
                { name: "sender_industries_top_5", label: "Sender Industries Top 5", type: "textarea", full: true },
                { name: "countries_to_receive_funds_from", label: "Countries to Receive Funds From", type: "multi", options: countryOpts, full: true },
                { name: "countries_to_send_funds_to", label: "Countries to Send Funds To", type: "multi", options: countryOpts, full: true },
                { name: "expected_frequency_payments_in", label: "Expected Frequency of Payments In", type: "select", options: frequencyOpts },
                { name: "expected_avg_payments_in_currency", label: "Avg Payments In Currency", type: "select", options: currencyOpts },
                { name: "expected_avg_payments_in_amount", label: "Avg Payments In Amount", type: "number" },
            ],
        },
        {
            title: "Registered Address",
            fields: [
                { name: "registered_address_street_country", label: "Country", type: "select", options: countryOpts, required: true },
                { name: "registered_address_street_zip", label: "ZIP / Postal Code", required: true },
                { name: "registered_address_street_1", label: "Street Address", required: true },
                { name: "registered_address_street_2", label: "Street Address 2 (Optional)" },
                { name: "registered_address_street_city", label: "City", required: true },
                { name: "registered_address_street_state", label: "State / Province", required: true },
                { name: "registered_business_address_apartment_unit_no", label: "Apartment Number of the Business" },
                { name: "registered_business_address_suburb", label: "Suburb of the Business" },
                { name: "date_incorporation", label: "Date of Incorporation", type: "date", required: true },
            ],
        },
        {
            title: "Principal Address",
            fields: [
                { name: "same_as_registered_address", label: "Same as registered address?", type: "yesno", full: true },
                { name: "principal_business_address_country", label: "Country", type: "select", options: countryOpts, required: true, disabled: (f) => isYes(f.same_as_registered_address) },
                { name: "principal_business_address_postal_code", label: "ZIP / Postal Code", required: true, disabled: (f) => isYes(f.same_as_registered_address) },
                { name: "principal_business_street", label: "Street Address", required: true, disabled: (f) => isYes(f.same_as_registered_address) },
                { name: "principal_business_address_city", label: "City", required: true, disabled: (f) => isYes(f.same_as_registered_address) },
                { name: "principal_business_address_state", label: "State / Province", required: true, disabled: (f) => isYes(f.same_as_registered_address) },
                { name: "principal_business_address_apartment_unit_no", label: "Apartment / Unit No.", disabled: (f) => isYes(f.same_as_registered_address) },
                { name: "principal_business_address_suburb", label: "Suburb", disabled: (f) => isYes(f.same_as_registered_address) },
            ],
        },
    ];

    /* ===================== RESPONSIBLE PERSON ===================== */
    const changeResp = (name, value) => {
        const next = name === "ssn" ? formatSsn(String(value)) : value;
        setResp((p) => ({ ...p, [name]: next }));
        setRespErr((e) => ({ ...e, [name]: undefined }));
    };

    const respGroups = resp && [
        {
            title: "Personal Information",
            fields: [
                { name: "first_name", label: "First Name" },
                { name: "middle_name", label: "Middle Name" },
                { name: "last_name", label: "Last Name" },
                { name: "email", label: "Email Address", type: "email" },
                { name: "mobilenumber_countrycode", label: "Country Code", type: "select", options: phoneOpts },
                { name: "mobile_number", label: "Phone Number" },
                { name: "dob", label: "Date of Birth", type: "date" },
                { name: "gender", label: "Gender", type: "select", options: genderOpts, required: true },
                { name: "nationality", label: "Nationality", type: "select", options: nationalityOpts, required: true },
                { name: "resident_country", label: "Resident Country", type: "select", options: countryOpts, required: true },
                { name: "designation", label: "Designation", required: true },
                { name: "responsible_person_occupation", label: "Occupation", type: "select", options: occupationOpts },
                { name: "ssn", label: "Social Security Number (SSN)", placeholder: "XXX-XX-XXXX" },
            ],
        },
        {
            title: "ID Document",
            fields: [
                { name: "doc_type", label: "ID Document Type", type: "select", options: idDocTypeOpts, required: true },
                { name: "doc_id", label: "ID Document Number", required: true },
                { name: "doc_country", label: "ID Issuing Country", type: "select", options: countryOpts, required: true },
                { name: "id_issued_date", label: "ID Issue Date", type: "date", required: true },
            ],
        },
        {
            title: "Contact Address",
            fields: [
                { name: "country", label: "Country", type: "select", options: countryOpts, required: true },
                { name: "state", label: "State / Province", required: true },
                { name: "city", label: "City", required: true },
                { name: "zip_code", label: "ZIP / Postal Code", required: true },
                { name: "street_address_1", label: "Street Address 1", required: true },
                { name: "street_address_2", label: "Street Address 2" },
            ],
        },
    ];

    /* ===================== CONTROLLERS ===================== */
    const openController = (c) => {
        setCtrlErr({});
        setNotice(null);
        if (!c) return setCtrlForm({ ...emptyController });
        setCtrlForm({
            controller_uuid: str(c.controller_uuid),
            controller_first_name: str(c.controller_first_name || c.first_name),
            controller_middle_name: str(c.controller_middle_name || c.middle_name),
            controller_last_name: str(c.controller_last_name || c.last_name),
            controller_email: str(c.controller_email || c.email),
            controller_resident_country: str(c.residentcountry_id || c.resident_country),
            controller_mobilenumber_countrycode: str(c.mobile_number_country_code || c.mobilenumber_countrycode || c.phone_code),
            controller_mobile_number: str(c.mobile_number || c.phone_number),
            controller_nationality: str(c.nationality_id || c.nationality),
            controller_country: str(c.country_id || c.country),
            controller_state: str(c.state),
            controller_city: str(c.city),
            controller_street_address_1: str(c.street_address_1),
            controller_street_address_2: str(c.street_address_2),
            controller_zip_code: str(c.zip_code),
            controller_gender: str(c.genderid),
            controller_dob: str(c.dob),
            controller_designation: str(c.designation),
            controller_ssn: str(c.ssn || c.controller_ssn),
            controller_doc_type: str(c.doc_type),
            controller_doc_id: str(c.doc_id),
            controller_doc_country: str(c.doc_country),
            controller_doc_state: str(c.doc_state || c.controller_doc_state),
            director_role_id: str(c.director_role_id),
            percentage_of_shares: str(c.percentage_of_shares),
            apartment_unit: str(c.apartment_unit || c.controllerHouseNumber || c.house_number),
            suburb: str(c.suburb),
            controller_past_nationalities: c.controller_past_nationalities || [],
            aliases: str(c.aliases),
            has_nominees: String(c.has_nominees ? 1 : 0),
            nominee_first_name: str(c.nominee_first_name),
            nominee_middle_name: str(c.nominee_middle_name),
            nominee_last_name: str(c.nominee_last_name),
        });
    };

    const changeCtrl = (name, value) => {
        const next = name === "controller_ssn" ? formatSsn(String(value)) : value;
        setCtrlForm((p) => {
            const n = { ...p, [name]: next };
            if (name === "has_nominees" && value === "0") {
                n.nominee_first_name = "";
                n.nominee_middle_name = "";
                n.nominee_last_name = "";
            }
            return n;
        });
        setCtrlErr((e) => ({ ...e, [name]: undefined }));
    };

    const ctrlGroups = ctrlForm && [
        {
            title: "Personal Information",
            fields: [
                { name: "controller_first_name", label: "First Name", required: true },
                { name: "controller_middle_name", label: "Middle Name" },
                { name: "controller_last_name", label: "Last Name", required: true },
                { name: "controller_email", label: "Email Address", type: "email", required: true },
                { name: "controller_mobilenumber_countrycode", label: "Country Code", type: "select", options: phoneOpts, required: true },
                { name: "controller_mobile_number", label: "Phone Number", required: true },
                { name: "controller_resident_country", label: "Resident Country", type: "select", options: countryOpts, required: true },
                { name: "controller_nationality", label: "Nationality", type: "select", options: nationalityOpts, required: true },
                { name: "controller_gender", label: "Gender", type: "select", options: genderOpts, required: true },
                { name: "controller_dob", label: "Date of Birth", type: "date", required: true },
                { name: "controller_designation", label: "Designation" },
                { name: "controller_ssn", label: "Social Security Number (SSN)", placeholder: "XXX-XX-XXXX" },
            ],
        },
        {
            title: "ID Document",
            fields: [
                { name: "controller_doc_type", label: "ID Document Type", type: "select", options: idDocTypeOpts },
                { name: "controller_doc_id", label: "ID Document Number" },
                { name: "controller_doc_country", label: "ID Issuing Country", type: "select", options: countryOpts },
                { name: "controller_doc_state", label: "ID Issuing State" },
            ],
        },
        {
            title: "Address",
            fields: [
                { name: "controller_country", label: "Country", type: "select", options: countryOpts, required: true },
                { name: "controller_state", label: "State / Province", required: true },
                { name: "controller_city", label: "City", required: true },
                { name: "controller_zip_code", label: "ZIP / Postal Code", required: true },
                { name: "controller_street_address_1", label: "Street Address 1", required: true },
                { name: "controller_street_address_2", label: "Street Address 2" },
                { name: "apartment_unit", label: "Apartment Number" },
                { name: "suburb", label: "Suburb" },
            ],
        },
        {
            title: "Additional Information",
            fields: [
                { name: "director_role_id", label: "Role", type: "select", options: directorRoleOpts },
                { name: "percentage_of_shares", label: "Percentage of Shares", type: "number" },
                { name: "controller_past_nationalities", label: "Past Nationalities", type: "multi", options: nationalityOpts },
                { name: "aliases", label: "Aliases" },
                { name: "has_nominees", label: "Has Nominees?", type: "yesno", full: true },
                { name: "nominee_first_name", label: "Nominee First Name", required: true, show: (f) => isYes(f.has_nominees) },
                { name: "nominee_middle_name", label: "Nominee Middle Name", show: (f) => isYes(f.has_nominees) },
                { name: "nominee_last_name", label: "Nominee Last Name", required: true, show: (f) => isYes(f.has_nominees) },
            ],
        },
    ];

    const saveController = (e) => {
        e.preventDefault();
        const errs = validate(ctrlGroups, ctrlForm);
        setCtrlErr(errs);
        if (Object.keys(errs).length) {
            setNotice({ type: "error", msg: "Please fill in the required fields." });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        const isNew = !ctrlForm.controller_uuid;
        const f = ctrlForm;
        const item = {
            controller_uuid: f.controller_uuid || `temp-${Date.now()}`,
            first_name: f.controller_first_name,
            middle_name: f.controller_middle_name || "",
            last_name: f.controller_last_name,
            email: f.controller_email,
            residentcountry_id: f.controller_resident_country,
            nationality_id: f.controller_nationality,
            mobile_number_country_code: f.controller_mobilenumber_countrycode,
            mobile_number: f.controller_mobile_number,
            country_id: f.controller_country,
            zip_code: f.controller_zip_code,
            state: f.controller_state,
            city: f.controller_city,
            street_address_1: f.controller_street_address_1,
            street_address_2: f.controller_street_address_2 || "",
            genderid: f.controller_gender,
            dob: f.controller_dob,
            designation: f.controller_designation,
            ssn: f.controller_ssn || "",
            doc_type: f.controller_doc_type,
            doc_id: f.controller_doc_id,
            doc_country: f.controller_doc_country,
            doc_state: f.controller_doc_state || "",
            apartment_unit: f.apartment_unit || "",
            percentage_of_shares: f.percentage_of_shares || "",
            suburb: f.suburb || "",
            director_role_id: f.director_role_id,
            controller_past_nationalities: f.controller_past_nationalities || [],
            aliases: f.aliases || "",
            has_nominees: isYes(f.has_nominees) ? 1 : 0,
            nominee_first_name: f.nominee_first_name || "",
            nominee_middle_name: f.nominee_middle_name || "",
            nominee_last_name: f.nominee_last_name || "",
        };
        setControllers((prev) =>
            isNew
                ? [...prev, item]
                : prev.map((c) => (c.controller_uuid === item.controller_uuid ? { ...c, ...item } : c))
        );
        setCtrlForm(null);
        setNotice({ type: "success", msg: isNew ? "Controller added. Click Submit All Changes to save." : "Controller updated. Click Submit All Changes to save." });
    };

    /* ===================== OWNERS ===================== */
    const openOwner = (o) => {
        setOwnErr({});
        setNotice(null);
        if (!o) return setOwnForm({ ...emptyOwner });
        setOwnForm({
            owner_uuid: str(o.owner_uuid),
            owner_first_name: str(o.first_name),
            owner_middle_name: str(o.middle_name),
            owner_last_name: str(o.last_name),
            owner_email: str(o.email),
            owner_phone_number: str(o.mobile_number),
            owner_phone_number_country_code: str(o.mobile_number_country_code),
            owner_country_id: str(o.country_id),
            ownership_percentage: str(o.ownership_percentage),
            owner_dob: str(o.dob),
            ssn: str(o.ssn),
            owner_gender: str(o.genderid),
            owner_resident_country: str(o.residentcountry_id),
            owner_nationality: str(o.nationality_id),
            owner_zip_code: str(o.zip_code),
            owner_street_address_1: str(o.street_address_1),
            owner_street_address_2: str(o.street_address_2),
            apartment_unit: str(o.apartment_unit),
            owner_city: str(o.city),
            owner_state: str(o.province),
            owner_designation: str(o.designation),
            tax_id_type: o.tax_id_type ? o.tax_id_type : o.tax_id_type_other ? "other" : "",
            tax_id_type_other: str(o.tax_id_type_other),
            tax_id: str(o.tax_id),
            owner_doc_type: str(o.doc_type),
            owner_doc_id: str(o.doc_id),
            owner_doc_country: str(o.doc_country),
            owner_id_issuing_state: str(o.doc_state),
            id_document_file: null,
            existing_doc_url: str(o.doc_file),
            doc_tag_id: str(o.doc_tag_id),
            doc_description: str(o.doc_description),
            director_role_id: str(o.director_role_id),
            owner_role_id: str(o.role_id),
            is_responsible_person_owner: o.is_responsible_person_owner !== undefined ? String(o.is_responsible_person_owner) : "1",
            needs_access_to_system: o.needs_access_to_system !== undefined ? String(o.needs_access_to_system) : "0",
        });
    };

    const changeOwn = (name, value) => {
        const next = name === "ssn" ? formatSsn(String(value)) : value;
        setOwnForm((p) => {
            const n = { ...p, [name]: next };
            if (name === "tax_id_type" && !isOtherTax(value)) n.tax_id_type_other = "";
            return n;
        });
        setOwnErr((e) => ({ ...e, [name]: undefined }));
    };

    const otherOwners = useMemo(
        () => owners.filter((o) => o.owner_uuid !== ownForm?.owner_uuid),
        [owners, ownForm?.owner_uuid]
    );
    const otherTotal = otherOwners.reduce((s, o) => s + (parseFloat(o.ownership_percentage) || 0), 0);
    const ownPct = parseFloat(ownForm?.ownership_percentage) || 0;
    const pctError =
        ownForm && ownPct + otherTotal > 100
            ? `Total ownership would be ${(ownPct + otherTotal).toFixed(2)}%. This owner can have at most ${Math.max(0, 100 - otherTotal).toFixed(2)}%.`
            : "";

    const ownGroups = ownForm && [
        {
            title: "Owner Information",
            fields: [
                { name: "owner_first_name", label: "First Name", required: true },
                { name: "owner_middle_name", label: "Middle Name" },
                { name: "owner_last_name", label: "Last Name", required: true },
                { name: "owner_email", label: "Email Address", type: "email", required: true },
                { name: "owner_phone_number_country_code", label: "Country Code", type: "select", options: phoneOpts, required: true },
                { name: "owner_phone_number", label: "Phone Number", required: true },
                { name: "owner_dob", label: "Date of Birth", type: "date", required: true },
                { name: "owner_resident_country", label: "Resident Country", type: "select", options: countryOpts, required: true },
                { name: "owner_nationality", label: "Nationality", type: "select", options: nationalityOpts, required: true },
                { name: "owner_gender", label: "Gender", type: "select", options: genderOpts },
                { name: "ssn", label: "Social Security Number (SSN)", placeholder: "XXX-XX-XXXX" },
              ],        
        },
        {
            title: "Address",
            fields: [
                { name: "owner_country_id", label: "Country", type: "select", options: countryOpts, required: true },
                { name: "owner_state", label: "State / Province", required: true },
                { name: "owner_city", label: "City", required: true },
                { name: "owner_zip_code", label: "ZIP / Postal Code", required: true },
                { name: "owner_street_address_1", label: "Street Address 1", required: true },
                { name: "owner_street_address_2", label: "Street Address 2" },
                { name: "apartment_unit", label: "Apartment / Unit" },
            ],
        },
        {
            title: "Tax & ID Document",
            fields: [
                { name: "tax_id_type", label: "Tax ID Type", type: "select", options: taxOpts },
                { name: "tax_id_type_other", label: "Specify Tax ID Type", required: true, show: (f) => isOtherTax(f.tax_id_type) },
                { name: "tax_id", label: "Tax ID" },
                { name: "owner_doc_type", label: "ID Document Type", type: "select", options: idDocTypeOpts, required: true },
                { name: "owner_doc_id", label: "ID Document Number", required: true },
                { name: "owner_doc_country", label: "ID Issuing Country", type: "select", options: countryOpts, required: true },
                { name: "owner_id_issuing_state", label: "ID Issuing State" },
                { name: "doc_tag_id", label: "Document Tag", type: "select", options: tagOpts },
                {
                    name: "id_document_file",
                    label: "Document File",
                    type: "custom",
                    render: (f) => (
                        <div>
                            <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={(e) => changeOwn("id_document_file", e.target.files?.[0] || null)}
                                className="w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-teal-700 hover:file:bg-teal-100"
                            />
                            {f.id_document_file ? (
                                <p className="mt-1 truncate text-xs text-slate-500">Selected: {f.id_document_file.name}</p>
                            ) : f.existing_doc_url ? (
                                <a href={f.existing_doc_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-medium text-teal-700 hover:underline">
                                    View uploaded document
                                </a>
                            ) : null}
                        </div>
                    ),
                },
                { name: "doc_description", label: "Document Description", type: "textarea", full: true },
            ],
        },
        {
            title: "Role & Ownership",
            fields: [
                { name: "owner_designation", label: "Designation", required: true },
                { name: "director_role_id", label: "Director Role", type: "select", options: directorRoleOpts },
                { name: "is_responsible_person_owner", label: "Responsible Person is an Owner", type: "yesno" },
                { name: "needs_access_to_system", label: "Grant System Access", type: "yesno" },
                { name: "owner_role_id", label: "Owner Role", type: "select", options: ownerRoleOpts, required: true, show: (f) => isYes(f.needs_access_to_system) },
                {
                    name: "ownership_percentage",
                    label: "Ownership Percentage",
                    type: "number",
                    required: true,
                    hint: otherOwners.length ? `Other owners hold ${otherTotal.toFixed(2)}%` : undefined,
                },
            ],
        },
    ];

    const saveOwner = (e) => {
        e.preventDefault();
        const errs = validate(ownGroups, ownForm);
        if (pctError) errs.ownership_percentage = pctError;
        setOwnErr(errs);
        if (Object.keys(errs).length) {
            setNotice({ type: "error", msg: pctError || "Please fill in the required fields." });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        const isNew = !ownForm.owner_uuid;
        const f = ownForm;
        const other = isOtherTax(f.tax_id_type);
        const item = {
            owner_uuid: f.owner_uuid || `temp-${Date.now()}`,
            owner_type: "individual",
            first_name: f.owner_first_name,
            middle_name: f.owner_middle_name || "",
            last_name: f.owner_last_name,
            email: f.owner_email,
            mobile_number_country_code: f.owner_phone_number_country_code,
            mobile_number: f.owner_phone_number,
            country_id: f.owner_country_id,
            ownership_percentage: f.ownership_percentage || "0",
            dob: f.owner_dob,
            ssn: f.ssn || "",
            genderid: f.owner_gender,      
            residentcountry_id: f.owner_resident_country,
            nationality_id: f.owner_nationality,
            zip_code: f.owner_zip_code,
            street_address_1: f.owner_street_address_1,
            street_address_2: f.owner_street_address_2 || "",
            apartment_unit: f.apartment_unit || "",
            city: f.owner_city,
            province: f.owner_state,
            designation: f.owner_designation,
            tax_id_type: other ? "" : f.tax_id_type || "",
            tax_id_type_other: other ? f.tax_id_type_other.trim() : "",
            tax_id: f.tax_id || "",
            doc_type: f.owner_doc_type,
            doc_id: f.owner_doc_id,
            doc_country: f.owner_doc_country,
            doc_state: f.owner_id_issuing_state || "",
            id_document_file: f.id_document_file || null,
            doc_file: f.existing_doc_url || "",
            doc_tag_id: f.doc_tag_id || "",
            doc_description: f.doc_description || "",
            director_role_id: f.director_role_id || "",
            role_id: isYes(f.needs_access_to_system) ? f.owner_role_id || "" : "",
            is_responsible_person_owner: f.is_responsible_person_owner || "1",
            needs_access_to_system: f.needs_access_to_system || "0",
        };
        setOwners((prev) =>
            isNew
                ? [...prev, item]
                : prev.map((o) => (o.owner_uuid === item.owner_uuid ? { ...o, ...item } : o))
        );
        setOwnForm(null);
        setNotice({ type: "success", msg: isNew ? "Owner added. Click Submit All Changes to save." : "Owner updated. Click Submit All Changes to save." });
    };

    /* ===================== DOCUMENTS ===================== */
    const openDocModal = (mode, doc) => {
        setNotice(null);
        setDocForm(
            mode === "update"
                ? {
                    typeId: doc.documenttypeid ? String(doc.documenttypeid) : "",
                    tagId: doc.tag_id ? String(doc.tag_id) : "",
                    description: doc.description || "",
                    file: null,
                }
                : { typeId: "", tagId: "", description: "", file: null }
        );
        setDocModal({ mode, doc });
    };

    const saveDoc = () => {
        const isUpdate = docModal.mode === "update";

        const typeLabel = optsOf(docTypes).find((o) => sameId(o.value, docForm.typeId))?.label || "Document";
        const item = {
            uuid: isUpdate ? docModal.doc.uuid : `temp-${Date.now()}`,
            documenttypeid: docForm.typeId,
            documenttype: typeLabel,
            tag_id: docForm.tagId || "",
            description: docForm.description.trim(),
            file: docForm.file || docModal.doc?.file || null,
            file_path: docModal.doc?.file_path || "",
            uploaded_date: docModal.doc?.uploaded_date || "Pending submission",
        };

        setDocs((prev) =>
            isUpdate ? prev.map((d) => (d.uuid === item.uuid ? { ...d, ...item } : d)) : [...prev, item]
        );
        setDocModal(null);
        setNotice({ type: "success", msg: isUpdate ? "Document updated. Click Submit All Changes to save." : "Document added. Click Submit All Changes to save." });
    };

    /* ===================== SUBMIT ALL ===================== */
    const submitAll = () => {
        const bErrs = validate(bizGroups, biz);
        setBizErr(bErrs);
        if (Object.keys(bErrs).length) {
            setTab("business");
            setNotice({ type: "error", msg: "Please fill in the required fields in Business Information." });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        const rErrs = validate(respGroups, resp);
        setRespErr(rErrs);
        if (Object.keys(rErrs).length) {
            setTab("responsible");
            setNotice({ type: "error", msg: "Please fill in the required fields in Responsible Person." });
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        run(
            "submitAll",
            async () => {
                const fd = new FormData();
                const add = (k, v) => {
                    if (v !== null && v !== undefined && v !== "") fd.append(k, v);
                };

                // Meta & Auth
                add("hostname", window.location.hostname);
                add("updated_user_type", "customer");
                add("updated_user_uuid", customerUuid);
                add("updated_source", "update_link");
                add("update_token", token);

                // Business Information
                const b = biz;
                const otherBizTax = isOtherTax(b.tax_id_type_id);
                const tradingNames = (b.trading_names_list || []).filter((n) => n && n.trim());

                add("institution_name", b.institution_name);
                add("institution_account_type_id", int(b.institution_account_type_id));
                add("institution_type_id", int(b.institution_type_id));
                add("registration_number", b.registration_number);
                add("industry_type_vertical_id", int(b.industry_type_vertical));
                add("industry_type", int(b.industry_type));
                add("purpose_of_account", b.purpose_of_account);
                add("annual_equivalent_amount_currency", b.annual_equivalent_amount_currency);
                add("annual_equivalent_amount", b.annual_equivalent_amount);
                add("no_of_trading_names", tradingNames.length);
                tradingNames.forEach((n, i) => add(`trading_names_list[${i}]`, n));
                add("social_media_website", b.business_website_social_media);
                add("tax_id_type", otherBizTax ? b.tax_id_type_other : b.tax_id_type_id);
                add("tax_id", b.tax_id);
                add("is_pep_associated", isYes(b.pep_associated) ? 1 : 0);
                add("date_incorporation", b.date_incorporation);

                // Registered Address
                add("registered_country_id", int(b.registered_address_street_country));
                add("registered_address_street_country", int(b.registered_address_street_country));
                add("registered_address_zip_code", b.registered_address_street_zip);
                add("registered_address_street_zip", b.registered_address_street_zip);
                add("registered_address_street_1", b.registered_address_street_1);
                add("registered_address_street_2", b.registered_address_street_2);
                add("registered_address_city", b.registered_address_street_city);
                add("registered_address_street_city", b.registered_address_street_city);
                add("registered_address_state", b.registered_address_street_state);
                add("registered_address_street_state", b.registered_address_street_state);
                add("registered_address_apartment_no", b.registered_business_address_apartment_unit_no);
                add("registered_address_suburb", b.registered_business_address_suburb);

                // Principal Address
                add("principal_address_same_as_registered_address", isYes(b.same_as_registered_address) ? 1 : 0);
                add("principal_address_country_id", int(b.principal_business_address_country));
                add("principal_address_zip_code", b.principal_business_address_postal_code);
                add("principal_business_address_postal_code", b.principal_business_address_postal_code);
                add("principal_address_street", b.principal_business_street);
                add("principal_business_street", b.principal_business_street);
                add("principal_address_city", b.principal_business_address_city);
                add("principal_business_address_city", b.principal_business_address_city);
                add("principal_address_state", b.principal_business_address_state);
                add("principal_address_apartment_unit_no", b.principal_business_address_apartment_unit_no);
                add("principal_address_suburb", b.principal_business_address_suburb);

                // Payment Information
                add("business_model_overview", b.business_model_overview);
                add("business_size", b.business_size);
                add("high_risk_countries_involved", isYes(b.high_risk_countries) ? 1 : 0);
                (b.specify_high_risk_countries || []).forEach((c, i) => add(`high_risk_countries[${i}]`, c));
                add("conducting_payment_activities", b.conducting_payment_activities);
                add("no_of_employees", b.employees_number);
                add("reason_for_payments", b.reason_for_payments);
                add("product_services_required", b.product_services_required);
                add("beneficiary_types", b.beneficiary_types);
                add("beneficiary_types_other", b.beneficiary_types_other);
                add("beneficiary_industries_top_5", b.beneficiary_industries_top_5);
                add("expected_frequency_payments_out", b.expected_frequency_payments_out);
                add("expected_average_payments_out_currency", b.expected_avg_payments_out_currency);
                add("expected_average_payments_out_amount", b.expected_avg_payments_out_amount);
                add("sender_types", b.sender_types);
                add("sender_types_other", b.sender_types_other);
                add("sender_industries_top_5", b.sender_industries_top_5);
                add("expected_frequency_payments_in", b.expected_frequency_payments_in);
                add("expected_average_payments_in_currency", b.expected_avg_payments_in_currency);
                add("expected_average_payments_in_amount", b.expected_avg_payments_in_amount);
                (b.countries_to_receive_funds_from || []).forEach((c, i) => add(`customer_receiving_funds_countries[${i}]`, c));
                (b.countries_to_send_funds_to || []).forEach((c, i) => add(`customer_sending_countries[${i}]`, c));

                // Responsible Person
                const r = resp;
                add("first_name", r.first_name);
                add("middle_name", r.middle_name);
                add("last_name", r.last_name);
                add("email", r.email);
                add("mobilenumber_countrycode", r.mobilenumber_countrycode);
                add("mobile_number", r.mobile_number);
                add("resident_country", int(r.resident_country));
                add("resident_country_id", int(r.resident_country));
                add("nationality", int(r.nationality));
                add("nationality_id", int(r.nationality));
                add("gender", int(r.gender));
                add("gender_id", int(r.gender));
                add("dob", r.dob);
                add("designation", r.designation);
                add("ssn", r.ssn);
                add("occupation_id", int(r.responsible_person_occupation));
                add("id_document_type_id", int(r.doc_type));
                add("id_document_number", r.doc_id);
                add("id_issuing_country_id", int(r.doc_country));
                add("id_issue_date", r.id_issued_date);
                add("country", int(r.country));
                add("contact_address_country_id", int(r.country));
                add("state", r.state);
                add("city", r.city);
                add("zip_code", r.zip_code);
                add("contact_address_zip_code", r.zip_code);
                add("street_address_1", r.street_address_1);
                add("contact_address_street_address_1", r.street_address_1);
                add("street_address_2", r.street_address_2);
                add("contact_address_street_address_2", r.street_address_2);

                // Office Controllers
                controllers.forEach((c, i) => {
                    const p = `office_controllers[${i}]`;
                    add(`${p}[first_name]`, c.controller_first_name || c.first_name);
                    add(`${p}[middle_name]`, c.controller_middle_name || c.middle_name);
                    add(`${p}[last_name]`, c.controller_last_name || c.last_name);
                    add(`${p}[email]`, c.controller_email || c.email);
                    add(`${p}[resident_country]`, int(c.residentcountry_id || c.resident_country));
                    add(`${p}[nationality]`, int(c.nationality_id || c.nationality));
                    add(`${p}[phone_code]`, c.mobile_number_country_code || c.mobilenumber_countrycode || c.phone_code);
                    add(`${p}[phone_number]`, c.mobile_number || c.phone_number);
                    add(`${p}[country]`, int(c.country_id || c.country));
                    add(`${p}[zip_code]`, c.zip_code);
                    add(`${p}[state]`, c.state);
                    add(`${p}[city]`, c.city);
                    add(`${p}[street_address_1]`, c.street_address_1);
                    add(`${p}[street_address_2]`, c.street_address_2);
                    add(`${p}[gender]`, int(c.genderid || c.gender));
                    add(`${p}[dob]`, c.dob);
                    add(`${p}[designation]`, c.designation);
                    add(`${p}[ssn]`, c.ssn || c.controller_ssn);
                    add(`${p}[doc_type]`, int(c.doc_type));
                    add(`${p}[doc_id]`, c.doc_id);
                    add(`${p}[doc_country]`, int(c.doc_country));
                    add(`${p}[doc_state]`, c.doc_state || c.controller_doc_state);
                    add(`${p}[apartment_unit]`, c.apartment_unit || c.house_number || c.controllerHouseNumber);
                    add(`${p}[percentage_of_shares]`, c.percentage_of_shares);
                    add(`${p}[suburb]`, c.suburb);
                });

                // Owners
                owners.forEach((o, i) => {
                    const p = `owner_details[${i}]`;
                    add(`${p}[owner_type]`, o.owner_type || "individual");
                    add(`${p}[owner_first_name]`, o.first_name);
                    add(`${p}[owner_middle_name]`, o.middle_name);
                    add(`${p}[owner_last_name]`, o.last_name);
                    add(`${p}[owner_email]`, o.email);
                    add(`${p}[owner_dob]`, o.dob);
                    add(`${p}[ownership_percentage]`, o.ownership_percentage);
                    add(`${p}[is_responsible_person_owner]`, o.is_responsible_person_owner ?? "1");
                    add(`${p}[owner_needs_access_to_system]`, o.needs_access_to_system ?? "0");
                    add(`${p}[needs_access_to_system]`, o.needs_access_to_system ?? "0");
                    add(`${p}[owner_role_id]`, int(o.role_id));
                    add(`${p}[owner_phone_number_country_code]`, o.mobile_number_country_code);
                    add(`${p}[owner_phone_number]`, o.mobile_number);
                    add(`${p}[owner_country_id]`, int(o.country_id));
                    add(`${p}[owner_zip_postal_code]`, o.zip_code);
                    add(`${p}[owner_state_province]`, o.province);
                    add(`${p}[owner_city]`, o.city);
                    add(`${p}[owner_street_address_1]`, o.street_address_1);
                    add(`${p}[owner_street_address_2]`, o.street_address_2);
                    add(`${p}[owner_apartment_unit]`, o.apartment_unit);
                    add(`${p}[owner_resident_country_id]`, int(o.residentcountry_id));
                    add(`${p}[owner_nationality_id]`, int(o.nationality_id));
                    add(`${p}[owner_gender_id]`, int(o.genderid));
                    add(`${p}[owner_designation]`, o.designation);
                    add(`${p}[owner_id_document_type_id]`, int(o.doc_type));
                    add(`${p}[owner_id_document_number]`, o.doc_id);
                    add(`${p}[owner_doc_id]`, o.doc_id);
                    add(`${p}[owner_id_issuing_country_id]`, int(o.doc_country));
                    add(`${p}[owner_id_issuing_state]`, o.doc_state);
                    add(`${p}[owner_doc_tag_id]`, int(o.doc_tag_id));
                    add(`${p}[owner_doc_description]`, o.doc_description);
                    add(`${p}[owner_ssn]`, o.ssn);
                    add(`${p}[owner_tax_id_type]`, o.tax_id_type || o.tax_id_type_other);
                    add(`${p}[owner_tax_id]`, o.tax_id);;
                    if (o.id_document_file instanceof File) {
                        fd.append(`${p}[owner_doc_file]`, o.id_document_file);
                    }
                });

                // Business Documents
                docs.forEach((d, i) => {
                    const p = `business_documents[${i}]`;
                    add(`${p}[document_id]`, int(d.documenttypeid || d.document_id));
                    add(`${p}[description]`, d.description || "");
                    if (d.file instanceof File) {
                        fd.append(`${p}[file_data]`, d.file);
                    }
                });

                mustSucceed(
                    await axios.post(
                      `${API_URL}/customers/update-institution-customer-details/${customerUuid}`,
                      fd,
                      { headers: { ...headers, "Content-Type": "multipart/form-data" } }
                    ),
                    "Failed to update business customer details"
                  );
                  setDone(true);
                },
                "All business customer details updated successfully."
              );
            };
          
    /* ===================== STATES ===================== */
    const Center = ({ children }) => (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">{children}</div>
    );

    if (!customerUuid || !token) {
        return (
            <Center>
                <div>
                    <FaTimesCircle className="mx-auto mb-3 h-12 w-12 text-rose-500" />
                    <h2 className="text-xl font-bold text-slate-800">Invalid link</h2>
                    <p className="mt-1 text-sm text-slate-500">This update link is incomplete. Please request a new one.</p>
                </div>
            </Center>
        );
    }
    if (loadError) {
        return (
            <Center>
                <div>
                    <FaTimesCircle className="mx-auto mb-3 h-12 w-12 text-rose-500" />
                    <h2 className="text-xl font-bold text-slate-800">Unable to load details</h2>
                    <p className="mt-1 text-sm text-slate-500">{loadError}</p>
                </div>
            </Center>
        );
    }
    if (!ready || !biz || !resp) {
        return (
          <Center>
            <div className="flex flex-col items-center">
              <RingLoader size={50} color="#0d9488" />
              <p className="mt-4 text-sm text-slate-500">Loading your details...</p>
            </div>
          </Center>
        );
      }
      if (done) {
        return (
          <Center>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
            >
              <FaCheckCircle className="mx-auto mb-4 h-14 w-14 text-teal-500" />
              <h2 className="text-xl font-bold text-slate-900">Details updated</h2>
              <p className="mt-2 text-sm text-slate-500">
                Your business information has been updated successfully.
              </p>
              <button
                type="button"
                onClick={() => navigate("/", { replace: true })}
                className="mt-6 w-full rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
              >
                Close
              </button>
            </motion.div>
          </Center>
        );
      }    

    const initials = (biz.institution_name || "B").trim().slice(0, 2).toUpperCase();
    const tabIndex = TABS.findIndex((t) => t.id === tab);

    /* ===================== RENDER ===================== */
    return (
        <div className="min-h-screen bg-white lg:grid lg:grid-cols-[300px_1fr]">
            {/* Sidebar */}
            <aside className="bg-slate-900 text-slate-300 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto">
                <div className="flex items-center gap-4 border-b border-slate-800 px-5 py-5 lg:flex-col lg:items-start lg:gap-4 lg:px-7 lg:py-8">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-500 text-sm font-bold text-white lg:h-14 lg:w-14 lg:text-lg">
                        {initials}
                    </div>
                    <div className="min-w-0 w-full">
                        <h1 className="text-base font-bold leading-snug text-white lg:text-xl">
                            Update business details
                        </h1>
                        <p className="mt-1 truncate text-xs text-slate-400 lg:text-sm">
                            {biz.institution_name}
                        </p>
                    </div>
                </div>

                <nav className="flex gap-1.5 overflow-x-auto px-4 py-3 lg:flex-col lg:px-4 lg:py-5">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => changeTab(t.id)}
                            className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition ${tab === t.id
                                ? "bg-slate-800 text-white"
                                : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </nav>
                <div className="hidden border-t border-slate-800 px-6 py-4 lg:mt-auto lg:block">
                    <p className="flex items-center gap-2 text-xs text-slate-500">
                        <FaLock className="h-3 w-3 shrink-0" /> Sent over a secure connection
                    </p>
                </div>

            </aside>

            {/* Content */}
            <main className="px-4 pb-16 pt-6 sm:px-8 lg:px-14 lg:pt-10">
                <div className="mx-auto max-w-3xl">
                    {notice && (
                        <div
                            className={`mb-4 mt-4 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${notice.type === "success"
                                ? "border-teal-200 bg-teal-50 text-teal-800"
                                : "border-rose-200 bg-rose-50 text-rose-700"
                                }`}
                        >
                            {notice.type === "success" ? (
                                <FaCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : (
                                <FaTimesCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            )}
                            <span>{notice.msg}</span>
                        </div>
                    )}

                    {/* ---- Business ---- */}
                    {tab === "business" && (
                        <div>
                            <Groups groups={bizGroups} form={biz} onChange={changeBiz} errors={bizErr} />
                        </div>
                    )}

                    {/* ---- Responsible person ---- */}
                    {tab === "responsible" && (
                        <div>
                            <Groups groups={respGroups} form={resp} onChange={changeResp} errors={respErr} />
                        </div>
                    )}

                    {/* ---- Controllers ---- */}
                    {tab === "controllers" &&
                        (ctrlForm ? (
                            <form onSubmit={saveController}>
                                <div className="mb-6 border-b border-slate-200 pb-4">
                                    <button
                                        type="button"
                                        onClick={() => setCtrlForm(null)}
                                        className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-700 hover:underline"
                                    >
                                        <FaArrowLeft className="h-3 w-3" /> Back to controllers
                                    </button>
                                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                                        {ctrlForm.controller_uuid ? "Edit Controller" : "Add Controller"}
                                    </h2>
                                </div>

                                <Groups groups={ctrlGroups} form={ctrlForm} onChange={changeCtrl} errors={ctrlErr} />
                                <SaveBar busy={busy === "ctrl"} label={ctrlForm.controller_uuid ? "Save Changes" : "Add Controller"} onCancel={() => setCtrlForm(null)} />
                            </form>
                        ) : (
                            <div>
                                <ListHeader title="Office Controllers" count={controllers.length} addLabel="Add Controller" onAdd={() => openController(null)} />
                                {controllers.length ? (
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        {controllers.map((c) => (
                                            <EntityCard
                                                key={c.controller_uuid}
                                                title={`${c.first_name || ""} ${c.last_name || ""}`.trim() || c.name || "Controller"}
                                                lines={[c.email, c.designation, c.country_name]}
                                                onEdit={() => openController(c)}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <Empty text="No office controllers added" />
                                )}
                            </div>
                        ))}

                    {/* ---- Owners ---- */}
                    {tab === "owners" &&
                        (ownForm ? (
                            <form onSubmit={saveOwner}>
                                <div className="mb-6 border-b border-slate-200 pb-4">
                                    <button
                                        type="button"
                                        onClick={() => setOwnForm(null)}
                                        className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-700 hover:underline"
                                    >
                                        <FaArrowLeft className="h-3 w-3" /> Back to owners
                                    </button>
                                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                                        {ownForm.owner_uuid ? "Edit Owner" : "Add Owner"}
                                    </h2>
                                </div>

                                <Groups groups={ownGroups} form={ownForm} onChange={changeOwn} errors={ownErr} />
                                {pctError && <p className="mb-4 text-sm font-medium text-rose-600">{pctError}</p>}
                                <SaveBar busy={busy === "own"} label={ownForm.owner_uuid ? "Save Changes" : "Add Owner"} onCancel={() => setOwnForm(null)} />
                            </form>
                        ) : (
                            <div>
                                <ListHeader title="Owners" count={owners.length} addLabel="Add Owner" onAdd={() => openOwner(null)} />
                                {owners.length ? (
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        {owners.map((o) => (
                                            <EntityCard
                                                key={o.owner_uuid}
                                                title={o.name || `${o.first_name || ""} ${o.last_name || ""}`.trim() || "Owner"}
                                                badge={`${o.ownership_percentage}%`}
                                                lines={[o.email, o.mobile_number ? `${o.mobile_number_country_code || ""} ${o.mobile_number}` : null, o.designation]}
                                                onEdit={() => openOwner(o)}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <Empty text="No owner details available" />
                                )}
                            </div>
                        ))}

                    {/* ---- Documents ---- */}
                    {tab === "documents" && (
                        <div>
                            <ListHeader title="Uploaded Documents" count={docs.length} addLabel="Add Document" onAdd={() => openDocModal("add")} />
                            {docs.length ? (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {docs.map((d, i) => (
                                        <div key={d.uuid || i} className="rounded-xl border border-slate-200 p-5">
                                            <div className="flex items-center gap-2">
                                                <FaFileAlt className="h-4 w-4 shrink-0 text-teal-600" />
                                                <h4 className="truncate font-semibold text-slate-900">
                                                    {d.documenttype || d.document_type || d.name || `Document ${i + 1}`}
                                                </h4>
                                            </div>
                                            <p className="mt-2 text-sm text-slate-500">
                                                Uploaded: {d.uploaded_date || d.created_at || d.upload_date || "N/A"}
                                            </p>
                                            {d.status && <p className="text-sm text-slate-500">Status: {d.status}</p>}
                                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-medium">
                                                {d.file_path ? (
                                                    <a href={d.file_path} target="_blank" rel="noopener noreferrer" className="text-teal-700 hover:underline">
                                                        View
                                                    </a>
                                                ) : (
                                                    <span />
                                                )}
                                                <button type="button" onClick={() => openDocModal("update", d)} className="text-teal-700 hover:underline">
                                                    Update
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Empty text="No documents uploaded yet" />
                            )}
                        </div>
                    )}

                    {!ctrlForm && !ownForm && (
                        <div className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200 pt-6">
                            <div>
                                {tabIndex > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => changeTab(TABS[tabIndex - 1].id)}
                                        className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                    >
                                        Previous
                                    </button>
                                )}
                            </div>

                            {tabIndex < TABS.length - 1 ? (
                                <button
                                    type="button"
                                    onClick={() => changeTab(TABS[tabIndex + 1].id)}
                                    className="rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
                                >
                                    Next: {TABS[tabIndex + 1].label}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={submitAll}
                                    disabled={busy === "submitAll"}
                                    className="flex min-w-44 items-center justify-center gap-2 rounded-lg bg-teal-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {busy === "submitAll" ? (
                                        <>
                                            <RingLoader size={16} color="#ffffff" />
                                            <span>Submitting...</span>
                                        </>
                                    ) : (
                                        "Submit All Changes"
                                    )}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </main>

            {/* ---- Add / update document ---- */}
            {docModal && (
                <Modal>
                    <h3 className="text-lg font-bold text-slate-900">
                        {docModal.mode === "update" ? "Update Document" : "Upload New Document"}
                    </h3>
                    <div className="mt-4 space-y-4">
                        <Field label="Document Type" required>
                            <Select
                                options={optsOf(docTypes)}
                                value={optsOf(docTypes).find((o) => sameId(o.value, docForm.typeId)) || null}
                                onChange={(o) => setDocForm((p) => ({ ...p, typeId: o ? String(o.value) : "" }))}
                                placeholder="Select document type"
                                isSearchable
                                styles={selectStyles}
                                menuPortalTarget={document.body}
                            />
                        </Field>
                        <Field label="Document Tag">
                            <Select
                                options={tagOpts}
                                value={tagOpts.find((o) => sameId(o.value, docForm.tagId)) || null}
                                onChange={(o) => setDocForm((p) => ({ ...p, tagId: o ? String(o.value) : "" }))}
                                placeholder="Select document tag"
                                isSearchable
                                isClearable
                                styles={selectStyles}
                                menuPortalTarget={document.body}
                            />
                        </Field>
                        <Field label="Description">
                            <textarea
                                rows={2}
                                value={docForm.description}
                                onChange={(e) => setDocForm((p) => ({ ...p, description: e.target.value }))}
                                className={inputCls}
                            />
                        </Field>
                        <Field
                            label="File"
                            required={docModal.mode === "add"}
                            hint={
                                docModal.mode === "update" && docModal.doc?.file_path
                                    ? "Leave empty to keep the current file. PDF, JPG, PNG, DOC, DOCX up to 10MB."
                                    : "PDF, JPG, PNG, DOC, DOCX up to 10MB."
                            }
                        >
                            <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    if (file.size > 10 * 1024 * 1024) {
                                        setNotice({ type: "error", msg: "Please upload a file smaller than 10MB." });
                                        e.target.value = "";
                                        return;
                                    }
                                    setDocForm((p) => ({ ...p, file }));
                                }}
                                className="w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-teal-700 hover:file:bg-teal-100"
                            />
                            {docForm.file && <p className="mt-1 truncate text-xs text-slate-500">Selected: {docForm.file.name}</p>}
                        </Field>
                    </div>
                    <div className="mt-6 flex gap-3">
                        <button type="button" onClick={() => setDocModal(null)} disabled={busy === "doc"} className="flex-1 rounded-lg bg-slate-100 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200">
                            Cancel
                        </button>
                        <button type="button" onClick={saveDoc} disabled={busy === "doc"} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
                            {busy === "doc" ? <RingLoader size={16} color="#fff" /> : docModal.mode === "update" ? "Update" : "Upload"}
                        </button>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default EditBusinessCustomerDetails;