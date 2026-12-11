import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import { useStore, type CheckoutAddress } from "@/store/Storefront";

type AddressFormValues = CheckoutAddress;

type SavedAddressRow = {
  id: number;
  fullName: string;
  phone: string;
  pincode: string;
  city: string;
  state: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  addressType: "home" | "work";
  isDefault: boolean;
};

type ValidatableField =
  | "fullName"
  | "mobile"
  | "pincode"
  | "state"
  | "city"
  | "houseBuilding";

const INITIAL_VALUES: AddressFormValues = {
  fullName: "",
  mobile: "",
  pincode: "",
  state: "",
  city: "",
  houseBuilding: "",
  roadArea: "",
  landmark: "",
  addressType: "Home",
};

const FIELD_ORDER: ValidatableField[] = [
  "fullName",
  "mobile",
  "pincode",
  "state",
  "city",
  "houseBuilding",
];

function sanitizeMobile(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

function sanitizePincode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 6);
}

function toApiAddressType(type: CheckoutAddress["addressType"]): "home" | "work" {
  return type === "Work" ? "work" : "home";
}

function toUiAddressType(type: "home" | "work"): CheckoutAddress["addressType"] {
  return type === "work" ? "Work" : "Home";
}

function savedRowToCheckoutAddress(row: SavedAddressRow): CheckoutAddress {
  return {
    fullName: row.fullName,
    mobile: row.phone,
    pincode: row.pincode,
    state: row.state,
    city: row.city,
    houseBuilding: row.line1,
    roadArea: row.line2 ?? "",
    landmark: row.landmark ?? "",
    addressType: toUiAddressType(row.addressType),
  };
}

function normalizeFormValues(values: AddressFormValues): CheckoutAddress {
  return {
    fullName: values.fullName.trim(),
    mobile: values.mobile.trim(),
    pincode: values.pincode.trim(),
    state: values.state.trim(),
    city: values.city.trim(),
    houseBuilding: values.houseBuilding.trim(),
    roadArea: values.roadArea.trim(),
    landmark: values.landmark.trim(),
    addressType: values.addressType,
  };
}

function matchesSavedRow(values: CheckoutAddress, row: SavedAddressRow): boolean {
  return (
    values.fullName === row.fullName &&
    values.mobile === row.phone &&
    values.pincode === row.pincode &&
    values.state === row.state &&
    values.city === row.city &&
    values.houseBuilding === row.line1 &&
    values.roadArea === (row.line2 ?? "") &&
    values.landmark === (row.landmark ?? "") &&
    toApiAddressType(values.addressType) === row.addressType
  );
}

function validateAddress(
  values: AddressFormValues
): Partial<Record<ValidatableField, string>> {
  const errors: Partial<Record<ValidatableField, string>> = {};

  const trimmedName = values.fullName.trim();
  if (!trimmedName) {
    errors.fullName = "Enter your full name.";
  } else if (trimmedName.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  } else if (trimmedName.length > 80) {
    errors.fullName = "Full name must be 80 characters or fewer.";
  }

  if (!values.mobile) {
    errors.mobile = "Enter your 10-digit mobile number.";
  } else if (!/^\d{10}$/.test(values.mobile)) {
    errors.mobile = "Mobile number must be 10 digits.";
  } else if (!/^[6-9]\d{9}$/.test(values.mobile)) {
    errors.mobile = "Mobile number must start with 6, 7, 8, or 9.";
  }

  if (!values.pincode) {
    errors.pincode = "Enter a 6-digit pincode.";
  } else if (!/^\d{6}$/.test(values.pincode)) {
    errors.pincode = "Pincode must be exactly 6 digits.";
  }

  const trimmedState = values.state.trim();
  if (!trimmedState) {
    errors.state = "Enter your state.";
  } else if (trimmedState.length < 2) {
    errors.state = "State must be at least 2 characters.";
  } else if (trimmedState.length > 80) {
    errors.state = "State must be 80 characters or fewer.";
  }

  const trimmedCity = values.city.trim();
  if (!trimmedCity) {
    errors.city = "Enter your city or district.";
  } else if (trimmedCity.length < 2) {
    errors.city = "City must be at least 2 characters.";
  } else if (trimmedCity.length > 80) {
    errors.city = "City must be 80 characters or fewer.";
  }

  const trimmedLine1 = values.houseBuilding.trim();
  if (!trimmedLine1) {
    errors.houseBuilding = "Enter your house number and building.";
  } else if (trimmedLine1.length < 3) {
    errors.houseBuilding = "House no. and building must be at least 3 characters.";
  } else if (trimmedLine1.length > 200) {
    errors.houseBuilding = "House no. and building must be 200 characters or fewer.";
  }

  return errors;
}

