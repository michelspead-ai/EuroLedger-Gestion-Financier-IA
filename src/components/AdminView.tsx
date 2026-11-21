import React, { useState, useEffect } from 'react';
import {
  Key,
  ShieldCheck,
  Users,
  Cpu,
  ShieldAlert,
  Sparkles,
  MessageSquare,
  Wrench,
  Copy,
  Check,
  Plus,
  RefreshCw,
  Send,
  Lock,
} from 'lucide-react';
import type { AuditLog, LanguageCode, PlanId, SupportTicket, UserProfile, VipKey } from '../types';
import { getTranslations } from '../lib/i18n';
import type { DeveloperCredential, DeveloperPermissions } from '../utils/adminAuth';

const ADMIN_LABELS: Record<string, Record<LanguageCode, string>> = {
  "Prefixo": {
    "pt": "Prefixo",
    "fr": "Préfixe",
    "en": "Prefix",
    "es": "Prefijo"
  },
  "Desenvolvedor": {
    "pt": "Desenvolvedor",
    "fr": "Développeur",
    "en": "Developer",
    "es": "Desarrollador"
  },
  "Uso / Cota": {
    "pt": "Uso / Cota",
    "fr": "Utilisation / quota",
    "en": "Usage / quota",
    "es": "Uso / cuota"
  },
  "Status": {
    "pt": "Status",
    "fr": "État",
    "en": "Status",
    "es": "Estado"
  },
  "Credenciais secundárias opacas com hash SHA-256 no backend. A chave Gemini jamais é exposta.": {
    "pt": "Credenciais secundárias opacas com hash SHA-256 no backend. A chave Gemini jamais é exposta.",
    "fr": "Chaque clé d’accès autorise uniquement les fonctions attribuées au développeur. Elle a son propre quota et peut être révoquée. La clé Gemini reste sur le serveur.",
    "en": "Each access key grants only the developer’s assigned permissions. It has its own quota and can be revoked. The Gemini key stays on the server.",
    "es": "Cada clave de acceso concede solo los permisos asignados al desarrollador. Tiene su propia cuota y se puede revocar. La clave de Gemini permanece en el servidor."
  },
  "ai_invoice_extracted": {
    "pt": "ai_invoice_extracted",
    "fr": "Facture extraite par OCR",
    "en": "Invoice extracted by OCR",
    "es": "Factura extraída por OCR"
  },
  "vip_key_redeemed": {
    "pt": "vip_key_redeemed",
    "fr": "Code VIP activé",
    "en": "VIP code redeemed",
    "es": "Código VIP canjeado"
  },
  "(sem PII)": {
    "pt": "(sem PII)",
    "fr": "(sans données personnelles)",
    "en": "(no personal data)",
    "es": "(sin datos personales)"
  },
  "ativado · cota": {
    "pt": "ativado · cota",
    "fr": "activé · quota",
    "en": "redeemed · quota",
    "es": "canjeado · cuota"
  },
  " faturas": {
    "pt": " faturas",
    "fr": " factures",
    "en": " invoices",
    "es": " facturas"
  },
  "O prazo indica por quantos dias o acesso VIP vale. A cota IA limita as extrações; usos indica quantos resgates foram feitos em relação ao limite.": {
    "pt": "O prazo indica por quantos dias o acesso VIP vale. A cota IA limita as extrações; usos indica quantos resgates foram feitos em relação ao limite.",
    "fr": "La durée indique la validité de l’accès VIP. Le quota IA limite les extractions. Le compteur d’utilisations indique combien de fois le code a été activé sur le maximum autorisé.",
    "en": "Duration indicates how long VIP access lasts. The AI quota limits extractions. Usage shows how many times the code was redeemed out of the maximum allowed.",
    "es": "La duración indica la vigencia del acceso VIP. La cuota de IA limita las extracciones. Usos indica cuántas veces se ha canjeado el código respecto al máximo permitido."
  },
  "Conceda apenas as funções necessárias. As permissões administrativas e o uso de IA são independentes.": {
    "pt": "Conceda apenas as funções necessárias. As permissões administrativas e o uso de IA são independentes.",
    "fr": "Accordez uniquement les droits nécessaires. Les autorisations administratives et l’accès à l’IA sont indépendants.",
    "en": "Grant only the required permissions. Administrative permissions and AI access are independent.",
    "es": "Conceda solo los permisos necesarios. Los permisos administrativos y el acceso a IA son independientes."
  },
  "Geral & Chaves VIP": {
    "pt": "Geral & Chaves VIP",
    "fr": "Général et codes VIP",
    "en": "General and VIP codes",
    "es": "General y códigos VIP"
  },
  "IA e Acesso (Proprietário)": {
    "pt": "IA e Acesso (Proprietário)",
    "fr": "IA et accès (propriétaire)",
    "en": "AI and access (owner)",
    "es": "IA y acceso (propietario)"
  },
  "Suporte & Chamados": {
    "pt": "Suporte & Chamados",
    "fr": "Assistance et demandes",
    "en": "Support and tickets",
    "es": "Soporte y solicitudes"
  },
  "Extrações OCR Realizadas": {
    "pt": "Extrações OCR Realizadas",
    "fr": "Extractions OCR effectuées",
    "en": "OCR extractions completed",
    "es": "Extracciones OCR realizadas"
  },
  "Medição atômica no servidor": {
    "pt": "Medição atômica no servidor",
    "fr": "Comptage transactionnel côté serveur",
    "en": "Transactional server-side counting",
    "es": "Recuento transaccional en el servidor"
  },
  "Tokens Medidos & Custo": {
    "pt": "Tokens Medidos & Custo",
    "fr": "Jetons mesurés et coût",
    "en": "Measured tokens and cost",
    "es": "Tokens medidos y coste"
  },
  "Estimado Google GenAI": {
    "pt": "Estimado Google GenAI",
    "fr": "Estimation Google GenAI",
    "en": "Google GenAI estimate",
    "es": "Estimación de Google GenAI"
  },
  "Trava Global de IA (Kill-Switch)": {
    "pt": "Trava Global de IA (Kill-Switch)",
    "fr": "Commande globale de l’IA",
    "en": "Global AI switch",
    "es": "Control global de IA"
  },
  "Pausado (Bloqueio Ativo)": {
    "pt": "Pausado (Bloqueio Ativo)",
    "fr": "En pause",
    "en": "Paused",
    "es": "En pausa"
  },
  "Ativo e Operacional": {
    "pt": "Ativo e Operacional",
    "fr": "En service",
    "en": "Operational",
    "es": "En funcionamiento"
  },
  "Reativar IA": {
    "pt": "Reativar IA",
    "fr": "Réactiver l’IA",
    "en": "Resume AI",
    "es": "Reactivar IA"
  },
  "Pausar IA": {
    "pt": "Pausar IA",
    "fr": "Suspendre l’IA",
    "en": "Pause AI",
    "es": "Pausar IA"
  },
  "Testar Conexão com Gemini API": {
    "pt": "Testar Conexão com Gemini API",
    "fr": "Tester la connexion à Gemini",
    "en": "Test the Gemini connection",
    "es": "Probar la conexión con Gemini"
  },
  "Dispara uma chamada sintética ao backend para verificar latência e status do provedor.": {
    "pt": "Dispara uma chamada sintética ao backend para verificar latência e status do provedor.",
    "fr": "Envoie une requête de test pour vérifier le délai de réponse et la disponibilité de Gemini.",
    "en": "Sends a test request to check Gemini availability and response time.",
    "es": "Envía una solicitud de prueba para comprobar la disponibilidad y el tiempo de respuesta de Gemini."
  },
  "Testar Conexão": {
    "pt": "Testar Conexão",
    "fr": "Tester la connexion",
    "en": "Test connection",
    "es": "Probar conexión"
  },
  "Chaves de Cobertura de Desenvolvedor (eld_...)": {
    "pt": "Chaves de Cobertura de Desenvolvedor (eld_...)",
    "fr": "Clés d’accès des développeurs (eld_...)",
    "en": "Developer access keys (eld_...)",
    "es": "Claves de acceso de desarrolladores (eld_...)"
  },
  "Emitir Credencial": {
    "pt": "Emitir Credencial",
    "fr": "Créer une clé d’accès",
    "en": "Issue access key",
    "es": "Emitir clave de acceso"
  },
  "Delegação de Permissões de Desenvolvedores (Menor Privilégio)": {
    "pt": "Delegação de Permissões de Desenvolvedores (Menor Privilégio)",
    "fr": "Autorisations des développeurs",
    "en": "Developer permissions",
    "es": "Permisos de desarrolladores"
  },
  "Ver Metadados": {
    "pt": "Ver Metadados",
    "fr": "Consulter les métadonnées",
    "en": "View metadata",
    "es": "Ver metadatos"
  },
  "Ver Auditoria": {
    "pt": "Ver Auditoria",
    "fr": "Consulter le journal d’audit",
    "en": "View audit log",
    "es": "Ver auditoría"
  },
  "Gerir VIP": {
    "pt": "Gerir VIP",
    "fr": "Gérer les codes VIP",
    "en": "Manage VIP codes",
    "es": "Gestionar códigos VIP"
  },
  "Usar IA Backend": {
    "pt": "Usar IA Backend",
    "fr": "Utiliser l’IA via le serveur",
    "en": "Use server-side AI",
    "es": "Usar IA en el servidor"
  },
  "Ver Chamados de Suporte": {
    "pt": "Ver Chamados de Suporte",
    "fr": "Consulter les demandes d’assistance",
    "en": "View support tickets",
    "es": "Ver solicitudes de soporte"
  },
  "Salvar Permissões": {
    "pt": "Salvar Permissões",
    "fr": "Enregistrer les autorisations",
    "en": "Save permissions",
    "es": "Guardar permisos"
  }
};

