import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FileCheck2,
  KeyRound,
  Lock,
  Mail,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  AppMode,
  CurrencyCode,
  EmailCandidate,
  EmailProvider,
  Invoice,
  InvoiceLineItem,
  LanguageCode,
  PlanId,
  StripeStatus,
} from '../types';
import { getTranslations } from '../lib/i18n';
import {
  convertCurrency,
  detectDuplicateInvoice,
  formatEmailSyncRefTag,
  FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT,
  isEmailMessageAlreadySynced,
  isLikelyInvoiceOrReceiptEmail,
  normalizeEmailDateToIso,
  normalizeInvoiceMimeType,
  parseEmailReceiptFree,
  parseEmlToEmailCandidate,
  PLAN_CONFIGS,
  validateInvoiceUpload,
} from '../utils/finance';
import { computeSha256Hex } from '../lib/cryptoLocal';
import { saveInvoiceAttachment } from '../lib/docStorage';
import {
  clearCachedGmailAccessToken,
  clearCachedOutlookAccessToken,
  getCachedGmailAccessToken,
  getCachedOutlookAccessToken,
  isGmailTokenExpired,
  refreshGmailWorkspaceToken,
  setCachedOutlookAccessToken,
  signInWithGoogleWorkspace,
} from '../lib/firebase';

interface EmailScannerViewProps {
  appMode: AppMode;
  userUid?: string;
  isDemoSession?: boolean;
  language: LanguageCode;
  outlookClientId?: string;
  existingInvoices: Invoice[];
  quotaAllowed: boolean;
  quotaReason?: string;
  quotaMode?: 'system' | 'byok' | 'vip' | 'blocked';
  quotaUsed?: number;
  quotaLimit?: number;
  profilePlan?: PlanId;
  stripeStatus?: StripeStatus;
  isOwner?: boolean;
  hasByokKey?: boolean;
  onOpenBilling?: () => void;
  onRunAiExtraction: (payload: {
    base64Data?: string;
    mimeType?: string;
    textContent?: string;
    filename: string;
    fileHash: string;
    source: 'email';
  }) => Promise<Partial<Invoice> & { lineItems?: InvoiceLineItem[] }>;
  onSaveInvoice: (inv: Invoice, lineItems?: InvoiceLineItem[]) => Promise<void>;
}

interface GmailMessagePart {
  mimeType?: string;
  filename?: string;
  body?: { attachmentId?: string; size?: number; data?: string };
  parts?: GmailMessagePart[];
}

