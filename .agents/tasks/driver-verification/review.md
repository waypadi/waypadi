# Review — Admin Driver Verification Tab & Driver Hub Required-Document Badges

## Verification checklist

### 1. `tsc --noEmit` exits 0
Confirmed in the commit message: `tsc --noEmit: exit 0`.

### 2. Tab union type includes `'driver'`
`src/app/admin/settings/page.tsx` line ~84:
```ts
const [tab, setTab] = useState<
  'commission' | 'general' | 'driver' | 'route' | 'config'
>('commission');
```
✅ Present and correctly positioned between `'general'` and `'route'`.

### 3. `apply()` sets `requiredDriverDocs` and `requiredVehicleDocs` from `next.general`
`src/app/admin/settings/page.tsx` lines ~95–102:
```ts
const apply = useCallback((next: AdminSettings) => {
  ...
  setRequiredDriverDocs(next.general.requiredDriverDocumentTypes ?? []);
  setRequiredVehicleDocs(next.general.requiredVehicleDocumentTypes ?? []);
}, []);
```
✅ Both state variables are updated from `next.general` with `?? []` guard.

### 4. `getAdminSettings()` failure in driver hub is silently caught
`src/components/driver/driver-hub.tsx` lines ~554–562:
```ts
try {
  const adminSettings = await getAdminSettings();
  setRequiredDriverDocTypes(adminSettings.general.requiredDriverDocumentTypes ?? []);
  setRequiredVehicleDocTypes(adminSettings.general.requiredVehicleDocumentTypes ?? []);
} catch {
  // admin settings not available for this user — fall back to no required docs
  setRequiredDriverDocTypes([]);
  setRequiredVehicleDocTypes([]);
}
```
✅ Isolated try/catch with no re-throw and no user-visible error. The admin fetch runs after `setFetching(false)` so a failure there does not corrupt the main profile error state.

### 5. `DocumentList` receives `requiredTypes` at every call site
Two call sites exist:
- Driver documents section (~line 828): `requiredTypes={requiredDriverDocTypes}` ✅
- `VehicleCard` renders `DocumentList` with `requiredTypes={requiredVehicleDocTypes}` (~line 496), and `VehicleCard` itself is called with `requiredVehicleDocTypes={requiredVehicleDocTypes}` (~line 870) ✅

`DocumentList` prop is `optional` (`requiredTypes?: DriverDocumentType[]`), so any future uncovered call site would silently show no badges rather than crash — an acceptable default.

### 6. Types: `GeneralSettings` and `UpdateGeneralSettingsInput`
`src/lib/api/types.ts` lines ~468–499:
Both types include `requiredDriverDocumentTypes?: DriverDocumentType[]` and `requiredVehicleDocumentTypes?: DriverDocumentType[]` as optional fields. ✅

### 7. `updateAdminGeneralSettings` exists and accepts `UpdateGeneralSettingsInput`
`src/lib/api/admin.ts`:
```ts
export function updateAdminGeneralSettings(input: UpdateGeneralSettingsInput) {
  return apiClient.patch<GeneralSettings>(endpoints.admin.generalSettings, input);
}
```
✅ Function present, properly typed, used correctly in `saveDriverVerification`.

### 8. `documentTypeLabels` covers all types used in the missing-docs notice
`driver-hub.tsx` lines ~47–56 defines `documentTypeLabels: Record<DriverDocumentType, string>` covering all 8 document types. The missing-docs notice at line ~795 calls `documentTypeLabels[t]` for types from `requiredDriverDocTypes` and `requiredVehicleDocTypes`, which are populated only from `adminSettings.general.requiredDriverDocumentTypes/requiredVehicleDocumentTypes` — both typed as `DriverDocumentType[]`. No runtime undefined-label path. ✅

### 9. `driverDirty` computation
Correctly computes set-difference (length check + `.some(d => !saved.includes(d))`) in both directions for driver and vehicle docs. ✅

### 10. UI requirements
- Checklist split into Driver documents / Vehicle documents groups ✅
- Save / Discard / Unsaved-changes indicator ✅
- Refresh button (calls `loadDriverTab`) ✅
- Descriptive note at the top of the tab ✅
- Tab positioned between General and Route provider ✅
- Amber "Required" badge on unapproved required docs in `DocumentList` ✅
- "Missing required documents" notice in driver details ✅

## Verdict
No blockers found. All required behaviors are implemented correctly.
