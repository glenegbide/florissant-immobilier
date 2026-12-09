"use client";

// Autosave for long forms (the registration takes 8–10 minutes on a phone).
// Everything the client enters is kept on THEIR device while they type:
// answers, ticked boxes, the drawn signature, and the attached documents.
// If they switch apps to find a pay slip, the phone reloads the tab, the
// connection drops or they come back an hour later, the form is filled in
// again exactly as they left it. The copy is deleted once the form is sent.
//
// Text goes to localStorage; files go to IndexedDB (too big for localStorage).
// Any storage error (private mode, full storage) is ignored: the form still works.

import { useEffect, type RefObject } from "react";

const PREFIX = "florissant-draft:";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const SKIP = new Set(["locale", "mode", "offered", "fl_trap_x9", "company"]);

type Draft = { savedAt: number; values: Record<string, string | string[]> };

// ── IndexedDB (files) ───────────────────────────────────────────────────────
function idb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open("florissant-drafts", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("files");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(key: string, files: File[] | null): Promise<void> {
  const db = await idb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction("files", "readwrite");
      const store = tx.objectStore("files");
      if (files && files.length) {
        // Stored as plain blobs + names (File objects are not cloneable everywhere).
        store.put(files.map((f) => ({ name: f.name, type: f.type, blob: f.slice(0, f.size, f.type) })), key);
      } else {
        store.delete(key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGet(key: string): Promise<File[]> {
  const db = await idb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const req = db.transaction("files", "readonly").objectStore("files").get(key);
      req.onsuccess = () => {
        const rows = (req.result ?? []) as { name: string; type: string; blob: Blob }[];
        resolve(rows.map((r) => new File([r.blob], r.name, { type: r.type })));
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbClear(prefix: string): Promise<void> {
  const db = await idb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction("files", "readwrite");
      const store = tx.objectStore("files");
      const req = store.getAllKeys();
      req.onsuccess = () => {
        for (const k of req.result) if (String(k).startsWith(prefix)) store.delete(k);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ── form <-> draft ──────────────────────────────────────────────────────────
type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function fields(form: HTMLFormElement): Field[] {
  return Array.from(form.elements).filter(
    (el): el is Field =>
      (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) &&
      !!el.name &&
      !SKIP.has(el.name) &&
      !el.name.startsWith("$")
  );
}

function read(form: HTMLFormElement): Record<string, string | string[]> {
  const values: Record<string, string | string[]> = {};
  for (const el of fields(form)) {
    if (el instanceof HTMLInputElement && el.type === "file") continue;
    if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
      const list = (values[el.name] as string[] | undefined) ?? [];
      if (el.checked) list.push(el.value);
      values[el.name] = list;
      continue;
    }
    values[el.name] = el.value;
  }
  return values;
}

/** Puts saved values back. Returns true if something was restored. */
function write(form: HTMLFormElement, values: Record<string, string | string[]>): boolean {
  let any = false;
  for (const el of fields(form)) {
    if (!(el.name in values)) continue;
    const v = values[el.name];
    if (el instanceof HTMLInputElement && el.type === "file") continue;
    if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
      const want = Array.isArray(v) && v.includes(el.value);
      // A real click, so React (and sections that open on a tick) see it.
      if (el.type === "checkbox" ? el.checked !== want : want && !el.checked) {
        el.click();
        any = true;
      }
      continue;
    }
    if (typeof v !== "string" || el.value === v) continue;
    if (el instanceof HTMLInputElement && el.type === "hidden") {
      // e.g. the drawn signature: the signature pad listens for this.
      el.dispatchEvent(new CustomEvent("draft:restore", { detail: v }));
      any = true;
      continue;
    }
    // Native setter so React's onChange/onInput notices the restored value.
    const proto = Object.getPrototypeOf(el);
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    any = true;
  }
  return any;
}

async function restoreFiles(form: HTMLFormElement, key: string): Promise<void> {
  for (const el of fields(form)) {
    if (!(el instanceof HTMLInputElement) || el.type !== "file" || el.files?.length) continue;
    const files = await idbGet(`${key}:${el.name}`);
    if (!files.length) continue;
    try {
      const dt = new DataTransfer();
      for (const f of files) dt.items.add(f);
      el.files = dt.files;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {
      /* very old browser: the client re-attaches the file */
    }
  }
}

/**
 * Keeps a copy of the form on the client's device and restores it on load.
 * `done` = the form was sent successfully: the copy is deleted.
 */
export function useFormDraft(formRef: RefObject<HTMLFormElement | null>, done: boolean): void {
  useEffect(() => {
    const key = PREFIX + window.location.pathname;
    if (done) {
      try {
        localStorage.removeItem(key);
      } catch {}
      void idbClear(key + ":");
      return;
    }
    const form = formRef.current;
    if (!form) return;

    // Restore (a few passes: some fields only appear after a box is ticked,
    // e.g. the second person's section).
    let saved: Draft | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(key) || "null") as Draft | null;
      if (saved && Date.now() - saved.savedAt > MAX_AGE_MS) saved = null;
    } catch {
      saved = null;
    }
    const timers: number[] = [];
    if (saved) {
      const values = saved.values;
      for (const ms of [0, 150, 500]) {
        timers.push(window.setTimeout(() => form.isConnected && write(form, values), ms));
      }
    }
    timers.push(window.setTimeout(() => form.isConnected && void restoreFiles(form, key), 600));

    // Save as they type (debounced), and right away when they leave the tab.
    let pending: number | undefined;
    const save = () => {
      try {
        const draft: Draft = { savedAt: Date.now(), values: read(form) };
        localStorage.setItem(key, JSON.stringify(draft));
      } catch {}
    };
    const onInput = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(save, 400);
    };
    const onChange = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLInputElement && t.type === "file" && t.name) {
        void idbPut(`${key}:${t.name}`, t.files ? Array.from(t.files) : null);
      }
      onInput();
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") save();
    };
    form.addEventListener("input", onInput);
    form.addEventListener("change", onChange);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", save);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(pending);
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
    };
  }, [formRef, done]);
}
