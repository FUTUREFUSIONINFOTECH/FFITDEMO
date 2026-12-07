import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
dotenv.config();
const PORT = Number(process.env.PORT || 3000);
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_EXPIRY_DAYS = 5;
const DEFAULT_MAX_SEATS = 3;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const OTP_TTL_MS = 30 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'vault.json');
const seatOtps = new Map();
function hashSecret(raw) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(raw, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}
function verifySecret(raw, storedHash) {
    const parts = storedHash.split(':');
    if (parts.length !== 2)
        return false;
    const [salt, originalHex] = parts;
    if (!salt || !originalHex)
        return false;
    const derived = crypto.scryptSync(raw, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length)
        return false;
    return crypto.timingSafeEqual(derived, original);
}
function signToken(payload) {
    const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    return `${body}.${sig}`;
}
function verifyToken(token) {
    const dot = token.indexOf('.');
    if (dot <= 0)
        return null;
    const body = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return null;
    }
    try {
        const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        if ((parsed.role !== 'admin' && parsed.role !== 'client') ||
            typeof parsed.sub !== 'string' ||
            typeof parsed.exp !== 'number') {
            return null;
        }
        if (Date.now() > parsed.exp)
            return null;
        return {
            role: parsed.role,
            sub: parsed.sub,
            seatId: typeof parsed.seatId === 'string' ? parsed.seatId : undefined,
            sid: typeof parsed.sid === 'string' ? parsed.sid : undefined,
            exp: parsed.exp,
        };
    }
    catch {
        return null;
    }
}
function normalizePhone(phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length > 10) {
        return digits.slice(-10);
    }
    return digits;
}
function maskPhone(phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 4)
        return '****';
    return `******${digits.slice(-4)}`;
}
function isSafeExternalUrl(rawUrl) {
    try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
            return false;
        const host = parsed.hostname.toLowerCase();
        if (host === 'localhost' ||
            host === '0.0.0.0' ||
            host === '::1' ||
            host.endsWith('.local') ||
            host.endsWith('.internal')) {
            return false;
        }
        if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) {
            return false;
        }
        if (/^169\.254\./.test(host))
            return false;
        const match172 = /^172\.(\d+)\./.exec(host);
        if (match172) {
            const second = Number(match172[1]);
            if (second >= 16 && second <= 31)
                return false;
        }
        return true;
    }
    catch {
        return false;
    }
}
function createInitialStore() {
    const now = Date.now();
    return {
        adminPasscodeHash: null,
        demos: [
            {
                id: 'demo-builders',
                title: 'Apex Builders & Realty Portal',
                category: 'Builders & Real Estate',
                summary: 'Interactive residential tower showcase with floor plan explorer, live EMI & unit cost estimator, and site-visit booking preview.',
                thumbnailUrl: '/src/assets/images/demo_builders_architecture_1796610153541.jpg',
                techStack: ['React 19', 'TypeScript', 'Interactive Cost Estimator'],
                previewMode: 'builtin',
                builtinTemplateId: 'builders',
                sourceUrl: 'https://github.com/future-fusions-infotech/apex-builders-portal',
                active: true,
                updatedAt: now - 1 * DAY_MS,
                viewCount: 14,
            },
            {
                id: 'demo-healthcare',
                title: 'Aura Medical Clinic Suite',
                category: 'Healthcare & Clinics',
                summary: 'Private multi-specialty clinic portal with specialist directory, department schedules, and slot reservation preview.',
                thumbnailUrl: '/src/assets/images/demo_healthcare_clinic_1796610153434.jpg',
                techStack: ['React 19', 'Appointment Engine', 'Patient Intake'],
                previewMode: 'builtin',
                builtinTemplateId: 'healthcare',
                sourceUrl: 'https://github.com/future-fusions-infotech/aura-clinic-suite',
                active: true,
                updatedAt: now - 2 * DAY_MS,
                viewCount: 9,
            },
            {
                id: 'demo-ecommerce',
                title: 'Aethel Atelier Storefront',
                category: 'E-Commerce & Retail',
                summary: 'Editorial fashion & boutique commerce experience with collection filtering, fabric specification drawer, and cart preview.',
                thumbnailUrl: '/src/assets/images/demo_ecommerce_atelier_1796610154885.jpg',
                techStack: ['React 19', 'Catalog Filter', 'Cart Drawer'],
                previewMode: 'builtin',
                builtinTemplateId: 'ecommerce',
                sourceUrl: 'https://github.com/future-fusions-infotech/aethel-atelier-store',
                active: true,
                updatedAt: now - 3 * DAY_MS,
                viewCount: 11,
            },
            {
                id: 'demo-automotive',
                title: 'Veloce EV Showroom',
                category: 'Automotive & Mobility',
                summary: 'Electric grand tourer configurator with trim comparison, range telemetry, and showroom test-drive request workflow.',
                thumbnailUrl: '/src/assets/images/demo_automotive_showroom_1796610154507.jpg',
                techStack: ['React 19', 'Trim Configurator', 'Spec Matrix'],
                previewMode: 'builtin',
                builtinTemplateId: 'automotive',
                sourceUrl: 'https://github.com/future-fusions-infotech/veloce-ev-showroom',
                active: true,
                updatedAt: now - 4 * DAY_MS,
                viewCount: 6,
            },
        ],
        clients: [
            {
                id: 'cli-1',
                userId: 'BLD-101',
                companyName: 'Sri Murugan Builders',
                contactName: 'Karthik Sundaram',
                phone: '9876543210',
                passwordHash: hashSecret('demo101'),
                assignedDemoIds: ['demo-builders'],
                maxSeats: DEFAULT_MAX_SEATS,
                approvedSeats: [
                    {
                        id: 'seat-cli-1-primary',
                        name: 'Karthik Sundaram (Primary)',
                        phone: '9876543210',
                        role: 'primary',
                        approvedAt: now - 1 * DAY_MS,
                        lastLoginAt: now - 3 * 60 * 60 * 1000,
                        activeSessionId: null,
                    },
                    {
                        id: 'seat-cli-1-rev1',
                        name: 'Suresh Menon (Project Partner)',
                        phone: '9876500002',
                        role: 'reviewer',
                        approvedAt: now - 12 * 60 * 60 * 1000,
                        lastLoginAt: null,
                        activeSessionId: null,
                    },
                ],
                createdAt: now - 1 * DAY_MS,
                expiresAt: now + 4 * DAY_MS,
                expiryDays: DEFAULT_EXPIRY_DAYS,
                active: true,
                lastLoginAt: now - 3 * 60 * 60 * 1000,
                lastViewedAt: now - 2 * 60 * 60 * 1000,
                viewCount: 5,
            },
            {
                id: 'cli-2',
                userId: 'MED-204',
                companyName: 'MedCare Specialty Group',
                contactName: 'Dr. Priya Raman',
                phone: '9123456780',
                passwordHash: hashSecret('demo204'),
                assignedDemoIds: ['demo-healthcare', 'demo-ecommerce'],
                maxSeats: DEFAULT_MAX_SEATS,
                approvedSeats: [
                    {
                        id: 'seat-cli-2-primary',
                        name: 'Dr. Priya Raman (Primary)',
                        phone: '9123456780',
                        role: 'primary',
                        approvedAt: now - 2 * DAY_MS,
                        lastLoginAt: now - 1 * DAY_MS,
                        activeSessionId: null,
                    },
                ],
                createdAt: now - 2 * DAY_MS,
                expiresAt: now + 3 * DAY_MS,
                expiryDays: DEFAULT_EXPIRY_DAYS,
                active: true,
                lastLoginAt: now - 1 * DAY_MS,
                lastViewedAt: now - 1 * DAY_MS,
                viewCount: 3,
            },
            {
                id: 'cli-3',
                userId: 'EXP-099',
                companyName: 'Horizon Motors (5d Expired)',
                contactName: 'Vikram Nair',
                phone: '9000011111',
                passwordHash: hashSecret('demo099'),
                assignedDemoIds: ['demo-automotive'],
                maxSeats: DEFAULT_MAX_SEATS,
                approvedSeats: [
                    {
                        id: 'seat-cli-3-primary',
                        name: 'Vikram Nair (Primary)',
                        phone: '9000011111',
                        role: 'primary',
                        approvedAt: now - 7 * DAY_MS,
                        lastLoginAt: now - 6 * DAY_MS,
                        activeSessionId: null,
                    },
                ],
                createdAt: now - 7 * DAY_MS,
                expiresAt: now - 2 * DAY_MS,
                expiryDays: DEFAULT_EXPIRY_DAYS,
                active: true,
                lastLoginAt: now - 6 * DAY_MS,
                lastViewedAt: now - 6 * DAY_MS,
                viewCount: 2,
            },
        ],
        accessRequests: [
            {
                id: 'req-1',
                clientId: 'cli-1',
                userId: 'BLD-101',
                companyName: 'Sri Murugan Builders',
                requesterName: 'Anitha Krishnan (Architect)',
                phone: '9840098400',
                status: 'pending',
                createdAt: now - 45 * 60 * 1000,
                updatedAt: now - 45 * 60 * 1000,
            },
        ],
        feedback: [
            {
                id: 'fb-1',
                demoId: 'demo-builders',
                demoTitle: 'Apex Builders & Realty Portal',
                clientId: 'cli-1',
                clientName: 'Sri Murugan Builders',
                userId: 'BLD-101',
                type: 'correction',
                section: 'Floor Plans & Cost Estimator',
                priority: 'high',
                message: 'Please show GST and Registration charges separately in the 3 BHK cost breakdown table.',
                status: 'in_progress',
                adminReply: 'Updated the estimator logic in our staging branch—rolling into preview shortly.',
                createdAt: now - 12 * 60 * 60 * 1000,
                updatedAt: now - 6 * 60 * 60 * 1000,
            },
            {
                id: 'fb-2',
                demoId: 'demo-builders',
                demoTitle: 'Apex Builders & Realty Portal',
                clientId: 'cli-1',
                clientName: 'Sri Murugan Builders',
                userId: 'BLD-101',
                type: 'requirement',
                section: 'Site Visit Booking',
                priority: 'normal',
                message: 'Need WhatsApp confirmation trigger after a customer picks a weekend site visit slot.',
                status: 'pending',
                adminReply: '',
                createdAt: now - 3 * 60 * 60 * 1000,
                updatedAt: now - 3 * 60 * 60 * 1000,
            },
        ],
        auditLogs: [
            {
                id: 'aud-1',
                clientId: 'cli-1',
                companyName: 'Sri Murugan Builders',
                userId: 'BLD-101',
                actorLabel: 'Karthik Sundaram (Primary)',
                event: 'Signed in via User ID & Password',
                timestamp: now - 3 * 60 * 60 * 1000,
            },
            {
                id: 'aud-2',
                clientId: 'cli-1',
                companyName: 'Sri Murugan Builders',
                userId: 'BLD-101',
                actorLabel: 'Suresh Menon (Project Partner)',
                event: 'Approved as Seat 2 of 3 by Super Admin',
                timestamp: now - 12 * 60 * 60 * 1000,
            },
        ],
    };
}
function normalizeStore(raw) {
    const fallback = createInitialStore();
    const clients = Array.isArray(raw.clients)
        ? raw.clients.map((c) => {
            const seats = Array.isArray(c.approvedSeats) && c.approvedSeats.length > 0
                ? c.approvedSeats
                : [
                    {
                        id: `seat-${c.id}-primary`,
                        name: `${c.contactName || c.companyName} (Primary)`,
                        phone: c.phone,
                        role: 'primary',
                        approvedAt: c.createdAt || Date.now(),
                        lastLoginAt: c.lastLoginAt ?? null,
                        activeSessionId: null,
                    },
                ];
            // Enforce 5-day migration if seeded earlier with 45 days
            const isSeeded45 = c.expiryDays === 45 && (c.id === 'cli-1' || c.id === 'cli-2');
            const nextExpiryDays = isSeeded45 ? DEFAULT_EXPIRY_DAYS : c.expiryDays || DEFAULT_EXPIRY_DAYS;
            const nextExpiresAt = isSeeded45
                ? (c.createdAt || Date.now()) + DEFAULT_EXPIRY_DAYS * DAY_MS
                : c.expiresAt;
            return {
                ...c,
                maxSeats: c.maxSeats || DEFAULT_MAX_SEATS,
                approvedSeats: seats,
                expiryDays: nextExpiryDays,
                expiresAt: nextExpiresAt,
            };
        })
        : fallback.clients;
    return {
        adminPasscodeHash: raw.adminPasscodeHash ?? null,
        demos: Array.isArray(raw.demos) ? raw.demos : fallback.demos,
        clients,
        accessRequests: Array.isArray(raw.accessRequests) ? raw.accessRequests : fallback.accessRequests,
        feedback: Array.isArray(raw.feedback) ? raw.feedback : fallback.feedback,
        auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : fallback.auditLogs,
    };
}
function loadStore() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
        const initial = createInitialStore();
        fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
        return initial;
    }
    try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const normalized = normalizeStore(JSON.parse(raw));
        return normalized;
    }
    catch {
        const initial = createInitialStore();
        fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
        return initial;
    }
}
let store = loadStore();
function saveStore() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}
function appendAudit(entry) {
    store.auditLogs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: Date.now(),
        ...entry,
    });
    if (store.auditLogs.length > 100) {
        store.auditLogs.length = 100;
    }
}
function toPublicClient(c) {
    const { passwordHash: _omit, ...rest } = c;
    return {
        ...rest,
        approvedSeats: rest.approvedSeats.map((s) => ({
            ...s,
            activeSessionId: s.activeSessionId ? 'active' : null,
        })),
    };
}
function toPublicDemo(d, unlocked) {
    return {
        id: d.id,
        title: d.title,
        category: d.category,
        summary: d.summary,
        thumbnailUrl: d.thumbnailUrl,
        techStack: d.techStack,
        previewMode: d.previewMode,
        builtinTemplateId: d.builtinTemplateId,
        active: d.active,
        updatedAt: d.updatedAt,
        unlocked,
        hasExternalSource: d.previewMode === 'external' && Boolean(d.sourceUrl),
    };
}
function toAdminDemo(d) {
    return {
        ...toPublicDemo(d),
        sourceUrl: d.sourceUrl,
        viewCount: d.viewCount,
    };
}
function extractBearer(req) {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer '))
        return null;
    return auth.slice(7).trim() || null;
}
function requireAdmin(req, res, next) {
    const token = extractBearer(req);
    if (!token) {
        res.status(401).json({ error: 'Super Admin authentication required.' });
        return;
    }
    const verified = verifyToken(token);
    if (!verified || verified.role !== 'admin') {
        res.status(403).json({ error: 'Super Admin privileges required.' });
        return;
    }
    req.auth = { role: verified.role, sub: verified.sub };
    next();
}
function requireActiveClient(req, res, next) {
    const token = extractBearer(req);
    if (!token) {
        res.status(401).json({ error: 'Client sign-in required.' });
        return;
    }
    const verified = verifyToken(token);
    if (!verified || verified.role !== 'client') {
        res.status(403).json({ error: 'Client session invalid.' });
        return;
    }
    const client = store.clients.find((c) => c.id === verified.sub);
    if (!client) {
        res.status(401).json({ error: 'Client account no longer exists.' });
        return;
    }
    if (!client.active) {
        res.status(403).json({
            code: 'ACCESS_REVOKED',
            error: 'Your demo access has been paused by Future Fusions Infotech Admin.',
            companyName: client.companyName,
        });
        return;
    }
    if (Date.now() > client.expiresAt) {
        res.status(403).json({
            code: 'ACCESS_EXPIRED',
            error: `Your ${client.expiryDays}-day demo window has expired. Call Future Fusions Infotech to generate a new User ID and access window.`,
            expiredAt: client.expiresAt,
            companyName: client.companyName,
        });
        return;
    }
    const seat = client.approvedSeats.find((s) => s.id === verified.seatId);
    if (!seat) {
        res.status(403).json({
            code: 'ACCESS_REVOKED',
            error: 'Your seat has been removed by the Super Admin.',
            companyName: client.companyName,
        });
        return;
    }
    // Single-active-session lock per seat (anti-sharing)
    if (seat.activeSessionId && verified.sid && seat.activeSessionId !== verified.sid) {
        res.status(403).json({
            code: 'SESSION_REPLACED',
            error: 'This credential was signed in on another device. Only 1 active session is permitted per seat.',
            companyName: client.companyName,
        });
        return;
    }
    req.auth = { role: 'client', sub: client.id, seatId: seat.id };
    next();
}
function checkClientEligibility(client) {
    if (!client.active) {
        return {
            ok: false,
            status: 403,
            code: 'ACCESS_REVOKED',
            error: 'Access has been paused by Future Fusions Infotech Admin.',
        };
    }
    if (Date.now() > client.expiresAt) {
        return {
            ok: false,
            status: 403,
            code: 'ACCESS_EXPIRED',
            error: `Your ${client.expiryDays}-day demo window expired on ${new Date(client.expiresAt).toLocaleDateString()}. Call Future Fusions Infotech to generate a new User ID.`,
            expiredAt: client.expiresAt,
        };
    }
    return { ok: true };
}
function issueSeatSession(client, seat, loginMethod) {
    const sid = crypto.randomUUID().slice(0, 12);
    const now = Date.now();
    seat.activeSessionId = sid;
    seat.lastLoginAt = now;
    client.lastLoginAt = now;
    appendAudit({
        clientId: client.id,
        companyName: client.companyName,
        userId: client.userId,
        actorLabel: `${seat.name} (${maskPhone(seat.phone)})`,
        event: loginMethod,
    });
    saveStore();
    const token = signToken({
        role: 'client',
        sub: client.id,
        seatId: seat.id,
        sid,
        exp: Math.min(now + SESSION_TTL_MS, client.expiresAt),
    });
    return {
        token,
        client: toPublicClient(client),
        seatLabel: seat.name,
        seatPhone: seat.phone,
        seatRole: seat.role,
    };
}
async function startServer() {
    const app = express();
    app.use(express.json({ limit: '1mb' }));
    // Public demo catalog (never leaks sourceUrl)
    app.get('/api/demos/catalog', (_req, res) => {
        const activeDemos = store.demos.filter((d) => d.active).map((d) => toPublicDemo(d, false));
        res.json({ demos: activeDemos });
    });
    // Super Admin status & authentication
    app.get('/api/admin/status', (_req, res) => {
        const envPasscode = process.env.ADMIN_PASSCODE?.trim();
        const claimed = Boolean(envPasscode || store.adminPasscodeHash);
        res.json({
            claimed,
            usesEnvPasscode: Boolean(envPasscode),
        });
    });
    app.post('/api/admin/claim', (req, res) => {
        const envPasscode = process.env.ADMIN_PASSCODE?.trim();
        if (envPasscode || store.adminPasscodeHash) {
            res.status(409).json({ error: 'Super Admin passcode is already configured.' });
            return;
        }
        const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
        if (passcode.length < 4 || passcode.length > 64) {
            res.status(400).json({ error: 'Passcode must be between 4 and 64 characters.' });
            return;
        }
        store.adminPasscodeHash = hashSecret(passcode);
        saveStore();
        const token = signToken({ role: 'admin', sub: 'super-admin', exp: Date.now() + SESSION_TTL_MS });
        res.json({ token });
    });
    app.post('/api/admin/login', (req, res) => {
        const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
        if (!passcode) {
            res.status(400).json({ error: 'Enter your Super Admin passcode.' });
            return;
        }
        const envPasscode = process.env.ADMIN_PASSCODE?.trim();
        if (envPasscode) {
            const a = Buffer.from(passcode);
            const b = Buffer.from(envPasscode);
            if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
                res.status(401).json({ error: 'Invalid Super Admin passcode.' });
                return;
            }
            const token = signToken({ role: 'admin', sub: 'super-admin', exp: Date.now() + SESSION_TTL_MS });
            res.json({ token });
            return;
        }
        if (!store.adminPasscodeHash) {
            res.status(409).json({ error: 'Super Admin passcode not claimed yet.' });
            return;
        }
        if (!verifySecret(passcode, store.adminPasscodeHash)) {
            res.status(401).json({ error: 'Invalid Super Admin passcode.' });
            return;
        }
        const token = signToken({ role: 'admin', sub: 'super-admin', exp: Date.now() + SESSION_TTL_MS });
        res.json({ token });
    });
    // Client Auth: Option 1 (Primary Client — User ID + Password)
    app.post('/api/client/login', (req, res) => {
        const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim().toUpperCase() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';
        if (!userId || !password) {
            res.status(400).json({ error: 'User ID and password are required.' });
            return;
        }
        const client = store.clients.find((c) => c.userId.toUpperCase() === userId);
        if (!client || !verifySecret(password, client.passwordHash)) {
            res.status(401).json({ error: 'Invalid User ID or password.' });
            return;
        }
        const eligibility = checkClientEligibility(client);
        if (!eligibility.ok) {
            res.status(eligibility.status).json({
                code: eligibility.code,
                error: eligibility.error,
                expiredAt: eligibility.expiredAt,
                companyName: client.companyName,
            });
            return;
        }
        const primarySeat = client.approvedSeats.find((s) => s.role === 'primary') || client.approvedSeats[0];
        if (!primarySeat) {
            res.status(403).json({ error: 'No primary seat assigned to this account.' });
            return;
        }
        const session = issueSeatSession(client, primarySeat, 'Primary client signed in via User ID & Password');
        res.json(session);
    });
    // Client Auth: Additional Team Member Request (Up to 3 total seats per client)
    app.post('/api/client/access-requests', (req, res) => {
        const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim().toUpperCase() : '';
        const requesterName = typeof req.body?.requesterName === 'string' ? req.body.requesterName.trim().slice(0, 80) : '';
        const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 20) : '';
        const normalized = normalizePhone(rawPhone);
        if (!userId) {
            res.status(400).json({ error: 'Enter the Client User ID (e.g. BLD-101) to request reviewer access.' });
            return;
        }
        if (requesterName.length < 2) {
            res.status(400).json({ error: 'Enter your name so Super Admin can identify your request.' });
            return;
        }
        if (normalized.length < 7) {
            res.status(400).json({ error: 'Enter a valid phone number.' });
            return;
        }
        const client = store.clients.find((c) => c.userId.toUpperCase() === userId);
        if (!client) {
            res.status(404).json({ error: `No active demo account found for User ID "${userId}".` });
            return;
        }
        const eligibility = checkClientEligibility(client);
        if (!eligibility.ok) {
            res.status(eligibility.status).json({
                code: eligibility.code,
                error: eligibility.error,
                expiredAt: eligibility.expiredAt,
                companyName: client.companyName,
            });
            return;
        }
        const alreadySeat = client.approvedSeats.find((s) => normalizePhone(s.phone) === normalized);
        if (alreadySeat) {
            res.status(200).json({
                alreadyApproved: true,
                message: 'This phone number is already approved! Use the OTP provided by Super Admin to sign in.',
            });
            return;
        }
        if (client.approvedSeats.length >= client.maxSeats) {
            res.status(403).json({
                code: 'SEAT_LIMIT_REACHED',
                error: `Maximum ${client.maxSeats} users limit reached for ${client.companyName}. Only ${client.maxSeats} people can view this demo.`,
            });
            return;
        }
        const existingPending = store.accessRequests.find((r) => r.clientId === client.id &&
            normalizePhone(r.phone) === normalized &&
            r.status === 'pending');
        if (existingPending) {
            res.json({
                request: existingPending,
                message: 'Your request is already pending Super Admin approval & OTP generation.',
            });
            return;
        }
        const now = Date.now();
        const requestItem = {
            id: `req-${crypto.randomUUID().slice(0, 8)}`,
            clientId: client.id,
            userId: client.userId,
            companyName: client.companyName,
            requesterName,
            phone: rawPhone,
            status: 'pending',
            createdAt: now,
            updatedAt: now,
        };
        store.accessRequests.unshift(requestItem);
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: `${requesterName} (${maskPhone(rawPhone)})`,
            event: 'Submitted reviewer phone access request',
        });
        saveStore();
        res.status(201).json({
            request: requestItem,
            message: 'Access request sent to Future Fusions Infotech Super Admin. Once approved, Admin will share your OTP to sign in.',
        });
    });
    // Client Auth: Request OTP (only for already-approved phone seats)
    app.post('/api/client/otp/request', (req, res) => {
        const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
        const normalized = normalizePhone(rawPhone);
        if (normalized.length < 7) {
            res.status(400).json({ error: 'Enter a valid phone number.' });
            return;
        }
        let matchedClient;
        let matchedSeat;
        for (const c of store.clients) {
            const seat = c.approvedSeats.find((s) => normalizePhone(s.phone) === normalized);
            if (seat) {
                matchedClient = c;
                matchedSeat = seat;
                break;
            }
        }
        if (!matchedClient || !matchedSeat) {
            const pending = store.accessRequests.find((r) => normalizePhone(r.phone) === normalized && r.status === 'pending');
            if (pending) {
                res.status(403).json({
                    code: 'PENDING_ADMIN_OTP',
                    error: 'Your request is waiting for Super Admin approval. Once Admin approves, enter the OTP provided by Future Fusions Infotech.',
                });
                return;
            }
            res.status(403).json({
                code: 'APPROVAL_REQUIRED',
                error: 'Phone number not yet approved. Submit a "Request Reviewer Access" first so Super Admin can issue your OTP (max 3 users per demo).',
            });
            return;
        }
        const eligibility = checkClientEligibility(matchedClient);
        if (!eligibility.ok) {
            res.status(eligibility.status).json({
                code: eligibility.code,
                error: eligibility.error,
                expiredAt: eligibility.expiredAt,
                companyName: matchedClient.companyName,
            });
            return;
        }
        // Check if Admin already issued an active OTP for this phone, or generate a new one
        const existingOtp = seatOtps.get(normalized);
        if (existingOtp && Date.now() < existingOtp.expiresAt) {
            res.json({
                sent: true,
                maskedPhone: maskPhone(matchedSeat.phone),
                seatName: matchedSeat.name,
                demoOtpPreview: existingOtp.code,
                expiresInSeconds: Math.floor((existingOtp.expiresAt - Date.now()) / 1000),
            });
            return;
        }
        const code = String(crypto.randomInt(100000, 999999));
        seatOtps.set(normalized, {
            code,
            clientId: matchedClient.id,
            seatId: matchedSeat.id,
            expiresAt: Date.now() + OTP_TTL_MS,
            attempts: 0,
        });
        res.json({
            sent: true,
            maskedPhone: maskPhone(matchedSeat.phone),
            seatName: matchedSeat.name,
            demoOtpPreview: code,
            expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        });
    });
    // Client Auth: Verify Phone + OTP (works with Admin-issued OTP or requested OTP for approved seats)
    app.post('/api/client/otp/verify', (req, res) => {
        const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
        const code = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
        const normalized = normalizePhone(rawPhone);
        const challenge = seatOtps.get(normalized);
        if (!challenge) {
            res.status(400).json({
                error: 'No active OTP for this phone number. Request an OTP or ask Super Admin to approve & issue an OTP.',
            });
            return;
        }
        if (Date.now() > challenge.expiresAt) {
            seatOtps.delete(normalized);
            res.status(400).json({ error: 'OTP has expired. Ask Super Admin to re-issue or request a new OTP.' });
            return;
        }
        challenge.attempts += 1;
        if (challenge.attempts > 5) {
            seatOtps.delete(normalized);
            res.status(429).json({ error: 'Too many invalid OTP attempts.' });
            return;
        }
        if (challenge.code !== code) {
            res.status(401).json({ error: 'Incorrect OTP code.' });
            return;
        }
        const client = store.clients.find((c) => c.id === challenge.clientId);
        if (!client) {
            res.status(404).json({ error: 'Client account not found.' });
            return;
        }
        const eligibility = checkClientEligibility(client);
        if (!eligibility.ok) {
            res.status(eligibility.status).json({
                code: eligibility.code,
                error: eligibility.error,
                expiredAt: eligibility.expiredAt,
                companyName: client.companyName,
            });
            return;
        }
        const seat = client.approvedSeats.find((s) => s.id === challenge.seatId);
        if (!seat) {
            res.status(403).json({ error: 'Seat approval was revoked by Super Admin.' });
            return;
        }
        seatOtps.delete(normalized);
        const session = issueSeatSession(client, seat, `Approved ${seat.role} signed in via Phone & OTP`);
        res.json(session);
    });
    // Authenticated Client Workspace Routes
    app.get('/api/client/demos', requireActiveClient, (req, res) => {
        const client = store.clients.find((c) => c.id === req.auth?.sub);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const demos = store.demos
            .filter((d) => d.active)
            .map((d) => toPublicDemo(d, client.assignedDemoIds.includes(d.id)));
        res.json({ demos, client: toPublicClient(client) });
    });
    app.get('/api/client/demos/:demoId/launch', requireActiveClient, (req, res) => {
        const client = store.clients.find((c) => c.id === req.auth?.sub);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const seat = client.approvedSeats.find((s) => s.id === req.auth?.seatId);
        const demoId = req.params.demoId;
        if (!client.assignedDemoIds.includes(demoId)) {
            res.status(403).json({
                code: 'DEMO_LOCKED',
                error: 'This project demo is locked for your account. Only demos assigned by Super Admin can be opened.',
            });
            return;
        }
        const demo = store.demos.find((d) => d.id === demoId && d.active);
        if (!demo) {
            res.status(404).json({ error: 'Demo project is currently unavailable.' });
            return;
        }
        const now = Date.now();
        client.lastViewedAt = now;
        client.viewCount += 1;
        demo.viewCount += 1;
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: seat ? `${seat.name} (${maskPhone(seat.phone)})` : client.contactName,
            event: `Opened protected demo: ${demo.title}`,
        });
        saveStore();
        res.json({
            demo: toPublicDemo(demo, true),
            externalUrl: demo.previewMode === 'external' && isSafeExternalUrl(demo.sourceUrl) ? demo.sourceUrl : undefined,
            watermarkText: `Future Fusions Infotech · ${client.companyName} · ${seat ? seat.name : client.userId} · ${maskPhone(seat?.phone || client.phone)}`,
            viewedAt: now,
        });
    });
    app.get('/api/client/feedback', requireActiveClient, (req, res) => {
        const client = store.clients.find((c) => c.id === req.auth?.sub);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const demoId = typeof req.query.demoId === 'string' ? req.query.demoId : '';
        const items = store.feedback
            .filter((f) => f.clientId === client.id && (!demoId || f.demoId === demoId))
            .sort((a, b) => b.createdAt - a.createdAt);
        res.json({ feedback: items });
    });
    app.post('/api/client/feedback', requireActiveClient, (req, res) => {
        const client = store.clients.find((c) => c.id === req.auth?.sub);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const demoId = typeof req.body?.demoId === 'string' ? req.body.demoId.trim() : '';
        const type = req.body?.type === 'requirement' ? 'requirement' : 'correction';
        const priority = req.body?.priority === 'high' || req.body?.priority === 'urgent' ? req.body.priority : 'normal';
        const section = typeof req.body?.section === 'string' ? req.body.section.trim().slice(0, 80) : 'General';
        const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';
        if (!client.assignedDemoIds.includes(demoId)) {
            res.status(403).json({ error: 'You can only submit feedback for demos unlocked for your account.' });
            return;
        }
        const demo = store.demos.find((d) => d.id === demoId);
        if (!demo) {
            res.status(404).json({ error: 'Demo not found.' });
            return;
        }
        if (message.length < 4) {
            res.status(400).json({ error: 'Please enter feedback or requirement details (at least 4 characters).' });
            return;
        }
        const now = Date.now();
        const item = {
            id: `fb-${crypto.randomUUID().slice(0, 8)}`,
            demoId: demo.id,
            demoTitle: demo.title,
            clientId: client.id,
            clientName: client.companyName,
            userId: client.userId,
            type,
            section: section || 'General',
            priority,
            message,
            status: 'pending',
            adminReply: '',
            createdAt: now,
            updatedAt: now,
        };
        store.feedback.unshift(item);
        saveStore();
        res.status(201).json({ item });
    });
    // Super Admin Protected Routes
    app.get('/api/admin/overview', requireAdmin, (_req, res) => {
        res.json({
            demos: store.demos.map(toAdminDemo),
            clients: store.clients.map(toPublicClient),
            accessRequests: [...store.accessRequests].sort((a, b) => b.createdAt - a.createdAt),
            feedback: [...store.feedback].sort((a, b) => b.createdAt - a.createdAt),
            auditLogs: store.auditLogs.slice(0, 40),
        });
    });
    // Admin approves a reviewer phone request & generates OTP (enforcing max 3 seats)
    app.post('/api/admin/access-requests/:id/approve', requireAdmin, (req, res) => {
        const requestItem = store.accessRequests.find((r) => r.id === req.params.id);
        if (!requestItem) {
            res.status(404).json({ error: 'Access request not found.' });
            return;
        }
        const client = store.clients.find((c) => c.id === requestItem.clientId);
        if (!client) {
            res.status(404).json({ error: 'Client account no longer exists.' });
            return;
        }
        const normalized = normalizePhone(requestItem.phone);
        let seat = client.approvedSeats.find((s) => normalizePhone(s.phone) === normalized);
        if (!seat) {
            if (client.approvedSeats.length >= client.maxSeats) {
                res.status(403).json({
                    error: `Seat limit reached (${client.approvedSeats.length}/${client.maxSeats}). Remove an existing seat before approving a new viewer.`,
                });
                return;
            }
            seat = {
                id: `seat-${crypto.randomUUID().slice(0, 8)}`,
                name: requestItem.requesterName,
                phone: requestItem.phone,
                role: 'reviewer',
                approvedAt: Date.now(),
                lastLoginAt: null,
                activeSessionId: null,
            };
            client.approvedSeats.push(seat);
        }
        const otpCode = String(crypto.randomInt(100000, 999999));
        const otpExpiresAt = Date.now() + OTP_TTL_MS;
        seatOtps.set(normalized, {
            code: otpCode,
            clientId: client.id,
            seatId: seat.id,
            expiresAt: otpExpiresAt,
            attempts: 0,
        });
        requestItem.status = 'approved';
        requestItem.issuedOtp = otpCode;
        requestItem.otpExpiresAt = otpExpiresAt;
        requestItem.updatedAt = Date.now();
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: `${seat.name} (${maskPhone(seat.phone)})`,
            event: `Approved as Seat ${client.approvedSeats.length} of ${client.maxSeats} & issued OTP`,
        });
        saveStore();
        res.json({
            request: requestItem,
            client: toPublicClient(client),
            issuedOtp: otpCode,
        });
    });
    app.post('/api/admin/access-requests/:id/reject', requireAdmin, (req, res) => {
        const requestItem = store.accessRequests.find((r) => r.id === req.params.id);
        if (!requestItem) {
            res.status(404).json({ error: 'Access request not found.' });
            return;
        }
        requestItem.status = 'rejected';
        requestItem.updatedAt = Date.now();
        saveStore();
        res.json({ request: requestItem });
    });
    // Admin issues a fresh OTP for any approved seat
    app.post('/api/admin/clients/:clientId/seats/:seatId/issue-otp', requireAdmin, (req, res) => {
        const client = store.clients.find((c) => c.id === req.params.clientId);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const seat = client.approvedSeats.find((s) => s.id === req.params.seatId);
        if (!seat) {
            res.status(404).json({ error: 'Seat not found.' });
            return;
        }
        const normalized = normalizePhone(seat.phone);
        const otpCode = String(crypto.randomInt(100000, 999999));
        const otpExpiresAt = Date.now() + OTP_TTL_MS;
        seatOtps.set(normalized, {
            code: otpCode,
            clientId: client.id,
            seatId: seat.id,
            expiresAt: otpExpiresAt,
            attempts: 0,
        });
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: `${seat.name} (${maskPhone(seat.phone)})`,
            event: 'Super Admin generated new Phone OTP',
        });
        saveStore();
        res.json({ issuedOtp: otpCode, phone: seat.phone, expiresAt: otpExpiresAt });
    });
    // Admin removes a reviewer seat (cannot remove primary seat)
    app.delete('/api/admin/clients/:clientId/seats/:seatId', requireAdmin, (req, res) => {
        const client = store.clients.find((c) => c.id === req.params.clientId);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const seat = client.approvedSeats.find((s) => s.id === req.params.seatId);
        if (!seat) {
            res.status(404).json({ error: 'Seat not found.' });
            return;
        }
        if (seat.role === 'primary') {
            res.status(400).json({ error: 'Primary client seat cannot be removed.' });
            return;
        }
        client.approvedSeats = client.approvedSeats.filter((s) => s.id !== seat.id);
        seatOtps.delete(normalizePhone(seat.phone));
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: `${seat.name} (${maskPhone(seat.phone)})`,
            event: 'Reviewer seat removed by Super Admin',
        });
        saveStore();
        res.json({ client: toPublicClient(client) });
    });
    // Admin kills all active sessions for a client
    app.post('/api/admin/clients/:id/kill-sessions', requireAdmin, (req, res) => {
        const client = store.clients.find((c) => c.id === req.params.id);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        for (const s of client.approvedSeats) {
            s.activeSessionId = null;
        }
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: 'Super Admin',
            event: 'Terminated all active viewer sessions',
        });
        saveStore();
        res.json({ client: toPublicClient(client) });
    });
    // Admin regenerates brand new User ID + Password + fresh 5-day window (when expired client calls)
    app.post('/api/admin/clients/:id/regenerate', requireAdmin, (req, res) => {
        const client = store.clients.find((c) => c.id === req.params.id);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        const newUserId = `FFI-${crypto.randomInt(1000, 9999)}`;
        const newPassword = `VG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const now = Date.now();
        client.userId = newUserId;
        client.passwordHash = hashSecret(newPassword);
        client.createdAt = now;
        client.expiryDays = DEFAULT_EXPIRY_DAYS;
        client.expiresAt = now + DEFAULT_EXPIRY_DAYS * DAY_MS;
        client.active = true;
        for (const s of client.approvedSeats) {
            s.activeSessionId = null;
        }
        appendAudit({
            clientId: client.id,
            companyName: client.companyName,
            userId: client.userId,
            actorLabel: 'Super Admin',
            event: `Generated fresh User ID (${newUserId}) & 5-day access window`,
        });
        saveStore();
        res.json({
            client: toPublicClient(client),
            issuedCredentials: {
                userId: newUserId,
                password: newPassword,
                phone: client.phone,
                expiresAt: client.expiresAt,
            },
        });
    });
    app.post('/api/admin/demos', requireAdmin, (req, res) => {
        const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 100) : '';
        const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Custom Web App';
        const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 320) : '';
        const sourceUrl = typeof req.body?.sourceUrl === 'string' ? req.body.sourceUrl.trim() : '';
        const previewMode = req.body?.previewMode === 'external' ? 'external' : 'builtin';
        const builtinTemplateId = req.body?.builtinTemplateId === 'builders' ||
            req.body?.builtinTemplateId === 'healthcare' ||
            req.body?.builtinTemplateId === 'ecommerce' ||
            req.body?.builtinTemplateId === 'automotive'
            ? req.body.builtinTemplateId
            : 'builders';
        const techRaw = Array.isArray(req.body?.techStack) ? req.body.techStack : [];
        const techStack = techRaw
            .filter((t) => typeof t === 'string' && t.trim().length > 0)
            .slice(0, 6)
            .map((t) => t.trim());
        if (title.length < 3) {
            res.status(400).json({ error: 'Project title must be at least 3 characters.' });
            return;
        }
        if (previewMode === 'external' && (!sourceUrl || !isSafeExternalUrl(sourceUrl))) {
            res.status(400).json({ error: 'Provide a valid public http(s) URL for external preview.' });
            return;
        }
        const fallbackThumbByTemplate = {
            builders: '/src/assets/images/demo_builders_architecture_1796610153541.jpg',
            healthcare: '/src/assets/images/demo_healthcare_clinic_1796610153434.jpg',
            ecommerce: '/src/assets/images/demo_ecommerce_atelier_1796610154885.jpg',
            automotive: '/src/assets/images/demo_automotive_showroom_1796610154507.jpg',
        };
        const newDemo = {
            id: `demo-${crypto.randomUUID().slice(0, 8)}`,
            title,
            category,
            summary: summary || 'Protected client demonstration build hosted by Future Fusions Infotech.',
            thumbnailUrl: fallbackThumbByTemplate[builtinTemplateId],
            techStack: techStack.length > 0 ? techStack : ['React', 'Protected Preview'],
            previewMode,
            builtinTemplateId: previewMode === 'builtin' ? builtinTemplateId : undefined,
            sourceUrl: sourceUrl || 'https://github.com/future-fusions-infotech/custom-build',
            active: true,
            updatedAt: Date.now(),
            viewCount: 0,
        };
        store.demos.unshift(newDemo);
        saveStore();
        res.status(201).json({ demo: toAdminDemo(newDemo) });
    });
    app.patch('/api/admin/demos/:id', requireAdmin, (req, res) => {
        const demo = store.demos.find((d) => d.id === req.params.id);
        if (!demo) {
            res.status(404).json({ error: 'Demo not found.' });
            return;
        }
        if (typeof req.body?.active === 'boolean') {
            demo.active = req.body.active;
        }
        if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 3) {
            demo.title = req.body.title.trim().slice(0, 100);
        }
        if (typeof req.body?.summary === 'string') {
            demo.summary = req.body.summary.trim().slice(0, 320);
        }
        if (typeof req.body?.sourceUrl === 'string' && req.body.sourceUrl.trim()) {
            const nextUrl = req.body.sourceUrl.trim();
            if (!isSafeExternalUrl(nextUrl)) {
                res.status(400).json({ error: 'Source URL must be a valid public http(s) URL.' });
                return;
            }
            demo.sourceUrl = nextUrl;
        }
        demo.updatedAt = Date.now();
        saveStore();
        res.json({ demo: toAdminDemo(demo) });
    });
    app.delete('/api/admin/demos/:id', requireAdmin, (req, res) => {
        const idx = store.demos.findIndex((d) => d.id === req.params.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Demo not found.' });
            return;
        }
        const [removed] = store.demos.splice(idx, 1);
        for (const c of store.clients) {
            c.assignedDemoIds = c.assignedDemoIds.filter((id) => id !== removed.id);
        }
        saveStore();
        res.json({ deletedId: removed.id });
    });
    app.post('/api/admin/clients', requireAdmin, (req, res) => {
        const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim().slice(0, 100) : '';
        const contactName = typeof req.body?.contactName === 'string' ? req.body.contactName.trim().slice(0, 80) : '';
        const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 20) : '';
        const customUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim().toUpperCase().slice(0, 24) : '';
        const customPassword = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
        const assignedDemoIds = Array.isArray(req.body?.assignedDemoIds)
            ? req.body.assignedDemoIds.filter((id) => typeof id === 'string')
            : [];
        const expiryDaysRaw = Number(req.body?.expiryDays ?? DEFAULT_EXPIRY_DAYS);
        const expiryDays = Number.isFinite(expiryDaysRaw)
            ? Math.max(1, Math.min(365, Math.round(expiryDaysRaw)))
            : DEFAULT_EXPIRY_DAYS;
        if (companyName.length < 2) {
            res.status(400).json({ error: 'Client / company name is required.' });
            return;
        }
        if (normalizePhone(phone).length < 7) {
            res.status(400).json({ error: 'Valid primary phone number is required.' });
            return;
        }
        if (assignedDemoIds.length === 0) {
            res.status(400).json({ error: 'Assign at least one demo project to this client.' });
            return;
        }
        const generatedUserId = customUserId || `FFI-${crypto.randomInt(1000, 9999)}`;
        if (store.clients.some((c) => c.userId.toUpperCase() === generatedUserId)) {
            res.status(409).json({ error: `User ID ${generatedUserId} already exists.` });
            return;
        }
        const plainPassword = customPassword || `VG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const now = Date.now();
        const primaryLabel = `${contactName || companyName} (Primary)`;
        const newClient = {
            id: `cli-${crypto.randomUUID().slice(0, 8)}`,
            userId: generatedUserId,
            companyName,
            contactName: contactName || companyName,
            phone,
            passwordHash: hashSecret(plainPassword),
            assignedDemoIds: assignedDemoIds.filter((id) => store.demos.some((d) => d.id === id)),
            maxSeats: DEFAULT_MAX_SEATS,
            approvedSeats: [
                {
                    id: `seat-${crypto.randomUUID().slice(0, 8)}`,
                    name: primaryLabel,
                    phone,
                    role: 'primary',
                    approvedAt: now,
                    lastLoginAt: null,
                    activeSessionId: null,
                },
            ],
            createdAt: now,
            expiresAt: now + expiryDays * DAY_MS,
            expiryDays,
            active: true,
            lastLoginAt: null,
            lastViewedAt: null,
            viewCount: 0,
        };
        store.clients.unshift(newClient);
        appendAudit({
            clientId: newClient.id,
            companyName: newClient.companyName,
            userId: newClient.userId,
            actorLabel: 'Super Admin',
            event: `Issued ${expiryDays}-day credentials (max ${DEFAULT_MAX_SEATS} seats)`,
        });
        saveStore();
        res.status(201).json({
            client: toPublicClient(newClient),
            issuedCredentials: {
                userId: generatedUserId,
                password: plainPassword,
                phone,
                expiresAt: newClient.expiresAt,
            },
        });
    });
    app.patch('/api/admin/clients/:id', requireAdmin, (req, res) => {
        const client = store.clients.find((c) => c.id === req.params.id);
        if (!client) {
            res.status(404).json({ error: 'Client not found.' });
            return;
        }
        if (typeof req.body?.active === 'boolean') {
            client.active = req.body.active;
        }
        if (Array.isArray(req.body?.assignedDemoIds)) {
            client.assignedDemoIds = req.body.assignedDemoIds.filter((id) => typeof id === 'string' && store.demos.some((d) => d.id === id));
        }
        if (typeof req.body?.extendDays === 'number' && req.body.extendDays > 0) {
            const base = Math.max(Date.now(), client.expiresAt);
            client.expiresAt = base + req.body.extendDays * DAY_MS;
            client.expiryDays = Math.ceil((client.expiresAt - client.createdAt) / DAY_MS);
        }
        if (req.body?.expireNow === true) {
            client.expiresAt = Date.now() - 60 * 1000;
        }
        let resetPassword;
        if (req.body?.resetPassword === true) {
            resetPassword = `VG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
            client.passwordHash = hashSecret(resetPassword);
            for (const s of client.approvedSeats) {
                s.activeSessionId = null;
            }
        }
        saveStore();
        res.json({ client: toPublicClient(client), resetPassword });
    });
    app.patch('/api/admin/feedback/:id', requireAdmin, (req, res) => {
        const item = store.feedback.find((f) => f.id === req.params.id);
        if (!item) {
            res.status(404).json({ error: 'Feedback item not found.' });
            return;
        }
        const status = req.body?.status === 'pending' || req.body?.status === 'in_progress' || req.body?.status === 'completed'
            ? req.body.status
            : undefined;
        if (status)
            item.status = status;
        if (typeof req.body?.adminReply === 'string') {
            item.adminReply = req.body.adminReply.trim().slice(0, 600);
        }
        item.updatedAt = Date.now();
        saveStore();
        res.json({ item });
    });
    const isProd = process.env.NODE_ENV === 'production';
    if (isProd) {
        const distDir = path.resolve(process.cwd(), 'dist');
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
            res.sendFile(path.join(distDir, 'index.html'));
        });
    }
    else {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    }
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`VaultGate server listening on http://localhost:${PORT}`);
    });
}
startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
