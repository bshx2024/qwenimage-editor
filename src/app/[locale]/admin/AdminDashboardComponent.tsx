'use client'
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { signIn, useSession } from 'next-auth/react';
import {
  ChartBarIcon,
  UsersIcon,
  PhotoIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  ArrowTopRightOnSquareIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  CpuChipIcon,
  SparklesIcon,
  ArrowPathIcon,
  KeyIcon,
  ClipboardDocumentCheckIcon,
  DocumentDuplicateIcon,
  LinkIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';
import { getCountryFlag } from '~/libs/geoip';

interface AdminDashboardProps {
  locale?: string;
}

export default function AdminDashboardComponent({ locale = 'en' }: AdminDashboardProps) {
  const { data: session } = useSession();

  // Authentication State
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [adminType, setAdminType] = useState<string | null>(null);
  const [adminIdentifier, setAdminIdentifier] = useState<string | null>(null);

  // Login Form State
  const [loginMode, setLoginMode] = useState<'password' | 'google'>('password');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>('');

  // Dashboard Tabs
  const [activeTab, setActiveTab] = useState<
    'overview' | 'users' | 'works' | 'subscriptions' | 'funnel' | 'ai-engine' | 'sensitive' | 'config' | 'bot-monitor' | 'survey'
  >('overview');

  // Bot & Visitor Monitor Data
  const [monitorData, setMonitorData] = useState<{ botRows: any[]; visitorRows: any[] } | null>(null);
  const [monitorLoading, setMonitorLoading] = useState<boolean>(false);

  // User Surveys Data
  const [surveyData, setSurveyData] = useState<any>(null);
  const [surveyLoading, setSurveyLoading] = useState<boolean>(false);

  // Payment Funnel Telemetry Data
  const [funnelData, setFunnelData] = useState<any>(null);
  const [funnelLoading, setFunnelLoading] = useState<boolean>(false);

  // Overview Data
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState<boolean>(false);

  // Users Data
  const [users, setUsers] = useState<any[]>([]);
  const [userPage, setUserPage] = useState<number>(1);
  const [userTotalPages, setUserTotalPages] = useState<number>(1);
  const [userSearch, setUserSearch] = useState<string>('');
  const [usersLoading, setUsersLoading] = useState<boolean>(false);
  const [creditModalUser, setCreditModalUser] = useState<any>(null);
  const [creditAmount, setCreditAmount] = useState<number>(10);
  const [creditMode, setCreditMode] = useState<'add' | 'set'>('add');
  const [isUpdatingCredit, setIsUpdatingCredit] = useState<boolean>(false);
  const [isCompensating, setIsCompensating] = useState<boolean>(false);
  const [deleteModalUser, setDeleteModalUser] = useState<any>(null);
  const [isDeletingUser, setIsDeletingUser] = useState<boolean>(false);

  // Works Data
  const [works, setWorks] = useState<any[]>([]);
  const [workPage, setWorkPage] = useState<number>(1);
  const [workTotalPages, setWorkTotalPages] = useState<number>(1);
  const [workSearch, setWorkSearch] = useState<string>('');
  const [workTaskType, setWorkTaskType] = useState<string>('all');
  const [workPublicFilter, setWorkPublicFilter] = useState<string>('all');
  const [worksLoading, setWorksLoading] = useState<boolean>(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [isCleaning, setIsCleaning] = useState<boolean>(false);

  // Subscriptions & Payment Orders Data
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [subsLoading, setSubsLoading] = useState<boolean>(false);
  const [paymentOrders, setPaymentOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);

  // Payment Gateway Settings State
  const [paymentSubTab, setPaymentSubTab] = useState<'config' | 'orders' | 'subscriptions'>('config');
  const [paymentSettings, setPaymentSettings] = useState<{
    paymentGateway: 'waffo' | 'stripe';
    waffoEnv: 'prod' | 'test';
    waffoMerchantId: string;
    waffoPrivateKey: string;
    waffoWebhookSecret: string;
    waffoStarterLink: string;
    waffoProLink: string;
    waffoMegaLink: string;
    waffoProductStarter: string;
    waffoProductMonthly: string;
    waffoProductYearly: string;
    stripePublishableKey: string;
    stripeSecretKey: string;
    stripeWebhookSecret: string;
  }>({
    paymentGateway: 'waffo',
    waffoEnv: 'prod',
    waffoMerchantId: '',
    waffoPrivateKey: '',
    waffoWebhookSecret: '',
    waffoStarterLink: '',
    waffoProLink: '',
    waffoMegaLink: '',
    waffoProductStarter: '',
    waffoProductMonthly: '',
    waffoProductYearly: '',
    stripePublishableKey: '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
  });
  const [paymentSettingsLoading, setPaymentSettingsLoading] = useState<boolean>(false);
  const [isSavingPayment, setIsSavingPayment] = useState<boolean>(false);
  const [isTestingWaffo, setIsTestingWaffo] = useState<boolean>(false);
  const [waffoTestStatus, setWaffoTestStatus] = useState<{ success: boolean; message?: string; error?: string } | null>(null);
  const [showWaffoKey, setShowWaffoKey] = useState<boolean>(false);
  const [showStripeKey, setShowStripeKey] = useState<boolean>(false);
  const [copiedWebhook, setCopiedWebhook] = useState<boolean>(false);

  // AI Provider & Multi-Channel Settings State
  const [aiSettings, setAiSettings] = useState<{
    provider: 'kie' | 'bailian' | 'replicate';
    kieApiKey: string;
    kieBaseUrl: string;
    bailianApiKey: string;
    bailianBaseUrl: string;
    bailianModel: string;
    replicateToken: string;
    seeApiKey?: string;
  }>({
    provider: 'kie',
    kieApiKey: '',
    kieBaseUrl: 'https://api.kie.ai',
    bailianApiKey: '',
    bailianBaseUrl: 'https://dashscope.aliyuncs.com',
    bailianModel: 'wanx2.1-t2i-turbo',
    replicateToken: '',
    seeApiKey: '',
  });
  const [aiSettingsLoading, setAiSettingsLoading] = useState<boolean>(false);
  const [isSavingAI, setIsSavingAI] = useState<boolean>(false);
  const [isTestingKie, setIsTestingKie] = useState<boolean>(false);
  const [kieTestStatus, setKieTestStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [showKieApiKey, setShowKieApiKey] = useState<boolean>(false);
  const [isTestingBailian, setIsTestingBailian] = useState<boolean>(false);
  const [bailianTestStatus, setBailianTestStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [isTestingSeeApi, setIsTestingSeeApi] = useState<boolean>(false);
  const [seeApiTestStatus, setSeeApiTestStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [showSeeApiKey, setShowSeeApiKey] = useState<boolean>(false);

  // Sensitive Words Data
  const [sensitiveWords, setSensitiveWords] = useState<any[]>([]);
  const [newWord, setNewWord] = useState<string>('');
  const [newWordLevel, setNewWordLevel] = useState<string>('1');
  const [sensitiveLoading, setSensitiveLoading] = useState<boolean>(false);

  // Global Notification Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(
    null
  );

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Check auth on load
  const checkAuth = async () => {
    setAuthChecking(true);
    try {
      const res = await fetch(`/api/admin/auth`);
      const data = await res.json();
      if (data.authenticated) {
        setIsAuthenticated(true);
        setAdminType(data.adminType);
        setAdminIdentifier(data.identifier);
      } else {
        setIsAuthenticated(false);
      }
    } catch (e) {
      setIsAuthenticated(false);
    } finally {
      setAuthChecking(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  // Fetch data when activeTab changes
  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeTab === 'overview') fetchStats();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'works') fetchWorks();
    if (activeTab === 'subscriptions') fetchSubscriptions();
    if (activeTab === 'ai-engine') fetchAISettings();
    if (activeTab === 'sensitive') fetchSensitiveWords();
    if (activeTab === 'bot-monitor') loadMonitorData();
    if (activeTab === 'survey') fetchSurveyData();
    if (activeTab === 'funnel') fetchFunnelData();
  }, [activeTab, isAuthenticated]);

  const fetchFunnelData = async () => {
    setFunnelLoading(true);
    try {
      const res = await fetch('/api/admin/funnel');
      const data = await res.json();
      if (data.ok && data.data) {
        setFunnelData(data.data);
      }
    } catch (err: any) {
      console.warn('fetchFunnelData error:', err);
    } finally {
      setFunnelLoading(false);
    }
  };

  const fetchSurveyData = async () => {
    setSurveyLoading(true);
    try {
      const res = await fetch('/api/admin/survey');
      const data = await res.json();
      if (data.ok && data.data) {
        setSurveyData(data.data);
      }
    } catch (err: any) {
      console.warn('fetchSurveyData error:', err);
    } finally {
      setSurveyLoading(false);
    }
  };

  const loadMonitorData = async () => {
    setMonitorLoading(true);
    try {
      const res = await fetch('/api/admin/bot-monitor/stats');
      const data = await res.json();
      if (data.ok) {
        setMonitorData(data.data);
      }
    } catch (err: any) {
      console.warn('loadMonitorData error:', err);
    } finally {
      setMonitorLoading(false);
    }
  };

  // Login handler
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) return;
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const res = await fetch(`/api/admin/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', password: passwordInput }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        setAdminType(data.adminType);
        setAdminIdentifier(data.identifier);
        showToast('Successfully logged in as Master Admin.');
      } else {
        setLoginError(data.message || 'Login failed. Please check password.');
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Network error.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleVerify = async () => {
    setIsLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch(`/api/admin/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'google_verify' }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        setAdminType(data.adminType);
        setAdminIdentifier(data.identifier);
        showToast(`Welcome back, ${data.identifier}!`);
      } else {
        setLoginError(data.message || 'Google account not authorized.');
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Google verification failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`/api/admin/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      setIsAuthenticated(false);
      setAdminType(null);
      setAdminIdentifier(null);
      showToast('Logged out of Admin Console.');
    } catch (e) {
      console.error(e);
    }
  };

  // Stats Fetcher
  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetch(`/api/admin/stats`);
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      } else if (data.error) {
        showToast(`Overview Stats: ${data.error}`, 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast(`Stats request failed: ${e?.message}`, 'error');
    } finally {
      setStatsLoading(false);
    }
  };

  // Users Fetcher
  const fetchUsers = async (page = userPage, query = userSearch) => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '15',
        search: query,
      });
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
        setUserPage(data.pagination.page);
        setUserTotalPages(data.pagination.totalPages);
      } else if (data.error) {
        showToast(`Users: ${data.error}`, 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast(`Users request failed: ${e?.message}`, 'error');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleSaveCredits = async () => {
    if (!creditModalUser) return;
    setIsUpdatingCredit(true);
    try {
      const res = await fetch(`/api/admin/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'adjust_credits',
          userId: creditModalUser.user_id,
          amount: creditAmount,
          mode: creditMode,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Credits updated for ${creditModalUser.email || creditModalUser.name}`);
        setCreditModalUser(null);
        fetchUsers();
      } else {
        showToast(data.error || 'Failed to update credits', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error updating credits', 'error');
    } finally {
      setIsUpdatingCredit(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteModalUser) return;
    setIsDeletingUser(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_user',
          userId: deleteModalUser.user_id,
          email: deleteModalUser.email,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`User ${deleteModalUser.email || deleteModalUser.name} permanently deleted.`);
        setDeleteModalUser(null);
        fetchUsers();
        fetchStats();
      } else {
        showToast(data.error || 'Failed to delete user.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error deleting user.', 'error');
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleCompensateZeroUsers = async () => {
    if (!window.confirm('Are you sure you want to grant 1 trial credit to all registered users who currently have 0 credits and 0 generated works?')) {
      return;
    }
    setIsCompensating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'compensate_zero_credit_users',
          amount: 1,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Trial credits granted successfully!');
        fetchUsers();
      } else {
        showToast(data.error || 'Failed to compensate users', 'error');
      }
    } catch (e: any) {
      showToast(e?.message || 'Compensation request failed', 'error');
    } finally {
      setIsCompensating(false);
    }
  };

  // Works Fetcher
  const fetchWorks = async (
    page = workPage,
    query = workSearch,
    task = workTaskType,
    pub = workPublicFilter
  ) => {
    setWorksLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '18',
        search: query,
        task_type: task,
        is_public: pub,
      });
      const res = await fetch(`/api/admin/works?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setWorks(data.works);
        setWorkPage(data.pagination.page);
        setWorkTotalPages(data.pagination.totalPages);
      } else if (data.error) {
        showToast(`Works: ${data.error}`, 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast(`Works request failed: ${e?.message}`, 'error');
    } finally {
      setWorksLoading(false);
    }
  };

  const handleTogglePublicWork = async (uid: string, currentPublic: boolean) => {
    try {
      const res = await fetch(`/api/admin/works`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_public',
          uid,
          isPublic: !currentPublic,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message);
        setWorks((prev) =>
          prev.map((w) => (w.uid === uid ? { ...w, is_public: !currentPublic } : w))
        );
      }
    } catch (e) {
      showToast('Failed to toggle public state', 'error');
    }
  };

  const handleDeleteWork = async (uid: string) => {
    if (!confirm('Are you sure you want to delete/hide this work?')) return;
    try {
      const res = await fetch(`/api/admin/works`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', uid }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message);
        setWorks((prev) => prev.filter((w) => w.uid !== uid));
      }
    } catch (e) {
      showToast('Failed to delete work', 'error');
    }
  };

  const handleRunCleanup = async () => {
    if (!confirm('Run Automated Storage & Retention Cleanup now?\n\nThis will remove:\n• Expired Replicate links (>4h)\n• Free user creations older than 7 days\n• Failed tasks older than 24 hours')) return;
    setIsCleaning(true);
    try {
      const res = await fetch(`/api/admin/cleanup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.ok) {
        showToast(
          `Cleanup finished! Expired Replicate: ${data.stats?.cleanedExpiredReplicateWorks ?? 0}, Free (>7d): ${data.stats?.cleanedFreeWorks ?? 0}, Failed: ${data.stats?.cleanedFailedWorks ?? 0}`
        );
        fetchWorks(workPage, workSearch, workTaskType, workPublicFilter);
      } else {
        showToast(data.error || 'Cleanup failed', 'error');
      }
    } catch (e: any) {
      showToast('Cleanup request failed: ' + e?.message, 'error');
    } finally {
      setIsCleaning(false);
    }
  };

  // Orders Fetcher (Waffo & Stripe)
  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch(`/api/admin/orders`);
      const data = await res.json();
      if (data.success) {
        setPaymentOrders(data.orders || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOrdersLoading(false);
    }
  };

  // Subscriptions Fetcher
  const fetchSubscriptions = async () => {
    setSubsLoading(true);
    fetchOrders();
    fetchPaymentSettings();
    try {
      const res = await fetch(`/api/admin/subscriptions`);
      const data = await res.json();
      if (data.success) {
        setSubscriptions(data.subscriptions);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubsLoading(false);
    }
  };

  // Payment Gateway Settings Fetcher & Handlers
  const fetchPaymentSettings = async () => {
    setPaymentSettingsLoading(true);
    setWaffoTestStatus(null);
    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      if (data.success && data.paymentSettings) {
        setPaymentSettings(data.paymentSettings);
      }
    } catch (e) {
      console.error('Error fetching payment settings:', e);
    } finally {
      setPaymentSettingsLoading(false);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPayment(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_payment',
          paymentSettings,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Payment gateway settings saved to database!');
      } else {
        showToast(data.error || 'Failed to save payment settings', 'error');
      }
    } catch (e: any) {
      showToast(e?.message || 'Network error saving payment settings', 'error');
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleTestWaffo = async () => {
    if (!paymentSettings.waffoMerchantId?.trim()) {
      showToast('Please enter a Waffo Merchant ID first (e.g. MER_xxx).', 'error');
      return;
    }
    setIsTestingWaffo(true);
    setWaffoTestStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_waffo',
          merchantId: paymentSettings.waffoMerchantId,
          privateKey: paymentSettings.waffoPrivateKey,
          environment: paymentSettings.waffoEnv,
        }),
      });
      const data = await res.json();
      setWaffoTestStatus(data);
      if (data.success) {
        showToast('Waffo credentials verified successfully!');
      } else {
        showToast(data.error || 'Waffo verification failed', 'error');
      }
    } catch (e: any) {
      showToast(e?.message || 'Network error verifying Waffo', 'error');
    } finally {
      setIsTestingWaffo(false);
    }
  };

  // AI Settings Fetcher
  const fetchAISettings = async () => {
    setAiSettingsLoading(true);
    setBailianTestStatus(null);
    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      if (data.success && data.settings) {
        setAiSettings(data.settings);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiSettingsLoading(false);
    }
  };

  const handleSaveAISettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAI(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          ...aiSettings,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'AI Engine settings saved to database!');
      } else {
        showToast(data.error || 'Failed to save AI settings', 'error');
      }
    } catch (e: any) {
      showToast(e?.message || 'Network error saving settings', 'error');
    } finally {
      setIsSavingAI(false);
    }
  };

  const handleTestKie = async () => {
    if (!aiSettings.kieApiKey?.trim()) {
      showToast('Please enter a KIE AI API Key first to test.', 'error');
      return;
    }
    setIsTestingKie(true);
    setKieTestStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_kie',
          apiKey: aiSettings.kieApiKey,
          baseUrl: aiSettings.kieBaseUrl,
        }),
      });
      const data = await res.json();
      setKieTestStatus(data);
      if (data.success) {
        showToast('KIE AI API Key verified! Connection healthy.');
      } else {
        showToast(data.message || 'KIE AI Verification failed.', 'error');
      }
    } catch (e: any) {
      setKieTestStatus({ success: false, message: e?.message || 'Connection test failed' });
    } finally {
      setIsTestingKie(false);
    }
  };

  const handleTestBailian = async () => {
    if (!aiSettings.bailianApiKey?.trim()) {
      showToast('Please enter an API Key first to test.', 'error');
      return;
    }
    setIsTestingBailian(true);
    setBailianTestStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_bailian',
          apiKey: aiSettings.bailianApiKey,
          baseUrl: aiSettings.bailianBaseUrl,
        }),
      });
      const data = await res.json();
      setBailianTestStatus(data);
      if (data.success) {
        showToast('Bailian API Key verified! Connection healthy.');
      } else {
        showToast(data.message || 'Verification failed.', 'error');
      }
    } catch (e: any) {
      setBailianTestStatus({ success: false, message: e?.message || 'Connection test failed' });
    } finally {
      setIsTestingBailian(false);
    }
  };

  const handleTestSeeApi = async () => {
    if (!aiSettings.seeApiKey?.trim()) {
      showToast('Please enter a SeeAPI Key first to test.', 'error');
      return;
    }
    setIsTestingSeeApi(true);
    setSeeApiTestStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_seeapi',
          apiKey: aiSettings.seeApiKey,
        }),
      });
      const data = await res.json();
      setSeeApiTestStatus(data);
      if (data.success) {
        showToast('SeeAPI Key verified! NSFW Filter connection healthy.');
      } else {
        showToast(data.message || 'SeeAPI verification failed.', 'error');
      }
    } catch (e: any) {
      setSeeApiTestStatus({ success: false, message: e?.message || 'Connection test failed' });
    } finally {
      setIsTestingSeeApi(false);
    }
  };

  // Sensitive Words Fetcher
  const fetchSensitiveWords = async () => {
    setSensitiveLoading(true);
    try {
      const res = await fetch(`/api/admin/sensitive`);
      const data = await res.json();
      if (data.success) {
        setSensitiveWords(data.words);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSensitiveLoading(false);
    }
  };

  const handleAddSensitiveWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    try {
      const res = await fetch(`/api/admin/sensitive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', word: newWord.trim(), level: newWordLevel }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Added word: "${newWord}"`);
        setNewWord('');
        fetchSensitiveWords();
      }
    } catch (e) {
      showToast('Failed to add word', 'error');
    }
  };

  const handleDeleteSensitiveWord = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/sensitive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Sensitive word removed');
        setSensitiveWords((prev) => prev.filter((w) => w.id !== id));
      }
    } catch (e) {
      showToast('Failed to remove word', 'error');
    }
  };

  // ----------------------------------------------------
  // Render: Loading Screen
  // ----------------------------------------------------
  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <ArrowPathIcon className="w-8 h-8 text-cyan-400 animate-spin" />
          <span className="text-sm font-medium tracking-wide">Checking Webmaster Authorization...</span>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Render: Login Screen (Dual Authentication)
  // ----------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center px-4 relative overflow-hidden">
        {/* Glow Background */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-r from-cyan-600/20 via-indigo-600/20 to-purple-600/20 blur-[130px] rounded-full pointer-events-none" />

        <div className="w-full max-w-md relative z-10">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 backdrop-blur-2xl p-7 sm:p-8 shadow-2xl">
            {/* Header */}
            <div className="text-center space-y-2 mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 mb-1">
                <ShieldCheckIcon className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                Master Admin Console
              </h1>
              <p className="text-xs text-slate-400">
                Qwen Image Editor Webmaster Studio
              </p>
            </div>

            {/* Auth Method Selector Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950/80 border border-slate-800/80 mb-6">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('password');
                  setLoginError('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  loginMode === 'password'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Master Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('google');
                  setLoginError('');
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  loginMode === 'google'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Google Whitelist
              </button>
            </div>

            {/* Error Message */}
            {loginError && (
              <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-start gap-2">
                <ExclamationTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            {/* Mode 1: Master Password Login */}
            {loginMode === 'password' && (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Administrator Master Password
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter ADMIN_PASSWORD..."
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/90 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition-all"
                    />
                    <KeyIcon className="w-5 h-5 text-slate-500 absolute right-3.5 top-3.5 pointer-events-none" />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500 text-right">
                    Authorized webmasters only
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isLoggingIn ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <span>Access Admin Console</span>
                  )}
                </button>
              </form>
            )}

            {/* Mode 2: Google Whitelist Login */}
            {loginMode === 'google' && (
              <div className="space-y-4 text-center">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Log in with your Google account. Access will be granted if your email is present in the <code className="text-cyan-300">ADMIN_EMAILS</code> configuration.
                </p>

                {session?.user ? (
                  <div className="p-3 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-300">
                    Currently signed in as:{' '}
                    <strong className="text-white">{session.user.email}</strong>
                  </div>
                ) : null}

                <div className="space-y-2">
                  {session?.user ? (
                    <button
                      type="button"
                      onClick={handleGoogleVerify}
                      disabled={isLoggingIn}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {isLoggingIn ? (
                        <>
                          <ArrowPathIcon className="w-4 h-4 animate-spin" />
                          <span>Verifying Whitelist...</span>
                        </>
                      ) : (
                        <span>Verify & Enter Console</span>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => signIn('google')}
                      className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-all cursor-pointer"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>Sign in with Google</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Back to Homepage */}
            <div className="mt-6 pt-4 border-t border-slate-800/80 text-center">
              <Link
                href={`/${locale}`}
                className="text-xs text-slate-400 hover:text-cyan-400 transition-colors inline-flex items-center gap-1.5"
              >
                <span>← Return to Public Website</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Render: Authenticated Admin Dashboard
  // ----------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md border animate-fade-in ${
            toastMessage.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          {toastMessage.text}
        </div>
      )}

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-black text-base shadow-md shadow-cyan-500/20">
              Q
            </div>
            <div>
              <div className="text-sm font-extrabold text-white tracking-tight flex items-center gap-2">
                <span>Qwen Master Console</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Logged in as:{' '}
                <strong className="text-cyan-300 font-semibold">{adminIdentifier}</strong>{' '}
                <span className="text-slate-500">({adminType})</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/${locale}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
            >
              <span>View Site</span>
              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 text-slate-400" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10 hover:border-rose-500/40 transition-colors cursor-pointer"
            >
              <ArrowRightOnRectangleIcon className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout (Sidebar + Content) */}
      <div className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar Tabs */}
          <aside className="w-full md:w-60 shrink-0">
            <nav className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-900/50 p-2 backdrop-blur-md sticky top-22">
              {[
                { id: 'overview', name: 'Overview', icon: ChartBarIcon },
                { id: 'users', name: 'Users & Credits', icon: UsersIcon },
                { id: 'works', name: 'Works & Gallery', icon: PhotoIcon },
                { id: 'subscriptions', name: 'Payment & Gateways', icon: CreditCardIcon },
                { id: 'funnel', name: 'Payment Funnel', icon: ChartBarIcon },
                { id: 'survey', name: 'User Surveys', icon: ClipboardDocumentCheckIcon },
                { id: 'ai-engine', name: 'AI Models & Bailian', icon: SparklesIcon },
                { id: 'bot-monitor', name: 'Crawlers & Visitors', icon: CpuChipIcon },
                { id: 'sensitive', name: 'Sensitive Words', icon: ShieldCheckIcon },
                { id: 'config', name: 'Environment', icon: Cog6ToothIcon },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 text-cyan-300 shadow-md shadow-cyan-500/5'
                        : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Content Area */}
          <main className="flex-1 min-w-0">
            {/* ---------------------------------------------------- */}
            {/* TAB 1: OVERVIEW */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white tracking-tight">System Overview</h2>
                  <button
                    onClick={fetchStats}
                    disabled={statsLoading}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    <ArrowPathIcon className={`w-3.5 h-3.5 ${statsLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh Metrics</span>
                  </button>
                </div>

                {/* 4 Metric Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                      <span>Total Users</span>
                      <UsersIcon className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-white">
                      {stats ? stats.metrics.totalUsers : '--'}
                    </div>
                    <div className="text-[11px] text-emerald-400 mt-1">
                      +{stats ? stats.metrics.todayUsers : 0} registered today
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                      <span>Generated Works</span>
                      <PhotoIcon className="w-4 h-4 text-indigo-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-white">
                      {stats ? stats.metrics.totalWorks : '--'}
                    </div>
                    <div className="text-[11px] text-cyan-400 mt-1">
                      +{stats ? stats.metrics.todayWorks : 0} created today
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                      <span>Active Subscriptions</span>
                      <CreditCardIcon className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-white">
                      {stats ? stats.metrics.activeSubscriptions : '--'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">Stripe paying subscribers</div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                      <span>Credits Pool</span>
                      <SparklesIcon className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-white">
                      {stats ? stats.metrics.totalCreditsPool : '--'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">Total points in user balances</div>
                  </div>
                </div>

                {/* System Services Health Matrix */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md">
                  <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    <CpuChipIcon className="w-4 h-4 text-cyan-400" />
                    <span>Cloud Services & Gateway Health</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {stats?.systemHealth &&
                      Object.entries(stats.systemHealth).map(([service, info]: [string, any]) => (
                        <div
                          key={service}
                          className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 flex items-start justify-between"
                        >
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
                              {service}
                            </span>
                            <span className="text-[11px] text-slate-400">{info.message}</span>
                          </div>
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${
                              info.status === 'healthy'
                                ? 'bg-emerald-400 shadow-sm shadow-emerald-400'
                                : info.status === 'warning'
                                ? 'bg-amber-400 shadow-sm shadow-amber-400'
                                : 'bg-slate-600'
                            }`}
                          />
                        </div>
                      ))}
                  </div>
                </div>

                {/* Recent Works Grid */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-white">Latest Generated Creations</h3>
                    <button
                      onClick={() => setActiveTab('works')}
                      className="text-xs text-cyan-400 hover:underline"
                    >
                      View All Works →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {stats?.recentWorks?.map((w: any) => {
                      let outputImg = '';
                      if (Array.isArray(w.output_url)) {
                        outputImg = w.output_url[0] || '';
                      } else if (typeof w.output_url === 'string') {
                        try {
                          const parsed = JSON.parse(w.output_url);
                          outputImg = Array.isArray(parsed) ? (parsed[0] || '') : (parsed || '');
                        } catch {
                          outputImg = w.output_url;
                        }
                      }
                      if (typeof outputImg === 'string' && (outputImg.startsWith('ark:') || outputImg.startsWith('bailian:'))) {
                        outputImg = '';
                      }
                      const displayImg = outputImg || w.input_image_url || '';
                      const isVideo = w.task_type?.startsWith('video_') || (typeof displayImg === 'string' && (displayImg.endsWith('.mp4') || displayImg.includes('.mp4?')));

                      return (
                        <div
                          key={w.uid}
                          className="group relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 aspect-square cursor-pointer"
                          onClick={() => displayImg && !isVideo && setPreviewImage(displayImg)}
                        >
                          {displayImg ? (
                            isVideo ? (
                              <video
                                src={displayImg}
                                className="w-full h-full object-cover"
                                autoPlay
                                muted
                                loop
                                playsInline
                              />
                            ) : (
                              <img
                                src={displayImg}
                                alt={w.input_text || 'Work'}
                                onError={(e) => {
                                  if (w.input_image_url && e.currentTarget.src !== w.input_image_url) {
                                    e.currentTarget.src = w.input_image_url;
                                  }
                                }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            )
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-slate-600">
                              No Preview
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end">
                            <p className="text-[10px] text-slate-200 line-clamp-2">{w.input_text}</p>
                            <span className="text-[9px] text-cyan-400 font-medium mt-1">
                              {w.task_type || 'image'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB 2: USERS & CREDITS */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-bold text-white tracking-tight">User Accounts & Credits</h2>
                    <button
                      type="button"
                      onClick={handleCompensateZeroUsers}
                      disabled={isCompensating}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold transition-all disabled:opacity-50"
                      title="Grant 1 trial credit to all registered users who currently have 0 credits and haven't generated any works yet"
                    >
                      <SparklesIcon className={`w-3.5 h-3.5 ${isCompensating ? 'animate-spin' : ''}`} />
                      <span>{isCompensating ? 'Compensating...' : '🎁 One-Click Grant 1 Free Credit to 0-Work Users'}</span>
                    </button>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <input
                      type="text"
                      placeholder="Search email, name or UID..."
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        fetchUsers(1, e.target.value);
                      }}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 pl-9 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                    />
                    <MagnifyingGlassIcon className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md shadow-xl">
                  <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                    <thead className="bg-slate-900 text-slate-300 font-semibold">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-3.5 py-3">Email</th>
                        <th className="px-3 py-3">Credits</th>
                        <th className="px-3.5 py-3">Registered</th>
                        <th className="px-3.5 py-3">Source / Country</th>
                        <th className="px-3 py-3">Last Login IP</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap sticky right-0 bg-slate-900 z-10 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.5)]">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      {users.length > 0 ? (
                        users.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-900/60 transition-colors">
                            <td className="px-4 py-3 flex items-center gap-2.5">
                              {u.image ? (
                                <img
                                  src={u.image}
                                  alt={u.name || 'User'}
                                  className="w-7 h-7 rounded-full object-cover border border-slate-700"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold">
                                  {(u.name || u.email || 'U')[0].toUpperCase()}
                                </div>
                              )}
                              <span className="font-semibold text-white">{u.name || 'Anonymous'}</span>
                            </td>
                            <td className="px-3.5 py-3 font-mono text-[11px] text-slate-300">{u.email || '--'}</td>
                            <td className="px-3 py-3">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold">
                                <SparklesIcon className="w-3 h-3 text-amber-400" />
                                {u.available_times}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 text-slate-400 text-[11px] whitespace-nowrap">
                              {u.created_at ? (
                                <div title={new Date(u.created_at).toLocaleString()}>
                                  <div className="text-slate-200 font-mono">
                                    {new Date(u.created_at).toLocaleDateString()}
                                  </div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    {new Date(u.created_at).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      second: '2-digit',
                                      hour12: false,
                                    })}
                                  </div>
                                </div>
                              ) : (
                                '--'
                              )}
                            </td>
                            <td className="px-3.5 py-3 text-[11px]">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="rounded px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 capitalize">
                                  {u.first_source || 'direct'}
                                </span>
                                {u.register_country ? (
                                  <span
                                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold bg-blue-950/80 text-cyan-300 border border-cyan-800/60 shadow-sm"
                                    title={`Country: ${u.register_country} | Device: ${u.register_device || 'pc'}`}
                                  >
                                    <span className="text-[12px]">{getCountryFlag(u.register_country)}</span>
                                    <span>{u.register_country}</span>
                                  </span>
                                ) : (
                                  <span className="rounded px-1.5 py-0.5 text-[10px] text-slate-500 bg-slate-900 border border-slate-800" title="Country not detected yet">
                                    --
                                  </span>
                                )}
                              </div>
                              {u.first_landing && (
                                <div className="text-[10px] text-slate-500 truncate max-w-[140px] mt-0.5" title={u.first_landing}>
                                  {u.first_landing}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3 text-slate-500 text-[11px] font-mono">{u.last_login_ip || '--'}</td>
                            <td className="px-4 py-3 text-right whitespace-nowrap sticky right-0 bg-slate-900/95 backdrop-blur-sm z-10 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.5)]">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => {
                                    setCreditModalUser(u);
                                    setCreditAmount(10);
                                    setCreditMode('add');
                                  }}
                                  className="rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                                >
                                  Adjust Points
                                </button>
                                <button
                                  onClick={() => setDeleteModalUser(u)}
                                  className="rounded-lg bg-red-500/10 border border-red-500/30 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                            {usersLoading ? 'Loading users...' : 'No users found.'}
                          </td>
                        </tr>
                      )}
                    </tbody>

                  </table>
                </div>

                {/* Pagination */}
                {userTotalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
                    <span>Page {userPage} of {userTotalPages}</span>
                    <div className="flex gap-2">
                      <button
                        disabled={userPage <= 1}
                        onClick={() => fetchUsers(userPage - 1)}
                        className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        disabled={userPage >= userTotalPages}
                        onClick={() => fetchUsers(userPage + 1)}
                        className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB 3: WORKS MODERATION */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'works' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">Works Gallery Moderation</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRunCleanup}
                      disabled={isCleaning}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-all disabled:opacity-50"
                      title="Run retention cleanup now (cleans expired Replicate links, free works older than 7 days, failed tasks older than 24h)"
                    >
                      <ArrowPathIcon className={`w-3.5 h-3.5 ${isCleaning ? 'animate-spin' : ''}`} />
                      <span>{isCleaning ? 'Cleaning...' : 'Run Retention Cleanup'}</span>
                    </button>

                    <select
                      value={workTaskType}
                      onChange={(e) => {
                        setWorkTaskType(e.target.value);
                        fetchWorks(1, workSearch, e.target.value, workPublicFilter);
                      }}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="all">All Models</option>
                      <option value="text2img">Text-to-Image</option>
                      <option value="image2img">Image-to-Image / Inpaint</option>
                    </select>

                    <select
                      value={workPublicFilter}
                      onChange={(e) => {
                        setWorkPublicFilter(e.target.value);
                        fetchWorks(1, workSearch, workTaskType, e.target.value);
                      }}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    >
                      <option value="all">Public Status: All</option>
                      <option value="true">Public Only</option>
                      <option value="false">Private Only</option>
                    </select>

                    <input
                      type="text"
                      placeholder="Search prompt, email..."
                      value={workSearch}
                      onChange={(e) => {
                        setWorkSearch(e.target.value);
                        fetchWorks(1, e.target.value, workTaskType, workPublicFilter);
                      }}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 w-48 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Works Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {works.map((w) => {
                    const rawUrl = Array.isArray(w.output_url) ? w.output_url[0] : w.output_url;
                    const isTaskPrefix = typeof rawUrl === 'string' && (rawUrl.startsWith('ark:') || rawUrl.startsWith('bailian:'));
                    const outputImg = isTaskPrefix ? '' : rawUrl;
                    const isVideo = w.task_type?.startsWith('video_') || (typeof outputImg === 'string' && (outputImg.endsWith('.mp4') || outputImg.includes('.mp4?')));
                    const inputImg = w.input_image_url || '';
                    const displayImg = outputImg || inputImg;
                    const isFailed = w.status === 2 || (!outputImg && !isTaskPrefix && w.status !== 0);
                    const isProcessing = w.status === 0 || isTaskPrefix;

                    return (
                      <div
                        key={w.uid}
                        className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden flex flex-col backdrop-blur-md"
                      >
                        <div
                          className="relative aspect-video bg-slate-950 overflow-hidden group cursor-pointer"
                          onClick={() => displayImg && !isVideo && !brokenImages[w.uid] && setPreviewImage(displayImg)}
                        >
                          {brokenImages[w.uid] ? (
                            <div className="relative w-full h-full bg-slate-900/90 flex flex-col items-center justify-center p-3 text-center space-y-1">
                              <PhotoIcon className="w-7 h-7 text-amber-400 mb-0.5" />
                              <span className="text-xs font-semibold text-slate-300">临时链接已过期 (404)</span>
                              <span className="text-[10px] text-slate-400 max-w-[200px]">
                                外部 CDN 临时文件已销毁
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteWork(w.uid);
                                }}
                                className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-semibold text-rose-300 border border-rose-500/30 transition-colors"
                              >
                                <TrashIcon className="w-3 h-3" />
                                <span>清理失效记录</span>
                              </button>
                            </div>
                          ) : outputImg ? (
                            isVideo ? (
                              <video
                                src={outputImg}
                                controls
                                loop
                                playsInline
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={outputImg}
                                alt={w.input_text || 'Work'}
                                onError={() => {
                                  setBrokenImages((prev) => ({ ...prev, [w.uid]: true }));
                                }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            )
                          ) : inputImg ? (
                            <div className="relative w-full h-full">
                              <img
                                src={inputImg}
                                alt="User uploaded input"
                                className="w-full h-full object-cover opacity-60 filter grayscale group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center p-2 text-center">
                                <span className="text-[11px] font-semibold text-rose-400">Generation Failed</span>
                                <span className="text-[10px] text-slate-400">Showing User Input Image</span>
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-xs font-mono p-3 text-center space-y-1">
                              {isProcessing ? (
                                <>
                                  <span className="text-amber-400 font-semibold animate-pulse">Processing in Cloud...</span>
                                  <span className="text-[10px] text-slate-500">Awaiting model completion</span>
                                </>
                              ) : (
                                <>
                                  <span className="text-rose-400 font-semibold">Generation Failed</span>
                                  <span className="text-[10px] text-slate-500">No output generated by AI model</span>
                                </>
                              )}
                            </div>
                          )}

                          {/* Top Badges */}
                          <div className="absolute top-2 left-2 flex flex-wrap gap-1.5 pointer-events-none">
                            <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 border border-slate-800">
                              {isVideo ? 'video_seedance_2_5' : w.task_type || 'image'}
                            </span>
                            {w.is_public && (
                              <span className="rounded-md bg-emerald-950/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-800">
                                Public
                              </span>
                            )}
                            {brokenImages[w.uid] ? (
                              <span className="rounded-md bg-amber-950/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-800">
                                Expired (404)
                              </span>
                            ) : isProcessing ? (
                              <span className="rounded-md bg-amber-950/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-800">
                                Pending
                              </span>
                            ) : isFailed ? (
                              <span className="rounded-md bg-rose-950/80 px-2 py-0.5 text-[10px] font-semibold text-rose-300 border border-rose-800">
                                Failed
                              </span>
                            ) : (
                              <span className="rounded-md bg-emerald-950/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-800">
                                Completed
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                          <div>
                            <p className="text-xs text-slate-200 line-clamp-3 leading-relaxed">
                              {w.input_text || 'No prompt specified'}
                            </p>
                            <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                              <span>By: {w.user_email || 'Guest User'}</span>
                              <span>
                                {w.created_at
                                  ? `${new Date(w.created_at).toLocaleDateString()} ${new Date(w.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`
                                  : ''}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                            <button
                              type="button"
                              onClick={() => handleTogglePublicWork(w.uid, w.is_public)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300 hover:text-cyan-400 transition-colors"
                            >
                              {w.is_public ? (
                                <>
                                  <EyeSlashIcon className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Make Private</span>
                                </>
                              ) : (
                                <>
                                  <EyeIcon className="w-3.5 h-3.5 text-cyan-400" />
                                  <span>Set Public</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteWork(w.uid)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 transition-colors"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {works.length === 0 && (
                  <div className="text-center py-12 text-slate-500 text-xs">
                    {worksLoading ? 'Loading creations...' : 'No works match the criteria.'}
                  </div>
                )}

                {/* Pagination */}
                {workTotalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
                    <span>Page {workPage} of {workTotalPages}</span>
                    <div className="flex gap-2">
                      <button
                        disabled={workPage <= 1}
                        onClick={() => fetchWorks(workPage - 1)}
                        className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        disabled={workPage >= workTotalPages}
                        onClick={() => fetchWorks(workPage + 1)}
                        className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB 4: SUBSCRIPTIONS & PAYMENT GATEWAYS */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'subscriptions' && (
              <div className="space-y-6">
                {/* Sub-navigation Pills */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentSubTab('config')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        paymentSubTab === 'config'
                          ? 'bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                          : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      <Cog6ToothIcon className="w-3.5 h-3.5" />
                      <span>Gateway Setup (Waffo & Stripe)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentSubTab('orders')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        paymentSubTab === 'orders'
                          ? 'bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                          : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      <CreditCardIcon className="w-3.5 h-3.5" />
                      <span>Payment Orders ({paymentOrders.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentSubTab('subscriptions')}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        paymentSubTab === 'subscriptions'
                          ? 'bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                          : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      <ArrowPathIcon className="w-3.5 h-3.5" />
                      <span>Recurring Subscriptions ({subscriptions.length})</span>
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      fetchSubscriptions();
                      fetchPaymentSettings();
                    }}
                    disabled={subsLoading || ordersLoading || paymentSettingsLoading}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    <ArrowPathIcon className={`w-3.5 h-3.5 ${subsLoading || ordersLoading || paymentSettingsLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {/* VIEW 1: GATEWAY CONFIGURATION */}
                {paymentSubTab === 'config' && (
                  <div className="space-y-6">
                    {/* Overview Banner */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                            <CreditCardIcon className="w-5 h-5 text-cyan-400" />
                            <span>Payment Gateway Integration</span>
                          </h2>
                          <p className="text-xs text-slate-400 mt-1">
                            Configure global payments via <strong>Waffo Pancake</strong> (Merchant of Record supporting Credit Cards, Apple Pay, Google Pay, PayPal) or Stripe. Settings persist live in the database.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                            paymentSettings.paymentGateway === 'waffo'
                              ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                              : 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                          }`}>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Active: {paymentSettings.paymentGateway === 'waffo' ? 'Waffo Pancake' : 'Stripe'}</span>
                          </span>

                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                            {paymentSettings.waffoEnv === 'prod' ? 'Live Mode' : 'Test Sandbox'}
                          </span>
                        </div>
                      </div>

                      {/* Webhook Endpoint Callout */}
                      <div className="p-4 rounded-xl border border-cyan-500/20 bg-cyan-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                            <LinkIcon className="w-3.5 h-3.5" />
                            <span>Webhook Callback URL (Add to Waffo / Stripe Dashboard)</span>
                          </span>
                          <div className="font-mono text-xs text-slate-300 break-all select-all bg-slate-950/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                            {typeof window !== 'undefined' ? `${window.location.origin}/api/waffo/webhook` : 'https://www.qwenimage-editor.com/api/waffo/webhook'}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const url = `${typeof window !== 'undefined' ? window.location.origin : 'https://www.qwenimage-editor.com'}/api/waffo/webhook`;
                            navigator.clipboard.writeText(url);
                            setCopiedWebhook(true);
                            showToast('Webhook Callback URL copied to clipboard!');
                            setTimeout(() => setCopiedWebhook(false), 2000);
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-medium transition-all cursor-pointer"
                        >
                          {copiedWebhook ? (
                            <>
                              <ClipboardDocumentCheckIcon className="w-4 h-4 text-emerald-400" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <DocumentDuplicateIcon className="w-4 h-4" />
                              <span>Copy URL</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Main Settings Form */}
                    <form onSubmit={handleSavePaymentSettings} className="space-y-6">
                      {/* Gateway Selector */}
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md space-y-4">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                          <span>1. Primary Payment Gateway</span>
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <label
                            className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                              paymentSettings.paymentGateway === 'waffo'
                                ? 'bg-indigo-500/10 border-indigo-500/40 ring-1 ring-indigo-500/30'
                                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <input
                              type="radio"
                              name="paymentGateway"
                              value="waffo"
                              checked={paymentSettings.paymentGateway === 'waffo'}
                              onChange={() => setPaymentSettings({ ...paymentSettings, paymentGateway: 'waffo' })}
                              className="mt-0.5 text-indigo-500 focus:ring-indigo-500"
                            />
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-white">Waffo Pancake</span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  Recommended MoR
                                </span>
                              </div>
                              <p className="text-xs text-slate-400">
                                Global Merchant of Record. Handles global compliance, sales tax/VAT, Visa, MasterCard, Apple Pay, Google Pay, PayPal.
                              </p>
                            </div>
                          </label>

                          <label
                            className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                              paymentSettings.paymentGateway === 'stripe'
                                ? 'bg-indigo-500/10 border-indigo-500/40 ring-1 ring-indigo-500/30'
                                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <input
                              type="radio"
                              name="paymentGateway"
                              value="stripe"
                              checked={paymentSettings.paymentGateway === 'stripe'}
                              onChange={() => setPaymentSettings({ ...paymentSettings, paymentGateway: 'stripe' })}
                              className="mt-0.5 text-indigo-500 focus:ring-indigo-500"
                            />
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-white">Stripe Gateway</span>
                              </div>
                              <p className="text-xs text-slate-400">
                                Direct merchant Stripe account with customer portal links and card processing.
                              </p>
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Waffo Pancake Configuration */}
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                          <div>
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                              <span>2. Waffo Pancake Credentials</span>
                              <span className="text-[11px] font-normal text-slate-400 normal-case">
                                (Get from <a href="https://pancake.waffo.ai" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">Waffo Dashboard</a> &gt; Settings &gt; Developers)
                              </span>
                            </h3>
                          </div>

                          {/* Environment Toggle */}
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-slate-400">Environment:</span>
                            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
                              <button
                                type="button"
                                onClick={() => setPaymentSettings({ ...paymentSettings, waffoEnv: 'prod' })}
                                className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-colors ${
                                  paymentSettings.waffoEnv === 'prod'
                                    ? 'bg-indigo-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                Production (Live)
                              </button>
                              <button
                                type="button"
                                onClick={() => setPaymentSettings({ ...paymentSettings, waffoEnv: 'test' })}
                                className={`px-2.5 py-1 rounded-md font-semibold text-xs transition-colors ${
                                  paymentSettings.waffoEnv === 'test'
                                    ? 'bg-amber-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                Sandbox (Test)
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Merchant ID */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300">
                              Merchant ID (<span className="text-cyan-400 font-mono">MER_xxx</span>)
                            </label>
                            <input
                              type="text"
                              value={paymentSettings.waffoMerchantId}
                              onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoMerchantId: e.target.value })}
                              placeholder="e.g. MER_66b5f48e9a21..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                            />
                            <p className="text-[11px] text-slate-500">Your unique Merchant Short ID generated by Waffo Pancake.</p>
                          </div>

                          {/* Webhook Secret */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300">
                              Webhook Secret Key (Optional)
                            </label>
                            <input
                              type="text"
                              value={paymentSettings.waffoWebhookSecret}
                              onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoWebhookSecret: e.target.value })}
                              placeholder="Waffo webhook signing secret (if configured)"
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                            />
                            <p className="text-[11px] text-slate-500">Auto-verified with embedded public keys if left empty.</p>
                          </div>
                        </div>

                        {/* RSA Private Key */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                              <KeyIcon className="w-3.5 h-3.5 text-indigo-400" />
                              <span>RSA Private Key (PEM format)</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowWaffoKey(!showWaffoKey)}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 cursor-pointer"
                            >
                              {showWaffoKey ? (
                                <>
                                  <EyeSlashIcon className="w-3.5 h-3.5" />
                                  <span>Hide Key</span>
                                </>
                              ) : (
                                <>
                                  <EyeIcon className="w-3.5 h-3.5" />
                                  <span>Show Key</span>
                                </>
                              )}
                            </button>
                          </div>
                          {showWaffoKey ? (
                            <textarea
                              rows={5}
                              value={paymentSettings.waffoPrivateKey}
                              onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoPrivateKey: e.target.value })}
                              placeholder="-----BEGIN RSA PRIVATE KEY-----&#10;MIIEowIBAAKCAQEA...&#10;-----END RSA PRIVATE KEY-----"
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                            />
                          ) : (
                            <input
                              type="password"
                              value={paymentSettings.waffoPrivateKey}
                              onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoPrivateKey: e.target.value })}
                              placeholder="••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••"
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                            />
                          )}
                          <p className="text-[11px] text-slate-500">
                            The private key paired with your public key uploaded in Waffo Dashboard. Used for RSA-SHA256 request signing.
                          </p>
                        </div>

                        {/* Test Status Banner */}
                        {waffoTestStatus && (
                          <div
                            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                              waffoTestStatus.success
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                            }`}
                          >
                            {waffoTestStatus.success ? (
                              <CheckCircleIcon className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                            ) : (
                              <ExclamationTriangleIcon className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                            )}
                            <div>
                              <p className="font-semibold">{waffoTestStatus.success ? 'Verification Passed' : 'Verification Issue'}</p>
                              <p className="mt-0.5 text-[11px] text-slate-300">{waffoTestStatus.message || waffoTestStatus.error}</p>
                            </div>
                          </div>
                        )}

                        {/* Direct Checkout Links or Product IDs for 3 tiers */}
                        <div className="border-t border-slate-800 pt-4 space-y-4">
                          <div>
                            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                              3-Tier Product Checkout Links or Product IDs
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              You can either paste your Waffo direct payment links (e.g. <code className="text-cyan-400 bg-slate-950 px-1 py-0.5 rounded">https://pancake.waffo.ai/pay/...</code>) or specify Product IDs (<code className="text-cyan-400 bg-slate-950 px-1 py-0.5 rounded">PROD_xxx</code>).
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Tier 1: Starter Pack */}
                            <div className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-white">Starter Pack</span>
                                <span className="text-[10px] font-bold text-emerald-400">$4.99 (100 Credits)</span>
                              </div>
                              <input
                                type="text"
                                value={paymentSettings.waffoStarterLink}
                                onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoStarterLink: e.target.value })}
                                placeholder="Payment Link or PROD_xxx"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                              />
                            </div>

                            {/* Tier 2: Pro Monthly */}
                            <div className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-white">Pro Monthly</span>
                                <span className="text-[10px] font-bold text-cyan-400">$19.90 / mo (500 Credits)</span>
                              </div>
                              <input
                                type="text"
                                value={paymentSettings.waffoProLink}
                                onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoProLink: e.target.value })}
                                placeholder="Payment Link or PROD_xxx"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                              />
                            </div>

                            {/* Tier 3: Pro Yearly */}
                            <div className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-white">Pro Yearly</span>
                                <span className="text-[10px] font-bold text-purple-400">$118.80 / yr (6,000 Credits)</span>
                              </div>
                              <input
                                type="text"
                                value={paymentSettings.waffoMegaLink}
                                onChange={(e) => setPaymentSettings({ ...paymentSettings, waffoMegaLink: e.target.value })}
                                placeholder="Payment Link or PROD_xxx"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Optional Stripe Section */}
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                            3. Stripe Direct Gateway (Optional Fallback)
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowStripeKey(!showStripeKey)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 cursor-pointer"
                          >
                            {showStripeKey ? (
                              <>
                                <EyeSlashIcon className="w-3.5 h-3.5" />
                                <span>Hide Keys</span>
                              </>
                            ) : (
                              <>
                                <EyeIcon className="w-3.5 h-3.5" />
                                <span>Show Keys</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300">Stripe Publishable Key</label>
                            <input
                              type="text"
                              value={paymentSettings.stripePublishableKey}
                              onChange={(e) => setPaymentSettings({ ...paymentSettings, stripePublishableKey: e.target.value })}
                              placeholder="pk_live_..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300">Stripe Secret Key</label>
                            <input
                              type={showStripeKey ? 'text' : 'password'}
                              value={paymentSettings.stripeSecretKey}
                              onChange={(e) => setPaymentSettings({ ...paymentSettings, stripeSecretKey: e.target.value })}
                              placeholder="sk_live_..."
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Submit & Action Buttons */}
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={isSavingPayment}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
                        >
                          <SparklesIcon className="w-4 h-4" />
                          <span>{isSavingPayment ? 'Saving Settings...' : 'Save Payment Gateway Settings'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleTestWaffo}
                          disabled={isTestingWaffo || !paymentSettings.waffoMerchantId}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 font-semibold text-xs transition-colors cursor-pointer"
                        >
                          <ArrowPathIcon className={`w-3.5 h-3.5 ${isTestingWaffo ? 'animate-spin' : ''}`} />
                          <span>{isTestingWaffo ? 'Testing...' : 'Test Waffo Connection'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* VIEW 2: PAYMENT ORDERS TABLE */}
                {paymentSubTab === 'orders' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                          <span>Payment Orders</span>
                          <span className="rounded-full bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                            Waffo Pancake & Stripe
                          </span>
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">Real-time payment transactions and credit fulfillments</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md shadow-xl">
                      <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                        <thead className="bg-slate-900 text-slate-300 font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">Order ID</th>
                            <th className="px-5 py-3.5">Gateway</th>
                            <th className="px-5 py-3.5">Customer Email</th>
                            <th className="px-5 py-3.5">Plan / Product</th>
                            <th className="px-5 py-3.5">Amount</th>
                            <th className="px-5 py-3.5">Credits Added</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 text-slate-300">
                          {paymentOrders.length > 0 ? (
                            paymentOrders.map((ord) => (
                              <tr key={ord.id || ord.order_id} className="hover:bg-slate-900/60 transition-colors">
                                <td className="px-5 py-3 font-mono text-[11px] text-slate-400">
                                  {ord.order_id}
                                </td>
                                <td className="px-5 py-3">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
                                    {ord.provider || 'waffo'}
                                  </span>
                                </td>
                                <td className="px-5 py-3 font-semibold text-white">
                                  {ord.user_email || ord.user_name || ord.user_id || 'Unknown'}
                                </td>
                                <td className="px-5 py-3 text-slate-300">
                                  {ord.plan_id || 'pro-monthly'}
                                </td>
                                <td className="px-5 py-3 font-semibold text-emerald-400">
                                  ${ord.amount ? Number(ord.amount).toFixed(2) : '0.00'} {ord.currency || 'USD'}
                                </td>
                                <td className="px-5 py-3 font-bold text-cyan-300">
                                  +{ord.credits_added || 0}
                                </td>
                                <td className="px-5 py-3">
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                    {ord.status || 'completed'}
                                  </span>
                                </td>
                                <td className="px-5 py-3 text-slate-400 text-[11px]">
                                  {ord.created_at ? new Date(ord.created_at).toLocaleDateString() : '--'}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                                {ordersLoading ? 'Loading orders...' : 'No Waffo/Stripe payment orders recorded yet.'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* VIEW 3: RECURRING SUBSCRIPTIONS */}
                {paymentSubTab === 'subscriptions' && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-200 tracking-tight">Recurring Subscriptions</h3>
                    <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md shadow-xl">
                      <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                        <thead className="bg-slate-900 text-slate-300 font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">Customer Email</th>
                            <th className="px-5 py-3.5">Subscription ID</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5">Created Date</th>
                            <th className="px-5 py-3.5">Current Period Ends</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 text-slate-300">
                          {subscriptions.length > 0 ? (
                            subscriptions.map((sub) => (
                              <tr key={sub.subscription_id} className="hover:bg-slate-900/60 transition-colors">
                                <td className="px-5 py-3 font-semibold text-white">
                                  {sub.user_email || sub.user_name || sub.user_id || 'Unknown'}
                                </td>
                                <td className="px-5 py-3 font-mono text-[11px] text-slate-400">
                                  {sub.subscription_id}
                                </td>
                                <td className="px-5 py-3">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      sub.status === 'active'
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                                    }`}
                                  >
                                    {sub.status}
                                  </span>
                                </td>
                                <td className="px-5 py-3 text-slate-400 text-[11px]">
                                  {sub.created ? new Date(sub.created).toLocaleDateString() : '--'}
                                </td>
                                <td className="px-5 py-3 text-slate-400 text-[11px]">
                                  {sub.current_period_end
                                    ? new Date(sub.current_period_end).toLocaleDateString()
                                    : '--'}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                                {subsLoading ? 'Loading subscriptions...' : 'No subscriptions recorded yet.'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB: AI ENGINES & BAILIAN */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'ai-engine' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                      <SparklesIcon className="w-5 h-5 text-cyan-400" />
                      <span>AI Model Engines & Bailian Settings</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Configure official Alibaba Cloud Bailian (DashScope) API or Replicate fallback. Changes persist live in the database.
                    </p>
                  </div>
                  <button
                    onClick={fetchAISettings}
                    disabled={aiSettingsLoading}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    <ArrowPathIcon className={`w-3.5 h-3.5 ${aiSettingsLoading ? 'animate-spin' : ''}`} />
                    <span>Reload Settings</span>
                  </button>
                </div>

                <form onSubmit={handleSaveAISettings} className="space-y-6">
                  {/* Provider Selector Card */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <CpuChipIcon className="w-4 h-4 text-cyan-400" />
                      <span>Active Image Generation Provider</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* KIE AI Radio Option (Primary - $0.02) */}
                      <div
                        onClick={() => setAiSettings((prev) => ({ ...prev, provider: 'kie' }))}
                        className={`cursor-pointer p-4 rounded-xl border transition-all ${
                          aiSettings.provider === 'kie'
                            ? 'border-emerald-500/50 bg-emerald-950/25 shadow-md shadow-emerald-500/10'
                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                            <span>KIE AI (Qwen 2.1)</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            $0.02/img · Primary
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Lowest API cost ($0.02/1K). Auto-failover to Alibaba Bailian standby enabled.
                        </p>
                      </div>

                      {/* Bailian Radio Option (Standby / Direct) */}
                      <div
                        onClick={() => setAiSettings((prev) => ({ ...prev, provider: 'bailian' }))}
                        className={`cursor-pointer p-4 rounded-xl border transition-all ${
                          aiSettings.provider === 'bailian'
                            ? 'border-cyan-500/50 bg-cyan-950/20 shadow-md shadow-cyan-500/5'
                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-white flex items-center gap-2">
                            <span>Alibaba Bailian (百炼)</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                            Official SLA · Standby
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Official DashScope API. Zero middleman, direct Alibaba cloud datacenter.
                        </p>
                      </div>

                      {/* Replicate Radio Option (Legacy) */}
                      <div
                        onClick={() => setAiSettings((prev) => ({ ...prev, provider: 'replicate' }))}
                        className={`cursor-pointer p-4 rounded-xl border transition-all ${
                          aiSettings.provider === 'replicate'
                            ? 'border-indigo-500/50 bg-indigo-950/20 shadow-md shadow-indigo-500/5'
                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-white">Replicate API</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
                            Legacy
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Per-second GPU billing on Replicate. Kept for backwards compatibility.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* KIE AI Detailed Settings Card */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <KeyIcon className="w-4 h-4 text-emerald-400" />
                        <h3 className="text-sm font-bold text-white">
                          KIE AI (Primary Channel · $0.02/img) Configuration
                        </h3>
                      </div>
                      <a
                        href="https://kie.ai/api-keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 font-medium"
                      >
                        <span>Open KIE AI Keys</span>
                        <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {/* KIE API Key */}
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-300">
                        KIE AI API Key (Bearer Token)
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type={showKieApiKey ? 'text' : 'password'}
                            value={aiSettings.kieApiKey || ''}
                            onChange={(e) =>
                              setAiSettings((prev) => ({ ...prev, kieApiKey: e.target.value.trim() }))
                            }
                            placeholder="Enter KIE AI API Key from kie.ai/api-keys"
                            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono tracking-wide"
                          />
                          <button
                            type="button"
                            onClick={() => setShowKieApiKey(!showKieApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                          >
                            {showKieApiKey ? (
                              <EyeSlashIcon className="w-4 h-4" />
                            ) : (
                              <EyeIcon className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleTestKie}
                          disabled={isTestingKie || !aiSettings.kieApiKey}
                          className="shrink-0 px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowPathIcon className={`w-3.5 h-3.5 ${isTestingKie ? 'animate-spin' : ''}`} />
                          <span>{isTestingKie ? 'Testing...' : 'Test Connection'}</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Copy your API Key from <span className="text-emerald-300 font-mono">kie.ai/api-keys</span>. All requests will be routed to Qwen-Image-2.1 with automatic Bailian fallback.
                      </p>

                      {/* Connection Test Feedback Banner */}
                      {kieTestStatus && (
                        <div
                          className={`mt-2 p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                            kieTestStatus.success
                              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                              : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          <span>{kieTestStatus.success ? '✅' : '❌'}</span>
                          <span>{kieTestStatus.message}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bailian Detailed Settings Card */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <KeyIcon className="w-4 h-4 text-cyan-400" />
                        <h3 className="text-sm font-bold text-white">
                          Alibaba Cloud Bailian (DashScope) Configuration
                        </h3>
                      </div>
                      <a
                        href="https://bailian.console.aliyun.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-medium"
                      >
                        <span>Open Bailian Console</span>
                        <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {/* API Key */}
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-300">
                        Bailian DashScope API Key
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={aiSettings.bailianApiKey}
                            onChange={(e) =>
                              setAiSettings((prev) => ({ ...prev, bailianApiKey: e.target.value.trim() }))
                            }
                            placeholder="sk-ws-xxxxxx or sk-xxxxxx"
                            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono tracking-wide"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                          >
                            {showApiKey ? (
                              <EyeSlashIcon className="w-4 h-4" />
                            ) : (
                              <EyeIcon className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleTestBailian}
                          disabled={isTestingBailian || !aiSettings.bailianApiKey}
                          className="shrink-0 px-4 py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowPathIcon className={`w-3.5 h-3.5 ${isTestingBailian ? 'animate-spin' : ''}`} />
                          <span>{isTestingBailian ? 'Testing...' : 'Test Connection'}</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Create and copy your API Key from Alibaba Cloud Model Studio (阿里云百炼 &gt; API-KEY 管理).
                      </p>

                      {/* Connection Test Feedback Banner */}
                      {bailianTestStatus && (
                        <div
                          className={`mt-2 p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                            bailianTestStatus.success
                              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                              : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          {bailianTestStatus.success ? (
                            <CheckCircleIcon className="w-4 h-4 shrink-0 text-emerald-400" />
                          ) : (
                            <ExclamationTriangleIcon className="w-4 h-4 shrink-0 text-rose-400" />
                          )}
                          <span>{bailianTestStatus.message}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      {/* Model Selector */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Default Generation Model
                        </label>
                        <select
                          value={aiSettings.bailianModel}
                          onChange={(e) =>
                            setAiSettings((prev) => ({ ...prev, bailianModel: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                        >
                          <option value="qwen-image-2.1-pro">
                            qwen-image-2.1-pro (官方千问图像 2.1 专业版)
                          </option>
                          <option value="qwen-image-3.0-pro">
                            qwen-image-3.0-pro (官方千问图像 3.0 旗舰版)
                          </option>
                          <option value="wanx2.1-t2i-turbo">
                            wanx2.1-t2i-turbo (通义万相 2.1 极速版 - 经济高效)
                          </option>
                          <option value="wanx2.1-t2i-plus">
                            wanx2.1-t2i-plus (通义万相 2.1 高清画质版)
                          </option>
                          <option value="wanx2.1-imageedit">
                            wanx2.1-imageedit (通义万相 2.1 图像编辑重绘)
                          </option>
                        </select>
                      </div>

                      {/* Base URL */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          DashScope Base URL
                        </label>
                        <input
                          type="text"
                          value={aiSettings.bailianBaseUrl}
                          onChange={(e) =>
                            setAiSettings((prev) => ({ ...prev, bailianBaseUrl: e.target.value.trim() }))
                          }
                          placeholder="https://dashscope.aliyuncs.com"
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Replicate Card (Fallback) */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Cog6ToothIcon className="w-4 h-4 text-indigo-400" />
                      <span>Replicate API Settings (Fallback)</span>
                    </h3>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">
                        Replicate API Token
                      </label>
                      <input
                        type="password"
                        value={aiSettings.replicateToken}
                        onChange={(e) =>
                          setAiSettings((prev) => ({ ...prev, replicateToken: e.target.value.trim() }))
                        }
                        placeholder="r8_xxxxxxxxxxxxxxxxxxxx (Optional if using Bailian)"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
                      />
                      <p className="text-[11px] text-slate-400">
                        Used only when provider is set to &quot;Replicate API&quot; or as environment fallback.
                      </p>
                    </div>
                  </div>

                  {/* SeeAPI NSFW Filter Card (Image Content Moderation) */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <ShieldCheckIcon className="w-4 h-4 text-emerald-400" />
                        <span>SeeAPI NSFW Filter 2.0 (图片内容审核 / 涉黄拦截)</span>
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        Active Upload & Edit Guard
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Automatically screens user uploaded images and reference pictures via SeeAPI&apos;s <code className="text-emerald-300 font-mono">image-moderation</code> engine. Images containing pornography or explicit content are blocked instantly and purged from cloud storage.
                    </p>

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-300">
                        SeeAPI API Key (Bearer Token)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                          <input
                            type={showSeeApiKey ? 'text' : 'password'}
                            value={aiSettings.seeApiKey || ''}
                            onChange={(e) =>
                              setAiSettings((prev) => ({ ...prev, seeApiKey: e.target.value.trim() }))
                            }
                            placeholder="sk_seeapi_xxxxxxxxxxxxxxxxxxxx"
                            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono tracking-wide"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSeeApiKey(!showSeeApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                          >
                            {showSeeApiKey ? (
                              <EyeSlashIcon className="w-4 h-4" />
                            ) : (
                              <EyeIcon className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleTestSeeApi}
                          disabled={isTestingSeeApi || !aiSettings.seeApiKey}
                          className="shrink-0 px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowPathIcon className={`w-3.5 h-3.5 ${isTestingSeeApi ? 'animate-spin' : ''}`} />
                          <span>{isTestingSeeApi ? 'Testing...' : 'Test SeeAPI'}</span>
                        </button>
                      </div>

                      {/* Connection Test Feedback Banner */}
                      {seeApiTestStatus && (
                        <div
                          className={`mt-2 p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                            seeApiTestStatus.success
                              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                              : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          {seeApiTestStatus.success ? (
                            <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <ExclamationTriangleIcon className="w-4 h-4 text-rose-400 shrink-0" />
                          )}
                          <span className="font-medium">{seeApiTestStatus.message}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex items-center justify-between pt-2">
                    <p className="text-xs text-slate-400">
                      Settings are stored directly in your Neon database <code className="text-cyan-300 font-mono">key_value</code> table and take effect instantly.
                    </p>
                    <button
                      type="submit"
                      disabled={isSavingAI}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <SparklesIcon className={`w-4 h-4 ${isSavingAI ? 'animate-spin' : ''}`} />
                      <span>{isSavingAI ? 'Saving Settings...' : 'Save & Apply Live Settings'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB 5: SENSITIVE WORDS */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'sensitive' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white tracking-tight">Sensitive Word Blacklist</h2>
                  <span className="text-xs text-slate-400">
                    Total Protected Keywords: {sensitiveWords.length}
                  </span>
                </div>

                {/* Add new word form */}
                <form
                  onSubmit={handleAddSensitiveWord}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md flex flex-col sm:flex-row gap-3"
                >
                  <input
                    type="text"
                    placeholder="Enter banned word or sensitive phrase..."
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <select
                    value={newWordLevel}
                    onChange={(e) => setNewWordLevel(e.target.value)}
                    className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="1">Level 1 (Strict Block)</option>
                    <option value="2">Level 2 (Warning)</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:opacity-95 cursor-pointer"
                  >
                    <PlusIcon className="w-4 h-4" />
                    <span>Add to Blacklist</span>
                  </button>
                </form>

                {/* Words Tags Display */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md">
                  <div className="flex flex-wrap gap-2">
                    {sensitiveWords.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200"
                      >
                        <span>{item.words}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSensitiveWord(item.id)}
                          className="hover:text-white transition-colors"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                    {sensitiveWords.length === 0 && (
                      <span className="text-xs text-slate-500">
                        {sensitiveLoading ? 'Loading words...' : 'No sensitive words configured.'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB 6: ENVIRONMENT & CONFIG */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'config' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-white tracking-tight">Active Environment Summary</h2>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-md space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950">
                      <span className="text-slate-400 block mb-1">Site Public URL:</span>
                      <strong className="text-white font-mono">{process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost'}</strong>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950">
                      <span className="text-slate-400 block mb-1">Google Login Check:</span>
                      <strong className="text-cyan-300">
                        {process.env.NEXT_PUBLIC_CHECK_GOOGLE_LOGIN === '1' ? 'Enabled (1)' : 'Disabled / Free Mode (0)'}
                      </strong>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950">
                      <span className="text-slate-400 block mb-1">Active Payment Gateway:</span>
                      <strong className="text-cyan-300">
                        {process.env.NEXT_PUBLIC_PAYMENT_GATEWAY === 'stripe' ? 'Stripe Gateway' : 'Waffo Pancake (Default MoR)'}
                      </strong>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950">
                      <span className="text-slate-400 block mb-1">Billing Enforcement:</span>
                      <strong className="text-cyan-300">
                        {process.env.NEXT_PUBLIC_CHECK_AVAILABLE_TIME === '1' ? 'Enabled (1)' : 'Disabled / Free Tier Mode (0)'}
                      </strong>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950">
                      <span className="text-slate-400 block mb-1">Default Free Credits Per User:</span>
                      <strong className="text-amber-300">{process.env.FREE_TIMES || '1'} Free Generation</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-indigo-500/20 bg-indigo-950/20 text-xs text-indigo-200 leading-relaxed">
                    <strong className="text-indigo-300 block mb-1">Admin Security Tip:</strong>
                    You can change your master administrator password anytime by updating <code className="text-white bg-slate-900 px-1.5 py-0.5 rounded">ADMIN_PASSWORD</code> in your <code className="text-white bg-slate-900 px-1.5 py-0.5 rounded">.env.local</code> file and restarting your Node.js instance. To add multiple Google admin accounts, specify them comma-separated in <code className="text-white bg-slate-900 px-1.5 py-0.5 rounded">ADMIN_EMAILS=&quot;email1@gmail.com,email2@gmail.com&quot;</code>.
                  </div>
                </div>
              </div>
            )}

            {/* Crawlers & Genuine Visitors Monitor Tab */}
            {activeTab === 'bot-monitor' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <CpuChipIcon className="w-6 h-6 text-cyan-400" />
                      爬虫与真实访客监控 (Bot &amp; Visitor Analytics)
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      实时捕获主流搜索引擎与 AI 爬虫抓取足迹（只算 IP 逆向 DNS 验证为真的），并监控首批真人访问流量。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadMonitorData}
                    disabled={monitorLoading}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 transition-colors cursor-pointer"
                  >
                    <ArrowPathIcon className={`w-3.5 h-3.5 ${monitorLoading ? 'animate-spin' : ''}`} />
                    <span>刷新监控数据</span>
                  </button>
                </div>

                {/* Section 1: 爬虫什么时候来的（北京时间，只算 IP 验证为真的） */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>爬虫什么时候来的（北京时间，只算 IP 验证为真的）</span>
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      反向 DNS 验证 • 包含 SearchGPT / Claude / Googlebot
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/40">
                          <th className="py-3 px-4 font-semibold">爬虫</th>
                          <th className="py-3 px-4 font-semibold">第一次来</th>
                          <th className="py-3 px-4 font-semibold">第一次抓页面</th>
                          <th className="py-3 px-4 font-semibold">每天抓的页面数</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        {monitorLoading && !monitorData ? (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-500">
                              正在加载爬虫日志...
                            </td>
                          </tr>
                        ) : monitorData?.botRows && monitorData.botRows.length > 0 ? (
                          monitorData.botRows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                              <td className="py-3 px-4 font-medium text-white">{row.botName}</td>
                              <td className="py-3 px-4 text-slate-300">{row.firstVisit}</td>
                              <td className="py-3 px-4 font-semibold text-cyan-400">{row.firstPage}</td>
                              <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">{row.dailySummary}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-500">
                              暂无爬虫记录（爬虫访问时将自动在此呈现）
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[11px] text-slate-500 pt-1">
                    注意：爬虫记录已剔除伪造 User-Agent 的黑产爬虫，仅统计通过官方域名/反向 IP 校验的真蜘蛛。
                  </p>
                </div>

                {/* Section 2: 什么时候带来真实访客（只算真人浏览器） */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      什么时候带来真实访客（只算真人浏览器）
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      排除无头脚本 • 来源精准归因
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/40">
                          <th className="py-3 px-4 font-semibold">来源</th>
                          <th className="py-3 px-4 font-semibold">第一个真实访客</th>
                          <th className="py-3 px-4 font-semibold">每天访客数 (最近 7 天)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        {monitorLoading && !monitorData ? (
                          <tr>
                            <td colSpan={3} className="py-8 text-center text-slate-500">
                              正在加载访客日志...
                            </td>
                          </tr>
                        ) : monitorData?.visitorRows && monitorData.visitorRows.length > 0 ? (
                          monitorData.visitorRows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                              <td className="py-3 px-4 font-medium text-white">{row.source}</td>
                              <td className="py-3 px-4 text-emerald-400 font-semibold">{row.firstVisitor}</td>
                              <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">{row.dailySummary}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className="py-8 text-center text-slate-500">
                              暂无真人访客记录
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------------------------------------------- */}
            {/* TAB: PAYMENT FUNNEL & DROP-OFF TELEMETRY */}
            {/* ---------------------------------------------------- */}
            {activeTab === 'funnel' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <ChartBarIcon className="w-6 h-6 text-cyan-400" />
                      <span>实锤数据支付转化漏斗 (Payment Funnel &amp; Drop-off Telemetry)</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      全链路物理入库记录用户从定价曝光、方案点击、网关会话创建、跳转收银台到最终出单的转化与弃单实锤。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchFunnelData}
                    disabled={funnelLoading}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 transition-colors cursor-pointer"
                  >
                    <ArrowPathIcon className={`w-3.5 h-3.5 ${funnelLoading ? 'animate-spin' : ''}`} />
                    <span>刷新漏斗数据</span>
                  </button>
                </div>

                {/* 5-Step Core Conversion Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {/* Step 1: pricing_view */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-md">
                    <span className="text-[11px] text-slate-400 block mb-1">1. 定价页曝光</span>
                    <strong className="text-xl sm:text-2xl font-extrabold text-white block">
                      {funnelLoading ? '...' : (funnelData?.stepCounts?.pricing_view || 0)}
                    </strong>
                    <span className="text-[10px] text-slate-500 block mt-1">基准流量池 (Views)</span>
                  </div>

                  {/* Step 2: plan_click */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-md">
                    <span className="text-[11px] text-slate-400 block mb-1">2. 点击购买方案</span>
                    <strong className="text-xl sm:text-2xl font-extrabold text-cyan-400 block">
                      {funnelLoading ? '...' : (funnelData?.stepCounts?.plan_click || 0)}
                    </strong>
                    <span className="text-[10px] text-cyan-500/80 block mt-1">
                      转化率 {funnelData?.funnelRates?.viewToClick || 0}%
                    </span>
                  </div>

                  {/* Step 3: session_created */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-md">
                    <span className="text-[11px] text-slate-400 block mb-1">3. 网关会话就绪</span>
                    <strong className="text-xl sm:text-2xl font-extrabold text-indigo-400 block">
                      {funnelLoading ? '...' : (funnelData?.stepCounts?.session_created || 0)}
                    </strong>
                    <span className="text-[10px] text-indigo-400/80 block mt-1">
                      成功率 {funnelData?.funnelRates?.clickToSession || 0}%
                    </span>
                  </div>

                  {/* Step 4: checkout_redirect */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-md">
                    <span className="text-[11px] text-slate-400 block mb-1">4. 跳转收银台</span>
                    <strong className="text-xl sm:text-2xl font-extrabold text-amber-400 block">
                      {funnelLoading ? '...' : (funnelData?.stepCounts?.checkout_redirect || 0)}
                    </strong>
                    <span className="text-[10px] text-amber-400/80 block mt-1">
                      跳转率 {funnelData?.funnelRates?.sessionToRedirect || 0}%
                    </span>
                  </div>

                  {/* Step 5: order_completed */}
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 backdrop-blur-md">
                    <span className="text-[11px] text-emerald-400 block mb-1">5. 最终支付完成</span>
                    <strong className="text-xl sm:text-2xl font-extrabold text-emerald-300 block">
                      {funnelLoading ? '...' : (funnelData?.stepCounts?.order_completed || 0)}
                    </strong>
                    <span className="text-[10px] text-emerald-400/80 block mt-1">
                      收银成单率 {funnelData?.funnelRates?.redirectToPaid || 0}%
                    </span>
                  </div>

                  {/* Extra: Turbo Upsell Click */}
                  <div className="rounded-2xl border border-purple-500/30 bg-purple-950/20 p-4 backdrop-blur-md">
                    <span className="text-[11px] text-purple-300 block mb-1 flex items-center gap-1">
                      <BoltIcon className="w-3.5 h-3.5 text-amber-400" />
                      <span>慢速极速升级</span>
                    </span>
                    <strong className="text-xl sm:text-2xl font-extrabold text-purple-200 block">
                      {funnelLoading ? '...' : (funnelData?.stepCounts?.turbo_upsell_click || 0)}
                    </strong>
                    <span className="text-[10px] text-purple-400/80 block mt-1">排队时点击 $4.99</span>
                  </div>
                </div>

                {/* Conversion Flow Pipeline & Country Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Pipeline Drop-off Analysis */}
                  <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center justify-between">
                      <span>全流程转化与弃单阶段流失率 (Drop-off Bottlenecks)</span>
                      <span className="text-xs text-emerald-400 font-mono">
                        总成单转化率: {funnelData?.funnelRates?.overallConversion || 0}%
                      </span>
                    </h3>

                    <div className="space-y-3.5 pt-2">
                      {/* Step 1 -> 2 */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">定价曝光 → 点击购买意向</span>
                          <span className="text-cyan-400 font-mono">
                            {funnelData?.funnelRates?.viewToClick || 0}%
                            <span className="text-slate-500 ml-1.5">
                              (流失 {Math.max(0, 100 - (funnelData?.funnelRates?.viewToClick || 0)).toFixed(1)}%)
                            </span>
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                          <div
                            className="bg-cyan-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, funnelData?.funnelRates?.viewToClick || 0)}%` }}
                          />
                        </div>
                      </div>

                      {/* Step 2 -> 3 */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">方案点击 → 网关会话创建成功</span>
                          <span className="text-indigo-400 font-mono">
                            {funnelData?.funnelRates?.clickToSession || 0}%
                            <span className="text-slate-500 ml-1.5">
                              (流失 {Math.max(0, 100 - (funnelData?.funnelRates?.clickToSession || 0)).toFixed(1)}%)
                            </span>
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                          <div
                            className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, funnelData?.funnelRates?.clickToSession || 0)}%` }}
                          />
                        </div>
                      </div>

                      {/* Step 3 -> 4 */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">会话就绪 → 跳转Waffo收银台</span>
                          <span className="text-amber-400 font-mono">
                            {funnelData?.funnelRates?.sessionToRedirect || 0}%
                            <span className="text-slate-500 ml-1.5">
                              (流失 {Math.max(0, 100 - (funnelData?.funnelRates?.sessionToRedirect || 0)).toFixed(1)}%)
                            </span>
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                          <div
                            className="bg-amber-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, funnelData?.funnelRates?.sessionToRedirect || 0)}%` }}
                          />
                        </div>
                      </div>

                      {/* Step 4 -> 5 */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300 font-bold">跳转收银台 → 最终支付成单 (核心弃单率战场)</span>
                          <span className="text-emerald-400 font-mono font-bold">
                            {funnelData?.funnelRates?.redirectToPaid || 0}%
                            <span className="text-rose-400 ml-1.5">
                              (弃单率 {Math.max(0, 100 - (funnelData?.funnelRates?.redirectToPaid || 0)).toFixed(1)}%)
                            </span>
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                          <div
                            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, funnelData?.funnelRates?.redirectToPaid || 0)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-3 text-xs text-slate-400">
                      💡 <strong>实锤研判标准：</strong>
                      若“跳转收银台”远大于“最终支付完成”，说明用户已进入 Waffo 收银界面但中途放弃（如缺乏本地钱包、免密失败或卡号验证未过），此时即为实锤弃单；若“方案点击”极少，则说明堵点在首屏信任感与定价套餐设计上。
                    </div>
                  </div>

                  {/* Checkout Activity by Country */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white">支付意向国家分布 (Top Countries)</h3>
                    <div className="space-y-2 pt-1">
                      {funnelData?.countryBreakdown && funnelData.countryBreakdown.length > 0 ? (
                        funnelData.countryBreakdown.map((c: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/50">
                            <span className="flex items-center gap-2 text-slate-300">
                              <span>{getCountryFlag(c.country_name)}</span>
                              <span>{c.country_name}</span>
                            </span>
                            <span className="font-mono text-cyan-400 font-semibold">{c.count} 次意向</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-xs text-slate-500">
                          暂无国家支付意向数据
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Real-time Event Stream Table */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden backdrop-blur-md">
                  <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white">实时支付事件流水 (Recent 40 Events)</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        按时间倒序实时展示最新触发的曝光、点击、网关会话、跳转与出单明细。
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      Total: {funnelData?.recentEntries?.length || 0}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950/80 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="py-3 px-4">事件阶段</th>
                          <th className="py-3 px-4">用户 / 邮箱</th>
                          <th className="py-3 px-4">购买方案</th>
                          <th className="py-3 px-4">金额</th>
                          <th className="py-3 px-4">来源渠道</th>
                          <th className="py-3 px-4">国籍</th>
                          <th className="py-3 px-4">时间</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-sans">
                        {funnelLoading && !funnelData ? (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-slate-500">
                              正在加载实时漏斗事件...
                            </td>
                          </tr>
                        ) : funnelData?.recentEntries && funnelData.recentEntries.length > 0 ? (
                          funnelData.recentEntries.map((row: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                              <td className="py-3 px-4">
                                {row.step === 'pricing_view' && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                                    👁️ 定价曝光
                                  </span>
                                )}
                                {row.step === 'plan_click' && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                    🎯 方案点击
                                  </span>
                                )}
                                {row.step === 'session_created' && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                    ⚙️ 会话生成
                                  </span>
                                )}
                                {row.step === 'checkout_redirect' && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                    🚀 跳转收银
                                  </span>
                                )}
                                {row.step === 'order_completed' && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                    ✅ 支付完成
                                  </span>
                                )}
                                {row.step === 'turbo_upsell_click' && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                    ⚡ 极速通道升级
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 font-mono text-[11px] text-slate-200">
                                {row.user_email || row.user_id ? (
                                  <div className="truncate max-w-[160px]">
                                    {row.user_email || row.user_id}
                                  </div>
                                ) : (
                                  <span className="text-slate-600">匿名访客</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-cyan-300 font-mono text-[11px]">
                                {row.plan_id || '--'}
                              </td>
                              <td className="py-3 px-4 font-mono text-emerald-300 font-bold">
                                {row.amount > 0 ? `$${Number(row.amount).toFixed(2)}` : '--'}
                              </td>
                              <td className="py-3 px-4 text-slate-400">
                                {row.source || 'web'}
                              </td>
                              <td className="py-3 px-4">
                                <span className="inline-flex items-center gap-1.5">
                                  <span>{getCountryFlag(row.country)}</span>
                                  <span className="font-mono text-xs">{row.country || '--'}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                                {row.created_at ? new Date(row.created_at).toLocaleString() : '--'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-slate-500">
                              暂无支付流水记录（用户访问定价页或发起结账时将自动在此实时呈现）
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'survey' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <ClipboardDocumentCheckIcon className="w-6 h-6 text-cyan-400" />
                      <span>用户诉求问卷分析 (User Surveys &amp; Intents)</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      实时追踪注册用户填写的创作意图、业务场景偏好与首要诉求（数据直接入库保存）。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchSurveyData}
                    disabled={surveyLoading}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 transition-colors cursor-pointer"
                  >
                    <ArrowPathIcon className={`w-3.5 h-3.5 ${surveyLoading ? 'animate-spin' : ''}`} />
                    <span>刷新问卷数据</span>
                  </button>
                </div>

                {/* 3 Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <span className="text-xs text-slate-400 block mb-1">已收集有效问卷</span>
                    <strong className="text-2xl sm:text-3xl font-extrabold text-white">
                      {surveyLoading ? '...' : (surveyData?.total || 0)}
                    </strong>
                    <span className="text-[11px] text-slate-500 block mt-1">包含首步点击即自动入库数据</span>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <span className="text-xs text-slate-400 block mb-1">最核心创作诉求</span>
                    <strong className="text-lg sm:text-xl font-bold text-cyan-300 truncate block">
                      {surveyLoading
                        ? '...'
                        : (surveyData?.useCaseDistribution?.[0]?.useCase || '暂无数据')}
                    </strong>
                    <span className="text-[11px] text-slate-500 block mt-1">
                      {surveyData?.useCaseDistribution?.[0]
                        ? `占比 ${surveyData.useCaseDistribution[0].percentage}% (${surveyData.useCaseDistribution[0].count} 人)`
                        : '等待用户选择'}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
                    <span className="text-xs text-slate-400 block mb-1">用户最看重的特质</span>
                    <strong className="text-lg sm:text-xl font-bold text-emerald-300 truncate block">
                      {surveyLoading
                        ? '...'
                        : (surveyData?.priorityDistribution?.[0]?.priority || '暂无数据')}
                    </strong>
                    <span className="text-[11px] text-slate-500 block mt-1">
                      {surveyData?.priorityDistribution?.[0]
                        ? `首选需求 (${surveyData.priorityDistribution[0].count} 人)`
                        : '等待用户选择'}
                    </span>
                  </div>
                </div>

                {/* Visual Distribution Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Use Case Distribution Card */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center justify-between">
                      <span>用户使用场景分布 (Primary Goals)</span>
                      <span className="text-xs text-slate-400 font-normal font-mono">
                        Total: {surveyData?.total || 0}
                      </span>
                    </h3>
                    <div className="space-y-2.5 pt-1">
                      {surveyData?.useCaseDistribution && surveyData.useCaseDistribution.length > 0 ? (
                        surveyData.useCaseDistribution.map((item: any, idx: number) => (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-300 font-medium">
                                {item.useCase === 'fashion'
                                  ? '👗 AI 服装与试衣换装 (Fashion & Clothes)'
                                  : item.useCase === 'ecommerce'
                                  ? '🛍️ 电商模特与商品图 (E-commerce Photos)'
                                  : item.useCase === 'portrait'
                                  ? '✨ 人像头像精修 (Portrait & Face Edit)'
                                  : item.useCase === 'background'
                                  ? '🏞️ 背景替换与局部重绘 (Background Swap)'
                                  : item.useCase === 'social'
                                  ? '🎨 社交视觉艺术 (Social & Visual Art)'
                                  : item.useCase === 'design'
                                  ? '💼 平面创意设计 (Graphic Design)'
                                  : item.useCase}
                              </span>
                              <span className="text-cyan-400 font-mono text-[11px]">
                                {item.count} 人 ({item.percentage}%)
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all duration-500"
                                style={{ width: `${Math.max(5, item.percentage)}%` }}
                              />
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-6 text-center text-xs text-slate-500">
                          暂无诉求分布数据（新用户填写后将实时呈现在此）
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Priority / Concern Distribution Card */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center justify-between">
                      <span>首要关注特质分布 (Key Priorities)</span>
                    </h3>
                    <div className="space-y-2.5 pt-1">
                      {surveyData?.priorityDistribution && surveyData.priorityDistribution.length > 0 ? (
                        surveyData.priorityDistribution.map((item: any, idx: number) => {
                          const pct = surveyData.total > 0 ? Math.round((item.count / surveyData.total) * 100) : 0;
                          return (
                            <div key={idx} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-300 font-medium">
                                  {item.priority === 'speed'
                                    ? '⚡ 极速 GPU 通道免排队 (Ultra-fast Queue)'
                                    : item.priority === 'quality'
                                    ? '🔍 4K 超清画质与高保真 (4K Ultra-HD)'
                                    : item.priority === 'license'
                                    ? '🏢 商用授权与资产永久保存 (Commercial License)'
                                    : item.priority}
                                </span>
                                <span className="text-emerald-400 font-mono text-[11px]">
                                  {item.count} 人 ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-500"
                                  style={{ width: `${Math.max(5, pct)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="py-6 text-center text-xs text-slate-500">
                          暂无特质分布数据
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Submissions Table */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      问卷提交明细清单 (Recent Submissions)
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      支持用户 ID、邮箱与注册归因关联
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/40">
                          <th className="py-3 px-4 font-semibold">用户 / 邮箱</th>
                          <th className="py-3 px-4 font-semibold">国籍</th>
                          <th className="py-3 px-4 font-semibold">主要意图场景</th>
                          <th className="py-3 px-4 font-semibold">核心关注特质</th>
                          <th className="py-3 px-4 font-semibold">来源渠道</th>
                          <th className="py-3 px-4 font-semibold">填写时间</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        {surveyLoading && !surveyData ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-500">
                              正在加载问卷数据...
                            </td>
                          </tr>
                        ) : surveyData?.recentResponses && surveyData.recentResponses.length > 0 ? (
                          surveyData.recentResponses.map((row: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                              <td className="py-3 px-4 font-medium text-white">
                                {row.user_email || (row.user_id ? row.user_id.slice(0, 8) + '...' : 'Guest')}
                              </td>
                              <td className="py-3 px-4">
                                <span className="inline-flex items-center gap-1">
                                  <span>{getCountryFlag(row.register_country || '')}</span>
                                  <span className="text-slate-400">{row.register_country || '--'}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4 text-cyan-300 font-semibold">
                                {row.use_case === 'fashion'
                                  ? '👗 AI 服装与试衣换装'
                                  : row.use_case === 'ecommerce'
                                  ? '🛍️ 电商商品图'
                                  : row.use_case === 'portrait'
                                  ? '✨ 人像精修'
                                  : row.use_case === 'background'
                                  ? '🏞️ 背景替换'
                                  : row.use_case === 'social'
                                  ? '🎨 视觉创意'
                                  : row.use_case}
                                {row.voice_prompt && (
                                  <div className="text-[10px] text-slate-400 font-normal italic mt-0.5 truncate max-w-[220px]" title={row.voice_prompt}>
                                    &ldquo;{row.voice_prompt}&rdquo;
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 text-emerald-300">
                                {row.priority === 'speed'
                                  ? '⚡ 极速通道'
                                  : row.priority === 'quality'
                                  ? '🔍 4K 高画质'
                                  : row.priority === 'license'
                                  ? '🏢 商用授权'
                                  : row.priority || '--'}
                              </td>
                              <td className="py-3 px-4 text-slate-400">
                                {row.first_source || row.source || 'web'}
                              </td>
                              <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                                {row.created_at ? new Date(row.created_at).toLocaleString() : '--'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-500">
                              暂无问卷提交记录（用户在弹窗中选择后将自动在此呈现）
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Adjust Points Modal */}
      {creditModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Adjust User Credits</h3>
            <p className="text-xs text-slate-400">
              User: <strong className="text-slate-200">{creditModalUser.email || creditModalUser.name}</strong>
              <br />
              Current Points: <span className="text-amber-400 font-bold">{creditModalUser.available_times}</span>
            </p>

            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreditMode('add')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                    creditMode === 'add'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  Add Points (+)
                </button>
                <button
                  type="button"
                  onClick={() => setCreditMode('set')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                    creditMode === 'set'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  Set Absolute (=)
                </button>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Point Amount</label>
                <input
                  type="number"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(parseInt(e.target.value, 10) || 0)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex gap-1.5 pt-1">
                {[10, 50, 100, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCreditAmount(preset)}
                    className="flex-1 py-1 rounded-md bg-slate-800 text-[10px] text-slate-300 hover:bg-slate-700"
                  >
                    +{preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCreditModalUser(null)}
                className="flex-1 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdatingCredit}
                onClick={handleSaveCredits}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                {isUpdatingCredit ? 'Saving...' : 'Apply Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-lg font-bold">
                ⚠️
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Permanently Delete User?</h3>
                <p className="text-xs text-red-400">GDPR Right to Erasure Enforcement</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1.5 text-xs">
              <div className="text-slate-400">
                User: <strong className="text-white">{deleteModalUser.name || 'Unnamed'}</strong>
              </div>
              <div className="text-slate-400">
                Email: <strong className="text-cyan-300 font-mono">{deleteModalUser.email}</strong>
              </div>
              <div className="text-slate-400">
                User ID: <span className="text-slate-500 font-mono text-[10px]">{deleteModalUser.user_id}</span>
              </div>
              <div className="text-slate-400">
                Available Credits: <span className="text-amber-400 font-semibold">{deleteModalUser.available_times}</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This action will permanently cascade and erase:
            </p>
            <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-1 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
              <li>Profile data from <code className="text-cyan-400">user_info</code></li>
              <li>Credit balance from <code className="text-cyan-400">user_available</code></li>
              <li>Generated works and gallery records from <code className="text-cyan-400">works</code></li>
              <li>Onboarding survey responses from <code className="text-cyan-400">user_survey_logs</code></li>
              <li>Anonymize payment transaction receipts for tax compliance</li>
            </ul>

            <p className="text-xs font-semibold text-rose-400">
              ⚠️ This operation is irreversible and takes effect immediately in the database.
            </p>

            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={isDeletingUser}
                onClick={() => setDeleteModalUser(null)}
                className="flex-1 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingUser}
                onClick={handleDeleteUser}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isDeletingUser ? 'Erasing...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <div className="max-w-4xl max-h-[90vh] relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800">
            <img
              src={previewImage}
              alt="High Res Preview"
              className="max-w-full max-h-[85vh] object-contain"
            />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 rounded-full bg-slate-950/80 text-white w-8 h-8 flex items-center justify-center border border-slate-700"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
