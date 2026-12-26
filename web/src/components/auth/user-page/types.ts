export type User = {
  name: string;
  email: string;
  username?: string;
  joined?: string;
  avatarUrl?: string;
};

/** Every field is required so the notice can't ship half filled in. */
export type PrivacyInfo = {
  controller: string;    // who is responsible for the data (name + address)
  contactEmail: string;  // data protection contact (and DPO if you have one)
  dataCollected: string; // what you hold, and where it came from if not the user
  purposes: string;      // why, with the lawful basis for EACH purpose
  recipients: string;    // hosting, email, analytics providers etc.
  transfers: string;     // data leaving the UK/EEA and the safeguard used
  retention: string;     // how long each type is kept
  required: string;      // is providing it required, and what if they don't
  automated: string;     // automated decisions or profiling, or "None"
  lastUpdated: string;
};