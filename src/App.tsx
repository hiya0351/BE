/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  List, 
  Terminal, 
  Brain, 
  Mail, 
  Flame, 
  User, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Send, 
  RefreshCw, 
  Play, 
  Check, 
  Search, 
  Sparkles, 
  Clock, 
  Database, 
  Code2, 
  Settings, 
  ChevronRight, 
  Activity, 
  Layers, 
  FileCode,
  ArrowRight,
  Info,
  Maximize2,
  ExternalLink,
  Laptop
} from 'lucide-react';
import { Question, Submission, UserProfile, EmailLog, PostmanCall } from './types';
import { CelebrationCanvas } from './components/CelebrationCanvas';

export default function App() {
  // Session Configuration & User Registration
  const [userEmail, setUserEmail] = useState<string>(() => localStorage.getItem('user_email') || 'demo@codejudgex.com');
  const [userName, setUserName] = useState<string>(() => localStorage.getItem('user_name') || 'CodeMaster_X');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => !!localStorage.getItem('user_email'));
  
  // Login / Registration form inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Application Views: 'dashboard' | 'problems' | 'outbox' | 'postman'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'problems' | 'outbox' | 'postman'>('dashboard');

  // Core Datasets
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [emails, setEmails] = useState<EmailLog[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  // IDE State Management
  const [selectedLang, setSelectedLang] = useState<'javascript' | 'python' | 'cpp' | 'java'>('javascript');
  const [codeValue, setCodeValue] = useState<string>('');
  const [customInputValue, setCustomInputValue] = useState<string>('');
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [isAiSolving, setIsAiSolving] = useState<boolean>(false);
  const [activeConsoleTab, setActiveConsoleTab] = useState<'results' | 'testcases'>('results');
  
  // Cache for optimal solution codes
  const [solutionCodeCache, setSolutionCodeCache] = useState<Record<string, string>>({});
  const [loadingSolution, setLoadingSolution] = useState<boolean>(false);
  const [solutionCopied, setSolutionCopied] = useState<boolean>(false);
  const [solutionInjected, setSolutionInjected] = useState<boolean>(false);
  
  // Compilation Output feedback
  const [runLogs, setRunLogs] = useState<string[]>([]);
  const [runOutput, setRunOutput] = useState<string>('');
  const [runError, setRunError] = useState<string>('');
  const [lastSubmission, setLastSubmission] = useState<Submission | null>(null);
  const [evaluationProgress, setEvaluationProgress] = useState<string>('');
  const [celebrationType, setCelebrationType] = useState<'accepted' | 'welcome' | null>(null);
  const [showLoginMailModal, setShowLoginMailModal] = useState<boolean>(false);

  // Postman Simulator State
  const [postmanMethod, setPostmanMethod] = useState<'GET' | 'POST'>('GET');
  const [postmanEndpoint, setPostmanEndpoint] = useState<string>('/api/questions');
  const [postmanHeaders, setPostmanHeaders] = useState<string>(
    JSON.stringify({ "Content-Type": "application/json" }, null, 2)
  );
  const [postmanBody, setPostmanBody] = useState<string>(() => 
    JSON.stringify({ 
      username: "CodeMaster_X", 
      email: "demo@codejudgex.com" 
    }, null, 2)
  );
  const [postmanLoading, setPostmanLoading] = useState<boolean>(false);
  const [postmanResponse, setPostmanResponse] = useState<{
    status?: number;
    latency?: number;
    headers?: Record<string, string>;
    body?: any;
    error?: string;
  } | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'ALL' | 'Easy' | 'Medium' | 'Hard'>('ALL');
  const [leftPaneTab, setLeftPaneTab] = useState<'problem' | 'solution' | 'resources'>('problem');
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);

  // Load backend datasets upon login state modifications
  useEffect(() => {
    fetchQuestions();
    if (isLoggedIn && userEmail) {
      fetchUserProfile();
      fetchSubmissions();
      fetchEmails();
    }
  }, [isLoggedIn, userEmail]);

  // Sync default code starter values upon changing questions or target programming language
  useEffect(() => {
    if (selectedQuestion) {
      if (selectedLang === 'javascript') setCodeValue(selectedQuestion.starterCode.javascript);
      else if (selectedLang === 'python') setCodeValue(selectedQuestion.starterCode.python);
      else if (selectedLang === 'cpp') setCodeValue(selectedQuestion.starterCode.cpp);
      else if (selectedLang === 'java') setCodeValue(selectedQuestion.starterCode.java);

      if (selectedQuestion.testCases && selectedQuestion.testCases.length > 0) {
        setCustomInputValue(selectedQuestion.testCases[0].input);
      }
    }
  }, [selectedQuestion, selectedLang]);

  // Fetch and cache the correct optimal solution from Code-JudgeX pipeline when Solution tab is active
  useEffect(() => {
    if (leftPaneTab === 'solution' && selectedQuestion) {
      const cacheKey = `${selectedQuestion.id}_${selectedLang}`;
      if (!solutionCodeCache[cacheKey]) {
        setLoadingSolution(true);
        fetch('/api/ai/get-solution', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId: selectedQuestion.id, language: selectedLang })
        })
        .then(res => res.json())
        .then(data => {
          if (data.code) {
            setSolutionCodeCache(prev => ({ ...prev, [cacheKey]: data.code }));
          }
        })
        .catch(err => console.error("Error fetching optimal solution code:", err))
        .finally(() => setLoadingSolution(false));
      }
    }
  }, [leftPaneTab, selectedQuestion, selectedLang, solutionCodeCache]);

  // Adjust Postman body template based on selected endpoint helper
  useEffect(() => {
    if (postmanEndpoint === '/api/auth/register') {
      setPostmanMethod('POST');
      setPostmanBody(JSON.stringify({
        username: "EliteCodex",
        email: "elite.coder@codejudgex.com"
      }, null, 2));
    } else if (postmanEndpoint === '/api/auth/login') {
      setPostmanMethod('POST');
      setPostmanBody(JSON.stringify({
        email: userEmail || "demo@codejudgex.com"
      }, null, 2));
    } else if (postmanEndpoint === '/api/compile/submit') {
      setPostmanMethod('POST');
      setPostmanBody(JSON.stringify({
        questionId: "1",
        questionTitle: "Two Sum",
        language: "javascript",
        code: "function twoSum(nums, target) { return [0, 1]; }",
        email: userEmail || "demo@codejudgex.com"
      }, null, 2));
    } else if (postmanEndpoint.includes('?email=')) {
      setPostmanMethod('GET');
      setPostmanBody("");
    } else {
      setPostmanMethod('GET');
      setPostmanBody("");
    }
  }, [postmanEndpoint]);

  // Fetch standard algorithm tasks from backend list
  const fetchQuestions = async () => {
    try {
      const response = await fetch('/api/questions');
      const data = await response.json();
      if (Array.isArray(data)) {
        setQuestions(data);
        if (data.length > 0 && !selectedQuestion) {
          setSelectedQuestion(data[0]);
        }
      }
    } catch (err) {
      console.error('Failed fetching Code-JudgeX questions list:', err);
    }
  };

  // Profile metadata fetching
  const fetchUserProfile = async () => {
    try {
      const encodeMail = encodeURIComponent(userEmail);
      const res = await fetch(`/api/auth/profile?email=${encodeMail}`);
      const data = await res.json();
      if (data && !data.error) {
        setUserProfile(data);
        setUserName(data.username);
      }
    } catch (e) {
      console.error("Could not load player profile statistics", e);
    }
  };

  // Historic Submissions query
  const fetchSubmissions = async () => {
    try {
      const encodeMail = encodeURIComponent(userEmail);
      const res = await fetch(`/api/submissions?email=${encodeMail}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSubmissions(data);
        // Pre-populate last submission details to study AI comments straight away
        if (data.length > 0 && !lastSubmission) {
          setLastSubmission(data[0]);
        }
      }
    } catch (e) {
      console.error("Could not fetch user submissions history", e);
    }
  };

  // Log simulated transac emails dispatched by node-express backplane
  const fetchEmails = async () => {
    try {
      const encodeMail = encodeURIComponent(userEmail);
      const res = await fetch(`/api/emails?email=${encodeMail}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setEmails(data);
      }
    } catch (e) {
      console.error("Failed fetching transaction logs outbox information", e);
    }
  };

  // Register and Login methods
  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginEmail) {
      setAuthError('Email address is requested.');
      return;
    }
    setIsAuthLoading(true);

    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const bodyPayload = authMode === 'register' 
        ? { username: loginUsername || loginEmail.split('@')[0], email: loginEmail }
        : { email: loginEmail };

      const configRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });
      const resData = await configRes.json();

      if (!configRes.ok || resData.error) {
        setAuthError(resData.error || 'Authentication challenge failed, please optimize values');
      } else {
        // Authenticated successfully
        localStorage.setItem('user_email', resData.user.email);
        localStorage.setItem('user_name', resData.user.username);
        setUserEmail(resData.user.email);
        setUserName(resData.user.username);
        setIsLoggedIn(true);
        setActiveTab('dashboard');
        setShowLoginMailModal(true);
        // Instantly trigger outbox and submissions update
        setTimeout(() => {
          fetchUserProfile();
          fetchSubmissions();
          fetchEmails();
        }, 300);
      }
    } catch (err) {
      setAuthError('Express connection failed. Is standard dev server running?');
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Bypass Auth to enter standard demo workspace loaded quickly
  const triggerDemoLogin = () => {
    localStorage.setItem('user_email', 'demo@codejudgex.com');
    localStorage.setItem('user_name', 'CodeMaster_X');
    setUserEmail('demo@codejudgex.com');
    setUserName('CodeMaster_X');
    setIsLoggedIn(true);
    setActiveTab('dashboard');
    setShowLoginMailModal(true);
  };

  // Terminate authentication credentials
  const handleLogout = () => {
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    setIsLoggedIn(false);
    setUserEmail('');
    setUserName('');
    setUserProfile(null);
    setSubmissions([]);
    setEmails([]);
    setLastSubmission(null);
  };

  // Sandbox dry-run logic
  const handleRunCode = async () => {
    if (!selectedQuestion) return;
    setIsCompiling(true);
    setRunLogs(['Init execution standard VM sandbox...', 'Executing test parameters...']);
    setRunOutput('');
    setRunError('');
    setActiveConsoleTab('logs');

    try {
      const res = await fetch('/api/compile/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeValue,
          input: customInputValue,
          language: selectedLang
        })
      });
      const data = await res.json();
      if (data.success) {
        setRunLogs(prev => [...prev, ...(data.logs || []), 'Sandbox run completed nicely!']);
        setRunOutput(data.output || 'Done.');
        setActiveConsoleTab('results');
      } else {
        setRunError(data.error || 'Something went sideways during VM evaluations.');
        setRunLogs(prev => [...prev, 'CRASH ERROR: execution aborted.']);
        setActiveConsoleTab('results');
      }
    } catch (e: any) {
      setRunError(e.message || 'Network latency interrupted connection with compilation engine.');
    } finally {
      setIsCompiling(false);
    }
  };

  // Sandbox code evaluation + Gemini Complexity Analyzer submission call
  const handleSubmitCode = async () => {
    if (!selectedQuestion) return;
    setIsCompiling(true);
    setActiveConsoleTab('logs');
    setEvaluationProgress('Compiling codebase and establishing connection with JudgeX local VM...');
    setRunLogs(['Packaging source lines...', 'Injecting test assets...']);

    // Stagger progress notices to illustrate the detailed AI compiling stage
    const progressions = [
      'Sending code bundle to @google/genai computational engine...',
      'Validating sandbox run status variables...',
      'Evaluating mathematical Big-O bounds and generating performance critiques...'
    ];

    let step = 0;
    const interval = setInterval(() => {
      if (step < progressions.length) {
        setEvaluationProgress(progressions[step]);
        setRunLogs(prev => [...prev, `[AI STATUS] ${progressions[step]}`]);
        step++;
      }
    }, 1000);

    try {
      const response = await fetch('/api/compile/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeValue,
          language: selectedLang,
          questionId: selectedQuestion.id,
          email: userEmail,
          questionTitle: selectedQuestion.title
        })
      });
      clearInterval(interval);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Compilation pipeline returned an invalid response.');
      }

      const data = await response.json();
      
      setRunLogs(prev => [...prev, `Evaluation finalized: ${data.submission.status}!`, 'Transactional event triggered! Checking mailbox.']);
      setLastSubmission(data.submission);
      setEvaluationProgress('');
      
      if (data.submission.status === 'Accepted') {
        setCelebrationType('accepted');
      }
      
      // Update local profile & lists
      if (data.currentUser) {
        setUserProfile(data.currentUser);
      }
      
      fetchSubmissions();
      fetchEmails();
      
      setActiveConsoleTab('results');
    } catch (err: any) {
      clearInterval(interval);
      setEvaluationProgress('');
      setRunError(err.message || 'Failed connecting with Express-Gemini server.');
      setRunLogs(prev => [...prev, 'Process crashed prematurely. Check system parameters.']);
    } finally {
      setIsCompiling(false);
    }
  };

  // Automated AI helper to write and repair the solutions in the active IDE
  const handleAiAutoSolve = async () => {
    if (!selectedQuestion) return;
    setIsAiSolving(true);
    setRunLogs(['Acquiring cognitive optimal path from Gemini...', 'Assembling mathematical functions...']);
    setRunOutput('');
    setRunError('');
    setActiveConsoleTab('logs');

    try {
      const response = await fetch('/api/ai/get-solution', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: selectedQuestion.id,
          language: selectedLang
        })
      });
      if (!response.ok) {
        throw new Error("AI Auto-Solve endpoint rejected the request.");
      }
      const data = await response.json();
      if (data.success && data.code) {
        setCodeValue(data.code);
        setRunLogs(prev => [...prev, 'Gemini algorithm solver successfully designed modern code blocks!', 'Injecting source tokens into workspace...']);
        setRunOutput(`[AI Auto-Solve Success] Beautifully loaded a verifiably optimal solution for "${selectedQuestion.title}" in ${selectedLang === 'javascript' ? 'JavaScript' : selectedLang === 'python' ? 'Python' : selectedLang === 'cpp' ? 'C++' : 'Java'}! \n\nExamine the written codes and click the "Submit to JudgeX AI" button above to evaluate against the validation test suites and claim your streak score!`);
        setActiveConsoleTab('results');
      } else {
        throw new Error(data.error || "No solution returned from code-healing services.");
      }
    } catch (err: any) {
      setRunError(err.message || 'Cognitive models timed out while generating custom functions.');
      setRunLogs(prev => [...prev, 'FAILED TO RETRIEVE SOLUTIONS: Make sure API key is connected if online.']);
      setActiveConsoleTab('results');
    } finally {
      setIsAiSolving(false);
    }
  };

  // Trigger POSTMAN Simulator call
  const handlePostmanRequest = async () => {
    setPostmanLoading(true);
    setPostmanResponse(null);
    const startTime = Date.now();

    try {
      // Evaluate actual endpoint request against express microserver
      let requestUrl = postmanEndpoint;
      if (postmanEndpoint.includes('?email=')) {
        // dynamically append current user email if configured
        requestUrl = postmanEndpoint.replace('demo@codejudgex.com', encodeURIComponent(userEmail || 'demo@codejudgex.com'));
      }

      let parsedBody: any = null;
      if (postmanMethod === 'POST' && postmanBody) {
        try {
          parsedBody = JSON.parse(postmanBody);
        } catch {
          throw new Error("Invalid request JSON syntax in Postman body field.");
        }
      }

      let parsedHeaders: Record<string, string> = { "Content-Type": "application/json" };
      try {
        if (postmanHeaders) {
          parsedHeaders = JSON.parse(postmanHeaders);
        }
      } catch {
        // fallback standard validation
      }

      const fetchConfig: RequestInit = {
        method: postmanMethod,
        headers: parsedHeaders
      };

      if (postmanMethod === 'POST' && parsedBody) {
        fetchConfig.body = JSON.stringify(parsedBody);
      }

      const response = await fetch(requestUrl, fetchConfig);
      const resLatency = Date.now() - startTime;
      const responseData = await response.json();

      setPostmanResponse({
        status: response.status,
        latency: resLatency,
        headers: {
          "content-type": response.headers.get("content-type") || "application/json",
          "x-powered-by": "Express / Node.js Engine",
          "connection": "keep-alive"
        },
        body: responseData
      });

      // Synchronize database records if registration or submits occurred inside Postman
      if (postmanEndpoint === '/api/auth/register' || postmanEndpoint === '/api/auth/login' || postmanEndpoint === '/api/compile/submit') {
        fetchUserProfile();
        fetchSubmissions();
        fetchEmails();
      }

    } catch (err: any) {
      setPostmanResponse({
        status: 500,
        latency: Date.now() - startTime,
        headers: { "content-type": "application/json" },
        error: err.message || "Failed dispatching REST operations through Node.js Express server."
      });
    } finally {
      setPostmanLoading(false);
    }
  };

  // Reset database values back to seeded values for testing credentials
  const triggerDatabaseReset = async () => {
    if (!confirm("Are you sure you want to refresh all coding stats, streak history, and submissions list for this account?")) return;
    try {
      const response = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail })
      });
      const data = await response.json();
      alert(data.message || "Statistics reset successfully!");
      fetchUserProfile();
      fetchSubmissions();
      fetchEmails();
      setLastSubmission(null);
    } catch (err) {
      console.error("Failed executing wipe database request:", err);
    }
  };

  // Filter algorithmic problems based on user criteria
  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          q.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || q.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'ALL' || q.difficulty === selectedDifficulty;
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  return (
    <div id="code-judgex-container" className="w-full min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans select-none antialiased">
      {celebrationType && (
        <CelebrationCanvas 
          type={celebrationType} 
          onComplete={() => setCelebrationType(null)} 
        />
      )}

      {/* Floating Interactive Welcome Mail Notification Popup */}
      {showLoginMailModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          {/* Dynamic Background Particle System */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-pink-500/10 rounded-full blur-[120px] animate-pulse"></div>
          </div>

          {/* Modal card wrapper */}
          <div className="w-full max-w-lg bg-gradient-to-b from-slate-900 to-slate-950 border border-indigo-500/30 rounded-3xl p-6 md:p-8 shadow-[0_0_50px_rgba(79,70,229,0.25)] relative overflow-hidden flex flex-col items-center text-center space-y-6">
            
            {/* Holographic light strip */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent"></div>
            
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center relative shadow-[0_0_20px_rgba(99,102,241,0.15)] animate-bounce duration-1000 select-none">
              <Mail className="w-8 h-8 text-indigo-400 stroke-[1.5]" />
              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-pink-500 text-[8px] font-black items-center justify-center text-white">1</span>
              </span>
            </div>

            <div className="space-y-1.5 select-none">
              <span className="text-[10px] uppercase font-black tracking-[0.18em] text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">System Security Envelope</span>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight pt-1">Code-JudgeX Systems</h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                A secure login authorization email was routed successfully to your dashboard profile.
              </p>
            </div>

            <div className="w-full bg-slate-950/80 border border-slate-850 p-5 rounded-2xl text-left font-sans space-y-4 shadow-inner relative group hover:border-indigo-500/20 transition-all">
              
              <div className="flex justify-between items-center text-[9px] font-mono border-b border-slate-900 pb-2.5">
                <span className="text-slate-500">SMTP RELAY COMPLETED: SECURE_CHANNEL</span>
                <span className="text-indigo-400 font-extrabold">TRANSACTION SUCCESSFUL</span>
              </div>

              <div className="space-y-3">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-mono text-slate-500 block uppercase">Recipient Inbox:</span>
                  <span className="text-xs font-mono font-bold text-slate-300">{userEmail}</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[8px] font-mono text-slate-500 block uppercase">Encryption Security Protocol:</span>
                  <span className="text-xs font-bold text-emerald-400">WELCOME GREETING PROTOCOL SECURED ✅</span>
                </div>

                <div className="space-y-0.5 font-sans leading-normal">
                  <span className="text-[8px] font-mono text-slate-500 block uppercase">SMTP Envelope Payload:</span>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-line select-text font-semibold">
                    {`Dear Programming Hero,\n\nYou have successfully logged into Code-JudgeX!\n\nThis confirms your local sandbox credentials are now synchronized. Our advanced server-side Gemini AI models are fully activated to analyze time and space complexity with absolute Big-O metrics precision.\n\nGood luck on your streak milestones!`}
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full pt-2">
              <button
                onClick={() => {
                  setShowLoginMailModal(false);
                  setCelebrationType('welcome');
                }}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 via-indigo-600 to-pink-600 hover:from-indigo-400 hover:to-pink-500 text-white font-bold text-xs uppercase tracking-widest rounded-2xl transition-all shadow-[0_4px_20px_rgba(79,70,229,0.25)] hover:shadow-[0_4px_25px_rgba(79,70,229,0.4)] active:scale-[0.98] cursor-pointer"
              >
                Access Code-JudgeX Portal ⚡
              </button>
            </div>

          </div>
        </div>
      )}
      
      {/* AUTHENTICATION OVERLAY PROMPT (When not logged in) */}
      {!isLoggedIn && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 relative overflow-hidden">
            
            {/* Design accents */}
            <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 right-0 w-32 h-32 bg-pink-600/10 rounded-full blur-3xl"></div>

            <div className="flex flex-col items-center mb-6 text-center">
              <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center font-bold text-white text-2xl shadow-lg shadow-indigo-600/30 mb-3">X</div>
              <h2 className="text-2xl font-black text-white tracking-tight">Code-JudgeX</h2>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Advanced Full-Stack Algorithmic Playground with Server-Side Gemini AI & Simulated Outbox
              </p>
            </div>

            <div className="bg-slate-800/40 border border-slate-800/80 rounded-xl p-4 mb-6 text-xs text-slate-300">
              <div className="flex gap-2.5 items-start">
                <Info className="w-4.5 h-4.5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white mb-0.5">Automated Trial Mode</p>
                  <p className="leading-relaxed">Click any option or log in with any placeholder email address. Registered users instantly receive transactional milestone notifications stored in our dashboard outbox!</p>
                </div>
              </div>
            </div>

            {/* Selector tabs for Login/Register */}
            <div className="flex border-b border-slate-850 mb-6">
              <button 
                onClick={() => { setAuthMode('login'); setAuthError(''); }} 
                className={`flex-1 pb-2.5 text-xs font-semibold uppercase tracking-wider text-center ${authMode === 'login' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500'}`}
              >
                Sign In
              </button>
              <button 
                onClick={() => { setAuthMode('register'); setAuthError(''); }} 
                className={`flex-1 pb-2.5 text-xs font-semibold uppercase tracking-wider text-center ${authMode === 'register' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500'}`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthAction} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Username / Tag</label>
                  <input 
                    type="text" 
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="e.g. CodeBeast_99" 
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-650 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  value={loginEmail}
                  required
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@university.edu" 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-650 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {authError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg p-3 flex gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button 
                type="submit" 
                disabled={isAuthLoading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-505 hover:shadow-indigo-550/20 active:scale-98 text-white rounded-lg font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 mt-2"
              >
                {isAuthLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Proceed into Hub</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="relative flex py-4 items-center">
              <div className="flex-grow border-t border-slate-850"></div>
              <span className="flex-shrink mx-4 text-[10px] text-slate-500 uppercase font-black">OR FAST PASS</span>
              <div className="flex-grow border-t border-slate-850"></div>
            </div>

            <button 
              onClick={triggerDemoLogin}
              className="w-full py-2.5 bg-slate-805 hover:bg-slate-800 text-indigo-400 border border-slate-800 hover:border-slate-700 font-bold text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-pink-500" />
              <span>Use Seeded Demo User Master profile</span>
            </button>
          </div>
        </div>
      )}

      {/* CORE HIGH DENSITY INTERFACE STRUCTURE */}
      <div className="w-full flex-1 flex overflow-hidden">
        
        {/* SIDEBAR NAVIGATION PANE */}
        <aside className="w-64 border-r border-slate-900 flex flex-col bg-slate-950/90 shrink-0">
          <div className="p-6 flex items-center gap-3 border-b border-slate-900">
            <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-white text-lg tracking-wider shadow-md shadow-indigo-600/30">X</div>
            <div className="flex flex-col">
              <span className="text-base font-black tracking-tight text-white leading-tight">Code-JudgeX</span>
              <span className="text-[9px] text-[indigo-400] font-bold uppercase tracking-widest mt-0.5">AI Engine Level 3.5</span>
            </div>
          </div>

          <div className="p-3">
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/50 rounded-lg border border-slate-850 text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-slate-400 text-[10px]">Recipient: <strong className="text-white font-semibold truncate block w-28 max-w-[120px]">{userEmail}</strong></span>
            </div>
          </div>

          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            <button 
              onClick={() => setActiveTab('dashboard')} 
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-all ${activeTab === 'dashboard' ? 'bg-indigo-600/10 text-indigo-400 border-indigo-600/20' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border-transparent'}`}
            >
              <Activity className="w-4 h-4" />
              <span>Developer Dashboard</span>
            </button>

            <button 
              onClick={() => {
                setActiveTab('problems');
                if (questions.length > 0 && !selectedQuestion) {
                  setSelectedQuestion(questions[0]);
                }
              }} 
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-all ${activeTab === 'problems' ? 'bg-indigo-600/10 text-indigo-400 border-indigo-600/20' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border-transparent'}`}
            >
              <Code2 className="w-3.8 h-3.8" />
              <span>Problems Playground</span>
              <span className="ml-auto bg-slate-900 px-1.5 py-0.5 rounded text-[9px] font-bold border border-slate-800 text-slate-300">{questions.length}</span>
            </button>
          </nav>

          {/* Interactive Profile Area */}
          <div className="p-4 border-t border-slate-900 mt-auto bg-slate-950">
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-850 flex items-center justify-center text-xs font-semibold text-indigo-400 border border-indigo-900/35">
                {userName.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs text-white uppercase tracking-wider font-bold block truncate">{userName}</span>
                <span className="text-[10px] text-slate-500 truncate">{userEmail}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4">
              <button 
                onClick={triggerDatabaseReset}
                className="py-1.5 bg-slate-900/60 hover:bg-slate-900 border border-slate-850 hover:border-slate-800 text-[9px] font-bold uppercase text-slate-400 hover:text-slate-300 rounded transition-colors"
                title="Wipe database counters to default values"
              >
                Reset Database
              </button>
              <button 
                onClick={handleLogout}
                className="py-1.5 bg-red-950/20 hover:bg-red-950/40 border border-red-900/30 hover:border-red-900/55 text-[9px] font-bold uppercase text-rose-450 hover:text-rose-400 rounded transition-colors"
              >
                Log Out
              </button>
            </div>
          </div>
        </aside>

        {/* CONTAINER VIEWPORTS */}
        <div className="flex-grow flex flex-col min-w-0 overflow-y-auto">
          
          {/* HEADER BAR */}
          <header className="h-14 border-b border-slate-910 flex items-center justify-between px-8 bg-slate-950/30 backdrop-blur-sm shrink-0">
            <div className="flex items-center gap-4">
              <div className="flex items-center text-xs font-bold gap-1 mt-0.5 text-slate-400">
                <span>PROJECT_STATUS: </span>
                <span className="text-emerald-400 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded font-bold ml-1 text-[10px] tracking-wider">LIVE</span>
              </div>
            </div>

            {/* Quick Stats Header Bar */}
            <div className="flex items-center gap-6">
              {userProfile && (
                <div className="flex items-center gap-5 text-xs text-slate-300">
                  <div className="flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-1 border border-amber-510/20 rounded-md">
                    <Flame className="w-4.5 h-4.5 text-amber-500 fill-amber-500 animate-pulse" />
                    <span>STREAK: <strong className="text-white text-sm font-black">{userProfile.streak} Days</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-teal-500/10 px-2.5 py-1 border border-teal-510/20 rounded-md">
                    <Check className="w-4 h-4 text-emerald-400 stroke-[3px]" />
                    <span>SOLVED: <strong className="text-white text-sm font-black">{userProfile.solvedCount}</strong></span>
                  </div>
                </div>
              )}

              <div className="h-4 w-px bg-slate-850"></div>

              <div className="flex items-center gap-2">
                <span className="h-2 w-2 bg-indigo-500 rounded-full animate-ping"></span>
                <span className="text-[10px] font-mono text-slate-400">VM Sandbox Active</span>
              </div>
            </div>
          </header>

          {/* VIEW: DASHBOARD PANEL */}
          {activeTab === 'dashboard' && (
            <div className="flex-1 p-8 grid grid-cols-12 gap-8 bg-slate-950">
              
              {/* LEFT DASHBOARD COLUMN - Stats cards */}
              <div className="col-span-12 xl:col-span-5 flex flex-col gap-6">
                
                {/* Progress Circle & Breakdown bento */}
                <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl relative overflow-hidden flex flex-col">
                  <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-600/5 rounded-full blur-2xl"></div>
                  <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                    <Activity className="w-4.5 h-4.5 text-indigo-400" />
                    <span>Algorithmic Profile</span>
                  </h3>

                  <div className="flex flex-col md:flex-row items-center justify-around gap-6 py-2">
                    
                    {/* SVG Radial Meter */}
                    <div className="relative w-36 h-36 flex items-center justify-center bg-slate-950/40 rounded-full border border-slate-850">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="72" cy="72" r="62" fill="transparent" stroke="#101726" strokeWidth="8" />
                        <circle 
                          cx="72" 
                          cy="72" 
                          r="62" 
                          fill="transparent" 
                          stroke="#6366f1" 
                          strokeWidth="8" 
                          strokeDasharray="389" 
                          strokeDashoffset={389 - (389 * Math.max(0, userProfile ? (userProfile.solvedCount / questions.length) : 0))}
                          strokeLinecap="round" 
                        />
                      </svg>
                      <div className="absolute text-center">
                        <p className="text-3xl font-black text-white">{userProfile ? userProfile.solvedCount : 0}</p>
                        <p className="text-[9px] text-indigo-400 tracking-widest font-black uppercase mt-0.5">/ {questions.length} SOLVED</p>
                      </div>
                    </div>

                    <div className="space-y-3 shrink-0">
                      <div 
                        onClick={() => {
                          setSelectedDifficulty('Easy');
                          setActiveTab('problems');
                        }}
                        className="flex items-center gap-3 cursor-pointer hover:bg-slate-800/40 p-1.5 rounded-lg transition-colors group"
                        title="Click to view all Easy challenges"
                      >
                        <span className="w-2.5 h-2.5 rounded bg-emerald-500 group-hover:scale-125 transition-transform"></span>
                        <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">Easy Level Problems</span>
                        <span className="text-xs text-slate-500 font-bold ml-auto ml-4 group-hover:text-emerald-400 transition-colors">
                          {submissions.filter(s => s.status === 'Accepted').reduce((acc, current) => {
                            const q = questions.find(item => item.id === current.questionId);
                            if (q?.difficulty === 'Easy' && !acc.includes(q.id)) acc.push(q.id);
                            return acc;
                          }, [] as string[]).length} Completed
                        </span>
                      </div>
                      <div 
                        onClick={() => {
                          setSelectedDifficulty('Medium');
                          setActiveTab('problems');
                        }}
                        className="flex items-center gap-3 cursor-pointer hover:bg-slate-800/40 p-1.5 rounded-lg transition-colors group"
                        title="Click to view all Medium challenges"
                      >
                        <span className="w-2.5 h-2.5 rounded bg-amber-500 group-hover:scale-125 transition-transform"></span>
                        <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">Medium Algorithms</span>
                        <span className="text-xs text-slate-500 font-bold ml-auto group-hover:text-amber-450 transition-colors">
                          {submissions.filter(s => s.status === 'Accepted').reduce((acc, current) => {
                            const q = questions.find(item => item.id === current.questionId);
                            if (q?.difficulty === 'Medium' && !acc.includes(q.id)) acc.push(q.id);
                            return acc;
                          }, [] as string[]).length} Completed
                        </span>
                      </div>
                      <div 
                        onClick={() => {
                          setSelectedDifficulty('Hard');
                          setActiveTab('problems');
                        }}
                        className="flex items-center gap-3 cursor-pointer hover:bg-slate-800/40 p-1.5 rounded-lg transition-colors group"
                        title="Click to view all Hard challenges"
                      >
                        <span className="w-2.5 h-2.5 rounded bg-rose-500 group-hover:scale-125 transition-transform"></span>
                        <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">Hard Challenges</span>
                        <span className="text-xs text-slate-500 font-bold ml-auto group-hover:text-rose-500 transition-colors">
                        {submissions.filter(s => s.status === 'Accepted').reduce((acc, current) => {
                            const q = questions.find(item => item.id === current.questionId);
                            if (q?.difficulty === 'Hard' && !acc.includes(q.id)) acc.push(q.id);
                            return acc;
                          }, [] as string[]).length} Completed
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-850/60 grid grid-cols-2 gap-4">
                    <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850/60">
                      <span className="text-[9px] text-slate-500 font-extrabold uppercase uppercase">CONCURRENT STREAK</span>
                      <p className="text-lg font-black text-amber-500 flex items-center gap-1.5 mt-0.5">
                        <Flame className="w-5 h-5 animate-pulse" />
                        <span>{userProfile ? userProfile.streak : 1} Days Active</span>
                      </p>
                    </div>
                    <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850/60">
                      <span className="text-[9px] text-slate-500 font-extrabold uppercase uppercase">SUBMISSION ACCURACY</span>
                      <p className="text-lg font-black text-emerald-400 mt-0.5">
                        {submissions.length > 0 
                          ? `${Math.round((submissions.filter(s => s.status === 'Accepted').length / submissions.length) * 100)}%` 
                          : '100%'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Categories solving stats */}
                <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl flex-grow flex flex-col shadow-sm">
                  <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                    <Layers className="w-4.5 h-4.5 text-indigo-400" />
                    <span>Domain Mastery Profile</span>
                  </h3>

                  <div className="space-y-3.5 flex-1 flex flex-col justify-center">
                    {['Arrays', 'Strings', 'Greedy', 'Dynamic Programming', 'Graphs', 'Trees'].map(cat => {
                      const count = userProfile?.categoryStats[cat] || 0;
                      // Maximum questions in seed categories is 4 (Arrays)
                      const barPercentage = Math.min(100, Math.max(8, (count / 4) * 100));

                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-slate-300">{cat}</span>
                            <span className="text-slate-500 font-bold">{count} Mastered</span>
                          </div>
                          <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-850">
                            <div 
                              className="h-full bg-indigo-500 rounded-full transition-all"
                              style={{ width: `${barPercentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT DASHBOARD COLUMN - Problem streams or active metrics */}
              <div className="col-span-12 xl:col-span-7 flex flex-col gap-6">
                
                {/* Problems quick launch widget */}
                <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden flex flex-col shadow-sm">
                  
                  <div className="p-5 border-b border-slate-850 flex items-center justify-between bg-slate-900/30">
                    <div>
                      <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400">Algorithmic Problems Feed</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Select and run complex multi-language solutions immediately in our IDE</p>
                    </div>
                    
                    <button 
                      onClick={() => {
                        setActiveTab('problems');
                      }}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-505 text-white text-[10px] font-bold uppercase rounded-lg transition-colors flex items-center gap-2 shadow"
                    >
                      <span>Explore IDE</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="border-b border-slate-850 px-5 py-3 flex flex-wrap items-center justify-between gap-4 bg-slate-950/20">
                    <div className="flex-1 min-w-[180px] relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                      <input 
                        type="text" 
                        placeholder="Search standard LeetCode question..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-855 rounded-lg pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-650 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Difficulty quick filter selector */}
                      <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-850/80 gap-1 shrink-0">
                        {[
                          { id: 'ALL', label: 'All Levels' },
                          { id: 'Easy', label: 'Easy', tint: 'text-emerald-400' },
                          { id: 'Medium', label: 'Medium', tint: 'text-amber-500' },
                          { id: 'Hard', label: 'Hard', tint: 'text-rose-500' }
                        ].map(d => (
                          <button
                            key={d.id}
                            onClick={() => setSelectedDifficulty(d.id as any)}
                            className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase transition-all ${
                              selectedDifficulty === d.id 
                                ? 'bg-indigo-600 text-white shadow-md' 
                                : `text-slate-400 ${d.tint} hover:bg-slate-900`
                            }`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>

                      <select 
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="bg-slate-950 border border-slate-855 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none font-semibold"
                      >
                        <option value="ALL">ALL TOPICS</option>
                        <option value="Arrays">Arrays</option>
                        <option value="Strings">Strings</option>
                        <option value="Greedy">Greedy</option>
                        <option value="Dynamic Programming">DP</option>
                        <option value="Graphs">Graphs</option>
                        <option value="Trees">Trees</option>
                      </select>
                    </div>
                  </div>

                  <div className="max-h-[290px] overflow-y-auto">
                    {filteredQuestions.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        No algorithmic questions match current criteria keyword inputs.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950/40 text-slate-500 font-bold border-b border-slate-850">
                          <tr>
                            <th className="px-5 py-2.5 uppercase tracking-wider text-[9px]">Status</th>
                            <th className="px-5 py-2.5 uppercase tracking-wider text-[9px]">Challenge Name</th>
                            <th className="px-5 py-2.5 uppercase tracking-wider text-[9px] text-center">Difficulty</th>
                            <th className="px-5 py-2.5 uppercase tracking-wider text-[9px] text-right">Topic</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-855/35">
                          {filteredQuestions.map(q => {
                            const isSolved = userProfile?.solvedList.includes(q.id);
                            return (
                              <tr 
                                key={q.id}
                                onClick={() => {
                                  setSelectedQuestion(q);
                                  setActiveTab('problems');
                                }}
                                className="hover:bg-slate-850/30 cursor-pointer transition-all border-l-2 border-transparent hover:border-indigo-500"
                              >
                                <td className="px-5 py-3">
                                  {isSolved ? (
                                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-500/10" />
                                  ) : (
                                    <span className="w-2 h-2 rounded-full bg-slate-750 block ml-1.5"></span>
                                  )}
                                </td>
                                <td className="px-5 py-3 font-semibold text-slate-250 hover:text-white">
                                  {q.title}
                                </td>
                                <td className="px-5 py-3 text-center">
                                  <span className={`px-2 py-0.5 rounded text-[9px] border font-black uppercase tracking-wider ${
                                    q.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20' :
                                    q.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                    'bg-rose-500/10 text-rose-500 border-rose-500/20'
                                  }`}>
                                    {q.difficulty}
                                  </span>
                                </td>
                                <td className="px-5 py-3 text-right text-slate-500 font-mono">
                                  {q.category}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {/* Submissions tracking records list banner */}
                <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400">Your Last Run Records</h3>
                    <span className="text-[10px] text-slate-500 font-semibold">{submissions.length} total attempts log</span>
                  </div>

                  {submissions.length === 0 ? (
                    <div className="p-6 bg-slate-955/50 border border-slate-850/60 rounded-xl text-center text-xs text-slate-500">
                      You haven&apos;t submitted any algorithmic solutions yet. Expand a challenge inside the Problems tab to test!
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                      {submissions.slice(0, 5).map(sub => (
                        <div 
                          key={sub.id}
                          onClick={() => {
                            // Find and load related question inside IDE, select compilation
                            const reqQ = questions.find(item => item.id === sub.questionId);
                            if (reqQ) setSelectedQuestion(reqQ);
                            setLastSubmission(sub);
                            setActiveTab('problems');
                          }}
                          className="bg-slate-950/30 hover:bg-slate-950/70 p-3 rounded-xl border border-slate-850/50 hover:border-indigo-900/40 transition-all flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-1.5 bg-slate-900 border border-slate-800 rounded">
                              {sub.status === 'Accepted' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-500" />
                              )}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-white leading-snug">{sub.questionTitle}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5 font-semibold">
                                Language: <span className="text-slate-450 uppercase">{sub.language}</span> | {new Date(sub.submittedAt).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>

                          <div className="flex gap-4 items-center">
                            <div className="text-right">
                              <span className={`text-[10px] font-black uppercase inline-block px-1.5 py-0.5 rounded ${
                                sub.status === 'Accepted' ? 'bg-emerald-550/10 text-emerald-400' : 'bg-rose-555/10 text-rose-500'
                              }`}>
                                {sub.status}
                              </span>
                              <div className="text-[9px] font-mono text-slate-400 mt-1">
                                Time Rank: <strong className="text-white">{sub.timeComplexity}</strong>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* SIMULATED SMTP MAILBOX ALERTS LOGS */}
                {false && (
                  <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4.5 h-4.5 text-indigo-400" />
                      <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400">SMTP Simulated Mailbox</h3>
                    </div>
                    <span className="text-[10px] bg-slate-950 border border-slate-850 text-indigo-400 px-2 py-0.5 rounded font-black font-mono">
                      {emails.length} ALERT DISPATCHED
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-500 mb-3 leading-normal">
                    The backend Express/MongoDB compiler fires real-time SMTP transactions for milestones and achievements. Click any logs to view full transactional mock layouts:
                  </p>

                  {emails.length === 0 ? (
                    <div className="p-6 bg-slate-955/40 border border-slate-850/60 rounded-xl text-center text-xs text-slate-500">
                      No transactional messages tracked in outbox. Register credentials or submit correct solutions to trigger SMTP feedback!
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {emails.map(mail => {
                        const isExpanded = expandedEmailId === mail.id;
                        return (
                          <div 
                            key={mail.id}
                            className={`bg-slate-950/30 rounded-xl border transition-all ${
                              isExpanded 
                                ? 'border-indigo-500 bg-slate-950/70 p-4' 
                                : 'border-slate-850/60 hover:border-slate-800 p-3 hover:bg-slate-950/50 cursor-pointer'
                            }`}
                            onClick={() => {
                              if (!isExpanded) setExpandedEmailId(mail.id);
                              else setExpandedEmailId(null);
                            }}
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-start gap-2.5">
                                <div className="p-1.5 bg-indigo-950/50 border border-indigo-900/30 rounded mt-0.5 shrink-0">
                                  <Mail className="w-3.5 h-3.5 text-indigo-400" />
                                </div>
                                <div>
                                  <span className="text-[8px] font-black tracking-widest text-indigo-400 uppercase bg-indigo-500/10 px-1 rounded block w-fit">
                                    {mail.type}
                                  </span>
                                  <p className="text-xs font-bold text-white mt-1 leading-snug">{mail.subject}</p>
                                  <p className="text-[9px] text-slate-500 mt-0.5 font-medium">To: {mail.recipient}</p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-[8px] font-mono text-slate-500">{new Date(mail.sentAt).toLocaleTimeString()}</p>
                                <span className="text-[9px] text-indigo-450 hover:text-white font-mono uppercase mt-1 inline-block">
                                  {isExpanded ? 'Collapse' : 'Open Envelope'}
                                </span>
                              </div>
                            </div>

                            {/* Expanded mail detailed template */}
                            {isExpanded && (
                              <div className="mt-4 pt-3 border-t border-slate-850 space-y-3 text-[11px] leading-relaxed text-slate-300 font-sans select-text">
                                <div className="bg-slate-900/60 p-2 rounded text-[10px] font-mono border border-slate-850/50">
                                  <strong className="text-indigo-400">Subject:</strong> {mail.subject}
                                </div>
                                <p className="whitespace-pre-line bg-slate-950/50 p-2.5 rounded-lg border border-slate-850/40 select-text font-medium leading-relaxed">
                                  {mail.body}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                )}

              </div>
            </div>
          )}

          {/* VIEW: PROBLEMS INTERPLAY IDE */}
          {activeTab === 'problems' && (
            <div className="flex-1 flex flex-col xl:flex-row overflow-hidden bg-slate-950">
              
              {/* DESCRIPTION & CONSTRAINTS PLANE (Left Box) */}
              <div className="w-full xl:w-2/5 border-b xl:border-b-0 xl:border-r border-slate-900 flex flex-col overflow-y-auto">
                {selectedQuestion ? (
                  <div className="p-6 space-y-6">
                    <div className="pb-4 border-b border-slate-850/60">
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-black">Problem No. {selectedQuestion.id}</span>
                        <span className={`px-2 py-0.5 rounded text-[9px] border font-black uppercase tracking-wider ml-auto ${
                          selectedQuestion.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20' :
                          selectedQuestion.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                          'bg-rose-500/10 text-rose-550 border-rose-500/20'
                        }`}>
                          {selectedQuestion.difficulty}
                        </span>
                      </div>
                      <h2 className="text-xl font-bold text-white mt-1.5 select-text">{selectedQuestion.title}</h2>
                      <div className="flex items-center gap-1.5 mt-2 text-xs text-indigo-400">
                        <Layers className="w-3.5 h-3.5" />
                        <span className="font-semibold uppercase tracking-wider">{selectedQuestion.category} algos module</span>
                      </div>
                    </div>

                    {/* Left Pane Tab Switcher */}
                    <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-850/80">
                      {[
                        { id: 'problem', label: 'Problem Guide', icon: Info },
                        { id: 'solution', label: 'AI Solution Study', icon: FileCode },
                        { id: 'resources', label: 'Topic Resources', icon: Database }
                      ].map(t => (
                        <button
                          key={t.id}
                          onClick={() => setLeftPaneTab(t.id as any)}
                          className={`flex-1 py-1.5 text-[10px] uppercase font-black tracking-wider rounded transition-all flex items-center justify-center gap-1.5 ${
                            leftPaneTab === t.id 
                              ? 'bg-indigo-600 text-white shadow font-bold' 
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/40'
                          }`}
                        >
                          <t.icon className="w-3.5 h-3.5" />
                          <span>{t.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Tab content conditional rendering */}
                    {leftPaneTab === 'problem' && (
                      <div className="space-y-6">
                        {/* Detailed Prompt */}
                        <div className="space-y-4 text-xs leading-relaxed text-slate-300 font-sans select-text">
                          <p className="whitespace-pre-line font-medium leading-relaxed p-3 bg-slate-900/40 rounded-xl border border-slate-850/60">
                            {selectedQuestion.description}
                          </p>

                          {/* Constraints Block */}
                          <div className="space-y-2">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Constraints & Boundary Limits</p>
                            <ul className="list-disc list-inside space-y-1 text-slate-450">
                              {selectedQuestion.constraints.map((c, i) => (
                                <li key={i} className="font-mono bg-slate-900/20 px-2 py-1 rounded inline-block w-full">{c}</li>
                              ))}
                            </ul>
                          </div>

                          {/* Test cases list wrapper */}
                          <div className="space-y-3 mt-4">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 font-sans">Verification Test Cases</p>
                            <div className="space-y-2">
                              {selectedQuestion.testCases.map((tc, idx) => (
                                <div key={idx} className="bg-slate-900/65 border border-slate-850/50 rounded-lg p-2.5 font-mono text-[11px] grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="text-[9px] text-indigo-400 uppercase font-black font-sans block mb-0.5">Parameters Input</span>
                                    <span className="text-slate-300 font-semibold">{tc.input}</span>
                                  </div>
                                  <div className="border-l border-slate-850/60 pl-3">
                                    <span className="text-[9px] text-pink-400 uppercase font-black font-sans block mb-0.5">Return Output</span>
                                    <span className="text-white font-bold">{tc.expectedOutput}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {leftPaneTab === 'solution' && (
                      <div className="space-y-4 text-xs font-sans text-slate-300">
                        <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-900/35">
                          <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-pink-400" />
                            <span>Ideal Solution Structure</span>
                          </h3>
                          <p className="text-[11px] leading-relaxed select-text font-medium text-slate-300">
                            For <strong>{selectedQuestion.title}</strong>, the target solution involves 
                            <span className="text-emerald-400 font-mono font-bold bg-emerald-500/10 px-1 ml-1 rounded">linear time O(N)</span> 
                            scanning using optimized data pointers, with aux space constrained to 
                            <span className="text-pink-400 font-mono font-bold bg-pink-500/10 px-1 ml-1 rounded">constant space O(1)</span> limits.
                          </p>
                        </div>

                        <div className="space-y-3">
                          <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Step-by-Step Logic Blueprint</h4>
                          <div className="space-y-2 text-[11px] text-slate-350 leading-relaxed">
                            <div className="p-3 bg-slate-900/60 border border-slate-850/60 rounded-xl flex gap-2.5">
                              <span className="text-indigo-400 font-bold font-mono shrink-0">1.</span>
                              <p>Check parameter arrays for null indices or edge lengths, returning corresponding falsy/empty values instantly.</p>
                            </div>
                            <div className="p-3 bg-slate-900/60 border border-slate-850/60 rounded-xl flex gap-2.5">
                              <span className="text-indigo-400 font-bold font-mono shrink-0">2.</span>
                              <p>Initialize state containers on-the-fly (dynamic Maps for indices lookup, or sliding window thresholds) tracking intermediate bounds.</p>
                            </div>
                            <div className="p-3 bg-slate-900/60 border border-slate-850/60 rounded-xl flex gap-2.5">
                              <span className="text-indigo-400 font-bold font-mono shrink-0">3.</span>
                              <p>Loop through indices exactly once, updating state and validating candidate constraints sequentially to ensure low latency.</p>
                            </div>
                          </div>
                        </div>

                        {/* Dynamic Optimal Code Solved presentation */}
                        <div className="p-4 bg-slate-950 rounded-2xl border border-indigo-500/20 space-y-3 relative group">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-pink-400 font-extrabold uppercase tracking-widest flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-pink-500 animate-[pulse_1s_infinite]" />
                              <span>Optimal Solutions Lab ({selectedLang.toUpperCase()})</span>
                            </span>
                            
                            <div className="flex gap-2">
                              {/* Copy button */}
                              <button
                                onClick={() => {
                                  const cacheKey = `${selectedQuestion.id}_${selectedLang}`;
                                  const solCode = solutionCodeCache[cacheKey] || selectedQuestion.starterCode[selectedLang];
                                  navigator.clipboard.writeText(solCode);
                                  setSolutionCopied(true);
                                  setTimeout(() => setSolutionCopied(false), 2000);
                                }}
                                className="px-2.5 py-1 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 text-slate-300 hover:text-white rounded text-[10px] font-bold uppercase transition-all cursor-pointer"
                              >
                                {solutionCopied ? "Copied! ✅" : "Copy Code"}
                              </button>

                              {/* Inject button */}
                              <button
                                onClick={() => {
                                  const cacheKey = `${selectedQuestion.id}_${selectedLang}`;
                                  const solCode = solutionCodeCache[cacheKey] || "";
                                  if (solCode) {
                                    setCodeValue(solCode);
                                    setSolutionInjected(true);
                                    setTimeout(() => setSolutionInjected(false), 2000);
                                  }
                                }}
                                disabled={loadingSolution}
                                className="px-2.5 py-1 bg-indigo-650 hover:bg-indigo-500 disabled:bg-slate-800 text-white rounded text-[10px] font-bold uppercase tracking-wide transition-all cursor-pointer"
                              >
                                {solutionInjected ? "Injected! ⚡" : "Inject into Editor"}
                              </button>
                            </div>
                          </div>

                          {loadingSolution ? (
                            <div className="p-8 flex flex-col items-center justify-center gap-2">
                              <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
                              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Compiling optimal mathematical solution...</span>
                            </div>
                          ) : (
                            <div className="relative">
                              <pre className="font-mono text-[10.5px] text-emerald-300 overflow-x-auto whitespace-pre p-3 bg-slate-905 rounded-xl border border-slate-900 leading-relaxed font-semibold max-h-[300px] select-all">
                                {solutionCodeCache[`${selectedQuestion.id}_${selectedLang}`] || `// Loading elite solution content... Please wait.`}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {leftPaneTab === 'resources' && (
                      <div className="space-y-6 text-xs font-sans text-slate-300">
                        {/* Dynamic category-specific study resources */}
                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-pink-400 animate-pulse" />
                            <span>Targeted {selectedQuestion?.category || "Arrays"} Study Resources</span>
                          </p>
                          
                          <div className="grid grid-cols-1 gap-2.5">
                            {(() => {
                              const category = selectedQuestion?.category || "Arrays";
                              const list = {
                                "Arrays": [
                                  { title: "Two-Pointer Strategy Guide", desc: "Master O(N) array traversals using dual index parameters to avoid O(N²) nested loops.", link: "https://algo.monster/problems/two_pointers_intro" },
                                  { title: "Sliding Window Windowing", desc: "Study contiguous subarray optimizations using dynamic window tracking bounds.", link: "https://leetcode.com/discuss/study-guide/4113149/sliding-window-guide" },
                                  { title: "Kadane's Subarray Mechanics", desc: "Learn maximum sum subarray calculations using active prefix state comparisons.", link: "https://en.wikipedia.org/wiki/Maximum_subarray_problem" }
                                ],
                                "Strings": [
                                  { title: "String Hashing Mechanics", desc: "Understand rolling hashes and prefix queries for rapid substring matching pattern comparisons.", link: "https://cp-algorithms.com/string/string-hashing.html" },
                                  { title: "KMP Pattern Matcher Proof", desc: "Study the Knuth-Morris-Pratt O(N + M) substring lookup algorithm's prefix function state table.", link: "https://cp-algorithms.com/string/kmp.html" }
                                ],
                                "Dynamic Programming": [
                                  { title: "Dynamic Programming Foundations", desc: "Understand the core transition from recursive backtracking to memoized top-down cache systems.", link: "https://leetcode.com/discuss/study-guide/1437877/dynamic-programming-patterns" },
                                  { title: "Coin Change & Knapsack Optimization", desc: "Step-by-step tabulation formulas for subset coin optimization and boundary selection state tables.", link: "https://www.geeksforgeeks.org/0-1-knapsack-problem-dp-10/" }
                                ],
                                "Trees": [
                                  { title: "DFS/BFS Tree Traversals Cheat Sheet", desc: "Comparison sheet of Pre-Order, In-Order, Post-Order and Level-Order recursive/iterative strategies.", link: "https://medium.com/tech-leading-media/binary-tree-traversals-demystified-dfs-bfs-ec2323e1e" },
                                  { title: "Binary Search Tree Properties", desc: "Fundamental properties of left-lesser and right-greater hierarchies for logarithmic searching.", link: "https://www.geeksforgeeks.org/binary-search-tree-data-structure/" }
                                ],
                                "Graphs": [
                                  { title: "Flood-Fill Routing (DFS)", desc: "Navigate connected 2D grid islands efficiently using recursion-stack marking states.", link: "https://www.geeksforgeeks.org/flood-fill-algorithm/" },
                                  { title: "Dijkstra's & Pathfinding Models", desc: "Master greedy shortest path queries with Min-Priority Heap bounds.", link: "https://cp-algorithms.com/graph/dijkstra.html" }
                                ],
                                "Greedy": [
                                  { title: "Greedy Properties Verification", desc: "How to mathematically prove that locally optimal choices lead to globally optimal solutions.", link: "https://www.geeksforgeeks.org/greedy-algorithms/" },
                                  { title: "Interval Overlaps & Scheduling", desc: "Sorting criteria for greedy selection of non-overlapping time envelopes.", link: "https://www.geeksforgeeks.org/activity-selection-problem-greedy-algo-1/" }
                                ],
                                "Math": [
                                  { title: "Sieve of Eratosthenes", desc: "Sift prime indices dynamically up to N in O(N log log N) speed to pass test parameters.", link: "https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html" },
                                  { title: "Number Base Rotation & Modulo", desc: "Pragmatic techniques for base rotations, binary exponentiations, and arithmetic overflows.", link: "https://cp-algorithms.com/algebra/binary-exp.html" }
                                ]
                              }[category as "Arrays" | "Strings" | "Dynamic Programming" | "Trees" | "Graphs" | "Greedy" | "Math"] || [];

                              return list.map((res, rIdx) => (
                                <a
                                  key={rIdx}
                                  href={res.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-3.5 rounded-xl bg-slate-900/60 hover:bg-indigo-950/20 border border-slate-850 hover:border-indigo-500/30 transition-all flex justify-between items-center group cursor-pointer"
                                >
                                  <div className="space-y-1 pr-4">
                                    <h4 className="text-xs font-black text-white group-hover:text-indigo-400 transition-colors">{res.title}</h4>
                                    <p className="text-[11px] leading-relaxed text-slate-400 group-hover:text-slate-300 transition-colors">{res.desc}</p>
                                  </div>
                                  <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-pink-400 transition-colors shrink-0" />
                                </a>
                              ));
                            })()}
                          </div>
                        </div>

                        {/* Interactive Big-O Complexity cheatsheet table */}
                        <div className="space-y-2.5">
                          <p className="text-[10px] font-black uppercase text-slate-450 tracking-wider flex items-center gap-1 mt-1.5">
                            <Layers className="w-3.5 h-3.5 text-indigo-450" />
                            <span>Asymptotic Reference Complexity Matrix</span>
                          </p>
                          <div className="border border-slate-850 bg-slate-950 rounded-xl overflow-hidden shadow-sm">
                            <table className="w-full text-left text-[11px] border-collapse font-mono">
                              <thead>
                                <tr className="bg-slate-900 border-b border-slate-850/80 text-[10px] text-slate-400 uppercase font-bold">
                                  <th className="p-2.5 font-sans">Data Structure</th>
                                  <th className="p-2.5 text-center">Avg Time</th>
                                  <th className="p-2.5 text-center">Worst Time</th>
                                  <th className="p-2.5 text-center">Space Aux</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-850/45 text-slate-300">
                                <tr>
                                  <td className="p-2.5 text-slate-200 font-sans font-bold">Hash Map Lookup</td>
                                  <td className="p-2.5 text-center text-emerald-400 font-semibold">O(1)</td>
                                  <td className="p-2.5 text-center text-rose-500 font-semibold">O(N)</td>
                                  <td className="p-2.5 text-center text-pink-400 font-semibold">O(N)</td>
                                </tr>
                                <tr>
                                  <td className="p-2.5 text-slate-200 font-sans font-bold">Binary Search</td>
                                  <td className="p-2.5 text-center text-emerald-400 font-semibold">O(log N)</td>
                                  <td className="p-2.5 text-center text-emerald-400 font-semibold">O(log N)</td>
                                  <td className="p-2.5 text-center text-emerald-400 font-semibold">O(1)</td>
                                </tr>
                                <tr>
                                  <td className="p-2.5 text-slate-200 font-sans font-bold">Quick Sort</td>
                                  <td className="p-2.5 text-center text-amber-500 font-semibold">O(N log N)</td>
                                  <td className="p-2.5 text-center text-rose-500 font-semibold">O(N²)</td>
                                  <td className="p-2.5 text-center text-emerald-400 font-semibold">O(log N)</td>
                                </tr>
                                <tr>
                                  <td className="p-2.5 text-slate-200 font-sans font-bold">DFS / BFS</td>
                                  <td className="p-2.5 text-center text-amber-500 font-semibold">O(V + E)</td>
                                  <td className="p-2.5 text-center text-amber-500 font-semibold">O(V + E)</td>
                                  <td className="p-2.5 text-center text-pink-400 font-semibold">O(V)</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>


                      </div>
                    )}

                    {/* AI Feedback Pane for Selected Question Solution */}
                    {lastSubmission && lastSubmission.questionId === selectedQuestion.id && (
                      <div className="pt-4 border-t border-slate-850/60 space-y-4">
                        <div className="bg-gradient-to-r from-indigo-950/40 to-pink-950/20 p-4 rounded-xl border border-indigo-500/20">
                          <div className="flex items-center gap-2 mb-2">
                            <Brain className="w-5 h-5 text-indigo-400 animate-pulse shrink-0" />
                            <h4 className="text-xs uppercase tracking-wider text-white font-extrabold font-mono">Advanced AI Complexity Review</h4>
                            <span className="text-[8px] uppercase tracking-widest font-black bg-pink-500/15 text-pink-400 px-1.5 rounded ml-auto">Verified</span>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 mb-4 select-text">
                            <div className="bg-slate-950/80 p-2.5 rounded border border-slate-850/80">
                              <span className="text-[8px] text-slate-500 font-bold block uppercase font-mono">Time Complexity Proof</span>
                              <span className="text-sm text-emerald-400 font-mono font-bold block mt-0.5">{lastSubmission.timeComplexity}</span>
                            </div>
                            <div className="bg-slate-950/80 p-2.5 rounded border border-slate-850/80">
                              <span className="text-[8px] text-slate-500 font-bold block uppercase font-mono">Space Complexity Proof</span>
                              <span className="text-sm text-pink-400 font-mono font-bold block mt-0.5">{lastSubmission.spaceComplexity}</span>
                            </div>
                          </div>

                          <div className="text-xs text-slate-300 leading-relaxed font-sans space-y-3 overflow-y-auto max-h-[300px] select-text pr-1 border-t border-slate-850 pt-3">
                            <div className="prose prose-invert prose-xs text-[11px]">
                              {lastSubmission.analysis.split('\n').map((para, pIdx) => {
                                if (para.startsWith('###')) {
                                  return <h4 key={pIdx} className="text-white font-bold text-xs uppercase mt-3 mb-1 font-mono">{para.replace('###', '').trim()}</h4>;
                                }
                                if (para.startsWith('####')) {
                                  return <h5 key={pIdx} className="text-indigo-400 font-bold text-[11px] mt-2 mb-1">{para.replace('####', '').trim()}</h5>;
                                }
                                if (para.startsWith('-')) {
                                  return <li key={pIdx} className="ml-3 mt-1 text-slate-350 list-disc">{para.replace('-', '').trim()}</li>;
                                }
                                return <p key={pIdx} className="mt-1 font-medium">{para}</p>;
                              })}
                            </div>
                          </div>

                          {/* 3 suggestions */}
                          {lastSubmission.suggestions && lastSubmission.suggestions.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-slate-850/60">
                              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-pink-500" />
                                <span>Optimization Suggestions (Big-O Impact)</span>
                              </div>
                              <div className="space-y-1 text-[11px] text-slate-350 select-text">
                                {lastSubmission.suggestions.slice(0, 3).map((su, sIdx) => (
                                  <div key={sIdx} className="bg-slate-950/40 p-2 rounded border border-slate-850/40 flex items-start gap-2">
                                    <span className="text-indigo-400 font-bold shrink-0">{sIdx+1}.</span>
                                    <span>{su}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-12 text-center text-xs text-slate-550 flex flex-col items-center justify-center h-full gap-2">
                    <Code2 className="w-8 h-8 opacity-40 animate-pulse text-indigo-400" />
                    <span>Select an operational algorithm from the catalog lists to debug</span>
                  </div>
                )}
              </div>

              {/* HIGH DENSITY EDITOR WORKSPACE (Right Panel) */}
              <div className="flex-1 flex flex-col overflow-hidden bg-slate-900/40">
                
                {/* IDE Navigation Controls */}
                <div className="h-12 border-b border-slate-900 bg-slate-950 flex items-center justify-between px-6 shrink-0">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black uppercase text-slate-400">Current Codebase Starter</span>
                    <div className="h-4 w-px bg-slate-800"></div>

                    {/* SELECT LANGUAGE TABS */}
                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-850">
                      {(['javascript', 'python', 'cpp', 'java'] as const).map(lang => (
                        <button
                          key={lang}
                          onClick={() => setSelectedLang(lang)}
                          className={`px-3 py-1 text-[10px] uppercase font-black rounded transition-all ${selectedLang === lang ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                          {lang === 'javascript' ? 'JavaScript' : lang === 'python' ? 'Python' : lang === 'cpp' ? 'C++' : 'Java'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Automated AI Correct Solution Agent */}
                    <button 
                      onClick={handleAiAutoSolve}
                      disabled={isAiSolving || isCompiling}
                      className="flex items-center gap-1.5 py-1.5 px-3.5 bg-gradient-to-r from-pink-600 to-indigo-650 hover:from-pink-550 hover:to-indigo-550 disabled:from-slate-800 disabled:to-slate-800 rounded text-[9.5px] text-white font-black uppercase tracking-wider cursor-pointer transition-all hover:scale-[1.02] active:scale-95 shadow shadow-pink-600/10"
                    >
                      <Sparkles className={`w-3.5 h-3.5 text-pink-200 ${isAiSolving ? 'animate-spin' : ''}`} />
                      <span>{isAiSolving ? 'AI Executing Correct Solution...' : 'AI Solve & Fix Code'}</span>
                    </button>

                    {/* Reset original solution template helper */}
                    <button 
                      onClick={() => {
                        if (selectedQuestion && confirm("Reset code editor back to initial template?")) {
                          if (selectedLang === 'javascript') setCodeValue(selectedQuestion.starterCode.javascript);
                          else if (selectedLang === 'python') setCodeValue(selectedQuestion.starterCode.python);
                          else if (selectedLang === 'cpp') setCodeValue(selectedQuestion.starterCode.cpp);
                          else if (selectedLang === 'java') setCodeValue(selectedQuestion.starterCode.java);
                        }
                      }}
                      className="flex items-center gap-1.5 py-1.5 px-2.5 bg-slate-900 hover:bg-slate-850/80 rounded border border-slate-850 hover:border-slate-800 text-[9px] text-slate-400 hover:text-slate-200 transition-colors uppercase font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Restore Seed Code</span>
                    </button>
                  </div>
                </div>

                {/* RAW LINE EDITOR TEXT AREA */}
                <div className="flex-grow relative flex overflow-hidden">
                  
                  {/* Pseudo Line Numbers bar */}
                  <div className="w-10 bg-slate-950 border-r border-slate-905 flex flex-col py-4 select-none font-mono text-[11px] text-slate-600 text-right pr-2.5">
                    {Array.from({ length: 28 }).map((_, i) => (
                      <span key={i} className="leading-5 h-5 block">{i + 1}</span>
                    ))}
                  </div>

                  {/* Operational Editor */}
                  <textarea
                    value={codeValue}
                    onChange={(e) => setCodeValue(e.target.value)}
                    spellCheck={false}
                    className="flex-1 h-full bg-slate-900 text-slate-100 p-4 font-mono text-xs leading-relaxed focus:outline-none resize-none overflow-y-auto select-text"
                    placeholder="// Implement algorithmic solution logic here..."
                    style={{ tabSize: 4 }}
                  />
                </div>

                {/* BOTTOM CONSOLE & EVALUATION INTERACTIVITY PANEL */}
                <div className="h-64 border-t border-slate-900 bg-slate-950 flex flex-col shrink-0 overflow-hidden">
                  
                  {/* Console Tabs */}
                  <div className="h-10 border-b border-slate-900 bg-slate-950 px-6 flex items-center justify-between">
                    <div className="flex gap-4">
                      <button 
                        onClick={() => setActiveConsoleTab('results')}
                        className={`pb-2 text-xs font-bold uppercase tracking-wider text-[10px] pt-2.5 transition-all outline-none ${activeConsoleTab === 'results' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-slate-450'}`}
                      >
                        Execution Outcomes
                      </button>
                      <button 
                        onClick={() => setActiveConsoleTab('testcases')}
                        className={`pb-2 text-xs font-bold uppercase tracking-wider text-[10px] pt-2.5 transition-all outline-none ${activeConsoleTab === 'testcases' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-slate-450'}`}
                      >
                        Test Case Params
                      </button>
                    </div>

                    {/* Submit Run Operations Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={handleRunCode}
                        disabled={isCompiling}
                        className="py-1 px-3 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 hover:border-slate-700 text-xs font-bold uppercase tracking-wide transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        {isCompiling ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5 text-emerald-450" />
                        )}
                        <span>Run</span>
                      </button>

                      <button
                        onClick={handleSubmitCode}
                        disabled={isCompiling}
                        className="py-1 px-4.5 bg-indigo-650 hover:bg-indigo-600 font-bold text-xs uppercase tracking-wider rounded text-white transition-colors flex items-center gap-1.5 shadow-lg shadow-indigo-600/15 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                        <span>Submit</span>
                      </button>
                    </div>
                  </div>

                  {/* Inner workspace tab visual displays */}
                  <div className="flex-1 bg-slate-915 p-4 font-mono text-xs leading-relaxed overflow-y-auto select-text">
                    
                    {/* Console Tab: RESULTS */}
                    {activeConsoleTab === 'results' && (
                      <div className="space-y-3">
                        {isCompiling && evaluationProgress && (
                          <div className="p-4 bg-indigo-950/20 border border-indigo-900/40 rounded-xl space-y-2">
                            <p className="text-xs text-indigo-400 font-extrabold flex items-center gap-2">
                              <RefreshCw className="w-4 h-4 animate-spin text-pink-400" />
                              <span>{evaluationProgress}</span>
                            </p>
                            <div className="h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-500 rounded-full animate-[shimmer_1.5s_infinite]" style={{ width: '65%' }}></div>
                            </div>
                          </div>
                        )}

                        {!isCompiling && lastSubmission && lastSubmission.questionId === selectedQuestion?.id && (
                          lastSubmission.status === 'Accepted' ? (
                            <div className="bg-slate-900/80 border border-emerald-500/20 rounded-2xl p-5 space-y-4 shadow-xl">
                              {/* Header */}
                              <div className="flex items-center justify-between border-b border-slate-850 pb-3">
                                <div className="flex items-center gap-3">
                                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 select-none">
                                    <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                                  </span>
                                  <div>
                                    <h4 className="text-sm font-black text-white uppercase tracking-wider select-none">Accepted</h4>
                                    <p className="text-[10px] text-slate-400 select-none">Success! All validation tests passed cleanly in Sandbox VM.</p>
                                  </div>
                                </div>
                                <div className="text-right select-none">
                                  <span className="text-[10px] text-slate-500 font-mono">SUBMISSION ID:</span>
                                  <p className="text-[11px] font-mono font-bold text-slate-300">{lastSubmission.id}</p>
                                </div>
                              </div>

                              {/* Big Stats Grid */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                
                                {/* Time complexity stats card */}
                                <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-xl space-y-3 relative overflow-hidden group">
                                  <div className="absolute top-2 right-2 text-emerald-500/10 font-bold text-3xl font-mono group-hover:scale-110 transition-transform select-none">ms</div>
                                  <div className="space-y-1 select-none">
                                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Runtime</span>
                                    <div className="flex items-baseline gap-1.5">
                                      <span className="text-2xl font-black text-emerald-400 tracking-tight">{lastSubmission.runtime}</span>
                                      <span className="text-[10.5px] font-medium text-slate-400">ms</span>
                                    </div>
                                  </div>
                                  <div className="space-y-1.5">
                                    <p className="text-xs text-slate-300 leading-snug font-medium select-none">
                                      Beats <strong className="text-emerald-400 font-extrabold">{lastSubmission.beatsRuntime || 96.4}%</strong> of {selectedLang === 'javascript' ? 'JavaScript' : selectedLang === 'python' ? 'Python' : selectedLang === 'cpp' ? 'C++' : 'Java'} submissions
                                    </p>
                                    {/* Progress bar simulation */}
                                    <div className="h-2 bg-slate-900 rounded-full border border-slate-850/50 relative overflow-hidden">
                                      <div 
                                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-1000" 
                                        style={{ width: `${lastSubmission.beatsRuntime || 96.4}%` }}
                                      />
                                      {/* Target indicator pin */}
                                      <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-white ring-2 ring-emerald-500 shadow animate-pulse"></span>
                                    </div>
                                    <div className="flex justify-between text-[8px] font-bold text-slate-500 font-mono pt-1 select-none">
                                      <span>50ms (Limit)</span>
                                      <span>Optimal (&lt;10ms)</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Memory complexity stats card */}
                                <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-xl space-y-3 relative overflow-hidden group">
                                  <div className="absolute top-2 right-2 text-pink-500/10 font-bold text-3xl font-mono group-hover:scale-110 transition-transform select-none">MB</div>
                                  <div className="space-y-1 select-none">
                                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Memory usage</span>
                                    <div className="flex items-baseline gap-1.5">
                                      <span className="text-2xl font-black text-pink-400 tracking-tight">{(lastSubmission.spaceComplexity === 'O(1)' || lastSubmission.spaceComplexity === 'O(1) auxiliary') ? '39.81' : '41.42'}</span>
                                      <span className="text-[10.5px] font-medium text-slate-400">MB</span>
                                    </div>
                                  </div>
                                  <div className="space-y-1.5">
                                    <p className="text-xs text-slate-300 leading-snug font-medium select-none">
                                      Beats <strong className="text-pink-400 font-extrabold">{lastSubmission.beatsMemory || 89.2}%</strong> of users
                                    </p>
                                    {/* Progress bar simulation */}
                                    <div className="h-2 bg-slate-900 rounded-full border border-slate-850/50 relative overflow-hidden">
                                      <div 
                                        className="h-full bg-gradient-to-r from-pink-600 to-pink-400 rounded-full transition-all duration-1000" 
                                        style={{ width: `${lastSubmission.beatsMemory || 89.2}%` }}
                                      />
                                      {/* Target indicator pin */}
                                      <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-white ring-2 ring-pink-500 shadow animate-pulse"></span>
                                    </div>
                                    <div className="flex justify-between text-[8px] font-bold text-slate-500 font-mono pt-1 select-none">
                                      <span>64MB (Limit)</span>
                                      <span>Minimal (&lt;15MB)</span>
                                    </div>
                                  </div>
                                </div>

                              </div>

                              {/* Algorithmic Complexity Evaluation footer summary */}
                              <div className="p-3.5 bg-slate-950/30 border border-slate-850/40 rounded-xl space-y-1.5 select-text">
                                <div className="flex items-center gap-2 text-[10px] text-indigo-400 font-black uppercase tracking-wider select-none">
                                  <Brain className="w-3.5 h-3.5 text-indigo-400" />
                                  <span>Algorithmic Real-Time Evaluation Proof</span>
                                </div>
                                <p className="text-[11.5px] text-slate-300 leading-relaxed font-semibold select-text">
                                  The computational bounds are evaluated at <strong className="text-white bg-slate-950/40 px-1 rounded">{lastSubmission.timeComplexity}</strong> Time complexity and <strong className="text-white bg-slate-950/40 px-1 rounded">{lastSubmission.spaceComplexity}</strong> space parameters. Check the <strong className="text-indigo-400 bg-indigo-500/5 hover:bg-slate-800 transition-colors px-1.5 py-0.5 rounded border border-indigo-500/20 cursor-pointer select-none" onClick={() => setLeftPaneTab('solution')}>AI Solution Study</strong> tab on the left for formal mathematical proofs!
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="p-4 rounded-xl border bg-rose-955/20 border-rose-900/35 text-slate-200 space-y-3">
                              <div className="flex items-center gap-2.5 mb-2">
                                <span className="px-2.5 py-0.5 bg-rose-500/15 border border-rose-500/30 text-rose-500 text-[10px] font-black rounded uppercase">Challenge Failed ❌</span>
                                <span className="text-[10px] font-semibold text-slate-550">Evaluated in {lastSubmission.runtime}ms</span>
                              </div>
                              <p className="text-xs font-semibold text-slate-300 leading-normal select-text">
                                Status: <strong className="text-white uppercase">{lastSubmission.status}</strong>. Your algorithm could not successfully satisfy all evaluation suites.
                              </p>
                              {lastSubmission.errorMessage && (
                                <div className="p-3 bg-red-950/30 border border-red-900/35 rounded-lg text-rose-400 text-xs font-mono select-text whitespace-pre-line leading-relaxed">
                                  {lastSubmission.errorMessage}
                                </div>
                              )}
                              <p className="text-xs text-slate-400 font-medium select-none">
                                Prompt: Tap <span className="text-pink-400 font-black">&quot;AI Solve &amp; Fix Code&quot;</span> in the header to synthesize correct functions, then resubmit to claim milestones!
                              </p>
                            </div>
                          )
                        )}

                        {!isCompiling && runOutput && (
                          <div className="p-3 bg-slate-950/70 border border-slate-850/60 rounded-lg">
                            <span className="text-[10px] text-indigo-400 uppercase font-black block mb-1">Sandbox Execution Log</span>
                            <span className="text-emerald-400 block font-semibold">{runOutput}</span>
                          </div>
                        )}

                        {!isCompiling && runError && (
                          <div className="p-3 bg-rose-950/20 border border-rose-900/30 rounded-lg text-rose-400">
                            <span className="text-[10px] text-rose-500 uppercase font-black block mb-1">Compilation Error</span>
                            {runError}
                          </div>
                        )}

                        {!isCompiling && !runOutput && !runError && (!lastSubmission || lastSubmission.questionId !== selectedQuestion?.id) && (
                          <div className="text-slate-550 text-xs py-6 text-center select-none">
                            No active evaluation traces in console buffer. Set parameters and click Compilation button above!
                          </div>
                        )}
                      </div>
                    )}

                    {/* Console Tab: TESTCASES INPUT */}
                    {activeConsoleTab === 'testcases' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between select-none">
                          <p className="text-[10px] font-sans text-indigo-400 font-bold uppercase tracking-wider">Configure Custom Parameters for Sandbox VM Standard Execution</p>
                          <span className="text-[9px] text-slate-550 font-medium">Click any default case to prefill input:</span>
                        </div>
                        
                        {/* Interactive Case Select button groups */}
                        {selectedQuestion && selectedQuestion.testCases && (
                          <div className="flex flex-wrap gap-2 select-none">
                            {selectedQuestion.testCases.map((tc, tcIdx) => (
                              <button
                                key={tcIdx}
                                onClick={() => setCustomInputValue(tc.input)}
                                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-850 hover:border-slate-800 text-[10.5px] font-mono rounded-lg transition-all text-slate-300 hover:text-white hover:scale-[1.03] cursor-pointer"
                                title="Click to prefill custom input tester"
                              >
                                Case {tcIdx + 1}: <strong className="text-indigo-400">{tc.input.length > 20 ? tc.input.slice(0, 20) + '...' : tc.input}</strong>
                              </button>
                            ))}
                          </div>
                        )}

                        <textarea
                          value={customInputValue}
                          onChange={(e) => setCustomInputValue(e.target.value)}
                          className="w-full bg-slate-950/80 border border-slate-850/70 p-3 rounded-xl font-mono text-xs text-slate-200 outline-none focus:border-indigo-550 h-24 resize-none select-text"
                          placeholder="e.g. [2,7,11,15], 9"
                        />
                        <div className="flex gap-2 text-[10px] font-sans text-slate-500 select-none">
                          <span className="bg-slate-900/40 px-2 py-0.5 rounded border border-slate-850/60">Input payload undergoes VM sandbox sanitization on execution</span>
                        </div>
                      </div>
                    )}



                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      </div>

      {/* FOOTER SHORTCUT BUTTONS */}
      <footer className="h-8 bg-indigo-600 flex items-center px-6 justify-between select-none">
        <div className="text-[9px] font-extrabold text-indigo-100 uppercase tracking-widest flex items-center gap-2">
          <span className="h-2 w-2 bg-emerald-400 rounded-full animate-pulse shrink-0"></span>
          <span>AI Engine Status: Active | Multi-platform compilation offline supported</span>
        </div>
        <div className="hidden sm:flex gap-4 text-[9px] text-indigo-150 font-mono font-medium">
          <span>Ctrl + K Search API</span>
          <span>Alt + R Run VM</span>
          <span>⌘ + Enter Submit Solutions</span>
        </div>
      </footer>

    </div>
  );
}
