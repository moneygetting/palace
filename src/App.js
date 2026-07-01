import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ShoppingBag, 
  Database, 
  Cpu, 
  Terminal, 
  Copy, 
  Check, 
  RefreshCw, 
  UserCheck, 
  QrCode, 
  Code, 
  ArrowRight, 
  Lock, 
  Unlock, 
  Trash2,
  AlertTriangle,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Static products simulating the digital stalls
const STATIC_PRODUCTS = [
  { id: 'PROD-STATIC-99', name: 'Handwoven Dorm Rug', price: 25.00, stall: 'Dorm Decor Co.', image: 'https://images.unsplash.com/photo-1600121848594-d8644e57abab?q=80&w=200&auto=format&fit=crop' },
  { id: 'PROD-STATIC-104', name: 'Organic Student Honey', price: 12.50, stall: 'Campus Beekeepers', image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?q=80&w=200&auto=format&fit=crop' },
  { id: 'PROD-STATIC-122', name: 'Retro Campus Windbreaker', price: 45.00, stall: 'Vintage Campus Threads', image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=200&auto=format&fit=crop' },
  { id: 'PROD-STATIC-215', name: 'Fountain Pen Ink Set', price: 18.00, stall: 'The Scholar\'s Quill', image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?q=80&w=200&auto=format&fit=crop' }
];

export default function App() {
  // Core application state
  const [cart, setCart] = useState([]);
  const [selectedStudentIndex, setSelectedStudentIndex] = useState(0);
  const [mockStudents, setMockStudents] = useState([]);
  const [customNationalId, setCustomNationalId] = useState('');
  
  // Handshake parameters
  const [useCache, setUseCache] = useState(true);
  const [handshakeResult, setHandshakeResult] = useState(null);
  const [handshakeLoading, setHandshakeLoading] = useState(false);
  const [activeSessionContext, setActiveSessionContext] = useState(null);

  // Checkout results
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [orderRef, setOrderRef] = useState('');
  
  // Ticket Decryption Auditor
  const [inputToken, setInputToken] = useState('');
  const [decryptionResult, setDecryptionResult] = useState(null);
  const [decryptionError, setDecryptionError] = useState('');
  const [decryptionLoading, setDecryptionLoading] = useState(false);

  // Logging and server status
  const [logs, setLogs] = useState([]);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [logsAutoRefresh, setLogsAutoRefresh] = useState(true);
  
  // UI copy feedbacks
  const [copiedText, setCopiedText] = useState('');

  // Tab selections
  const [activeTab, setActiveTab] = useState('store');

  // Load students and initial logs on component mount
  useEffect(() => {
    fetchMockStudents();
    fetchLogs();
  }, []);

  // Poll logs periodically if checked
  useEffect(() => {
    if (!logsAutoRefresh) return;
    const interval = setInterval(fetchLogs, 2000);
    return () => clearInterval(interval);
  }, [logsAutoRefresh]);

  const fetchMockStudents = async () => {
    try {
      const res = await fetch('/api/palace/mock-students');
      if (res.ok) {
        const data = await res.json();
        setMockStudents(data.students);
        if (data.students && data.students.length > 0) {
          setCustomNationalId(data.students[0].nationalIdNumber);
        }
      }
    } catch (err) {
      console.error('Failed to load students', err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/palace/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setIsDbConnected(data.isDbConnected);
      }
    } catch (err) {
      console.error('Failed to load logs', err);
    }
  };

  const handleStudentSelect = (index) => {
    setSelectedStudentIndex(index);
    if (mockStudents[index]) {
      setCustomNationalId(mockStudents[index].nationalIdNumber);
    }
    // Reset session context on user change to force a new handshake
    setActiveSessionContext(null);
    setHandshakeResult(null);
    setCheckoutResult(null);
  };

  // Simulate Wix Handshake
  const runHandshake = async () => {
    setHandshakeLoading(true);
    setHandshakeResult(null);
    try {
      const currentStudent = mockStudents[selectedStudentIndex];
      const payload = {
        nationalIdNumber: customNationalId
      };

      if (useCache && currentStudent && currentStudent.nationalIdNumber === customNationalId) {
        payload.cacheData = {
          studentNumber: currentStudent.studentNumber,
          computerNumber: currentStudent.computerNumber,
          firstName: currentStudent.firstName,
          lastName: currentStudent.lastName,
          email: currentStudent.email,
          phone: currentStudent.phone,
          nationalIdNumber: currentStudent.nationalIdNumber
        };
      } else {
        payload.cacheData = null; // Forces DB fallback
      }

      const res = await fetch('/api/palace/handshake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setHandshakeResult({
        status: res.status,
        ok: res.ok,
        data
      });

      if (res.ok) {
        setActiveSessionContext(data);
      }
      fetchLogs();
    } catch (err) {
      setHandshakeResult({
        status: 'Error',
        ok: false,
        data: { error: err.message }
      });
    } finally {
      setHandshakeLoading(false);
    }
  };

  // Cart operations
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : null;
      }
      return item;
    }).filter(Boolean));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const cartSubtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const studentSavings = cart.length > 0 ? 5.00 : 0.00; // Flat discount
  const cartTotal = Math.max(0, cartSubtotal - studentSavings);

  // Simulate Checkout (Fragment B logic)
  const runCheckout = async () => {
    if (!activeSessionContext) {
      alert('Please perform the Portal Handshake first to establish active session context.');
      return;
    }
    if (cart.length === 0) {
      alert('Your cart is empty. Please select products from the Student Palace digital stalls.');
      return;
    }

    setCheckoutLoading(true);
    setCheckoutResult(null);

    const payload = {
      studentNumber: activeSessionContext.studentNumber,
      computerNumber: activeSessionContext.computerNumber,
      nationalIdNumber: activeSessionContext.nationalIdNumber,
      phoneNumber: activeSessionContext.phone || activeSessionContext.phoneNumber || "+26876000000",
      productNumber: cart.map(item => item.id).join(','),
      timestamp: new Date().toISOString()
    };

    try {
      const res = await fetch('/api/palace/checkout-secure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setCheckoutResult({
        status: res.status,
        ok: res.ok,
        data
      });

      if (res.ok && data.key) {
        // Create QR source string
        const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(data.key)}`;
        setQrCodeUrl(qrSrc);
        setOrderRef(`PAL-${Math.floor(100000 + Math.random() * 900000)}`);
        // Fill Auditor input for instant testing
        setInputToken(data.key);
      }
      fetchLogs();
    } catch (err) {
      setCheckoutResult({
        status: 'Error',
        ok: false,
        data: { error: err.message }
      });
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Run Decrypt Auditor
  const runDecryptAuditor = async () => {
    if (!inputToken.trim()) return;
    setDecryptionLoading(true);
    setDecryptionResult(null);
    setDecryptionError('');

    try {
      const res = await fetch('/api/palace/decrypt-auditor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: inputToken.trim() })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setDecryptionResult(data.decrypted);
      } else {
        setDecryptionError(data.error || 'Decryption failed.');
      }
      fetchLogs();
    } catch (err) {
      setDecryptionError(err.message);
    } finally {
      setDecryptionLoading(false);
    }
  };

  // Helper to copy code to clipboard
  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(''), 2000);
  };

  // Static backend integration snippets for Velo
  const wixHandshakeCode = `import { fetch } from 'wix-fetch';
import { local } from 'wix-storage';
import wixLocation from 'wix-location';

export async function onPalaceButtonClick() {
  // 1. Extract National ID and existing context from browser storage
  const nationalId = local.getItem("userNationalId");
  const fallbackCachedProfile = local.getItem("cachedStudentProfile"); 

  const backendUrl = "\${window.location.origin}/api/palace/handshake";

  try {
    const response = await fetch(backendUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        nationalIdNumber: nationalId,
        cacheData: fallbackCachedProfile ? JSON.parse(fallbackCachedProfile) : null
      })
    });

    const sessionData = await response.json();
    if (response.ok) {
        // Cache session tokens directly on browser storage
        local.setItem("palaceSessionContext", JSON.stringify(sessionData));
        // Route directly to storefront page
        wixLocation.to("/student-palace-home");
    }
  } catch (err) {
      console.error("Palace integration handshake failed", err);
  }
}`;

  const wixCheckoutCode = `import { fetch } from 'wix-fetch';
