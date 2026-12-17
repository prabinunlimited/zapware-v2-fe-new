import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import Select from "react-select";
import { RingLoader } from "react-spinners";
import { motion } from "framer-motion";
import { FaCheckCircle, FaTimesCircle, FaLock, FaFileAlt } from "react-icons/fa";

import { selectCountries } from "../../../features/Auth/slices/countrySlice";
import {
    fetchIdDocumentTypes,
    selectIdDocumentTypes,
} from "../../../features/Auth/slices/signupSlice";
import {
    fetchIscoCodes,
    fetchTaxIdTypes,
    fetchDocumentUploadTags,
    fetchIndustryTypeVerticals,
    fetchIndustryTypesByVerticalAndBankAccounts,
    selectIscoCodes,
    selectTaxIdTypes,
    selectDocumentUploadTags,
    selectIndustryTypeVerticals,
    selectFilteredIndustryTypes,
} from "../../../features/Auth/slices/institutionRegistrationSlice";

const API_URL = import.meta.env.VITE_API_URL;

const inputCls =
    "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20";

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

const Section = ({ id, step, title, subtitle, children }) => (
    <section id={id} className="scroll-mt-6 border-b border-slate-200 py-8 last:border-b-0">
        <div className="mb-6 flex items-start gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-teal-600 text-sm font-bold text-teal-700">
                {step}
            </span>
            <div>
                <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            </div>
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:pl-12 md:grid-cols-2">{children}</div>
    </section>
);

