import { useEffect, useState } from "react";
import { sendPasswordResetEmail, signOut, updateProfile, type User } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { api } from "../lib/server";
import { auth, db } from "../lib/firebase";

type Preferences = {
  scanUpdates: boolean;
  careReminders: boolean;
  theme: "light" | "dark";
  language: "English" | "Hindi";
};

const defaults: Preferences = {
  scanUpdates: true,
  careReminders: false,
  theme: "light",
  language: "English",
};

export default function SettingsPanel({ user, onClose, onDeleted, onProfileUpdated, onPreferencesUpdated }: {
  user: User;
  onClose: () => void;
  onDeleted: () => void;
  onProfileUpdated: (name: string) => void;
  onPreferencesUpdated: (preferences: Preferences) => void;
}) {
  const [name, setName] = useState(user.displayName ?? "");
  const [preferences, setPreferences] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getDoc(doc(db, "users", user.uid, "settings", "preferences"))
      .then(snapshot => {
        if (!active) return;
        if (snapshot.exists()) {
          setPreferences({ ...defaults, ...snapshot.data() } as Preferences);
        }
      })
      .catch(() => {
        if (active) setError("Could not load your saved preferences.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user.uid]);

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.dataset.dateLocale = preferences.language === "Hindi" ? "hi-IN" : "en-IN";
  }, [preferences.theme, preferences.language]);

  async function saveName() {
    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 60) {
      setError("Name must be between 1 and 60 characters.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateProfile(user, { displayName: cleanName });
      onProfileUpdated(cleanName);
      setNotice("Your profile name was updated.");
    } catch {
      setError("Could not update your name. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function savePreference<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    setSaving(true);
    setError("");
    try {
      await setDoc(doc(db, "users", user.uid, "settings", "preferences"), next, { merge: true });
      onPreferencesUpdated(next);
      setNotice("Preference saved.");
    } catch {
      setPreferences(preferences);
      setError("Could not save this preference. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  async function resetPassword() {
    setError("");
    try {
      if (!user.email) throw new Error("This account does not have an email address.");
      await sendPasswordResetEmail(auth, user.email);
      setNotice("Password reset instructions were sent to your email.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send password reset email.");
    }
  }

  async function deleteAccount() {
    const confirmed = window.confirm(
      "Delete your LeafLens account, plants, scan records and uploaded photos? This cannot be undone."
    );
    if (!confirmed) return;
    setSaving(true);
    setError("");
    try {
      await api("account","DELETE");
      await signOut(auth);
      onDeleted();
    } catch {
      setError("Account deletion failed. Sign in again and retry, or contact support.");
      setSaving(false);
    }
  }

  async function signOutAccount() {
    setError("");
    try {
      await signOut(auth);
    } catch {
      setError("Could not sign out. Please try again.");
    }
  }

  return <div className="ll-settings-backdrop" role="presentation" onMouseDown={event => {
    if (event.target === event.currentTarget && !saving) onClose();
  }}>
    <section className="ll-settings" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <header className="ll-settings-header">
        <div><small>LeafLens account</small><h2 id="settings-title">Settings</h2></div>
        <button type="button" aria-label="Close settings" disabled={saving} onClick={onClose}>✕</button>
      </header>

      {loading ? <p role="status">Loading settings…</p> : <>
        <section className="ll-settings-section">
          <h3>Profile</h3>
          <label>Display name
            <span className="ll-settings-inline">
              <input value={name} maxLength={60} onChange={e => setName(e.target.value)} />
              <button type="button" disabled={saving} onClick={saveName}>Save</button>
            </span>
          </label>
          <p>Email · {user.email ?? "No email on this account"}</p>
        </section>

        <section className="ll-settings-section">
          <h3>Notifications</h3>
          <label className="ll-settings-toggle">Scan updates
            <input type="checkbox" checked={preferences.scanUpdates}
              disabled={saving} onChange={e => void savePreference("scanUpdates", e.target.checked)} />
          </label>
          <label className="ll-settings-toggle">Plant care reminders
            <input type="checkbox" checked={preferences.careReminders}
              disabled={saving} onChange={e => void savePreference("careReminders", e.target.checked)} />
          </label>
          <small>These control in-app reminders. Background or email notifications are not enabled.</small>
        </section>

        <section className="ll-settings-section">
          <h3>App preferences</h3>
          <label>Theme
            <select value={preferences.theme} disabled={saving}
              onChange={e => void savePreference("theme", e.target.value as Preferences["theme"])}>
              <option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </label>
          <label>Scan history date language
            <select value={preferences.language} disabled={saving}
              onChange={e => void savePreference("language", e.target.value as Preferences["language"])}>
              <option>English</option><option>Hindi</option>
            </select>
          </label>
          <small>Choose how dates appear in scan history.</small>
        </section>

        <section className="ll-settings-section">
          <h3>Account</h3>
          <button type="button" disabled={saving} onClick={resetPassword}>Send password reset email</button>
          <button type="button" disabled={saving} onClick={() => void signOutAccount()}>Sign out</button>
          <button type="button" className="ll-delete-account" disabled={saving} onClick={deleteAccount}>
            Delete account and data
          </button>
        </section>
      </>}

      {notice && <p role="status" className="ll-settings-notice">{notice}</p>}
      {error && <p role="alert" className="ll-settings-error">{error}</p>}
      {saving && <p role="status">Saving…</p>}
    </section>
  </div>;
}