interface AdminViewProps {
  adminEmail: string;
  language: LanguageCode;
  usersMetadata: UserProfile[];
  vipKeys: VipKey[];
  auditLogs: AuditLog[];
  onCreateVipKey: (vip: VipKey) => Promise<void>;
  onToggleVipKey: (code: string, active: boolean) => Promise<void>;
  onUpdateUserPlan: (uid: string, plan: PlanId, status: UserProfile['stripeStatus']) => Promise<void>;
  isOwner?: boolean;
  idToken?: string;
}

export const AdminView: React.FC<AdminViewProps> = ({
  adminEmail,
  language,
  usersMetadata,
  vipKeys,
  auditLogs,
  onCreateVipKey,
  onToggleVipKey,
  onUpdateUserPlan,
  isOwner = false,
  idToken,
}) => {
  const t = getTranslations(language);
  const adminText = (key: string) => ADMIN_LABELS[key]?.[language] ?? key;
  const [adminTab, setAdminTab] = useState<'general' | 'ai_access' | 'support'>('general');

  // General VIP State
  const [code, setCode] = useState('VIP-30DIAS');
  const [daysValid, setDaysValid] = useState('30');
  const [maxQuota, setMaxQuota] = useState('250');
  const [maxUses, setMaxUses] = useState('25');
  const [msg, setMsg] = useState('');

  // IA e Acesso (Owner-exclusive) State
  const [killswitch, setKillswitch] = useState(false);
  const [telemetry, setTelemetry] = useState({
    totalExtractions: 48,
    measuredTokens: 89400,
    estimatedCostEur: 0.18,
  });
  const [testConnResult, setTestConnResult] = useState<string>('');
  const [testingConn, setTestingConn] = useState(false);

  // Developer Permissions State
  const [devPermissions, setDevPermissions] = useState<DeveloperPermissions[]>([]);
  const [newDevEmail, setNewDevEmail] = useState('');
  const [newDevUid, setNewDevUid] = useState('');
  const [permCanMetadata, setPermCanMetadata] = useState(true);
  const [permCanAudit, setPermCanAudit] = useState(true);
  const [permCanVip, setPermCanVip] = useState(false);
  const [permCanAi, setPermCanAi] = useState(false);
  const [permCanTickets, setPermCanTickets] = useState(true);

  // Developer Credentials State
  const [devCredentials, setDevCredentials] = useState<DeveloperCredential[]>([]);
  const [revealedRawToken, setRevealedRawToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [credDevEmail, setCredDevEmail] = useState('');
  const [credDevUid, setCredDevUid] = useState('');
  const [credQuota, setCredQuota] = useState('500');

  // Support & Chamados Admin State
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [aiAnalysisPatterns, setAiAnalysisPatterns] = useState<any[] | null>(null);
  const [analyzingFeedback, setAnalyzingFeedback] = useState(false);

  // Load telemetry & credentials if owner
  useEffect(() => {
    if (isOwner && idToken) {
      const headers = { Authorization: `Bearer ${idToken}` };
      fetch('/api/admin/ai-telemetry', { headers })
        .then((r) => r.json())
        .then((d) => {
          if (d.telemetry) setTelemetry(d.telemetry);
          if (typeof d.killswitchActive === 'boolean') setKillswitch(d.killswitchActive);
        })
        .catch(() => {});

      fetch('/api/admin/developer-permissions', { headers })
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.permissions)) setDevPermissions(d.permissions);
        })
        .catch(() => {});

      fetch('/api/admin/developer-credentials', { headers })
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.credentials)) setDevCredentials(d.credentials);
        })
        .catch(() => {});
    }

    if (idToken) {
      fetch('/api/support/tickets', { headers: { Authorization: `Bearer ${idToken}` } })
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.tickets)) setTickets(d.tickets);
        })
        .catch(() => {});
    }
  }, [isOwner, idToken]);

  const handleCreateVip = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 4) return;
    await onCreateVipKey({
      code: cleanCode,
      daysValid: Math.max(1, Number(daysValid) || 30),
      maxQuota: Math.max(1, Number(maxQuota) || 100),
      maxUses: Math.max(1, Number(maxUses) || 10),
      usedCount: 0,
      active: true,
      createdBy: adminEmail,
    });
    setMsg(`${t.vipCreatedPrefix} ${cleanCode}`);
    setCode('');
  };

  const handleToggleKillswitch = async () => {
    if (!idToken) return;
    try {
      const resp = await fetch('/api/admin/ai-killswitch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ pause: !killswitch }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setKillswitch(data.killswitchActive);
      }
    } catch {
      // Ignore
    }
  };

  const handleTestConnection = async () => {
    if (!idToken) return;
    setTestingConn(true);
    setTestConnResult('');
    try {
      const resp = await fetch('/api/admin/ai-test-connection', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (resp.ok) {
        const data = await resp.json();
        setTestConnResult(`Conexão OK! Modelo: ${data.provider} · Latência: ${data.latencyMs}ms`);
      } else {
        setTestConnResult('Falha na resposta do servidor.');
      }
    } catch {
      setTestConnResult('Erro de rede ao conectar.');
    } finally {
      setTestingConn(false);
    }
  };

  const handleGrantDevPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDevUid.trim() || !newDevEmail.trim() || !idToken) return;
    try {
      const resp = await fetch('/api/admin/developer-permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          developerUid: newDevUid.trim(),
          developerEmail: newDevEmail.trim(),
          canViewMetadata: permCanMetadata,
          canViewAudit: permCanAudit,
          canManageVip: permCanVip,
          canUseAi: permCanAi,
          canViewTickets: permCanTickets,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setDevPermissions((prev) => [data.permission, ...prev.filter((p) => p.developerUid !== newDevUid)]);
        setNewDevEmail('');
        setNewDevUid('');
      }
    } catch {
      // Ignore
    }
  };

  const handleRevokeDevPermission = async (uid: string) => {
    if (!idToken) return;
    try {
      await fetch(`/api/admin/developer-permissions/${encodeURIComponent(uid)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      setDevPermissions((prev) => prev.filter((p) => p.developerUid !== uid));
    } catch {
      // Ignore
    }
  };

  const handleIssueCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credDevUid.trim() || !credDevEmail.trim() || !idToken) return;
    try {
      const resp = await fetch('/api/admin/developer-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          developerUid: credDevUid.trim(),
          developerEmail: credDevEmail.trim(),
          maxQuota: Number(credQuota) || 500,
          environment: 'live',
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setDevCredentials((prev) => [data.credential, ...prev]);
        setRevealedRawToken(data.rawToken);
        setCredDevEmail('');
        setCredDevUid('');
      }
    } catch {
      // Ignore
    }
  };

  const handleToggleCredential = async (id: string, active: boolean) => {
    if (!idToken) return;
    try {
      const resp = await fetch(`/api/admin/developer-credentials/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ active }),
      });
      if (resp.ok) {
        setDevCredentials((prev) =>
          prev.map((c) => (c.id === id ? { ...c, active } : c)),
        );
      }
    } catch {
      // Ignore
    }
  };

  const handleAnalyzeFeedbackWithAi = async () => {
    if (!idToken) return;
    setAnalyzingFeedback(true);
    try {
      const sampleFeedbacks = [
        { module: 'invoices', type: 'problem', description: 'Erro ao ler fatura em PDF escaneada de fornecedor francês' },
        { module: 'invoices', type: 'problem', description: 'Campos de IVA não reconhecidos automaticamente em cupom térmico' },
        { module: 'inventory', type: 'suggestion', description: 'Alerta visual quando validade faltar menos de 48 horas' },
      ];
      const resp = await fetch('/api/admin/analyze-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ feedbacks: sampleFeedbacks }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setAiAnalysisPatterns(data.patterns || []);
      }
    } catch {
      // Ignore
    } finally {
      setAnalyzingFeedback(false);
    }
  };

  const handleAdminReplyTicket = async () => {
    if (!selectedTicket || !adminReplyText.trim() || !idToken) return;
    try {
      const resp = await fetch(`/api/support/tickets/${selectedTicket.id}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ text: adminReplyText.trim(), isInternalNote }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setSelectedTicket(data.ticket);
        setTickets((prev) => prev.map((tk) => (tk.id === data.ticket.id ? data.ticket : tk)));
        setAdminReplyText('');
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* GDPR Guarantee & Owner Identity Banner */}
      <div className="bg-slate-900 text-slate-100 rounded-xl p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              {t.adminBannerTitle}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {t.adminBannerDescPrefix} <strong>{adminEmail}</strong>. {t.adminBannerDescSuffix}
            </p>
          </div>
        </div>
        {isOwner && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Conta Proprietária Verificada (Michel da Silva)
          </span>
        )}
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setAdminTab('general')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
            adminTab === 'general'
              ? 'bg-slate-900 text-white dark:bg-indigo-600'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{adminText("Geral & Chaves VIP")}</span>
        </button>

        {isOwner && (
          <button
            type="button"
            onClick={() => setAdminTab('ai_access')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
              adminTab === 'ai_access'
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>{adminText("IA e Acesso (Proprietário)")}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setAdminTab('support')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
            adminTab === 'support'
              ? 'bg-slate-900 text-white dark:bg-indigo-600'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>{adminText("Suporte & Chamados")} ({tickets.length})</span>
        </button>
      </div>

      {msg && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}

      {/* TAB 1: GENERAL & VIP (EXISTING FUNCTIONALITY) */}
      {adminTab === 'general' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateVip}
              className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Key className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                <h3>{t.vipGeneratorTitle}</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.vipGeneratorDesc}
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCode('PROMO-7DIAS');
                    setDaysValid('7');
                    setMaxQuota('50');
                    setMaxUses('50');
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  7d · Promo (50)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCode('VIP-30DIAS');
                    setDaysValid('30');
                    setMaxQuota('250');
                    setMaxUses('25');
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  30d · Empresa (250)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCode('VIP-90DIAS');
                    setDaysValid('90');
                    setMaxQuota('500');
                    setMaxUses('10');
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  90d · Parceiro (500)
                </button>
              </div>

              <div>
                <label htmlFor="vip-code" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.vipCodeLabel}
                </label>
                <input
                  id="vip-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="VIP-30DIAS"
                  className="w-full px-3 py-2 text-xs font-mono uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="vip-days" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.vipDaysLabel}
                  </label>
                  <input
                    id="vip-days"
                    type="number"
                    min="1"
                    max="365"
                    value={daysValid}
                    onChange={(e) => setDaysValid(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="vip-quota" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.vipQuotaLabel}
                  </label>
                  <input
                    id="vip-quota"
                    type="number"
                    min="1"
                    max="50000"
                    value={maxQuota}
                    onChange={(e) => setMaxQuota(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="vip-uses" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.vipMaxUsesLabel}
                  </label>
                  <input
                    id="vip-uses"
                    type="number"
                    min="1"
                    max="10000"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
              >
                {t.generateVipBtn}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t.issuedVipKeysTitle} ({vipKeys.length})
                </h3>
              <p className="mt-1 text-xs text-slate-500">{adminText("O prazo indica por quantos dias o acesso VIP vale. A cota IA limita as extrações; usos indica quantos resgates foram feitos em relação ao limite.")}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-3 px-4 font-medium">{t.colCode}</th>
                      <th className="py-3 px-4 font-medium text-right">{t.colDays}</th>
                      <th className="py-3 px-4 font-medium text-right">{t.colAiQuota}</th>
                      <th className="py-3 px-4 font-medium text-right">{t.colUses}</th>
                      <th className="py-3 px-4 font-medium text-right">{t.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {vipKeys.map((k) => (
                      <tr key={k.code}>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                          {k.code}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{k.daysValid}d</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{k.maxQuota}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {k.usedCount}/{k.maxUses}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleVipKey(k.code, !k.active)}
                            className={`text-xs font-medium hover:underline ${
                              k.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                            }`}
                          >
                            {k.active ? t.vipActiveRevoke : t.vipRevokedReactivate}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* GDPR Users Metadata Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t.usersMetadataTitle}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-3 px-4 font-medium">{t.colUser}</th>
                    <th className="py-3 px-4 font-medium">{t.colPlan}</th>
                    <th className="py-3 px-4 font-medium">{t.colStripeStatus}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.colAiInvoicesMonth}</th>
                    <th className="py-3 px-4 font-medium">VIP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {usersMetadata.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 dark:text-white">{u.displayName}</p>
                        <p className="text-slate-500 font-mono">{u.email}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`${t.colPlan} ${u.email}`}
                          value={u.plan}
                          onChange={(e) =>
                            onUpdateUserPlan(
                              u.uid,
                              e.target.value as PlanId,
                              e.target.value === 'free' ? 'none' : 'active',
                            )
                          }
                          className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                        >
                          <option value="free">Free</option>
                          <option value="pro">Pro</option>
                          <option value="business">Business</option>
                          <option value="gold">Gold</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-mono">{u.stripeStatus}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {u.monthlyInvoicesUsed} ({u.usageMonth})
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {u.vipCode || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Logs */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t.auditLogsTitle} ({auditLogs.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {auditLogs.slice(0, 12).map((log) => (
                <div key={log.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {adminText(log.action)}
                    </span>
                    <span className="text-slate-400"> · </span>
                    <span className="text-slate-600 dark:text-slate-300">{log.userId.startsWith('demo-') && log.action === 'ai_invoice_extracted' ? log.metadataSummary.replace('(sem PII)', adminText('(sem PII)')) : log.action === 'vip_key_redeemed' && /^[\w-]+ ativado · cota \d+ faturas$/.test(log.metadataSummary) ? log.metadataSummary.replace('ativado · cota', adminText('ativado · cota')).replace(' faturas', adminText(' faturas')) : log.metadataSummary}</span>
                  </div>
                  <span className="font-mono text-slate-500">
                    {log.plan} · {log.userId.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: IA E ACESSO (OWNER-EXCLUSIVE) */}
      {adminTab === 'ai_access' && isOwner && (
        <div className="space-y-6">
          {/* AI Telemetry & Global Kill-Switch */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              <span className="text-[11px] font-semibold text-slate-500">{adminText("Extrações OCR Realizadas")}</span>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {telemetry.totalExtractions}
              </p>
              <span className="text-[11px] text-slate-400">{adminText("Medição atômica no servidor")}</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              <span className="text-[11px] font-semibold text-slate-500">{adminText("Tokens Medidos & Custo")}</span>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {telemetry.measuredTokens.toLocaleString()} tk · {telemetry.estimatedCostEur.toFixed(3)} €
              </p>
              <span className="text-[11px] text-slate-400">{adminText("Estimado Google GenAI")}</span>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              <span className="text-[11px] font-semibold text-slate-500">{adminText("Trava Global de IA (Kill-Switch)")}</span>
              <div className="flex items-center justify-between pt-1">
                <span className={`text-xs font-bold ${killswitch ? 'text-red-600' : 'text-emerald-600'}`}>
                  {killswitch ? adminText("Pausado (Bloqueio Ativo)") : adminText("Ativo e Operacional")}
                </span>
                <button
                  type="button"
                  onClick={handleToggleKillswitch}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg text-white transition-colors ${
                    killswitch ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {killswitch ? adminText("Reativar IA") : adminText("Pausar IA")}
                </button>
              </div>
            </div>
          </div>

          {/* Test Connection Button */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                {adminText("Testar Conexão com Gemini API")}
              </h4>
              <p className="text-[11px] text-slate-500">
                {adminText("Dispara uma chamada sintética ao backend para verificar latência e status do provedor.")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {testConnResult && <span className="text-xs text-indigo-600 dark:text-indigo-400 font-mono">{testConnResult}</span>}
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingConn}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg disabled:opacity-50 flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingConn ? 'animate-spin' : ''}`} />
                <span>{adminText("Testar Conexão")}</span>
              </button>
            </div>
          </div>

          {/* Secondary Opaque Coverage Keys (eld_...) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-indigo-600" />
                  <span>{adminText("Chaves de Cobertura de Desenvolvedor (eld_...)")}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {adminText("Credenciais secundárias opacas com hash SHA-256 no backend. A chave Gemini jamais é exposta.")}
                </p>
              </div>
            </div>

            {revealedRawToken && (
              <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-900 dark:text-amber-200">
                  <span>ATENÇÃO: Copie esta credencial agora. Ela jamais será exibida novamente!</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(revealedRawToken);
                      setCopiedToken(true);
                      setTimeout(() => setCopiedToken(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-white"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedToken ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
                <code className="block p-2 bg-white dark:bg-slate-900 rounded border border-amber-300 dark:border-amber-800 font-mono text-xs break-all">
                  {revealedRawToken}
                </code>
              </div>
            )}

            {/* Issue Credential Form */}
            <form onSubmit={handleIssueCredential} className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
              <input
                type="text"
                required
                value={credDevUid}
                onChange={(e) => setCredDevUid(e.target.value)}
                placeholder="UID Firebase do Dev"
                className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="email"
                required
                value={credDevEmail}
                onChange={(e) => setCredDevEmail(e.target.value)}
                placeholder="dev@euroledger.app"
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="number"
                value={credQuota}
                onChange={(e) => setCredQuota(e.target.value)}
                placeholder="Cota Máxima (Ex: 500)"
                className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{adminText("Emitir Credencial")}</span>
              </button>
            </form>

            {/* Issued Credentials Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden mt-4">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">{adminText("Prefixo")}</th>
                    <th className="py-2.5 px-3">{adminText("Desenvolvedor")}</th>
                    <th className="py-2.5 px-3 text-right">{adminText("Uso / Cota")}</th>
                    <th className="py-2.5 px-3 text-right">{adminText("Status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {devCredentials.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {c.prefix}
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-slate-800 dark:text-slate-200 block">{c.developerEmail}</span>
                        <span className="text-slate-400 font-mono text-[10px]">{c.developerUid}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {c.usedCount} / {c.maxQuota}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleCredential(c.id, !c.active)}
                          className={`text-xs font-semibold hover:underline ${
                            c.active ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {c.active ? 'Ativa (Revogar)' : 'Revogada (Reativar)'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Developer Permissions Management (Least Privilege) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-indigo-600" />
              <span>{adminText("Delegação de Permissões de Desenvolvedores (Menor Privilégio)")}</span>
            </h3>

            <form onSubmit={handleGrantDevPermission} className="space-y-3 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newDevUid}
                  onChange={(e) => setNewDevUid(e.target.value)}
                  placeholder="UID Firebase do Desenvolvedor"
                  className="px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <input
                  type="email"
                  required
                  value={newDevEmail}
                  onChange={(e) => setNewDevEmail(e.target.value)}
                  placeholder="dev@euroledger.app"
                  className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permCanMetadata}
                    onChange={(e) => setPermCanMetadata(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{adminText("Ver Metadados")}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permCanAudit}
                    onChange={(e) => setPermCanAudit(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{adminText("Ver Auditoria")}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permCanVip}
                    onChange={(e) => setPermCanVip(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{adminText("Gerir VIP")}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permCanAi}
                    onChange={(e) => setPermCanAi(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{adminText("Usar IA Backend")}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permCanTickets}
                    onChange={(e) => setPermCanTickets(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{adminText("Ver Chamados de Suporte")}</span>
                </label>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg"
                >
                  {adminText("Salvar Permissões")}
                </button>
              </div>
            </form>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">{adminText("Desenvolvedor")}</th>
                    <th className="py-2.5 px-3">Metadados</th>
                    <th className="py-2.5 px-3">Auditoria</th>
                    <th className="py-2.5 px-3">VIP</th>
                    <th className="py-2.5 px-3">IA</th>
                    <th className="py-2.5 px-3">Chamados</th>
                    <th className="py-2.5 px-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {devPermissions.map((dp) => (
                    <tr key={dp.developerUid}>
                      <td className="py-2 px-3">
                        <span className="font-semibold text-slate-900 dark:text-white block">{dp.developerEmail}</span>
                        <span className="font-mono text-slate-400 text-[10px]">{dp.developerUid}</span>
                      </td>
                      <td className="py-2 px-3">{dp.canViewMetadata ? '✓' : '—'}</td>
                      <td className="py-2 px-3">{dp.canViewAudit ? '✓' : '—'}</td>
                      <td className="py-2 px-3">{dp.canManageVip ? '✓' : '—'}</td>
                      <td className="py-2 px-3">{dp.canUseAi ? '✓' : '—'}</td>
                      <td className="py-2 px-3">{dp.canViewTickets ? '✓' : '—'}</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRevokeDevPermission(dp.developerUid)}
                          className="text-red-600 font-semibold hover:underline"
                        >
                          Revogar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SUPORTE & CHAMADOS (ADMIN VIEW) */}
      {adminTab === 'support' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Painel de Gestão de Chamados e Feedback
            </h3>
            <button
              type="button"
              onClick={handleAnalyzeFeedbackWithAi}
              disabled={analyzingFeedback}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{analyzingFeedback ? 'Analisando...' : 'Analisar Feedbacks com IA (RGPD)'}</span>
            </button>
          </div>

          {/* AI Analysis Result Cards */}
          {aiAnalysisPatterns && (
            <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-3">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                Padrões de Incidentes Identificados pela IA:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {aiAnalysisPatterns.map((pat, idx) => (
                  <div key={idx} className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-indigo-100 dark:border-indigo-900 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">{pat.symptom}</span>
                      <span className="text-[10px] font-bold text-amber-600 uppercase">Impacto {pat.suggestedImpact}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-[11px]">{pat.suggestedHypothesis}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tickets List and Conversation Drawer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
              {tickets.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">Nenhum chamado registrado.</p>
              ) : (
                tickets.map((tk) => (
                  <div
                    key={tk.id}
                    onClick={() => setSelectedTicket(tk)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      selectedTicket?.id === tk.id
                        ? 'bg-indigo-50/50 dark:bg-indigo-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {tk.protocol}
                      </span>
                      <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {tk.status}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-1">
                      {tk.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 truncate">{tk.userEmail}</p>
                  </div>
                ))
              )}
            </div>

            {/* Conversation detail */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
              {selectedTicket ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                      {selectedTicket.protocol} · {selectedTicket.title}
                    </h4>
                    <p className="text-[11px] text-slate-500">{selectedTicket.userEmail}</p>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto p-1">
                    {selectedTicket.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded-lg text-xs space-y-1 ${
                          m.isInternalNote
                            ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800'
                            : m.authorRole === 'support'
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800'
                            : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {m.authorName} {m.isInternalNote && '(Nota Interna - Oculta do Solicitante)'}
                          </span>
                          <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{m.text}</p>
                      </div>
                    ))}
                  </div>

                  {/* Reply Form with Internal Note Toggle */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <textarea
                      rows={2}
                      value={adminReplyText}
                      onChange={(e) => setAdminReplyText(e.target.value)}
                      placeholder="Escreva uma resposta ou nota interna de suporte..."
                      className="w-full p-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isInternalNote}
                          onChange={(e) => setIsInternalNote(e.target.checked)}
                          className="rounded border-amber-400 text-amber-600"
                        />
                        <span>Nota interna (não visível ao usuário)</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleAdminReplyTicket}
                        disabled={!adminReplyText.trim()}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg disabled:opacity-50"
                      >
                        Enviar Resposta
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-400">
                  Selecione um chamado ao lado para ver a conversa.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