const Field = ({ label, required, full, error, hint, children }) => (
    <div className={full ? "md:col-span-2" : ""}>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
            {required && <span className="text-rose-500"> *</span>}
        </label>
        {children}
        {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
);

const toOpts = (arr) =>
    (arr || []).map((o) => ({
        value: o.id,
        label:
            o.code && (o.name || o.title || o.description)
                ? `${o.code} - ${o.name || o.title || o.description}`
                : o.name || o.label || o.title || o.description || o.code || String(o.id),
    }));

const toArray = (d) => (Array.isArray(d) ? d : d?.data?.lists || d?.data || []);

const EditCustomerDetails = () => {
    const { customerUuid, token } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const countries = useSelector(selectCountries) || [];
    const idDocumentTypes = useSelector(selectIdDocumentTypes) || [];
    const iscoCodes = useSelector(selectIscoCodes) || [];
    const taxIdTypes = useSelector(selectTaxIdTypes) || [];
    const documentUploadTags = useSelector(selectDocumentUploadTags) || [];
    const industryVerticals = useSelector(selectIndustryTypeVerticals) || [];
    const industryTypes = useSelector(selectFilteredIndustryTypes) || [];

    const [profileData, setProfileData] = useState(null);
    const [form, setForm] = useState(null);
    const [genders, setGenders] = useState([]);
    const [nationalities, setNationalities] = useState([]);
    const [occupations, setOccupations] = useState([]);
    const [employmentStatuses, setEmploymentStatuses] = useState([]);
    const [incomeSources, setIncomeSources] = useState([]);
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [expiryError, setExpiryError] = useState("");
    const [bearer, setBearer] = useState("");
    const [ready, setReady] = useState(false);
    const [industryReady, setIndustryReady] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [idFile, setIdFile] = useState(null);
    const [fileError, setFileError] = useState("");
    const [industryLoading, setIndustryLoading] = useState(false);
    const [taxOtherError, setTaxOtherError] = useState("");

    const headers = useMemo(() => ({ Authorization: `Bearer ${bearer}` }), [bearer]);

    // partner-login -> bearer token -> load everything, then show the form
    useEffect(() => {
        if (!customerUuid || !token) return;
        (async () => {
            try {
                const login = await axios.post(`${API_URL}/partner-login`, {
                    client_id: "HK6V7709",
                    client_secret: "057d433a-2d02-437b-a265-56114567aa44",
                    hostname: window.location.hostname,
                });
                const bt =
                    login.data?.token || login.data?.access_token || login.data?.data?.token;
                if (!bt) throw new Error("Unable to authorize this link.");

                // thunks that read tokens from localStorage need these
                localStorage.setItem("authtoken", bt);
                localStorage.setItem("bearertoken", bt);
                setBearer(bt);

                const h = { Authorization: `Bearer ${bt}` };
                const [g, n, o, e, i, p] = await Promise.all([
                    axios.get(`${API_URL}/genders`, { headers: h }),
                    axios.get(`${API_URL}/nationalities`, { headers: h }),
                    axios.get(`${API_URL}/customers/fetch-occupation`, { headers: h }),
                    axios.get(`${API_URL}/employment-status`, { headers: h }),
                    axios.get(`${API_URL}/fetch-income`, { headers: h }),
                    axios.get(`${API_URL}/customers/${customerUuid}/customer-profile`, { headers: h }),
                    dispatch(fetchIdDocumentTypes()),
                    dispatch(fetchIscoCodes()),
                    dispatch(fetchTaxIdTypes()),
                    dispatch(fetchDocumentUploadTags()),
                    dispatch(fetchIndustryTypeVerticals()),
                    // add your countrySlice fetch thunk here if countries are empty
                ]);

                setGenders(g.data);
                setNationalities(n.data);
                setOccupations(Array.isArray(o.data) ? o.data : o.data?.data || []);
                setEmploymentStatuses(toArray(e.data));
                setIncomeSources(toArray(i.data));
                setProfileData(p.data?.profile || p.data?.data || p.data);
                setReady(true);
            } catch (err) {
                setLoadError(
                    err.response?.data?.message || err.message || "Failed to load your details."
                );
            }
        })();
    }, [customerUuid, token, dispatch]);

    // Fill the form from profile data
    useEffect(() => {
        if (!profileData) return;
        const p = profileData;
        setForm({
            first_name: p.first_name || "",
            middle_name: p.middle_name || "",
            last_name: p.last_name || "",
            gender_id: p.gender || "",
            dob: p.dob ? String(p.dob).replace(/\//g, "-") : "",
            nationality_id: p.nationality || "",
            country_id: p.country || "",
            resident_country_id: p.resident_country || "",
            city: p.city || "",
            state: p.state || "",
            zip_code: p.zip_code || "",
            street_address_1: p.street_address_1 || "",
            street_address_2: p.street_address_2 || "",
            house_number: p.house_number || "",
            occupation_id: p.occupation_id || p.occupation || "",
            purpose_of_account: p.purpose_of_account || "",
            monthly_expected_activity: p.monthly_expected_activity || "",
            customer_sending_countries: (p.funds_sending_countries || []).map((c) => c.country_id),
            customer_receiving_funds_countries: (p.funds_receiving_countries || []).map((c) => c.country_id),
            id_document_type_id: p.document_id || "",
            id_document_number: p.identityNumber || "",
            id_issuing_country_id: p.identityCountry || "",
            id_issue_date: p.issueDate || "",
            id_expiry_date: p.expiryDate || "",
            document_issue_state: p.document_issue_state || "",
            id_document_tag_id: p.id_document_tag_id || "",
            id_document_description: p.id_document_description || "",
            isco_code_id: p.isco_code_id || "",
            source_of_income_id: p.source_of_income_id || "",
            employment_status_id: p.employment_status_id || "",
            employer_name: p.employer_name || "",
            designation: p.designation || "",
            tax_id_type_id: p.tax_id_type_id || (p.tax_id_type_other ? "other" : ""),
            tax_id_type_other: p.tax_id_type_other || "",
            tax_id: p.tax_id || "",
            industry_type_vertical_id: p.industry_type_vertical_id || "",
            industry_type_id: p.industry_type || "",
        });
    }, [profileData]);

    // Industry types depend on vertical; form opens only after this finishes
    useEffect(() => {
        if (!form) return;
        setIndustryLoading(true);
        Promise.resolve(
            dispatch(
                fetchIndustryTypesByVerticalAndBankAccounts({
                    industry_type_vertical_id: form.industry_type_vertical_id || null,
                    bank_account_types: null,
                })
            )
        ).finally(() => {
            setIndustryLoading(false);
            setIndustryReady(true);
        });
    }, [form?.industry_type_vertical_id, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

    const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
    const onInput = (e) => set(e.target.name, e.target.value);

    const countryOpts = useMemo(() => countries.map((c) => ({ value: c.id, label: c.name })), [countries]);
    const genderOpts = useMemo(() => genders.map((g) => ({ value: g.id, label: g.name })), [genders]);
    const nationalityOpts = useMemo(() => nationalities.map((n) => ({ value: n.id, label: n.name })), [nationalities]);
    const occupationOpts = useMemo(() => occupations.map((o) => ({ value: o.id, label: o.name })), [occupations]);

    const find = (opts, val) => opts.find((o) => String(o.value) === String(val)) || null;

    const renderSelect = (name, opts, placeholder, extra = {}) => (
        <Select
            options={opts}
            value={find(opts, form[name])}
            onChange={(o) =>
                setForm((prev) => ({
                    ...prev,
                    [name]: o?.value || "",
                    ...(name === "industry_type_vertical_id" ? { industry_type_id: "" } : {}),
                    ...(name === "tax_id_type_id" ? { tax_id_type_other: "" } : {}),
                }))
            }
            placeholder={placeholder}
            isSearchable
            isClearable
            styles={selectStyles}
            menuPortalTarget={document.body}
            {...extra}
        />
    );

    const validateExpiry = (value) => {
        if (!value) {
            setExpiryError("Please select an expiry date.");
            return false;
        }
        const d = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (isNaN(d.getTime()) || d < today) {
            setExpiryError("Expiry date cannot be in the past.");
            return false;
        }
        setExpiryError("");
        return true;
    };

    const extractError = (m) => {
        if (!m) return null;
        if (typeof m === "string") return m;
        if (typeof m === "object") {
            const all = Object.values(m).flat();
            return all.length ? all.join(" ") : null;
        }
        return String(m);
    };

    const int = (v) => (v ? parseInt(v, 10) : null);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            setFileError("Please upload a file up to 2MB in size.");
            setIdFile(null);
            e.target.value = "";
            return;
        }
        setFileError("");
        setIdFile(file);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        if (!validateExpiry(form.id_expiry_date)) return;
        if (form.tax_id_type_id === "other" && !form.tax_id_type_other.trim()) {
            setTaxOtherError("Please enter the tax ID type.");
            return;
        }
        setTaxOtherError("");

        setSaving(true);
        try {
            const payload = {
                first_name: form.first_name,
                middle_name: form.middle_name,
                last_name: form.last_name,
                resident_country_id: int(form.resident_country_id),
                nationality_id: int(form.nationality_id),
                gender_id: int(form.gender_id),
                dob: form.dob,
                occupation_id: int(form.occupation_id),
                purpose_of_account: form.purpose_of_account,
                monthly_expected_activity: form.monthly_expected_activity,
                customer_sending_countries: form.customer_sending_countries,
                customer_receiving_funds_countries: form.customer_receiving_funds_countries,
                contact_address_country_id: int(form.country_id),
                contact_address_zip_code: form.zip_code,
                contact_address_street_address_1: form.street_address_1,
                contact_address_street_address_2: form.street_address_2,
                contact_address_city: form.city,
                contact_address_state: form.state,
                id_document_type_id: int(form.id_document_type_id),
                id_document_number: form.id_document_number,
                id_issuing_country_id: int(form.id_issuing_country_id),
                id_issue_date: form.id_issue_date,
                id_expiry_date: form.id_expiry_date,
                isco_code_id: form.isco_code_id || null,
                source_of_income_id: form.source_of_income_id || null,
                employment_status_id: form.employment_status_id || null,
                employer_name: form.employer_name,
                id_issuing_state: form.document_issue_state,
                id_document_tag_id: form.id_document_tag_id || null,
                id_document_description: form.id_document_description,
                house_number: form.house_number,
                tax_id_type_id: form.tax_id_type_id === "other" ? null : form.tax_id_type_id || null,
                tax_id_type_other:
                    form.tax_id_type_id === "other" ? form.tax_id_type_other.trim() : null,
                tax_id: form.tax_id,
                industry_type_vertical_id: form.industry_type_vertical_id || null,
                industry_type_id: form.industry_type_id || null,
                designation: form.designation,
                updated_user_type: "customer",
                updated_user_id: null,
                update_token: token,
                update_source: "update_link",
            };
            const res = await axios.post(
                `${API_URL}/customers/update-individual-customer-details/${customerUuid}`,
                payload,
                { headers }
            );

            if (res.data.status === "success") {
                if (idFile) {
                    const fd = new FormData();
                    fd.append("id_document_type_id", form.id_document_type_id);
                    fd.append("id_document_number", form.id_document_number);
                    fd.append("id_issuing_country_id", form.id_issuing_country_id);
                    fd.append("id_issue_date", form.id_issue_date);
                    fd.append("id_expiry_date", form.id_expiry_date);
                    fd.append("id_document_file", idFile);
                    fd.append("updated_user_type", "customer");
                    fd.append("updated_user_uuid", customerUuid);
                    await axios.post(
                        `${API_URL}/customers/update-individual-customer-document/${customerUuid}`,
                        fd,
                        { headers: { ...headers, "Content-Type": "multipart/form-data" } }
                    );
                }
                setDone(true);
            } else {
                throw new Error(extractError(res.data.message) || "Failed to update details");
            }
        } catch (err) {
            setErrorMsg(
                extractError(err.response?.data?.message) || err.message || "Failed to update details. Please try again."
            );
            window.scrollTo({ top: 0, behavior: "smooth" });
        } finally {
            setSaving(false);
        }
    };

    // ---------- States ----------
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

    if (!ready || !industryReady || !form) {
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
                        Your information has been updated successfully.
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

    // ---------- Form ----------
    const initials =
        `${form.first_name?.[0] || ""}${form.last_name?.[0] || ""}`.toUpperCase() || "U";

    return (
        <div className="min-h-screen bg-white lg:grid lg:grid-cols-[300px_1fr]">
            {/* Sidebar */}
            <aside className="bg-slate-900 text-slate-300 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
                <div className="flex items-center gap-3 px-5 py-5 lg:flex-col lg:items-start lg:gap-5 lg:px-7 lg:py-9">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-500 text-base font-bold text-white lg:h-16 lg:w-16 lg:text-xl">
                        {initials}
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-white lg:text-2xl">Update your details</h1>
                        <p className="mt-1 hidden text-sm text-slate-400 lg:block">
                            Check each section, edit what has changed, then save.
                        </p>
                    </div>
                </div>

                <p className="hidden items-center gap-2 px-7 py-8 text-xs text-slate-500 lg:flex">
                    <FaLock className="h-3 w-3" />
                    Sent over a secure connection
                </p>
            </aside>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-4 pb-28 pt-4 sm:px-8 lg:px-14 lg:pt-8">
                <div className="mx-auto max-w-3xl">
                    {errorMsg && (
                        <div className="mt-4 flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                            <FaTimesCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    <Section id="personal" step={1} title="Personal Information" subtitle="Your name and basic details">
                        <Field label="First Name" required>
                            <input name="first_name" value={form.first_name} onChange={onInput} className={inputCls} required />
                        </Field>
                        <Field label="Middle Name">
                            <input name="middle_name" value={form.middle_name} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Last Name" required>
                            <input name="last_name" value={form.last_name} onChange={onInput} className={inputCls} required />
                        </Field>
                        <Field label="Date of Birth">
                            <input type="date" name="dob" value={form.dob} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Gender">{renderSelect("gender_id", genderOpts, "Select gender")}</Field>
                        <Field label="Nationality">{renderSelect("nationality_id", nationalityOpts, "Select nationality")}</Field>
                        <Field label="Resident Country" full>
                            {renderSelect("resident_country_id", countryOpts, "Select resident country")}
                        </Field>
                    </Section>

                    <Section id="address" step={2} title="Contact Address" subtitle="Where you currently live">
                        <Field label="Country">{renderSelect("country_id", countryOpts, "Select country")}</Field>
                        <Field label="State / Province">
                            <input name="state" value={form.state} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="City">
                            <input name="city" value={form.city} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="ZIP / Postal Code">
                            <input name="zip_code" value={form.zip_code} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Street Address">
                            <input name="street_address_1" value={form.street_address_1} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Street Address 2">
                            <input name="street_address_2" value={form.street_address_2} onChange={onInput} className={inputCls} placeholder="Apt, suite, unit (optional)" />
                        </Field>
                        <Field label="House Number">
                            <input name="house_number" value={form.house_number} onChange={onInput} className={inputCls} />
                        </Field>
                    </Section>

                    <Section id="work" step={3} title="Occupation & Income" subtitle="Your work and source of funds">
                        <Field label="Occupation">{renderSelect("occupation_id", occupationOpts, "Select occupation")}</Field>
                        <Field label="ISCO Code">{renderSelect("isco_code_id", toOpts(iscoCodes), "Select ISCO code")}</Field>
                        <Field label="Employment Status">
                            {renderSelect("employment_status_id", toOpts(employmentStatuses), "Select employment status")}
                        </Field>
                        <Field label="Source of Income">
                            {renderSelect("source_of_income_id", toOpts(incomeSources), "Select source of income")}
                        </Field>
                        <Field label="Employer Name">
                            <input name="employer_name" value={form.employer_name} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Designation">
                            <input name="designation" value={form.designation} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Industry Type Vertical">
                            {renderSelect("industry_type_vertical_id", toOpts(industryVerticals), "Select vertical")}
                        </Field>
                        <Field label="Industry Type">
                            {renderSelect("industry_type_id", toOpts(industryTypes), "Select industry type", {
                                isLoading: industryLoading,
                                isDisabled: industryLoading,
                                loadingMessage: () => "Loading...",
                            })}
                        </Field>
                    </Section>

                    <Section id="activity" step={4} title="Account Activity" subtitle="How you plan to use your account">
                        <Field label="Purpose of Account">
                            <input name="purpose_of_account" value={form.purpose_of_account} onChange={onInput} className={inputCls} placeholder="e.g., Personal savings" />
                        </Field>
                        <Field label="Monthly Expected Activity">
                            <input name="monthly_expected_activity" value={form.monthly_expected_activity} onChange={onInput} className={inputCls} placeholder="e.g., $1,000 - $5,000" />
                        </Field>
                        <Field label="Sending Countries" full>
                            <Select
                                isMulti
                                options={countryOpts}
                                value={countryOpts.filter((o) => form.customer_sending_countries.includes(o.value))}
                                onChange={(opts) => set("customer_sending_countries", (opts || []).map((o) => o.value))}
                                placeholder="Select sending countries"
                                styles={selectStyles}
                                menuPortalTarget={document.body}
                            />
                        </Field>
                        <Field label="Receiving Countries" full>
                            <Select
                                isMulti
                                options={countryOpts}
                                value={countryOpts.filter((o) => form.customer_receiving_funds_countries.includes(o.value))}
                                onChange={(opts) => set("customer_receiving_funds_countries", (opts || []).map((o) => o.value))}
                                placeholder="Select receiving countries"
                                styles={selectStyles}
                                menuPortalTarget={document.body}
                            />
                        </Field>
                    </Section>

                    <Section id="document" step={5} title="ID Document" subtitle="Details printed on your identity document">
                        <Field label="ID Document Type">
                            {renderSelect("id_document_type_id", toOpts(idDocumentTypes), "Select document type")}
                        </Field>
                        <Field label="ID Document Number">
                            <input name="id_document_number" value={form.id_document_number} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Issuing Country">
                            {renderSelect("id_issuing_country_id", countryOpts, "Select issuing country")}
                        </Field>
                        <Field label="Issuing State">
                            <input name="document_issue_state" value={form.document_issue_state} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Issue Date">
                            <input type="date" name="id_issue_date" value={form.id_issue_date} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field label="Expiry Date" required error={expiryError} hint="Must be today or later">
                            <input
                                type="date"
                                name="id_expiry_date"
                                value={form.id_expiry_date}
                                onChange={(e) => {
                                    onInput(e);
                                    setExpiryError("");
                                }}
                                min={new Date().toISOString().split("T")[0]}
                                className={`${inputCls} ${expiryError ? "!border-rose-500 !bg-rose-50" : ""}`}
                            />
                        </Field>
                        <Field label="Document Tag">
                            {renderSelect("id_document_tag_id", toOpts(documentUploadTags), "Select document tag")}
                        </Field>
                        <Field label="Document Description">
                            <input name="id_document_description" value={form.id_document_description} onChange={onInput} className={inputCls} />
                        </Field>
                        <Field
                            label="Upload ID Document"
                            full
                            error={fileError}
                            hint="PDF, JPG or PNG, up to 2MB. Leave empty to keep the current file."
                        >
                            {profileData?.id_document_file && !idFile && (
                                <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                    <FaFileAlt className="h-4 w-4 shrink-0 text-teal-600" />
                                    <span className="truncate">
                                        Current: {String(profileData.id_document_file).replace(/^\d+_/, "")}
                                    </span>
                                </div>
                            )}
                            <label
                                htmlFor="id-doc-file"
                                className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-teal-500 hover:bg-teal-50/40"
                            >
                                <FaFileAlt className="h-5 w-5 text-teal-600" />
                                <span className="text-sm font-medium text-slate-700">
                                    {idFile
                                        ? idFile.name
                                        : profileData?.id_document_file
                                            ? "Click to replace"
                                            : "Click to upload"}
                                </span>
                                {idFile && (
                                    <span className="text-xs text-slate-500">{(idFile.size / 1024).toFixed(1)} KB</span>
                                )}
                            </label>
                            <input
                                id="id-doc-file"
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                        </Field>
                    </Section>

                    <Section id="tax" step={6} title="Tax Information" subtitle="Tax identification details">
                        <Field label="Tax ID Type">
                            {renderSelect(
                                "tax_id_type_id",
                                [...toOpts(taxIdTypes), { value: "other", label: "Others" }],
                                "Select tax ID type"
                            )}
                        </Field>
                        {form.tax_id_type_id === "other" && (
                            <Field label="Specify Tax ID Type" required error={taxOtherError}>
                                <input
                                    name="tax_id_type_other"
                                    value={form.tax_id_type_other}
                                    onChange={(e) => {
                                        onInput(e);
                                        setTaxOtherError("");
                                    }}
                                    className={`${inputCls} ${taxOtherError ? "!border-rose-500 !bg-rose-50" : ""}`}
                                    placeholder="Enter tax ID type"
                                />
                            </Field>
                        )}
                        <Field label="Tax ID">
                            <input name="tax_id" value={form.tax_id} onChange={onInput} className={inputCls} />
                        </Field>
                    </Section>
                </div>

                {/* Sticky action bar */}
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:left-[300px]">
                    <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-0">
                        <p className="hidden text-xs text-slate-500 sm:block">Fields marked * are required</p>
                        <button
                            type="submit"
                            disabled={saving}
                            className="ml-auto flex min-w-40 items-center justify-center gap-2 rounded-lg bg-teal-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? (
                                <>
                                    <RingLoader size={16} color="#ffffff" />
                                    <span>Saving...</span>
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default EditCustomerDetails;