function decodeBase64UrlUtf8(raw?: string): string {
  if (!raw) return '';
  try {
    const normalized = raw.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectGmailAttachments(
  part: GmailMessagePart | undefined,
  acc: EmailCandidate['attachments'] = [],
  idxPrefix = 'inline',
): EmailCandidate['attachments'] {
  if (!part) return acc;
  if (part.filename && (part.body?.attachmentId || part.body?.data)) {
    const cleanB64 = part.body?.data
      ? part.body.data.replace(/-/g, '+').replace(/_/g, '/')
      : undefined;
    acc.push({
      attachmentId: part.body?.attachmentId || `${idxPrefix}-${acc.length + 1}`,
      filename: part.filename,
      mimeType: normalizeInvoiceMimeType(part.mimeType, part.filename),
      size: part.body?.size || (cleanB64 ? Math.ceil((cleanB64.length * 3) / 4) : 0),
      ...(cleanB64 ? { inlineData: cleanB64 } : {}),
    });
  }
  if (part.parts) {
    for (let i = 0; i < part.parts.length; i++) {
      collectGmailAttachments(part.parts[i], acc, `${idxPrefix}-${i}`);
    }
  }
  return acc;
}

function extractGmailBodyText(part: GmailMessagePart | undefined): string {
  if (!part) return '';
  let plainText = '';
  let htmlText = '';

  const walk = (node: GmailMessagePart | undefined) => {
    if (!node) return;
    const mime = (node.mimeType || '').toLowerCase();
    if (!node.filename && node.body?.data) {
      if (mime === 'text/plain' && !plainText) {
        plainText = decodeBase64UrlUtf8(node.body.data);
      } else if (mime === 'text/html' && !htmlText) {
        htmlText = stripHtmlToText(decodeBase64UrlUtf8(node.body.data));
      }
    }
    if (node.parts) {
      for (const child of node.parts) {
        walk(child);
      }
    }
  };

  walk(part);
  return (plainText || htmlText).replace(/\s+/g, ' ').trim().slice(0, 4000);
}

function getDemoInboxCandidates(provider: EmailProvider): EmailCandidate[] {
  if (provider === 'outlook') {
    return [
      {
        messageId: 'demo-outlook-01',
        threadId: 'thread-out-1',
        provider: 'outlook',
        subject: 'Facture #OVH-2026-9910 - Serveur Roubaix',
        from: 'facturation@ovhcloud.example',
        date: '2026-11-16',
        snippet: 'Votre facture mensuelle EuroLedger Cloud Europe est disponible. Total TTC : 84,00 EUR (TVA 20%).',
        bodyText: 'Facture OVH-2026-9910. Serveur Roubaix. Total TTC: 84,00 EUR. TVA 20%.',
        attachments: [
          {
            attachmentId: 'att-out-1',
            filename: 'facture-ovh-2026-9910.pdf',
            mimeType: 'application/pdf',
            size: 148200,
          },
        ],
      },
      {
        messageId: 'demo-outlook-02',
        threadId: 'thread-out-2',
        provider: 'outlook',
        subject: 'Reçu Stripe #INV-2026-1195 - Abonnement Terminal POS',
        from: 'receipts@stripe.example',
        date: '2026-11-15',
        snippet: 'Recibo / Receipt Stripe Payment: Total EUR 49.90 (VAT 20%).',
        bodyText: 'Stripe Receipt #INV-2026-1195. Amount paid: €49.90. VAT 20%.',
        attachments: [
          {
            attachmentId: 'att-out-2',
            filename: 'recu-stripe-1195.pdf',
            mimeType: 'application/pdf',
            size: 92400,
          },
        ],
      },
    ];
  }
  return [
    {
      messageId: 'demo-gmail-01',
      threadId: 'thread-gm-1',
      provider: 'gmail',
      subject: 'Fatura EDP Comercial FT-PT-2026-4410',
      from: 'faturacao@edp-demo.example',
      date: '2026-11-15',
      snippet: 'Fatura mensal de energia sede Lisboa. Total a pagar: 185,40 EUR (IVA 23%).',
      bodyText: 'EDP Comercial. Fatura FT-PT-2026-4410. Total: 185,40 EUR. IVA 23%.',
      attachments: [
        {
          attachmentId: 'att-gm-1',
          filename: 'FT-PT-2026-4410.pdf',
          mimeType: 'application/pdf',
          size: 112500,
        },
        {
          attachmentId: 'att-gm-1b',
          filename: 'resumo-consumo-edp-2026.pdf',
          mimeType: 'application/pdf',
          size: 48600,
        },
      ],
    },
    {
      messageId: 'demo-gmail-02',
      threadId: 'thread-gm-2',
      provider: 'gmail',
      subject: 'Recibo Transportes Paris-Porto #FR-2026-310',
      from: 'comptabilite@transport-eu.example',
      date: '2026-11-12',
      snippet: 'Reçu / Facture Fret Transport. Total TTC 240,00 EUR (TVA 20%).',
      bodyText: 'Transport EU. Facture FR-2026-310. Montant TTC: 240,00 EUR. TVA 20%.',
      attachments: [
        {
          attachmentId: 'att-gm-2',
          filename: 'facture-fret-eu.pdf',
          mimeType: 'application/pdf',
          size: 184100,
        },
      ],
    },
  ];
}

export const EmailScannerView: React.FC<EmailScannerViewProps> = ({
  userUid = '',
  isDemoSession = false,
  language,
  outlookClientId,
  existingInvoices,
  quotaAllowed,
  quotaReason,
  quotaMode = 'blocked',
  quotaUsed = 0,
  quotaLimit = 0,
  profilePlan = 'free',
  stripeStatus = 'none',
  isOwner = false,
  hasByokKey = false,
  onOpenBilling,
  onRunAiExtraction,
  onSaveInvoice,
}) => {
  const t = getTranslations(language);
  const demoAvailable = Boolean(isDemoSession);
  const canAutoSyncEmail = Boolean(
    demoAvailable || isOwner || profilePlan !== 'free' || (stripeStatus === 'vip_override' && quotaAllowed),
  );
  const [provider, setProvider] = useState<EmailProvider>('gmail');
  const [gmailToken, setGmailToken] = useState<string | null>(() => getCachedGmailAccessToken());
  const [outlookToken, setOutlookToken] = useState<string | null>(() => getCachedOutlookAccessToken());
  const [keywordFilter, setKeywordFilter] = useState('');
  const [searching, setSearching] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [candidates, setCandidates] = useState<EmailCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedAttachmentByMsg, setSelectedAttachmentByMsg] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const outlookPopupTimerRef = useRef<number | null>(null);
  const emlInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setGmailToken(getCachedGmailAccessToken());
    setOutlookToken(getCachedOutlookAccessToken());
    setCandidates([]);
    setSelectedIds(new Set());
    setSelectedAttachmentByMsg({});
    setError('');
    setStatusMsg('');
  }, [userUid]);

  useEffect(() => {
    return () => {
      if (outlookPopupTimerRef.current !== null) {
        window.clearInterval(outlookPopupTimerRef.current);
        outlookPopupTimerRef.current = null;
      }
    };
  }, []);

  const activeToken = provider === 'gmail' ? gmailToken : outlookToken;

  const isFreeLimitedNativeOnly =
    profilePlan === 'free' &&
    !isOwner &&
    !hasByokKey &&
    stripeStatus !== 'vip_override';

  const syncedMessageIds = useMemo(() => {
    const set = new Set<string>();
    for (const c of candidates) {
      if (isEmailMessageAlreadySynced(c.provider, c.messageId, existingInvoices)) {
        set.add(c.messageId);
      }
    }
    return set;
  }, [candidates, existingInvoices]);

  const visibleCandidates = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (c) =>
        c.subject.toLowerCase().includes(q) ||
        c.from.toLowerCase().includes(q) ||
        c.snippet.toLowerCase().includes(q) ||
        (c.bodyText || '').toLowerCase().includes(q) ||
        c.attachments.some((a) => a.filename.toLowerCase().includes(q)),
    );
  }, [candidates, keywordFilter]);

  const apiModeLabel = useMemo(() => {
    if (isOwner) {
      return `${t.emailApiAdminActive} (${quotaUsed} / ${quotaLimit || 10000})`;
    }
    if (quotaMode === 'vip') {
      return `${t.emailApiPlanActive} · VIP (${quotaUsed} / ${quotaLimit})`;
    }
    if (quotaMode === 'system') {
      return `${t.emailApiPlanActive} · ${PLAN_CONFIGS[profilePlan].name} (${quotaUsed} / ${quotaLimit})`;
    }
    if (quotaMode === 'byok') {
      return t.emailApiByokActive;
    }
    return t.emailApiFreeNativeActive;
  }, [isOwner, quotaMode, quotaUsed, quotaLimit, profilePlan, t]);

  const selectOnlyUnsynced = (list: EmailCandidate[]) => {
    const next = new Set<string>();
    for (const item of list) {
      if (!isEmailMessageAlreadySynced(item.provider, item.messageId, existingInvoices)) {
        next.add(item.messageId);
      }
    }
    setSelectedIds(next);
  };

  const handleConnectGoogle = async () => {
    setError('');
    try {
      const res = await signInWithGoogleWorkspace();
      if (res.status === 'redirect_started') {
        return;
      }
      if (!res.accessToken) {
        setError(t.gmailMissingTokenErr);
        return;
      }
      setGmailToken(res.accessToken);
      setStatusMsg(t.gmailConnectedMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.gmailAuthErr);
    }
  };

  const handleConnectOutlook = async () => {
    setError('');
    if (!outlookClientId) {
      if (demoAvailable) {
        setStatusMsg(t.outlookNotConfiguredDemo);
        return;
      }
      setError(t.outlookNotConfiguredProd);
      return;
    }

    if (outlookPopupTimerRef.current !== null) {
      window.clearInterval(outlookPopupTimerRef.current);
      outlookPopupTimerRef.current = null;
    }

    const redirectUri = window.location.origin;
    const state = crypto.randomUUID();
    const authUrl =
      `https://login.microsoftonline.com/common/oauth2/v2.0/authorize` +
      `?client_id=${encodeURIComponent(outlookClientId)}` +
      `&response_type=token` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent('https://graph.microsoft.com/Mail.Read')}` +
      `&prompt=select_account` +
      `&state=${encodeURIComponent(state)}`;

    const popup = window.open(authUrl, 'euroledger_outlook_oauth', 'width=520,height=640');
    if (!popup) {
      setError(t.outlookPopupBlocked);
      return;
    }

    outlookPopupTimerRef.current = window.setInterval(() => {
      try {
        if (popup.closed) {
          if (outlookPopupTimerRef.current !== null) {
            window.clearInterval(outlookPopupTimerRef.current);
            outlookPopupTimerRef.current = null;
          }
          return;
        }
        if (popup.location.origin === window.location.origin && popup.location.hash) {
          const hashParams = new URLSearchParams(popup.location.hash.slice(1));
          const returnedError = hashParams.get('error');
          const returnedState = hashParams.get('state');
          const token = hashParams.get('access_token');

          if (returnedError) {
            if (outlookPopupTimerRef.current !== null) {
              window.clearInterval(outlookPopupTimerRef.current);
              outlookPopupTimerRef.current = null;
            }
            popup.close();
            setError(hashParams.get('error_description') || returnedError);
            return;
          }

          if (token) {
            if (outlookPopupTimerRef.current !== null) {
              window.clearInterval(outlookPopupTimerRef.current);
              outlookPopupTimerRef.current = null;
            }
            popup.close();
            if (returnedState !== state) {
              setError(t.emailOutlookStateErr);
              return;
            }
            setCachedOutlookAccessToken(token);
            setOutlookToken(token);
            setStatusMsg(t.outlookConnectedMsg);
          }
        }
      } catch {
        // Cross-origin while user is on login.microsoftonline.com
      }
    }, 400);
  };

  const handleLoadSyntheticDemo = () => {
    setError('');
    setStatusMsg('');
    const q = keywordFilter.trim().toLowerCase();
    const raw = getDemoInboxCandidates(provider);
    const demoItems = q
      ? raw.filter(
          (c) =>
            c.subject.toLowerCase().includes(q) ||
            c.from.toLowerCase().includes(q) ||
            (c.bodyText || '').toLowerCase().includes(q) ||
            c.attachments.some((a) => a.filename.toLowerCase().includes(q)),
        )
      : raw;
    setCandidates(raw);
    selectOnlyUnsynced(demoItems);
    if (demoItems.length === 0) {
      setStatusMsg(t.noEmailsFoundMsg);
    } else {
      setStatusMsg(`${demoItems.length} ${t.syntheticFoundSuffix}`);
    }
  };

  const handleAttachEmlFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    e.target.value = '';
    if (!files || files.length === 0) return;

    setError('');
    setStatusMsg('');
    try {
      const added: EmailCandidate[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const lowerName = file.name.toLowerCase();
        if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
          const check = validateInvoiceUpload({
            sizeBytes: file.size,
            mimeType: 'application/pdf',
            filename: file.name,
          });
          if (!check.ok) {
            throw new Error(`${file.name}: ${check.reason}`);
          }
          const buf = await file.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = '';
          for (let b = 0; b < bytes.length; b++) {
            binary += String.fromCharCode(bytes[b]);
          }
          const b64 = btoa(binary);
          const id = `local-pdf-${Date.now()}-${i}`;
          added.push({
            messageId: id,
            threadId: id,
            provider,
            subject: file.name.replace(/\.pdf$/i, ''),
            from: 'anexo-local@euroledger',
            date: new Date().toISOString().slice(0, 10),
            snippet: `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`,
            bodyText: file.name,
            attachments: [
              {
                attachmentId: `att-${id}`,
                filename: file.name,
                mimeType: 'application/pdf',
                size: file.size,
                inlineData: b64,
              },
            ],
          });
        } else {
          const rawText = await file.text();
          const candidate = parseEmlToEmailCandidate(rawText, file.name);
          added.push({ ...candidate, provider });
        }
      }
      setCandidates((prev) => {
        const map = new Map<string, EmailCandidate>();
        for (const item of prev) map.set(item.messageId, item);
        for (const item of added) map.set(item.messageId, item);
        return Array.from(map.values());
      });
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of added) {
          if (!isEmailMessageAlreadySynced(item.provider, item.messageId, existingInvoices)) {
            next.add(item.messageId);
          }
        }
        return next;
      });
      setStatusMsg(`${added.length} ${t.realEmailsFoundSuffix}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.emailAttachmentFetchErr);
    }
  };

  const fetchGmailWithAutoRefresh = async (url: string, currentToken: string): Promise<{ resp: Response; token: string }> => {
    let token = currentToken;
    if (isGmailTokenExpired()) {
      const refreshed = await refreshGmailWorkspaceToken().catch(() => null);
      if (refreshed) {
        token = refreshed;
        setGmailToken(refreshed);
      }
    }
    let resp = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (resp.status === 401 || resp.status === 403) {
      const refreshed = await refreshGmailWorkspaceToken().catch(() => null);
      if (refreshed) {
        token = refreshed;
        setGmailToken(refreshed);
        resp = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      }
    }
    if (resp.status === 401 || resp.status === 403) {
      clearCachedGmailAccessToken();
      setGmailToken(null);
      throw new Error(t.gmailSessionExpired);
    }
    return { resp, token };
  };

  const handleSearchInvoices = async (): Promise<EmailCandidate[]> => {
    setError('');
    setStatusMsg('');

    if (!canAutoSyncEmail && !demoAvailable) {
      setError(t.emailAutoSyncLockedTitle);
      return [];
    }

    if (!activeToken) {
      if (demoAvailable) {
        handleLoadSyntheticDemo();
        return getDemoInboxCandidates(provider);
      }
      setError(provider === 'gmail' ? t.connectGmailFirst : t.connectOutlookFirst);
      return [];
    }

    setSearching(true);
    try {
      if (provider === 'gmail') {
        const userKw = keywordFilter.trim();
        const baseQuery =
          '(fatura OR factura OR facture OR invoice OR recibo OR receipt OR reçu OR "nota fiscal" OR avoir)';
        const fullQuery = userKw ? `${baseQuery} ${userKw}` : baseQuery;
        const listResult = await fetchGmailWithAutoRefresh(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(fullQuery)}&maxResults=25`,
          activeToken,
        );
        const listRes = listResult.resp;
        const usableToken = listResult.token;
        if (!listRes.ok) throw new Error(`Gmail API (${listRes.status})`);

        const listData = (await listRes.json()) as { messages?: Array<{ id: string; threadId: string }> };
        const msgs = listData.messages || [];
        if (msgs.length === 0) {
          setCandidates([]);
          setSelectedIds(new Set());
          setStatusMsg(t.noEmailsFoundMsg);
          return [];
        }

        const details: Array<EmailCandidate | null> = await Promise.all(
          msgs.slice(0, 20).map(async (m): Promise<EmailCandidate | null> => {
            const msgResult = await fetchGmailWithAutoRefresh(
              `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=full`,
              usableToken,
            );
            const msgRes = msgResult.resp;
            if (!msgRes.ok) return null;
            const msg = (await msgRes.json()) as {
              id: string;
              threadId: string;
              snippet?: string;
              payload?: GmailMessagePart & { headers?: Array<{ name: string; value: string }> };
            };
            const headers = msg.payload?.headers || [];
            const getH = (n: string) =>
              headers.find((h) => h.name.toLowerCase() === n.toLowerCase())?.value || '';
            const bodyText = extractGmailBodyText(msg.payload);
            const attachments = collectGmailAttachments(msg.payload);
            return {
              messageId: msg.id,
              threadId: msg.threadId,
              provider: 'gmail',
              subject: getH('Subject') || '-',
              from: getH('From') || '-',
              date: normalizeEmailDateToIso(getH('Date')),
              snippet: msg.snippet || bodyText.slice(0, 200),
              bodyText,
              attachments,
            };
          }),
        );

        const valid = details.filter((d): d is EmailCandidate => Boolean(d));
        setCandidates(valid);
        selectOnlyUnsynced(valid);
        setStatusMsg(`${valid.length} ${t.realEmailsFoundSuffix}`);
        return valid;
      }

      // Outlook / Microsoft Graph (robust query without fragile OData contains+hasAttachments filter)
      const res = await fetch(
        'https://graph.microsoft.com/v1.0/me/messages?$top=30&$orderby=receivedDateTime desc&$select=id,conversationId,subject,from,receivedDateTime,hasAttachments,bodyPreview,body',
        { headers: { Authorization: `Bearer ${activeToken}` } },
      );
      if (res.status === 401 || res.status === 403) {
        clearCachedOutlookAccessToken();
        setOutlookToken(null);
        throw new Error(t.outlookSessionExpired);
      }
      if (!res.ok) throw new Error(`Microsoft Graph (${res.status})`);
      const data = (await res.json()) as {
        value?: Array<{
          id: string;
          conversationId?: string;
          subject?: string;
          from?: { emailAddress?: { name?: string; address?: string } };
          receivedDateTime?: string;
          hasAttachments?: boolean;
          bodyPreview?: string;
          body?: { contentType?: string; content?: string };
        }>;
      };

      const rawMessages = data.value || [];
      const items = await Promise.all(
        rawMessages.map(async (m): Promise<EmailCandidate | null> => {
          const senderAddr = m.from?.emailAddress?.address || '';
          const senderName = m.from?.emailAddress?.name || '';
          const fromDisplay = senderName && senderAddr ? `${senderName} <${senderAddr}>` : senderAddr || senderName || '-';
          const rawBody = m.body?.content || '';
          const bodyText =
            m.body?.contentType?.toLowerCase() === 'html'
              ? stripHtmlToText(rawBody).slice(0, 4000)
              : rawBody.replace(/\s+/g, ' ').trim().slice(0, 4000);

          let attachments: EmailCandidate['attachments'] = [];
          if (m.hasAttachments) {
            const attRes = await fetch(
              `https://graph.microsoft.com/v1.0/me/messages/${m.id}/attachments?$select=id,name,contentType,size,isInline`,
              { headers: { Authorization: `Bearer ${activeToken}` } },
            );
            if (attRes.status === 401 || attRes.status === 403) {
              clearCachedOutlookAccessToken();
              setOutlookToken(null);
              throw new Error(t.outlookSessionExpired);
            }
            if (attRes.ok) {
              const attJson = (await attRes.json()) as {
                value?: Array<{
                  id: string;
                  name?: string;
                  contentType?: string;
                  size?: number;
                }>;
              };
              attachments = (attJson.value || []).map((a) => {
                const fname = a.name || 'anexo.pdf';
                return {
                  attachmentId: a.id,
                  filename: fname,
                  mimeType: normalizeInvoiceMimeType(a.contentType, fname),
                  size: a.size || 0,
                };
              });
            }
          }

          const matchesInvoiceOrReceipt = isLikelyInvoiceOrReceiptEmail({
            subject: m.subject || '',
            snippet: m.bodyPreview || '',
            bodyText,
            from: fromDisplay,
            attachmentNames: attachments.map((a) => a.filename),
            keywordFilter,
          });
          if (!matchesInvoiceOrReceipt) return null;

          return {
            messageId: m.id,
            threadId: m.conversationId || m.id,
            provider: 'outlook' as const,
            subject: m.subject || '-',
            from: fromDisplay,
            date: normalizeEmailDateToIso(m.receivedDateTime),
            snippet: m.bodyPreview || bodyText.slice(0, 200),
            bodyText,
            attachments,
          };
        }),
      );

      const validOutlook = items.filter((it): it is EmailCandidate => Boolean(it));
      setCandidates(validOutlook);
      selectOnlyUnsynced(validOutlook);
      setStatusMsg(validOutlook.length === 0 ? t.noEmailsFoundMsg : `${validOutlook.length} ${t.realEmailsFoundSuffix}`);
      return validOutlook;
    } catch (err) {
      setError(err instanceof Error ? err.message : t.noEmailsFoundMsg);
      return [];
    } finally {
      setSearching(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getSelectedAttachment = (item: EmailCandidate) => {
    const pickedAttachmentId = selectedAttachmentByMsg[item.messageId];
    return (
      item.attachments.find((a) => a.attachmentId === pickedAttachmentId) ||
      item.attachments.find(
        (a) =>
          a.mimeType.includes('pdf') ||
          a.mimeType.startsWith('image/') ||
          /\.(pdf|png|jpg|jpeg|webp)$/i.test(a.filename),
      ) ||
      item.attachments[0]
    );
  };

  // Free native sync (0 AI tokens, deterministic receipt/invoice parser + SHA-256 + batch cap for Free tier)
  const runNativeFreeImport = async (chosenRaw: EmailCandidate[]) => {
    if (chosenRaw.length === 0) return;

    const chosen =
      isFreeLimitedNativeOnly && chosenRaw.length > FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT
        ? chosenRaw.slice(0, FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT)
        : chosenRaw;

    setProcessing(true);
    let importedCount = 0;
    let skippedDuplicate = 0;
    const batchInvoices: Invoice[] = [...existingInvoices];

    try {
      for (const item of chosen) {
        if (isEmailMessageAlreadySynced(item.provider, item.messageId, batchInvoices)) {
          skippedDuplicate += 1;
          continue;
        }

        const pdfOrImg = getSelectedAttachment(item);
        if (pdfOrImg && pdfOrImg.size > 0) {
          const uploadCheck = validateInvoiceUpload({
            sizeBytes: pdfOrImg.size,
            mimeType: normalizeInvoiceMimeType(pdfOrImg.mimeType, pdfOrImg.filename),
            filename: pdfOrImg.filename,
          });
          if (!uploadCheck.ok) {
            throw new Error(`${pdfOrImg.filename}: ${uploadCheck.reason}`);
          }
        }

        const hash = await computeSha256Hex(
          `${item.provider}|${item.messageId}|${pdfOrImg?.attachmentId || 'body-only'}`,
        );

        const candidateInv = parseEmailReceiptFree({
          provider: item.provider,
          messageId: item.messageId,
          from: item.from,
          subject: item.subject,
          date: item.date,
          snippet: item.snippet,
          bodyText: item.bodyText,
          filename: pdfOrImg?.filename,
          sha256Hash: hash,
          defaultCategory: t.defaultInvoiceCategory,
        });

        const dup = detectDuplicateInvoice(
          {
            vendor: candidateInv.vendor,
            invoiceNumber: candidateInv.invoiceNumber,
            issueDate: candidateInv.issueDate,
            totalAmount: candidateInv.totalAmount,
            sha256Hash: candidateInv.sha256Hash,
            emailRefTag: formatEmailSyncRefTag(item.provider, item.messageId),
          },
          batchInvoices,
        );

        if (dup.isDuplicate) {
          skippedDuplicate += 1;
        } else {
          await onSaveInvoice(candidateInv);
          batchInvoices.push(candidateInv);
          importedCount += 1;
        }
      }

      const capNote =
        isFreeLimitedNativeOnly && chosenRaw.length > FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT
          ? ` · ${t.emailFreeBatchLimitNotice}`
          : '';
      setStatusMsg(
        `${t.emailNoAiSavedMsg} ${importedCount} / ${chosen.length} (${skippedDuplicate} dup)${capNote}`,
      );
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : t.extractAiError);
    } finally {
      setProcessing(false);
    }
  };

  const handleRecordNativeNoAi = async () => {
    setError('');
    setStatusMsg('');
    const chosen = candidates.filter((c) => selectedIds.has(c.messageId));
    await runNativeFreeImport(chosen);
  };

  const runAiExtractionForItems = async (chosen: EmailCandidate[]) => {
    if (!quotaAllowed) {
      setError(quotaReason || t.emailNoQuotaErr);
      return;
    }
    if (chosen.length === 0) return;

    setProcessing(true);
    let importedCount = 0;
    let skippedDuplicate = 0;
    const batchInvoices: Invoice[] = [...existingInvoices];

    try {
      for (const item of chosen) {
        const refTag = formatEmailSyncRefTag(item.provider, item.messageId);

        // 1. Pre-AI message ID check to avoid wasting API tokens on already-synced emails
        if (isEmailMessageAlreadySynced(item.provider, item.messageId, batchInvoices)) {
          skippedDuplicate += 1;
          continue;
        }

        const pdfOrImg = getSelectedAttachment(item);
        const normalizedMime = normalizeInvoiceMimeType(
          pdfOrImg?.mimeType,
          pdfOrImg?.filename || `${item.subject}.pdf`,
        );

        if (pdfOrImg && pdfOrImg.size > 0) {
          const uploadCheck = validateInvoiceUpload({
            sizeBytes: pdfOrImg.size,
            mimeType: normalizedMime,
            filename: pdfOrImg.filename,
          });
          if (!uploadCheck.ok) {
            throw new Error(`${pdfOrImg.filename}: ${uploadCheck.reason}`);
          }
        }

        let base64Data: string | undefined = pdfOrImg?.inlineData;

        if (pdfOrImg && !base64Data && activeToken) {
          if (item.provider === 'gmail') {
            const attResult = await fetchGmailWithAutoRefresh(
              `https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.messageId}/attachments/${pdfOrImg.attachmentId}`,
              activeToken,
            );
            const attRes = attResult.resp;
            if (!attRes.ok) {
              throw new Error(`${t.emailAttachmentFetchErr} (${pdfOrImg.filename}: HTTP ${attRes.status})`);
            }
            const attData = (await attRes.json()) as { data?: string };
            if (attData.data) {
              base64Data = attData.data.replace(/-/g, '+').replace(/_/g, '/');
            }
          } else {
            const attRes = await fetch(
              `https://graph.microsoft.com/v1.0/me/messages/${item.messageId}/attachments/${pdfOrImg.attachmentId}`,
              { headers: { Authorization: `Bearer ${activeToken}` } },
            );
            if (attRes.status === 401 || attRes.status === 403) {
              clearCachedOutlookAccessToken();
              setOutlookToken(null);
              throw new Error(t.outlookSessionExpired);
            }
            if (!attRes.ok) {
              throw new Error(`${t.emailAttachmentFetchErr} (${pdfOrImg.filename}: HTTP ${attRes.status})`);
            }
            const attData = (await attRes.json()) as { contentBytes?: string };
            if (attData.contentBytes) {
              base64Data = attData.contentBytes;
            }
          }
        }

        const hash = await computeSha256Hex(
          base64Data || `${item.provider}|${item.messageId}|${item.subject}|${item.bodyText || item.snippet}`,
        );

        // 2. Pre-AI attachment SHA-256 duplicate check (0 AI tokens spent on identical forwarded PDFs!)
        const hashDup = detectDuplicateInvoice(
          {
            vendor: '',
            invoiceNumber: '',
            issueDate: '',
            totalAmount: 0,
            sha256Hash: hash,
            emailRefTag: refTag,
          },
          batchInvoices,
        );
        if (hashDup.isDuplicate) {
          skippedDuplicate += 1;
          continue;
        }

        const extracted = await onRunAiExtraction({
          base64Data,
          mimeType: base64Data ? normalizedMime : undefined,
          textContent: [
            `Provider: ${item.provider}`,
            `Subject: ${item.subject}`,
            `From: ${item.from}`,
            `Date: ${item.date}`,
            `Snippet: ${item.snippet}`,
            item.bodyText ? `Body:\n${item.bodyText}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
          filename: pdfOrImg?.filename || `${item.subject}.eml`,
          fileHash: hash,
          source: 'email',
        });

        const cur = (extracted.currency || 'EUR') as CurrencyCode;
        const sub = Number(extracted.subtotal ?? 0);
        const rate = Number(extracted.taxRate ?? 0);
        const tax = Number(extracted.taxAmount ?? Number(((sub * rate) / 100).toFixed(2)));
        const tot = Number(extracted.totalAmount ?? Number((sub + tax).toFixed(2)));
        const safeSummaryLines = extracted.lineItems?.map((l) => l.description).join(', ').slice(0, 1750) || item.subject.slice(0, 1750);

        const candidateInv: Invoice = {
          id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          userId: '',
          vendor: String(extracted.vendor || item.from).slice(0, 180),
          invoiceNumber: String(extracted.invoiceNumber || item.messageId.slice(0, 12)).slice(0, 80),
          issueDate: normalizeEmailDateToIso(String(extracted.issueDate || item.date || '')),
          type: extracted.type === 'income' ? 'income' : 'expense',
          category: String(extracted.category || `E-mail (${item.provider})`).slice(0, 80),
          currency: ['EUR', 'BRL', 'USD', 'GBP'].includes(cur) ? cur : 'EUR',
          subtotal: sub,
          taxRate: rate,
          taxAmount: tax,
          totalAmount: tot,
          eurEquivalent: convertCurrency(tot, cur, 'EUR'),
          sha256Hash: hash,
          status: 'pending',
          source: 'email',
          itemsSummary: `${safeSummaryLines} ${refTag}`.trim().slice(0, 2000),
          lineItems: extracted.lineItems,
        };

        const dup = detectDuplicateInvoice(
          {
            vendor: candidateInv.vendor,
            invoiceNumber: candidateInv.invoiceNumber,
            issueDate: candidateInv.issueDate,
            totalAmount: candidateInv.totalAmount,
            sha256Hash: candidateInv.sha256Hash,
            emailRefTag: refTag,
          },
          batchInvoices,
        );

        if (dup.isDuplicate) {
          skippedDuplicate += 1;
        } else {
          await onSaveInvoice(candidateInv, extracted.lineItems);
          if (base64Data && pdfOrImg) {
            await saveInvoiceAttachment({
              invoiceId: candidateInv.id,
              filename: pdfOrImg.filename,
              mimeType: normalizedMime,
              dataUrl: `data:${normalizedMime};base64,${base64Data}`,
              sizeBytes: pdfOrImg.size || Math.ceil((base64Data.length * 3) / 4),
              savedAt: new Date().toISOString(),
            });
          }
          batchInvoices.push(candidateInv);
          importedCount += 1;
        }
      }

      setStatusMsg(
        `${t.emailAiDoneMsg} ${importedCount} / ${chosen.length} (${skippedDuplicate} dup).`,
      );
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : t.extractAiError);
    } finally {
      setProcessing(false);
    }
  };

  const handleExtractSelected = async () => {
    setError('');
    setStatusMsg('');
    const chosen = candidates.filter((c) => selectedIds.has(c.messageId));
    await runAiExtractionForItems(chosen);
  };

  // One-click "Sync Invoices & Receipts": fetches if empty, filters out synced/duplicates, uses AI if quota allowed or Free Native Parser otherwise
  const handleOneClickSync = async () => {
    setError('');
    setStatusMsg('');
    let currentList = candidates;
    if (currentList.length === 0) {
      currentList = await handleSearchInvoices();
    }
    if (currentList.length === 0) return;

    const unsynced = currentList.filter(
      (c) => !isEmailMessageAlreadySynced(c.provider, c.messageId, existingInvoices),
    );
    if (unsynced.length === 0) {
      setStatusMsg(`${t.emailNoAiSavedMsg} 0 / ${currentList.length} (${currentList.length} dup)`);
      return;
    }

    if (quotaAllowed) {
      await runAiExtractionForItems(unsynced);
    } else {
      await runNativeFreeImport(unsynced);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.emailScannerTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.emailScannerSubtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
            {(['gmail', 'outlook'] as EmailProvider[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setProvider(p);
                  setCandidates([]);
                  setSelectedIds(new Set());
                  setError('');
                  setStatusMsg('');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  provider === p
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {p === 'gmail' ? 'Gmail' : 'Outlook'}
              </button>
            ))}
          </div>
        </div>

        {/* Active API / Plan Mode Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 min-w-0">
            <KeyRound className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <span className="font-medium truncate">{apiModeLabel}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.emailSkipDuplicateHint}
            </span>
            {!quotaAllowed && onOpenBilling && (
              <button
                type="button"
                onClick={onOpenBilling}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                {t.byokSaveBtn} / {t.planWord}
              </button>
            )}
          </div>
        </div>

        {!canAutoSyncEmail && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  {t.emailAutoSyncLockedTitle}
                </p>
                <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                  {t.emailAutoSyncLockedDesc}
                </p>
              </div>
            </div>
            {onOpenBilling && (
              <button
                type="button"
                onClick={onOpenBilling}
                className="min-h-[38px] px-3.5 py-2 text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {t.navBilling}
              </button>
            )}
          </div>
        )}

        {demoAvailable && !activeToken && (
          <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900 text-xs text-indigo-900 dark:text-indigo-200">
            {t.demoEmailNotice}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input
            id="eml-upload-input"
            ref={emlInputRef}
            type="file"
            multiple
            accept=".eml,message/rfc822,.pdf,application/pdf,.txt"
            className="sr-only"
            onChange={handleAttachEmlFiles}
          />

          {demoAvailable && (
            <button
              type="button"
              disabled={searching || processing}
              onClick={handleLoadSyntheticDemo}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-60 text-left leading-snug sm:whitespace-nowrap max-w-full"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${searching ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="break-words">{t.loadSyntheticEmailsBtn}</span>
            </button>
          )}

          {canAutoSyncEmail && !activeToken && provider === 'gmail' && (
            <button
              type="button"
              onClick={handleConnectGoogle}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap max-w-full ${
                demoAvailable
                  ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  : 'text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800'
              }`}
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.emailScannerTitle} · {t.connectGmailBtn}</span>
            </button>
          )}

          {canAutoSyncEmail && !activeToken && provider === 'outlook' && (
            <button
              type="button"
              onClick={handleConnectOutlook}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap max-w-full ${
                demoAvailable
                  ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  : 'text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800'
              }`}
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.emailScannerTitle} · {t.connectOutlookBtn}</span>
            </button>
          )}

          {canAutoSyncEmail && activeToken && (
            <>
              <button
                type="button"
                disabled={searching || processing}
                onClick={() => void handleSearchInvoices()}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${searching ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>
                  {searching
                    ? t.searchingBtn
                    : `${t.searchRealEmailsBtn} (${provider === 'gmail' ? 'Gmail' : 'Outlook'})`}
                </span>
              </button>

              <button
                type="button"
                disabled={searching || processing}
                onClick={handleOneClickSync}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{processing ? t.emailSyncingBtn : t.emailSyncNewBtn}</span>
              </button>
            </>
          )}

          <label
            htmlFor="eml-upload-input"
            className="min-h-[40px] cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.emailAttachEmlBtn}</span>
          </label>

          <a
            href={`mailto:?subject=${encodeURIComponent('EuroLedger · Fatura / Invoice')}&body=${encodeURIComponent(
              existingInvoices[0]
                ? `Fatura: ${existingInvoices[0].vendor} (${existingInvoices[0].invoiceNumber}) - ${existingInvoices[0].totalAmount} ${existingInvoices[0].currency} (${existingInvoices[0].issueDate})`
                : 'EuroLedger',
            )}`}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.emailSendBtn}</span>
          </a>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
            <input
              type="search"
              aria-label={t.emailSearchAria}
              value={keywordFilter}
              onChange={(e) => setKeywordFilter(e.target.value)}
              placeholder={t.emailSearchPlaceholder}
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {statusMsg && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {visibleCandidates.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {selectedIds.size} / {visibleCandidates.length} {t.selectedOfTotalLabel}
              </span>
              <button
                type="button"
                onClick={() => selectOnlyUnsynced(visibleCandidates)}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                {t.emailSelectNewOnlyBtn}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectedIds.size === 0 || processing}
                onClick={handleRecordNativeNoAi}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
              >
                <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.importNativeNoAiBtn}</span>
              </button>
              <button
                type="button"
                disabled={selectedIds.size === 0 || processing || !quotaAllowed}
                onClick={handleExtractSelected}
                title={!quotaAllowed ? quotaReason || t.emailNoQuotaErr : undefined}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {processing
                    ? t.extractingSelectedBtn
                    : `${t.extractSelectedAiBtn} (${selectedIds.size})`}
                </span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleCandidates.map((c) => {
              const alreadySynced = syncedMessageIds.has(c.messageId);
              const checked = selectedIds.has(c.messageId);
              const selectedAttId = selectedAttachmentByMsg[c.messageId] || c.attachments[0]?.attachmentId;
              return (
                <div
                  key={c.messageId}
                  className={`p-4 space-y-2 ${
                    alreadySynced
                      ? 'bg-slate-50/70 dark:bg-slate-900/40 opacity-75'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(c.messageId)}
                      className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-white break-words">
                          {c.subject}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          {alreadySynced && (
                            <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                              {t.emailAlreadySyncedBadge}
                            </span>
                          )}
                          {c.messageId.startsWith('demo-') && (
                            <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
                              {t.syntheticBadge}
                            </span>
                          )}
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {c.date.slice(0, 16)}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                        {c.from}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {c.snippet}
                      </p>
                    </div>
                  </label>

                  {c.attachments.length > 0 && (
                    <div className="pl-6 sm:pl-7 space-y-1">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.selectedAttachmentsHint}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {c.attachments.map((att) => (
                          <button
                            key={att.attachmentId}
                            type="button"
                            onClick={() =>
                              setSelectedAttachmentByMsg((prev) => ({
                                ...prev,
                                [c.messageId]: att.attachmentId,
                              }))
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors max-w-full ${
                              selectedAttId === att.attachmentId
                                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Paperclip className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{att.filename}</span>
                            <span className="text-[10px] font-mono opacity-75 shrink-0">
                              {Math.max(1, Math.round(att.size / 1024))} KB
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {visibleCandidates.length === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-10 text-center space-y-2">
          <CheckSquare className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {t.emailReadyTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {activeToken ? t.emailReadyConnectedDesc : t.emailReadyIdleDesc}
          </p>
        </div>
      )}
    </div>
  );
};
