import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { buildAdminCustomClaims } from '../src/utils/adminAuth.ts';

export interface AdminAuthUserRecord {
  uid: string;
  email?: string;
  emailVerified: boolean;
  customClaims?: Record<string, unknown>;
}

export interface AdminAuthClient {
  getUser(uid: string): Promise<AdminAuthUserRecord>;
  setCustomUserClaims(uid: string, customUserClaims: Record<string, unknown> | null): Promise<void>;
  revokeRefreshTokens(uid: string): Promise<void>;
}

export interface ClaimOperationOptions {
  uid: string;
  adminEmail: string;
  action: 'grant' | 'revoke';
  dryRun?: boolean;
}

export interface ClaimOperationResult {
  uid: string;
  email: string;
  action: 'grant' | 'revoke';
  previousClaims: Record<string, unknown>;
  nextClaims: Record<string, unknown>;
  applied: boolean;
}

export async function executeAdminClaimOperation(
  client: AdminAuthClient,
  options: ClaimOperationOptions,
): Promise<ClaimOperationResult> {
  const uid = options.uid.trim();
  const configuredAdminEmail = options.adminEmail.trim().toLowerCase();

  if (!uid) {
    throw new Error('UID explícito obrigatório (--uid <UID>).');
  }
  if (!configuredAdminEmail) {
    throw new Error('ADMIN_EMAIL não configurado no ambiente do servidor.');
  }

  const user = await client.getUser(uid);
  const userEmail = (user.email || '').trim().toLowerCase();

  if (options.action === 'grant') {
    if (!user.emailVerified) {
      throw new Error(
        `Recusado: a conta ${uid} (${user.email || 'sem e-mail'}) não possui e-mail verificado.`,
      );
    }
    if (!userEmail || userEmail !== configuredAdminEmail) {
      throw new Error(
        `Recusado: o e-mail da conta (${user.email || 'vazio'}) não corresponde ao ADMIN_EMAIL configurado (${configuredAdminEmail}).`,
      );
    }
  }

  const previousClaims = { ...(user.customClaims || {}) };
  const nextClaims = buildAdminCustomClaims(previousClaims, options.action === 'grant');

  if (!options.dryRun) {
    await client.setCustomUserClaims(uid, nextClaims);
    if (options.action === 'revoke') {
      await client.revokeRefreshTokens(uid);
    }
  }

  return {
    uid: user.uid,
    email: user.email || '',
    action: options.action,
    previousClaims,
    nextClaims,
    applied: !options.dryRun,
  };
}

function parseCliArgs(argv: string[]): { uid: string; revoke: boolean; dryRun: boolean } {
  let uid = '';
  let revoke = false;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--uid' && argv[i + 1]) {
      uid = argv[++i];
    } else if (arg.startsWith('--uid=')) {
      uid = arg.slice(6);
    } else if (arg === '--revoke') {
      revoke = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    }
  }
  return { uid, revoke, dryRun };
}

function loadProjectId(): string | undefined {
  if (process.env.GOOGLE_CLOUD_PROJECT) return process.env.GOOGLE_CLOUD_PROJECT;
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) return undefined;
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
  return parsed.projectId;
}

async function main() {
  const { uid, revoke, dryRun } = parseCliArgs(process.argv.slice(2));
  const adminEmail = process.env.ADMIN_EMAIL || '';

  if (!uid) {
    console.error('Uso: ADMIN_EMAIL=admin@dominio.eu npx tsx scripts/grant-admin-claim.ts --uid <FIREBASE_UID> [--revoke] [--dry-run]');
    process.exit(1);
  }
  if (!adminEmail) {
    console.error('Erro: defina a variável de ambiente ADMIN_EMAIL antes de executar este script.');
    process.exit(1);
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: applicationDefault(),
      projectId: loadProjectId(),
    });
  }

  const authAdmin = getAdminAuth();
  const result = await executeAdminClaimOperation(
    {
      getUser: async (targetUid) => {
        const record = await authAdmin.getUser(targetUid);
        return {
          uid: record.uid,
          email: record.email,
          emailVerified: record.emailVerified,
          customClaims: record.customClaims as Record<string, unknown> | undefined,
        };
      },
      setCustomUserClaims: (targetUid, claims) => authAdmin.setCustomUserClaims(targetUid, claims),
      revokeRefreshTokens: (targetUid) => authAdmin.revokeRefreshTokens(targetUid),
    },
    {
      uid,
      adminEmail,
      action: revoke ? 'revoke' : 'grant',
      dryRun,
    },
  );

  console.log(JSON.stringify(result, null, 2));
  if (result.applied) {
    console.log(
      result.action === 'grant'
        ? 'Claim admin: true aplicada preservando claims existentes. Peça ao utilizador para renovar o ID token (getIdToken(true) ou novo login).'
        : 'Claim admin removida e refresh tokens revogados com sucesso.',
    );
  }
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  main().catch((err) => {
    console.error('Falha ao atualizar custom claim:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
