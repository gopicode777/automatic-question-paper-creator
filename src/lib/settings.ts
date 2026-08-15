export interface InstitutionDefaults {
  collegeName: string;
  collegeStatus: string;
  location: string;
  department: string;
  degree: string;
  programme: string;
  regulation: string;
}

const KEY = "qpg:settings:institution";

export const emptyInstitutionDefaults: InstitutionDefaults = {
  collegeName: "",
  collegeStatus: "Autonomous",
  location: "",
  department: "",
  degree: "",
  programme: "",
  regulation: "",
};

export function loadInstitutionDefaults(): InstitutionDefaults {
  if (typeof window === "undefined") return emptyInstitutionDefaults;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...emptyInstitutionDefaults, ...JSON.parse(raw) } : emptyInstitutionDefaults;
  } catch {
    return emptyInstitutionDefaults;
  }
}

export function saveInstitutionDefaults(defaults: InstitutionDefaults): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(defaults));
  } catch {
    // non-fatal
  }
}
