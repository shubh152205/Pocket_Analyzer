'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Upload, Play, Download, Trash2, Plus, AlertCircle, Activity, BarChart2, ShieldAlert } from 'lucide-react';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [useDefault, setUseDefault] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [rules, setRules] = useState({ ips: [] as string[], apps: [] as string[], domains: [] as string[] });
  const [newRule, setNewRule] = useState({ type: 'ips', value: '' });

  const [report, setReport] = useState<any>(null);
  const [downloadId, setDownloadId] = useState<string | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
      setUseDefault(false);
    }
  };

  const addRule = () => {
    if (!newRule.value.trim()) return;
    setRules(prev => ({
      ...prev,
      [newRule.type]: [...prev[newRule.type as keyof typeof prev], newRule.value.trim()]
    }));
    setNewRule({ ...newRule, value: '' });
  };

  const removeRule = (type: string, index: number) => {
    setRules(prev => ({
      ...prev,
      [type]: prev[type as keyof typeof prev].filter((_, i) => i !== index)
    }));
  };

  const analyze = async () => {
    if (!file && !useDefault) return;
    setIsAnalyzing(true);
    setReport(null);
    setDownloadId(null);

    const formData = new FormData();
    if (file) {
      formData.append('file', file);
    }
    formData.append('useDefault', useDefault.toString());
    formData.append('rules', JSON.stringify(rules));

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setReport(data.report);
        setDownloadId(data.downloadId);
      } else {
        alert('Error: ' + data.error + '\n' + (data.details || ''));
      }
    } catch (e) {
      alert('Error analyzing file');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-indigo-500/30 overflow-x-hidden">
      <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-indigo-900/20 to-transparent -z-10 blur-3xl pointer-events-none" />
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-[120px] -z-10 pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-purple-600/10 blur-[150px] -z-10 pointer-events-none" />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-16 flex items-center justify-center space-x-4"
        >
          <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 backdrop-blur-md">
            <Shield className="w-10 h-10 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
              Nexus DPI
            </h1>
            <p className="text-gray-400 text-sm mt-1">Advanced Deep Packet Inspection Engine</p>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column - Inputs */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-5 space-y-6"
          >
            {/* File Upload Area */}
            <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-2xl">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Upload className="w-5 h-5 mr-2 text-indigo-400" />
                Upload Traffic Capture
              </h2>
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${
                  isDragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 hover:border-indigo-400/50 hover:bg-white/[0.02]'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".pcap"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      setFile(e.target.files[0]);
                      setUseDefault(false);
                    }
                  }}
                />
                <div className="flex flex-col items-center justify-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center">
                    <Activity className="w-8 h-8 text-indigo-400" />
                  </div>
                  {file ? (
                    <div>
                      <p className="font-medium text-indigo-300">{file.name}</p>
                      <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  ) : useDefault ? (
                    <div>
                      <p className="font-medium text-indigo-300">test_dpi.pcap</p>
                      <p className="text-sm text-gray-500">Demo Project Capture</p>
                    </div>
                  ) : (
                    <>
                      <p className="font-medium">Drag & Drop your <span className="text-indigo-400">.pcap</span> file here</p>
                      <p className="text-sm text-gray-500">or click to browse from your computer</p>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-4 flex justify-center">
                <button 
                  onClick={() => { setUseDefault(true); setFile(null); }}
                  className="text-sm text-indigo-400 hover:text-indigo-300 underline underline-offset-4 decoration-indigo-500/30 transition-colors"
                >
                  Or click here to load the default project demo PCAP
                </button>
              </div>
            </div>

            {/* Rules Engine */}
            <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-2xl">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <ShieldAlert className="w-5 h-5 mr-2 text-rose-400" />
                Blocking Rules Engine
              </h2>
              
              <div className="flex space-x-2 mb-6">
                <select 
                  className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  value={newRule.type}
                  onChange={(e) => setNewRule({ ...newRule, type: e.target.value })}
                >
                  <option value="ips">Target IP</option>
                  <option value="apps">Application</option>
                  <option value="domains">Domain</option>
                </select>
                <input 
                  type="text" 
                  placeholder={newRule.type === 'ips' ? 'e.g. 192.168.1.50' : newRule.type === 'apps' ? 'e.g. YOUTUBE' : 'e.g. facebook.com'}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  value={newRule.value}
                  onChange={(e) => setNewRule({ ...newRule, value: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && addRule()}
                />
                <button 
                  onClick={addRule}
                  className="bg-indigo-500 hover:bg-indigo-600 text-white p-2 rounded-xl transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {Object.entries(rules).map(([type, items]) => (
                  items.length > 0 && (
                    <div key={type}>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{type}</h3>
                      <div className="flex flex-wrap gap-2">
                        {items.map((item, idx) => (
                          <span key={idx} className="inline-flex items-center px-3 py-1 rounded-lg text-sm bg-rose-500/10 text-rose-300 border border-rose-500/20">
                            {item}
                            <button onClick={() => removeRule(type, idx)} className="ml-2 hover:text-rose-100">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                ))}
              </div>
            </div>

            <button
              onClick={analyze}
              disabled={(!file && !useDefault) || isAnalyzing}
              className={`w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center transition-all duration-300 ${
                (!file && !useDefault) || isAnalyzing 
                  ? 'bg-white/5 text-gray-500 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transform hover:-translate-y-1'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                  Analyzing Engine...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2 fill-current" />
                  Execute DPI Analysis
                </>
              )}
            </button>
          </motion.div>

          {/* Right Column - Results */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-7"
          >
            <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl min-h-full">
              {!report && !isAnalyzing && (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 py-20">
                  <BarChart2 className="w-16 h-16 mb-4 opacity-20" />
                  <p className="text-lg">Upload a PCAP file and run analysis to view the report.</p>
                </div>
              )}

              {isAnalyzing && (
                <div className="h-full flex flex-col items-center justify-center py-20 space-y-6">
                  <div className="relative w-24 h-24">
                    <div className="absolute inset-0 rounded-full border-t-2 border-indigo-500 animate-spin" />
                    <div className="absolute inset-2 rounded-full border-r-2 border-purple-500 animate-spin animation-delay-150" />
                    <div className="absolute inset-4 rounded-full border-b-2 border-rose-500 animate-spin animation-delay-300" />
                    <Shield className="absolute inset-0 m-auto w-8 h-8 text-white/50" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-xl font-semibold text-white mb-2">Deep Packet Inspection in Progress</h3>
                    <p className="text-gray-400">Analyzing flow signatures, extracting SNIs, and applying rules...</p>
                  </div>
                </div>
              )}

              <AnimatePresence>
                {report && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-8"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Analysis Report</h2>
                      {downloadId && (
                        <a 
                          href={`/api/download?id=${downloadId}`}
                          className="flex items-center px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/20 transition-colors text-sm font-medium"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download Filtered PCAP
                        </a>
                      )}
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                        <p className="text-gray-400 text-sm mb-1">Total Packets</p>
                        <p className="text-3xl font-bold text-white">{report.totalPackets.toLocaleString()}</p>
                      </div>
                      <div className="bg-emerald-500/5 rounded-2xl p-4 border border-emerald-500/10">
                        <p className="text-emerald-400/80 text-sm mb-1">Forwarded</p>
                        <p className="text-3xl font-bold text-emerald-400">{report.forwarded.toLocaleString()}</p>
                      </div>
                      <div className="bg-rose-500/5 rounded-2xl p-4 border border-rose-500/10">
                        <p className="text-rose-400/80 text-sm mb-1">Dropped</p>
                        <p className="text-3xl font-bold text-rose-400">{report.dropped.toLocaleString()}</p>
                      </div>
                      <div className="bg-indigo-500/5 rounded-2xl p-4 border border-indigo-500/10">
                        <p className="text-indigo-400/80 text-sm mb-1">Active Flows</p>
                        <p className="text-3xl font-bold text-indigo-400">{report.activeFlows.toLocaleString()}</p>
                      </div>
                    </div>

                    {/* Application Breakdown */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4 flex items-center">
                        <BarChart2 className="w-5 h-5 mr-2 text-indigo-400" />
                        Application Breakdown
                      </h3>
                      <div className="space-y-3">
                        {report.apps.map((app: any, idx: number) => (
                          <div key={idx} className="relative">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="font-medium text-gray-200">{app.name}</span>
                              <span className="text-gray-400">{app.count} pkts ({app.percentage})</span>
                            </div>
                            <div className="w-full bg-white/5 rounded-full h-2">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: app.percentage }}
                                transition={{ duration: 1, delay: 0.1 * idx }}
                                className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Blocked Events */}
                    {report.blocked.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center text-rose-400">
                          <AlertCircle className="w-5 h-5 mr-2" />
                          Security Interventions
                        </h3>
                        <div className="bg-rose-500/5 border border-rose-500/10 rounded-2xl p-4 max-h-64 overflow-y-auto custom-scrollbar">
                          <ul className="space-y-2">
                            {report.blocked.map((block: string, idx: number) => (
                              <li key={idx} className="text-sm font-mono text-rose-300/80 flex items-start">
                                <span className="mr-2 mt-1">⊘</span>
                                <span>{block}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                    
                    {/* Raw Output Terminal (Optional) */}
                    <details className="group">
                      <summary className="text-sm text-gray-500 cursor-pointer hover:text-indigo-400 transition-colors">
                        View Raw Engine Output
                      </summary>
                      <div className="mt-4 bg-black/50 rounded-xl p-4 border border-white/5 font-mono text-xs text-gray-400 whitespace-pre-wrap max-h-64 overflow-y-auto">
                        {report.stdout}
                      </div>
                    </details>

                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(99, 102, 241, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(99, 102, 241, 0.4);
        }
        .animation-delay-150 {
          animation-delay: 150ms;
        }
        .animation-delay-300 {
          animation-delay: 300ms;
        }
      `}</style>
    </div>
  );
}