import { local } from 'wix-storage';

export async function processPalaceCheckout(cartItems, pricingSummary) {
  const studentContext = JSON.parse(local.getItem("palaceSessionContext"));
  
  const payload = {
    studentNumber: studentContext.studentNumber,
    computerNumber: studentContext.computerNumber,
    nationalIdNumber: studentContext.nationalIdNumber,
    phoneNumber: studentContext.phone || studentContext.phoneNumber,
    productNumber: cartItems.map(item => item.productId).join(','),
    timestamp: new Date().toISOString()
  };

  try {
    const response = await fetch("\${window.location.origin}/api/palace/checkout-secure", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const orderResult = await response.json();
    
    if (response.ok) {
      // Generate QR Code dynamically
      const qrImageSource = \`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=\${encodeURIComponent(orderResult.key)}\`;
      
      $w("#qrCodeComponent").src = qrImageSource;
      $w("#orderNumberLabel").text = \`Order Ref: PAL-\${Math.floor(100000 + Math.random() * 900000)}\`;
      $w("#totalLabel").text = \`Total Paid: \${pricingSummary.total}\`;
      $w("#discountLabel").text = \`Amount Saved: \${pricingSummary.savings}\`;
      
      $w("#confirmationGroupContainer").expand();
    }
  } catch (err) {
    console.error("Secure checkout logic failed", err);
  }
}`;

  return (
    <div id="student-palace-app" className="min-h-screen bg-[#0d0e12] text-gray-200 font-sans flex flex-col antialiased">
      
      {/* HEADER BAR */}
      <header className="bg-[#12141c] border-b border-[#222634] py-4 px-6 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center shadow-lg shadow-amber-500/10">
              <ShieldCheck className="w-6 h-6 text-[#0d0e12]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Student Palace
                <span className="text-[10px] uppercase font-mono tracking-wider bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20">
                  Microservice Engine
                </span>
              </h1>
              <p className="text-xs text-gray-400">Secure E-commerce Handshake & Cryptographic Ticketing Service</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            {/* Database connection state */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
              isDbConnected 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
                : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25'
            }`}>
              <Database className="w-3.5 h-3.5" />
              <span className="font-mono">
                {isDbConnected ? 'MongoDB Connected' : 'Mock Standalone Fallback'}
              </span>
              <div className={`w-1.5 h-1.5 rounded-full ${isDbConnected ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
            </div>

            {/* Time / Host details */}
            <div className="text-gray-400 font-mono hidden lg:block bg-gray-900 px-3 py-1.5 rounded-lg border border-[#222634]">
              UTC: 2026-06-30 11:13:00
            </div>
          </div>
        </div>
      </header>

      {/* SUBNAV / SELECTORS */}
      <div className="bg-[#10121a] border-b border-[#1b1e2a] py-3 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#151824] p-1 rounded-lg border border-[#222634]">
            <button 
              onClick={() => setActiveTab('store')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === 'store' 
                  ? 'bg-amber-500 text-black font-semibold' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Integration Playground & Store Simulator
            </button>
            <button 
              onClick={() => setActiveTab('velo')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === 'velo' 
                  ? 'bg-amber-500 text-black font-semibold' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              Copy Wix Velo Snippets
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 font-mono">Simulate Wix Account:</span>
            <select 
              value={selectedStudentIndex} 
              onChange={(e) => handleStudentSelect(Number(e.target.value))}
              className="bg-[#151824] border border-[#222634] rounded px-2 py-1 text-xs text-amber-400 font-medium focus:outline-none focus:border-amber-500"
            >
              {mockStudents.length > 0 ? (
                mockStudents.map((st, i) => (
                  <option key={st.studentNumber} value={i}>
                    {st.firstName} {st.lastName} ({st.studentNumber})
                  </option>
                ))
              ) : (
                <option value={0}>Loading student database...</option>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* CORE SPLIT SCREEN VIEW */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* TAB 1: INTEGRATION PLAYGROUND */}
        {activeTab === 'store' && (
          <div className="xl:col-span-8 flex flex-col gap-6">
            
            {/* STEP 1: HANDSHAKE TEST BENCH */}
            <div className="bg-[#12141c] rounded-xl border border-[#222634] p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-sm uppercase font-mono tracking-wider text-amber-500 flex items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-amber-500/10 text-[10px] rounded">Step 01</span>
                    Portal Handshake Authentication (Wix Velo Fragment A)
                  </h2>
                  <p className="text-xs text-gray-400">Handshake fetches active user details & initializes caching state.</p>
                </div>

                <div className="flex items-center gap-4 bg-[#181b29] p-2 rounded-lg border border-[#2c3248]">
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input 
                      type="checkbox" 
                      checked={useCache} 
                      onChange={(e) => setUseCache(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>Simulate Cache Present</span>
                  </label>
                  <div className="text-gray-600">|</div>
                  <div className="text-xs font-mono text-gray-400 flex items-center gap-1">
                    Source: {useCache ? 'Fast Cache (No DB)' : 'DB Fallback (Slow)'}
                  </div>
                </div>
              </div>

              {/* Handshake interactive input fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#161825] p-4 rounded-lg border border-[#222634] mb-4">
                <div>
                  <label className="block text-[11px] uppercase font-mono text-gray-400 mb-1">National ID (Inbound Parameter)</label>
                  <input 
                    type="text" 
                    value={customNationalId}
                    onChange={(e) => setCustomNationalId(e.target.value)}
                    className="w-full bg-[#1e2235] border border-[#2e344e] rounded px-3 py-1.5 text-xs font-mono text-amber-400 focus:outline-none focus:border-amber-500"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">Changing this triggers fallback querying patterns.</p>
                </div>

                <div className="flex flex-col justify-end">
                  <button 
                    onClick={runHandshake}
                    disabled={handshakeLoading}
                    className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-gray-700 text-black font-bold py-2 px-4 rounded text-xs transition-all flex items-center justify-center gap-2 shadow"
                  >
                    {handshakeLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5" />
                    )}
                    Initiate Portal Handshake
                  </button>
                </div>
              </div>

              {/* Handshake Result Console */}
              {handshakeResult && (
                <div className="mt-4 text-xs font-mono">
                  <div className={`p-3 rounded border ${handshakeResult.ok ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-300' : 'bg-red-950/20 border-red-500/20 text-red-300'}`}>
                    <div className="flex items-center justify-between mb-2 pb-1 border-b border-white/5">
                      <span>Response Status: {handshakeResult.status}</span>
                      <span className="text-[10px] uppercase bg-white/10 px-1.5 py-0.5 rounded">
                        API JSON
                      </span>
                    </div>
                    {handshakeResult.ok ? (
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                        <div><span className="text-gray-500">Student No:</span> {handshakeResult.data.studentNumber}</div>
                        <div><span className="text-gray-500">Computer No:</span> {handshakeResult.data.computerNumber}</div>
                        <div><span className="text-gray-500">Name:</span> {handshakeResult.data.firstName} {handshakeResult.data.lastName}</div>
                        <div><span className="text-gray-500">Source Payload:</span> <span className={`uppercase font-bold ${handshakeResult.data.source === 'cache' ? 'text-amber-400' : 'text-blue-400'}`}>{handshakeResult.data.source}</span></div>
                        <div className="col-span-2 mt-1 truncate"><span className="text-gray-500">Phone:</span> {handshakeResult.data.phone}</div>
                      </div>
                    ) : (
                      <div>{handshakeResult.data.error || 'Unknown lookup error occured.'}</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* STEP 2: DIGITAL STALLS & CART */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* STALLS LIST */}
              <div className="bg-[#12141c] rounded-xl border border-[#222634] p-5 shadow-sm">
                <h3 className="text-sm uppercase font-mono tracking-wider text-white mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Stall Merchandise Products
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
                  {STATIC_PRODUCTS.map(product => (
                    <div key={product.id} className="bg-[#161825] border border-[#222634] rounded-lg p-2.5 flex flex-col justify-between hover:border-gray-700 transition-all">
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-20 object-cover rounded mb-2 filter brightness-90"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="text-[10px] text-amber-500 font-mono">{product.stall}</div>
                        <h4 className="text-xs font-bold text-white truncate">{product.name}</h4>
                        <div className="text-xs font-mono text-gray-400 mt-1">${product.price.toFixed(2)}</div>
                      </div>
                      <button 
                        onClick={() => addToCart(product)}
                        className="mt-2 w-full bg-[#1e2235] hover:bg-amber-500 hover:text-black text-gray-300 font-medium py-1 rounded text-[11px] transition-all"
                      >
                        + Add To Cart
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* CART SIMULATOR */}
              <div className="bg-[#12141c] rounded-xl border border-[#222634] p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-sm uppercase font-mono tracking-wider text-white mb-3 flex items-center gap-2 justify-between">
                    <span className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-amber-500" />
                      Wix Simulated Shopping Cart
                    </span>
                    <span className="text-xs bg-[#1e2235] text-gray-400 px-2 py-0.5 rounded font-mono">
                      {cart.length} items
                    </span>
                  </h3>

                  {cart.length === 0 ? (
                    <div className="h-44 rounded-lg border border-dashed border-[#222634] flex flex-col items-center justify-center text-gray-500 text-xs p-4 text-center">
                      <ShoppingBag className="w-8 h-8 text-gray-600 mb-2" />
                      Stall cart is empty.
                      <span className="text-[10px] text-gray-600 mt-1">Select items on the left to begin secure transaction simulation.</span>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                      {cart.map(item => (
                        <div key={item.id} className="bg-[#161825] border border-[#222634] rounded p-2 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-white">{item.name}</div>
                            <div className="text-[10px] text-gray-400 font-mono">${item.price.toFixed(2)}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 bg-[#1e2235] px-2 py-1 rounded border border-[#2c3248]">
                              <button onClick={() => updateQuantity(item.id, -1)} className="text-gray-400 hover:text-white px-1 font-bold">-</button>
                              <span className="font-mono text-white text-xs">{item.quantity}</span>
                              <button onClick={() => updateQuantity(item.id, 1)} className="text-gray-400 hover:text-white px-1 font-bold">+</button>
                            </div>
                            <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-300">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cart summary calculations and triggers */}
                {cart.length > 0 && (
                  <div className="border-t border-[#222634] pt-3 mt-3">
                    <div className="space-y-1.5 text-xs font-mono text-gray-400">
                      <div className="flex justify-between">
                        <span>Merchandise Subtotal:</span>
                        <span>${cartSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>Wix Student discount coupon applied:</span>
                        <span>-${studentSavings.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-white font-bold border-t border-[#222634] pt-1 text-sm">
                        <span>Total Checkout Balance:</span>
                        <span>${cartTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    <button
                      onClick={runCheckout}
                      disabled={checkoutLoading || !activeSessionContext}
                      className={`mt-3 w-full py-2.5 rounded text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                        activeSessionContext 
                          ? 'bg-amber-500 hover:bg-amber-600 text-black shadow' 
                          : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-[#222634]'
                      }`}
                    >
                      {checkoutLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                      Secure Cart Purchase & Encrypt (Fragment B)
                    </button>
                    {!activeSessionContext && (
                      <p className="text-[10px] text-center text-amber-500/70 mt-1 flex items-center justify-center gap-1">
                        <Info className="w-3 h-3" /> Perform Portal Handshake first to enable purchase.
                      </p>
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* SYSTEM AUDIT: CHECKOUT OUTPUT RESULTS (QR DISPLAY) */}
            {checkoutResult && checkoutResult.ok && (
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#12141c] rounded-xl border border-emerald-500/35 p-5 shadow-lg relative"
              >
                <div className="absolute top-0 right-0 bg-emerald-500/10 text-emerald-400 text-[9px] uppercase font-mono px-2 py-1 rounded-bl-lg border-l border-b border-emerald-500/25">
                  Secure Ticket Issued
                </div>

                <h3 className="text-sm uppercase font-mono tracking-wider text-emerald-400 mb-4 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Cryptographic Order Confirmation
                </h3>

                <div className="flex flex-col md:flex-row gap-6 items-center">
                  
                  {/* Real QR code generated dynamically using standard API */}
                  <div className="bg-white p-3 rounded-lg shadow-inner flex items-center justify-center">
                    {qrCodeUrl ? (
                      <img 
                        src={qrCodeUrl} 
                        alt="Order QR Code" 
                        className="w-32 h-32 border border-gray-200"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-32 h-32 bg-gray-200 flex items-center justify-center text-gray-400 text-xs">QR Loading...</div>
                    )}
                  </div>

                  <div className="flex-1 space-y-3">
                    <div className="bg-[#161825] p-3 rounded border border-emerald-500/20">
                      <div className="text-[10px] uppercase font-mono text-gray-500 mb-1">Encrypted Symmetric Ticket Key (AES-256-CBC)</div>
                      <div className="font-mono text-xs text-amber-400 break-all select-all flex items-start gap-2 bg-[#0c0d15] p-2 rounded max-h-[80px] overflow-y-auto">
                        {checkoutResult.data.key}
                      </div>
                      <div className="mt-2 flex gap-2">
                        <button 
                          onClick={() => copyToClipboard(checkoutResult.data.key, 'encryptedKey')}
                          className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                        >
                          {copiedText === 'encryptedKey' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          Copy Token
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                      <div>
                        <div className="text-gray-500">Order Ref:</div>
                        <div className="font-bold text-white">{orderRef}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Total Paid:</div>
                        <div className="font-bold text-white">${cartTotal.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Amt Saved:</div>
                        <div className="font-bold text-emerald-400">${studentSavings.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Issued On:</div>
                        <div className="font-bold text-gray-300">Just Now</div>
                      </div>
                    </div>
                  </div>

                </div>
              </motion.div>
            )}

          </div>
        )}

        {/* TAB 2: COPY WIX VELO SNIPPETS */}
        {activeTab === 'velo' && (
          <div className="xl:col-span-8 flex flex-col gap-6">
            <div className="bg-[#12141c] rounded-xl border border-[#222634] p-5">
              <h2 className="text-sm uppercase font-mono tracking-wider text-amber-500 mb-2 flex items-center gap-2">
                <Code className="w-4 h-4" />
                Wix Velo Integration Snippets
              </h2>
              <p className="text-xs text-gray-400 mb-6">
                Paste these Javascript snippets directly behind your Wix Studio buttons. They are fully pre-wired to talk to this backend microservice.
              </p>

              <div className="space-y-6">
                
                {/* Fragment A */}
                <div className="bg-[#161825] border border-[#222634] rounded-lg overflow-hidden">
                  <div className="bg-[#1a1d2e] px-4 py-2 flex items-center justify-between border-b border-[#222634]">
                    <span className="text-xs font-mono text-white font-bold">Fragment A: Portal Handshake Hook (Wix Portal Button)</span>
                    <button 
                      onClick={() => copyToClipboard(wixHandshakeCode, 'handshake')}
                      className="bg-[#242942] hover:bg-amber-500 hover:text-black text-gray-300 px-3 py-1 rounded text-xs transition-all flex items-center gap-1"
                    >
                      {copiedText === 'handshake' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Code
                    </button>
                  </div>
                  <pre className="p-4 overflow-x-auto text-[11px] font-mono text-emerald-300 max-h-[300px] bg-[#0c0d15]">
                    {wixHandshakeCode}
                  </pre>
                </div>

                {/* Fragment B */}
                <div className="bg-[#161825] border border-[#222634] rounded-lg overflow-hidden">
                  <div className="bg-[#1a1d2e] px-4 py-2 flex items-center justify-between border-b border-[#222634]">
                    <span className="text-xs font-mono text-white font-bold">Fragment B: Checkout Generator (Wix Purchase Button)</span>
                    <button 
                      onClick={() => copyToClipboard(wixCheckoutCode, 'checkoutCode')}
                      className="bg-[#242942] hover:bg-amber-500 hover:text-black text-gray-300 px-3 py-1 rounded text-xs transition-all flex items-center gap-1"
                    >
                      {copiedText === 'checkoutCode' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Code
                    </button>
                  </div>
                  <pre className="p-4 overflow-x-auto text-[11px] font-mono text-emerald-300 max-h-[300px] bg-[#0c0d15]">
                    {wixCheckoutCode}
                  </pre>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* RIGHT PANEL: AUDITOR & SYSTEM LOGS (ALWAY VISIBLE SIDEBAR) */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          
          {/* TICKET DECRYPTION AUDITOR */}
          <div className="bg-[#12141c] rounded-xl border border-[#222634] p-5 shadow-sm">
            <h3 className="text-sm uppercase font-mono tracking-wider text-white mb-2 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-amber-500" />
              Symmetric Decryption Auditor
            </h3>
            <p className="text-xs text-gray-400 mb-3">Paste a generated Base64 ticket key here to verify the decryption routine.</p>

            <div className="space-y-3">
              <textarea 
                value={inputToken}
                onChange={(e) => setInputToken(e.target.value)}
                placeholder="iv_base64:ciphertext_base64"
                rows={3}
                className="w-full bg-[#161825] border border-[#222634] rounded p-2 text-xs font-mono text-amber-300 placeholder-gray-600 focus:outline-none focus:border-amber-500"
              />

              <button 
                onClick={runDecryptAuditor}
                disabled={decryptionLoading || !inputToken}
                className="w-full bg-[#1e2235] hover:bg-amber-500 hover:text-black disabled:bg-gray-800 disabled:text-gray-600 border border-[#2d324c] py-2 px-4 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                {decryptionLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
                Decrypt & Audit Ticket
              </button>

              {decryptionError && (
                <div className="p-2 bg-red-950/20 border border-red-500/20 text-red-400 rounded text-[11px] font-mono">
                  Error: {decryptionError}
                </div>
              )}

              {decryptionResult && (
                <div className="p-3 bg-[#0d0e12] border border-emerald-500/20 rounded text-[11px] font-mono space-y-1">
                  <div className="text-[10px] text-emerald-400 border-b border-emerald-500/10 pb-1 mb-1 font-bold">DECRYPTED METADATA</div>
                  <div><span className="text-gray-500">Student Number:</span> {decryptionResult.studentNumber}</div>
                  <div><span className="text-gray-500">Computer Number:</span> {decryptionResult.computerNumber}</div>
                  <div><span className="text-gray-500">National ID:</span> {decryptionResult.nationalIdNumber}</div>
                  <div><span className="text-gray-500">Phone:</span> {decryptionResult.phoneNumber}</div>
                  <div><span className="text-gray-500">Product List:</span> {decryptionResult.productNumber}</div>
                  <div className="truncate"><span className="text-gray-500">Timestamp:</span> {decryptionResult.timestamp}</div>
                </div>
              )}
            </div>
          </div>

          {/* REAL-TIME DIAGNOSTIC LOGGER TERMINAL */}
          <div className="bg-[#12141c] rounded-xl border border-[#222634] p-5 shadow-sm flex flex-col flex-1 min-h-[300px]">
            <div className="flex items-center justify-between mb-3 border-b border-[#222634] pb-2">
              <h3 className="text-sm uppercase font-mono tracking-wider text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-amber-500" />
                Diagnostic Trace Logs
              </h3>

              <div className="flex items-center gap-2">
                <button 
                  onClick={fetchLogs} 
                  className="p-1 hover:bg-[#1e2235] rounded text-gray-400 hover:text-white transition-all"
                  title="Manual Refresh"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <label className="flex items-center gap-1 cursor-pointer text-[10px] text-gray-500 font-mono">
                  <input 
                    type="checkbox" 
                    checked={logsAutoRefresh} 
                    onChange={(e) => setLogsAutoRefresh(e.target.checked)}
                    className="scale-90"
                  />
                  Auto
                </label>
              </div>
            </div>

            {/* Simulated scrollable terminal window */}
            <div className="flex-1 bg-[#090a0f] rounded border border-[#222634] p-3 overflow-y-auto max-h-[360px] font-mono text-[10px] space-y-2">
              {logs.length === 0 ? (
                <div className="text-gray-600 italic">No incoming diagnostic requests recorded. Initiate handshakes or checkouts above to output traces.</div>
              ) : (
                logs.map((log, idx) => {
                  let badgeColor = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                  if (log.level === 'WARN') badgeColor = 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
                  if (log.level === 'ERROR') badgeColor = 'bg-red-500/10 text-red-400 border-red-500/20';

                  return (
                    <div key={idx} className="border-b border-[#131726]/40 pb-1.5 last:border-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-gray-600">[{log.timestamp.split('T')[1].slice(0, 8)}]</span>
                        <span className={`px-1 py-0.5 rounded text-[8px] uppercase border font-bold ${badgeColor}`}>
                          {log.level}
                        </span>
                        <span className="text-cyan-400 font-semibold">{log.category}</span>
                      </div>
                      <div className="text-gray-300 break-words">{log.message}</div>
                      {log.details && (
                        <pre className="mt-1 p-1 bg-[#151928]/40 border border-[#222634]/50 rounded text-gray-400 overflow-x-auto break-all max-h-[80px]">
                          {log.details}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </main>

      {/* FOOTER METRICS */}
      <footer className="bg-[#0b0c10] border-t border-[#1b1e2a] py-4 px-6 mt-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-gray-500 font-mono">
          <div>
            Built with extreme database fallback auditing & symmetrical encryption frameworks.
          </div>
          <div className="flex gap-4">
            <span>Algorithm: AES-256-CBC</span>
            <span>Cipher size: 256-bit</span>
            <span>Key size: 32 bytes</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
