import fs from 'fs';
import path from 'path';

/**
 * Platform-wide settings, persisted to a JSON file so an admin's "Saved"
 * survives a server restart (the previous store was in-memory only and
 * silently discarded every change on reboot).
 *
 * Only settings that are actually enforced by the backend belong here —
 * see ENFORCED_SETTINGS below. Anything else is reported to the client as
 * planned rather than presented as a working control.
 */
export interface PlatformSettings {
    /** Platform commission as a percentage of completed order value. */
    platformFee: number;
    /** When true, non-essential API traffic is rejected with 503. */
    maintenanceMode: boolean;
    /** Planned: Product has no approval workflow yet. */
    autoApproveProducts: boolean;
    /** Maximum single upload size, in megabytes. */
    maxFileSize: number;
    /** Planned: currency is currently fixed to GHS across the product. */
    defaultCurrency: string;
    /** Requests allowed per 15-minute window on the general API limiter. */
    apiRateLimit: number;
    /** Planned: KYC verification is not implemented yet. */
    requireKyc: boolean;
    /** When false, the ASK FARM AI endpoint returns 503. */
    enableAI: boolean;
}

export const DEFAULT_SETTINGS: PlatformSettings = {
    platformFee: 5.0,
    maintenanceMode: false,
    autoApproveProducts: false,
    maxFileSize: 25,
    defaultCurrency: 'GHS',
    apiRateLimit: 300,
    requireKyc: true,
    enableAI: true,
};

/**
 * Settings the backend genuinely acts on. The admin UI renders the rest as
 * explicitly planned so a toggle can never imply behaviour that isn't there.
 */
export const ENFORCED_SETTINGS: (keyof PlatformSettings)[] = [
    'platformFee',
    'maintenanceMode',
    'maxFileSize',
    'apiRateLimit',
    'enableAI',
];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'platform-settings.json');

let cached: PlatformSettings | null = null;

function load(): PlatformSettings {
    if (cached) return cached;
    try {
        const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
        cached = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<PlatformSettings>) };
    } catch {
        // Missing or unreadable file — fall back to defaults.
        cached = { ...DEFAULT_SETTINGS };
    }
    return cached;
}

export function getSettings(): PlatformSettings {
    return load();
}

export function getSetting<K extends keyof PlatformSettings>(key: K): PlatformSettings[K] {
    return load()[key];
}

export function updateSettings(patch: Partial<PlatformSettings>): PlatformSettings {
    const next: PlatformSettings = { ...load(), ...patch };
    cached = next;
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(SETTINGS_FILE, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    } catch (error) {
        // Persisting is best-effort: the values still apply for this process.
        console.error('Failed to persist platform settings:', error);
    }
    return next;
}
