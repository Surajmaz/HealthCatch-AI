import { useState, useEffect } from 'react';

export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore invalid JSON or storage access errors
    }
    return typeof initialValue === 'function' ? initialValue() : initialValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }, [key, value]);

  return [value, setValue];
}

export const PENDING_SIGNUP_KEY = 'hc_pending_signup';
export const PENDING_EMAIL_LINK_KEY = 'hc_pending_email_link';

export function getUserStoragePrefix(userSession) {
  return userSession?.uid ? `hc_${userSession.uid}` : 'hc_guest';
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function writePendingSignup(profile) {
  try {
    localStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function readPendingSignup() {
  try {
    const raw = localStorage.getItem(PENDING_SIGNUP_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingSignup() {
  try {
    localStorage.removeItem(PENDING_SIGNUP_KEY);
  } catch {
    // ignore storage errors
  }
}

export function saveUserProfile(uid, profile) {
  if (!uid || !profile) return;
  try {
    const existing = readStoredSignupProfile(uid) || {};
    const merged = { ...existing };
    Object.entries(profile).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        merged[k] = v;
      }
    });
    localStorage.setItem(`hc_profile_${uid}`, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

export function readStoredSignupProfile(uid) {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`hc_profile_${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function readVerificationState(uid) {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`hc_verified_${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveVerificationState(uid, state) {
  if (!uid) return;
  try {
    localStorage.setItem(`hc_verified_${uid}`, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function writePendingEmailLink(data) {
  try {
    localStorage.setItem(PENDING_EMAIL_LINK_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function readPendingEmailLink() {
  try {
    const raw = localStorage.getItem(PENDING_EMAIL_LINK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingEmailLink() {
  try {
    localStorage.removeItem(PENDING_EMAIL_LINK_KEY);
  } catch {
    // ignore storage errors
  }
}

export function calculateAgeFromDob(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 1 && age <= 115 ? age : null;
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(filename, dataUrl) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
