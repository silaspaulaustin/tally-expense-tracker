import type { Expense } from "./types";
import { uid } from "./utils";

export type Role = "viewer" | "editor";
export type LinkAccess = "off" | "view";

export interface Collaborator {
  email: string;
  role: Role;
}

export interface SharedCollection {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  expenses: Expense[];
  collaborators: Collaborator[];
  linkAccess: LinkAccess;
}

export class CloudError extends Error {}

/** Everything the app needs from "the cloud". A real backend would implement this same interface. */
export interface CloudStore {
  createShare(name: string, expenses: Expense[]): Promise<SharedCollection>;
  getShare(id: string): Promise<SharedCollection | null>;
  listShares(): Promise<SharedCollection[]>;
  updateExpenses(id: string, expenses: Expense[]): Promise<SharedCollection>;
  addCollaborator(id: string, email: string, role: Role): Promise<SharedCollection>;
  removeCollaborator(id: string, email: string): Promise<SharedCollection>;
  setLinkAccess(id: string, access: LinkAccess): Promise<SharedCollection>;
  deleteShare(id: string): Promise<void>;
}

/* ---------- demo implementation: data lives in this browser's localStorage ---------- */

const KEY = "tally:cloud:v1";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readAll(): Record<string, SharedCollection> {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, SharedCollection>) : {};
  } catch {
    throw new CloudError("Couldn't read shared data from this browser.");
  }
}

function writeAll(data: Record<string, SharedCollection>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new CloudError("Couldn't save shared data. Browser storage may be full.");
  }
}

class LocalCloudStore implements CloudStore {
  private mutate(id: string, change: (s: SharedCollection) => void): SharedCollection {
    const all = readAll();
    const share = all[id];
    if (!share) throw new CloudError("This shared collection no longer exists.");
    change(share);
    share.updatedAt = Date.now();
    writeAll(all);
    return share;
  }

  async createShare(name: string, expenses: Expense[]) {
    const cleanName = name.trim();
    if (!cleanName) throw new CloudError("Give the shared collection a name.");
    const now = Date.now();
    const share: SharedCollection = {
      id: uid().replace(/-/g, "").slice(0, 8),
      name: cleanName,
      createdAt: now,
      updatedAt: now,
      expenses: JSON.parse(JSON.stringify(expenses)) as Expense[], // a snapshot copy
      collaborators: [],
      linkAccess: "view",
    };
    const all = readAll();
    all[share.id] = share;
    writeAll(all);
    return share;
  }

  async getShare(id: string) {
    return readAll()[id] ?? null;
  }

  async listShares() {
    return Object.values(readAll()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async updateExpenses(id: string, expenses: Expense[]) {
    return this.mutate(id, (s) => {
      s.expenses = JSON.parse(JSON.stringify(expenses)) as Expense[];
    });
  }

  async addCollaborator(id: string, email: string, role: Role) {
    const clean = email.trim().toLowerCase();
    if (!EMAIL.test(clean)) throw new CloudError("Enter a valid email address.");
    return this.mutate(id, (s) => {
      const existing = s.collaborators.find((c) => c.email === clean);
      if (existing) existing.role = role;
      else s.collaborators.push({ email: clean, role });
    });
  }

  async removeCollaborator(id: string, email: string) {
    return this.mutate(id, (s) => {
      s.collaborators = s.collaborators.filter((c) => c.email !== email);
    });
  }

  async setLinkAccess(id: string, access: LinkAccess) {
    return this.mutate(id, (s) => {
      s.linkAccess = access;
    });
  }

  async deleteShare(id: string) {
    const all = readAll();
    delete all[id];
    writeAll(all);
  }
}

export const cloud: CloudStore = new LocalCloudStore();