export default function AddressPage() {
  useMeta({
    title: "Checkout | main character cultr",
    description:
      "Complete your order securely. Confirm your delivery address, review the pieces in your bag, and place your main character cultr order.",
    robots: "noindex, nofollow",
  });

  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const { checkoutAddress, setCheckoutAddress } = useStore();
  const meQuery = trpc.auth.me.useQuery(undefined, { retry: false });
  const isSignedIn = Boolean(meQuery.data);
  const authResolved = !meQuery.isLoading;

  const addressesQuery = trpc.addresses.list.useQuery(undefined, {
    enabled: isSignedIn,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const createAddress = trpc.addresses.create.useMutation();
  const updateAddress = trpc.addresses.update.useMutation();
  const setDefaultAddress = trpc.addresses.setDefault.useMutation();
  const removeAddress = trpc.addresses.remove.useMutation();

  const [values, setValues] = useState<AddressFormValues>(() =>
    checkoutAddress ? { ...checkoutAddress } : INITIAL_VALUES
  );
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<ValidatableField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");
  const [pendingActionId, setPendingActionId] = useState<number | null>(null);

  const [debouncedPincode, setDebouncedPincode] = useState("");
  const [cityManuallyEdited, setCityManuallyEdited] = useState(false);
  const [stateManuallyEdited, setStateManuallyEdited] = useState(false);
  const [appliedLookupPincode, setAppliedLookupPincode] = useState(
    () => checkoutAddress?.pincode ?? ""
  );
  const [appliedLookupUpdatedAt, setAppliedLookupUpdatedAt] = useState(0);
  const [pincodeDirty, setPincodeDirty] = useState(() => !checkoutAddress?.pincode);
  const hydratedFromSavedRef = useRef(false);

  const fieldRefs = useRef<Record<ValidatableField, HTMLInputElement | null>>({
    fullName: null,
    mobile: null,
    pincode: null,
    state: null,
    city: null,
    houseBuilding: null,
  });

  const savedAddresses: SavedAddressRow[] = addressesQuery.data ?? [];

  useEffect(() => {
    if (!isSignedIn || hydratedFromSavedRef.current || !addressesQuery.isSuccess) {
      return;
    }
    hydratedFromSavedRef.current = true;
    if (savedAddresses.length === 0) return;

    if (checkoutAddress) {
      const normalizedCurrent = normalizeFormValues(checkoutAddress);
      const matched = savedAddresses.find((row) =>
        matchesSavedRow(normalizedCurrent, row)
      );
      if (matched) {
        setSelectedAddressId(matched.id);
        setSetAsDefault(matched.isDefault);
      }
      return;
    }

    const defaultRow = savedAddresses.find((row) => row.isDefault) ?? savedAddresses[0];
    const mapped = savedRowToCheckoutAddress(defaultRow);
    setSelectedAddressId(defaultRow.id);
    setValues(mapped);
    setSetAsDefault(defaultRow.isDefault);
    setAppliedLookupPincode(defaultRow.pincode);
    setPincodeDirty(false);
    setCheckoutAddress(mapped);
  }, [
    isSignedIn,
    addressesQuery.isSuccess,
    savedAddresses,
    checkoutAddress,
    setCheckoutAddress,
  ]);

  useEffect(() => {
    if (!pincodeDirty) return;
    if (values.pincode.length !== 6) {
      setDebouncedPincode("");
      setAppliedLookupPincode("");
      setAppliedLookupUpdatedAt(0);
      return;
    }
    setDebouncedPincode((prev) => (prev === values.pincode ? prev : ""));
    const timer = window.setTimeout(() => {
      setDebouncedPincode(values.pincode);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [values.pincode, pincodeDirty]);

  const pincodeQuery = trpc.checkout.lookupPincode.useQuery(
    { pincode: debouncedPincode },
    {
      enabled: debouncedPincode.length === 6,
      retry: false,
      refetchOnWindowFocus: false,
    }
  );

  const isLookupActive =
    values.pincode.length === 6 && debouncedPincode === values.pincode;
  const isLookupLoading = isLookupActive && pincodeQuery.isPending;
  const isLookupNotFound =
    isLookupActive &&
    pincodeQuery.isError &&
    pincodeQuery.error?.data?.code === "NOT_FOUND";
  const isLookupUnavailable =
    isLookupActive && pincodeQuery.isError && !isLookupNotFound;
  const isLookupFilled =
    isLookupActive &&
    pincodeQuery.isSuccess &&
    appliedLookupPincode === debouncedPincode;

  useEffect(() => {
    if (!isLookupActive || !pincodeQuery.isSuccess || !pincodeQuery.data) return;
    if (
      appliedLookupPincode === debouncedPincode &&
      appliedLookupUpdatedAt === pincodeQuery.dataUpdatedAt
    ) {
      return;
    }

    const { city, state } = pincodeQuery.data;
    setValues((prev) => ({
      ...prev,
      city: cityManuallyEdited ? prev.city : city,
      state: stateManuallyEdited ? prev.state : state,
    }));
    setAppliedLookupPincode(debouncedPincode);
    setAppliedLookupUpdatedAt(pincodeQuery.dataUpdatedAt);
  }, [
    isLookupActive,
    pincodeQuery.isSuccess,
    pincodeQuery.data,
    pincodeQuery.dataUpdatedAt,
    debouncedPincode,
    appliedLookupPincode,
    appliedLookupUpdatedAt,
    cityManuallyEdited,
    stateManuallyEdited,
  ]);

  useEffect(() => {
    if (!isLookupNotFound) return;
    setValues((prev) => ({
      ...prev,
      city: cityManuallyEdited ? prev.city : "",
      state: stateManuallyEdited ? prev.state : "",
    }));
  }, [isLookupNotFound, cityManuallyEdited, stateManuallyEdited]);

  const errors = validateAddress(values);

  const visibleError = (field: ValidatableField): string | undefined =>
    touched[field] || submitted ? errors[field] : undefined;

  const markTouched = (field: ValidatableField) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const updateField = <K extends keyof AddressFormValues>(
    field: K,
    value: AddressFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const selectSavedAddress = (row: SavedAddressRow, focusForm = false) => {
    const mapped = savedRowToCheckoutAddress(row);
    setServerError("");
    setSelectedAddressId(row.id);
    setValues(mapped);
    setSetAsDefault(row.isDefault);
    setTouched({});
    setSubmitted(false);
    setCityManuallyEdited(false);
    setStateManuallyEdited(false);
    setDebouncedPincode("");
    setAppliedLookupPincode(row.pincode);
    setAppliedLookupUpdatedAt(0);
    setPincodeDirty(false);
    setCheckoutAddress(mapped);

    if (focusForm) {
      const target = fieldRefs.current.fullName;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus();
      }
    }
  };

  const handleDeliverHere = (row: SavedAddressRow) => {
    selectSavedAddress(row, false);
    navigate("/confirm");
  };

  const handleAddNewAddress = () => {
    setServerError("");
    setSelectedAddressId(null);
    setValues(INITIAL_VALUES);
    setSetAsDefault(savedAddresses.length === 0);
    setTouched({});
    setSubmitted(false);
    setCityManuallyEdited(false);
    setStateManuallyEdited(false);
    setDebouncedPincode("");
    setAppliedLookupPincode("");
    setAppliedLookupUpdatedAt(0);
    setPincodeDirty(true);

    const target = fieldRefs.current.fullName;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus();
    }
  };

  const handleSetDefault = async (row: SavedAddressRow) => {
    setServerError("");
    setPendingActionId(row.id);
    try {
      await setDefaultAddress.mutateAsync({ id: row.id });
      await utils.addresses.list.invalidate();
      if (selectedAddressId === row.id) {
        setSetAsDefault(true);
      }
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Could not update default address."
      );
    } finally {
      setPendingActionId(null);
    }
  };

  const handleDelete = async (row: SavedAddressRow) => {
    setServerError("");
    setPendingActionId(row.id);
    try {
      await removeAddress.mutateAsync({ id: row.id });
      await utils.addresses.list.invalidate();
      if (selectedAddressId === row.id) {
        setSelectedAddressId(null);
        setValues(INITIAL_VALUES);
        setSetAsDefault(false);
        setTouched({});
        setSubmitted(false);
        setPincodeDirty(true);
        setCheckoutAddress(null);
      }
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Could not delete address."
      );
    } finally {
      setPendingActionId(null);
    }
  };

  const isSaving = createAddress.isPending || updateAddress.isPending;

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    setSubmitted(true);
    setServerError("");

    const validationErrors = validateAddress(values);
    const firstInvalid = FIELD_ORDER.find((field) => Boolean(validationErrors[field]));
    if (firstInvalid) {
      const target = fieldRefs.current[firstInvalid];
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus();
      }
      return;
    }

    const normalized = normalizeFormValues(values);

    if (!isSignedIn) {
      setCheckoutAddress(normalized);
      navigate("/confirm");
      return;
    }

    const payload = {
      fullName: normalized.fullName,
      phone: normalized.mobile,
      pincode: normalized.pincode,
      city: normalized.city,
      state: normalized.state,
      line1: normalized.houseBuilding,
      line2: normalized.roadArea || undefined,
      landmark: normalized.landmark || undefined,
      addressType: toApiAddressType(normalized.addressType),
      setDefault: setAsDefault,
    };

    try {
      const existingSelected =
        selectedAddressId !== null
          ? savedAddresses.find((row) => row.id === selectedAddressId)
          : undefined;

      if (existingSelected) {
        const hasEdits =
          !matchesSavedRow(normalized, existingSelected) ||
          (setAsDefault && !existingSelected.isDefault);

        if (hasEdits) {
          const updated = await updateAddress.mutateAsync({
            id: existingSelected.id,
            ...payload,
          });
          await utils.addresses.list.invalidate();
          setCheckoutAddress(savedRowToCheckoutAddress(updated));
        } else {
          setCheckoutAddress(savedRowToCheckoutAddress(existingSelected));
        }
      } else {
        const created = await createAddress.mutateAsync(payload);
        await utils.addresses.list.invalidate();
        setSelectedAddressId(created.id);
        setCheckoutAddress(savedRowToCheckoutAddress(created));
      }

      navigate("/confirm");
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Could not save your address."
      );
    }
  };

  const summaryName = values.fullName.trim();
  const summaryCity = values.city.trim();
  const summaryState = values.state.trim();
  const summaryPincode = values.pincode.trim();
  const hasSummaryLocation = Boolean(summaryCity || summaryState || summaryPincode);

  const saveNote = !authResolved || isSignedIn ? null : (
    <p className="m-0 text-xs text-[var(--muted)] leading-relaxed">
      <Link
        href="/account"
        className="font-semibold text-[var(--blue)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
      >
        Sign in
      </Link>{" "}
      to save this address for next time
    </p>
  );

  const fullNameError = visibleError("fullName");
  const mobileError = visibleError("mobile");
  const pincodeError = visibleError("pincode");
  const stateError = visibleError("state");
  const cityError = visibleError("city");
  const houseBuildingError = visibleError("houseBuilding");

  const hasPincodeStatus =
    !pincodeError &&
    (isLookupLoading || isLookupFilled || isLookupNotFound || isLookupUnavailable);

  const pincodeDescribedBy = [
    pincodeError ? "address-pincode-error" : "",
    hasPincodeStatus ? "address-pincode-status" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const listErrorMessage =
    addressesQuery.isError && addressesQuery.error
      ? addressesQuery.error.message
      : "";

  return (
    <div className="catalog-page address-page max-w-6xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span>{" "}
        <Link href="/collections" className="hover:text-[var(--blue)] transition-colors">
          COLLECTIONS
        </Link>{" "}
        <span>/</span> DELIVERY ADDRESS
      </div>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[13px] font-medium text-[var(--muted)]">
            Step 1 of 3
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1 text-[var(--text)]">
            Delivery address
          </h1>
        </div>
        <Link
          href="/collections"
          className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Saved Addresses (signed in) + Address Form Card */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {isSignedIn && (
            <section
              aria-labelledby="saved-addresses-heading"
              className="glass-card p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    id="saved-addresses-heading"
                    className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--text)] m-0"
                  >
                    Saved addresses
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleAddNewAddress}
                  className="confirm-change-link gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  <Plus size={13} aria-hidden="true" />
                  <span>Add new address</span>
                </button>
              </div>

              {listErrorMessage && (
                <p className="form-alert error mt-4" role="alert">
                  {listErrorMessage}
                </p>
              )}

              {addressesQuery.isPending ? (
                <p
                  role="status"
                  className="mt-4 text-xs text-[var(--muted)]"
                >
                  Loading saved addresses...
                </p>
              ) : savedAddresses.length > 0 ? (
                <ul className="mt-4 space-y-3 list-none p-0 m-0">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    const isBusy = pendingActionId === addr.id;
                    const addressLines = [
                      addr.line1,
                      addr.line2,
                      addr.landmark ? `Landmark: ${addr.landmark}` : "",
                    ].filter(Boolean);

                    return (
                      <li
                        key={addr.id}
                        onClick={() => selectSavedAddress(addr, false)}
                        className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                          isSelected
                            ? "border-[var(--blue)] bg-[var(--surface-2)]"
                            : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--blue)]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <strong className="font-display text-sm sm:text-base font-bold text-[var(--text)]">
                              {addr.fullName}
                            </strong>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[var(--blue)]">
                              <MapPin size={10} aria-hidden="true" />
                              {toUiAddressType(addr.addressType)}
                            </span>
                            {addr.isDefault && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--blue)] px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-white">
                                <Check size={10} aria-hidden="true" />
                                Default
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-medium text-[var(--muted)]">
                            +91 {addr.phone}
                          </span>
                        </div>

                        <p className="m-0 mt-1.5 text-xs text-[var(--muted)] leading-relaxed break-words">
                          {addressLines.join(", ")}
                        </p>
                        <p className="m-0 mt-0.5 text-xs font-medium text-[var(--text)]">
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>

                        <div
                          className="mt-3 pt-3 border-t border-[var(--line)] flex flex-wrap items-center gap-2.5"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeliverHere(addr)}
                            className="button-primary !min-h-[34px] !px-4 !text-[11px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                          >
                            <span>Deliver here</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => selectSavedAddress(addr, true)}
                            aria-label={`Edit address for ${addr.fullName}`}
                            className="confirm-change-link gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                          >
                            <Pencil size={12} aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          {!addr.isDefault && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSetDefault(addr)}
                              aria-label={`Set ${addr.fullName} address as default`}
                              className="text-link !py-1 !text-[11px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                            >
                              Set default
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(addr)}
                            aria-label={`Delete address for ${addr.fullName}`}
                            className="remove-line ml-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="m-0 mt-3 text-xs text-[var(--muted)]">
                  No saved addresses yet. Add your first delivery address below.
                </p>
              )}
            </section>
          )}

          {/* Address Form Card */}
          <section className="glass-card p-6 sm:p-8">
            {isSignedIn && (
              <div className="mb-5 pb-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold tracking-tight text-[var(--text)] m-0">
                  {selectedAddressId !== null
                    ? "Selected delivery address"
                    : "New delivery address"}
                </h2>
                {selectedAddressId !== null && (
                  <button
                    type="button"
                    onClick={handleAddNewAddress}
                    className="text-link !py-1 !text-[11px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    Clear &amp; add new
                  </button>
                )}
              </div>
            )}

            {serverError && (
              <p className="form-alert error mb-4" role="alert">
                {serverError}
              </p>
            )}

            <form
              id="delivery-address-form"
              className="auth-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-field">
                  <label htmlFor="address-full-name" className="field-label">
                    Full name
                  </label>
                  <input
                    ref={(el) => {
                      fieldRefs.current.fullName = el;
                    }}
                    id="address-full-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    required
                    value={values.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    onBlur={() => markTouched("fullName")}
                    aria-invalid={Boolean(fullNameError)}
                    aria-describedby={fullNameError ? "address-full-name-error" : undefined}
                    placeholder="Enter your full name"
                    className={`field-input ${fullNameError ? "field-error" : ""}`}
                  />
                  {fullNameError && (
                    <p id="address-full-name-error" className="error-text" role="alert">
                      {fullNameError}
                    </p>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="address-mobile" className="field-label">
                    Mobile number
                  </label>
                  <div
                    className={`address-phone-group ${mobileError ? "field-error" : ""}`}
                  >
                    <span className="address-phone-prefix" aria-hidden="true">
                      +91
                    </span>
                    <input
                      ref={(el) => {
                        fieldRefs.current.mobile = el;
                      }}
                      id="address-mobile"
                      name="mobile"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      maxLength={10}
                      required
                      value={values.mobile}
                      onChange={(e) => updateField("mobile", sanitizeMobile(e.target.value))}
                      onBlur={() => markTouched("mobile")}
                      aria-invalid={Boolean(mobileError)}
                      aria-describedby={mobileError ? "address-mobile-error" : undefined}
                      placeholder="10-digit mobile number"
                      className="address-phone-input"
                    />
                  </div>
                  {mobileError && (
                    <p id="address-mobile-error" className="error-text" role="alert">
                      {mobileError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="form-field">
                  <label htmlFor="address-pincode" className="field-label">
                    Pincode
                  </label>
                  <input
                    ref={(el) => {
                      fieldRefs.current.pincode = el;
                    }}
                    id="address-pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    required
                    value={values.pincode}
                    onChange={(e) => {
                      const next = sanitizePincode(e.target.value);
                      setPincodeDirty(true);
                      updateField("pincode", next);
                      if (next !== appliedLookupPincode) {
                        setAppliedLookupPincode("");
                        setAppliedLookupUpdatedAt(0);
                      }
                    }}
                    onBlur={() => markTouched("pincode")}
                    aria-invalid={Boolean(pincodeError || isLookupNotFound)}
                    aria-describedby={pincodeDescribedBy || undefined}
                    placeholder="6-digit pincode"
                    className={`field-input ${
                      pincodeError || isLookupNotFound ? "field-error" : ""
                    }`}
                  />
                  {pincodeError && (
                    <p id="address-pincode-error" className="error-text" role="alert">
                      {pincodeError}
                    </p>
                  )}
                  {!pincodeError && isLookupLoading && (
                    <p
                      id="address-pincode-status"
                      role="status"
                      aria-live="polite"
                      className="mt-1.5 text-[11px] leading-snug text-[var(--muted)]"
                    >
                      Looking up pincode...
                    </p>
                  )}
                  {!pincodeError && isLookupFilled && (
                    <p
                      id="address-pincode-status"
                      role="status"
                      aria-live="polite"
                      className="mt-1.5 text-[11px] font-medium leading-snug text-[var(--blue)]"
                    >
                      Filled from pincode
                    </p>
                  )}
                  {!pincodeError && isLookupNotFound && (
                    <p
                      id="address-pincode-status"
                      role="alert"
                      className="error-text"
                    >
                      We could not find this pincode. Please check it or enter city and state
                      manually.
                    </p>
                  )}
                  {!pincodeError && isLookupUnavailable && (
                    <p
                      id="address-pincode-status"
                      role="status"
                      aria-live="polite"
                      className="mt-1.5 text-[11px] leading-snug text-[var(--muted)]"
                    >
                      Auto-fill is unavailable right now. Please enter city and state.
                    </p>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="address-state" className="field-label">
                    State
                  </label>
                  <input
                    ref={(el) => {
                      fieldRefs.current.state = el;
                    }}
                    id="address-state"
                    name="state"
                    type="text"
                    autoComplete="address-level1"
                    maxLength={80}
                    required
                    value={values.state}
                    onChange={(e) => {
                      updateField("state", e.target.value);
                      setStateManuallyEdited(e.target.value.trim().length > 0);
                    }}
                    onBlur={() => markTouched("state")}
                    aria-invalid={Boolean(stateError)}
                    aria-describedby={stateError ? "address-state-error" : undefined}
                    placeholder="Enter state"
                    className={`field-input ${stateError ? "field-error" : ""}`}
                  />
                  {stateError && (
                    <p id="address-state-error" className="error-text" role="alert">
                      {stateError}
                    </p>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="address-city" className="field-label">
                    City / District
                  </label>
                  <input
                    ref={(el) => {
                      fieldRefs.current.city = el;
                    }}
                    id="address-city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    maxLength={80}
                    required
                    value={values.city}
                    onChange={(e) => {
                      updateField("city", e.target.value);
                      setCityManuallyEdited(e.target.value.trim().length > 0);
                    }}
                    onBlur={() => markTouched("city")}
                    aria-invalid={Boolean(cityError)}
                    aria-describedby={cityError ? "address-city-error" : undefined}
                    placeholder="Enter city or district"
                    className={`field-input ${cityError ? "field-error" : ""}`}
                  />
                  {cityError && (
                    <p id="address-city-error" className="error-text" role="alert">
                      {cityError}
                    </p>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="address-house-building" className="field-label">
                  House no. and building
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.houseBuilding = el;
                  }}
                  id="address-house-building"
                  name="houseBuilding"
                  type="text"
                  autoComplete="address-line1"
                  maxLength={200}
                  required
                  value={values.houseBuilding}
                  onChange={(e) => updateField("houseBuilding", e.target.value)}
                  onBlur={() => markTouched("houseBuilding")}
                  aria-invalid={Boolean(houseBuildingError)}
                  aria-describedby={
                    houseBuildingError ? "address-house-building-error" : undefined
                  }
                  placeholder="Flat, house no., building, apartment"
                  className={`field-input ${houseBuildingError ? "field-error" : ""}`}
                />
                {houseBuildingError && (
                  <p id="address-house-building-error" className="error-text" role="alert">
                    {houseBuildingError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-field">
                  <div className="field-label-row">
                    <label htmlFor="address-road-area" className="field-label !mb-0">
                      Road name, area, colony
                    </label>
                    <span className="field-hint-tag">Optional</span>
                  </div>
                  <input
                    id="address-road-area"
                    name="roadArea"
                    type="text"
                    autoComplete="address-line2"
                    maxLength={200}
                    value={values.roadArea}
                    onChange={(e) => updateField("roadArea", e.target.value)}
                    placeholder="Street, area, locality"
                    className="field-input"
                  />
                </div>

                <div className="form-field">
                  <div className="field-label-row">
                    <label htmlFor="address-landmark" className="field-label !mb-0">
                      Landmark
                    </label>
                    <span className="field-hint-tag">Optional</span>
                  </div>
                  <input
                    id="address-landmark"
                    name="landmark"
                    type="text"
                    maxLength={200}
                    value={values.landmark}
                    onChange={(e) => updateField("landmark", e.target.value)}
                    placeholder="Nearby landmark"
                    className="field-input"
                  />
                </div>
              </div>

              <div className="form-field">
                <span id="address-type-label" className="field-label">
                  Address type
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="address-type-label"
                  className="address-type-group"
                >
                  {(["Home", "Work"] as const).map((option) => {
                    const inputId = `address-type-${option.toLowerCase()}`;
                    const checked = values.addressType === option;
                    return (
                      <label
                        key={option}
                        htmlFor={inputId}
                        className={`address-type-option ${checked ? "is-selected" : ""}`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name="addressType"
                          value={option}
                          checked={checked}
                          onChange={() => updateField("addressType", option)}
                          className="address-type-radio"
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {isSignedIn && (
                <div className="pt-1">
                  <label
                    htmlFor="address-set-default"
                    className="inline-flex items-center gap-2.5 text-xs font-medium text-[var(--text)] cursor-pointer select-none"
                  >
                    <input
                      id="address-set-default"
                      type="checkbox"
                      checked={setAsDefault}
                      onChange={(e) => setSetAsDefault(e.target.checked)}
                      className="address-type-radio focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                    />
                    <span>Set as default</span>
                  </label>
                </div>
              )}

              {/* Desktop save action & guest note */}
              <div className="hidden lg:flex flex-col gap-3 pt-4 border-t border-[var(--line)]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <Link
                    href="/collections"
                    className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>Back</span>
                  </Link>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    <span>{isSaving ? "Saving..." : "Save and continue"}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
                {saveNote}
              </div>
            </form>
          </section>
        </div>

        {/* Right: Delivering to Summary Card */}
        <aside className="glass-card p-6 sm:p-7 lg:col-span-4 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--muted)]">
              Delivering to
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-2.5 py-0.5 font-display text-[11px] font-medium text-[var(--text)]">
              <MapPin size={11} aria-hidden="true" />
              {values.addressType}
            </span>
          </div>

          <h2 className="font-display text-xl font-bold tracking-tight mt-2 text-[var(--text)]">
            {summaryName || "Recipient name"}
          </h2>

          <div className="mt-3 pt-3 border-t border-[var(--line)] space-y-1.5 text-sm text-[var(--muted)]">
            {hasSummaryLocation ? (
              <>
                {(summaryCity || summaryState) && (
                  <p className="m-0 text-[var(--text)] font-medium break-words">
                    {[summaryCity, summaryState].filter(Boolean).join(", ")}
                  </p>
                )}
                {summaryPincode && (
                  <p className="m-0 text-xs font-display font-semibold tracking-wider text-[var(--blue)]">
                    PIN {summaryPincode}
                  </p>
                )}
              </>
            ) : (
              <p className="m-0 text-xs leading-relaxed">
                City, state, and pincode will appear here as you fill in your delivery
                details.
              </p>
            )}
          </div>

          <div className="hidden lg:flex flex-col gap-3 mt-6 pt-5 border-t border-[var(--line)]">
            <button
              type="submit"
              form="delivery-address-form"
              disabled={isSaving}
              className="button-primary w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            >
              <span>{isSaving ? "Saving..." : "Next"}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="address-mobile-bar lg:hidden">
        {saveNote && <div className="mb-2">{saveNote}</div>}
        <button
          type="submit"
          form="delivery-address-form"
          disabled={isSaving}
          className="button-primary w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>{isSaving ? "Saving..." : "Save and continue"}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
