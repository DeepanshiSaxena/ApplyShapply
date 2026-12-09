import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { Internship } from '../types/models';
import {
  ApplyBuddyMode,
  checkApplyBuddyHealth,
  CompareAIResponse,
  ExplainAIResponse,
  InterviewPrepAIResponse,
  requestApplyBuddyChat,
  requestExplainInternship,
  requestInterviewPrep,
  requestSkillComparison,
} from '../services/applyBuddyService';
import { useApp } from '../context/AppContext';

interface ApplyBuddyPanelProps {
  internship?: Internship;
  compact?: boolean;
}

const CAPABILITIES: {
  id: ApplyBuddyMode;
  title: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'explain',
    title: 'Explain Internship',
    shortDesc: 'Breaks down expectations, eligibility, and stipend plainly.',
    icon: BookOpen,
  },
  {
    id: 'compare',
    title: 'Skill Comparison',
    shortDesc: 'Matches your profile skills, gaps, and approximate alignment.',
    icon: CheckCircle2,
  },
  {
    id: 'interview_prep',
    title: 'Interview Preparation',
    shortDesc: 'Practice questions, prep tips, topics, and sample answers.',
    icon: HelpCircle,
  },
  {
    id: 'chat',
    title: 'Ask ApplyBuddy Chat',
    shortDesc: 'Ask anything about this role, skills, or eligibility.',
    icon: MessageSquare,
  },
];

export function ApplyBuddyPanel({ internship, compact = false }: ApplyBuddyPanelProps) {
  const { internships, profile } = useApp();

  const [selectedInternshipId, setSelectedInternshipId] = useState<string>(
    internship?.id || ''
  );
  const [activeMode, setActiveMode] = useState<ApplyBuddyMode>('explain');
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [explainData, setExplainData] = useState<ExplainAIResponse | null>(null);
  const [compareData, setCompareData] = useState<CompareAIResponse | null>(null);
  const [prepData, setPrepData] = useState<InterviewPrepAIResponse | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<
    { role: 'user' | 'assistant'; text: string }[]
  >([]);
  const [chatDisclaimer, setChatDisclaimer] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    checkApplyBuddyHealth()
      .then((health) => {
        if (mounted) setAiConfigured(health.configured);
      })
      .catch(() => {
        if (mounted) setAiConfigured(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!internship && internships.length > 0 && !selectedInternshipId) {
      setSelectedInternshipId(internships[0].id);
    }
  }, [internship, internships, selectedInternshipId]);

  const targetInternship = useMemo(() => {
    if (internship) return internship;
    return (
      internships.find((item) => item.id === selectedInternshipId) ||
      internships[0] ||
      null
    );
  }, [internship, internships, selectedInternshipId]);

  // Clear cached outputs when target internship changes
  useEffect(() => {
    setExplainData(null);
    setCompareData(null);
    setPrepData(null);
    setChatHistory([]);
    setError(null);
  }, [targetInternship?.id]);

  const handleRunCapability = async (mode: ApplyBuddyMode) => {
    setActiveMode(mode);
    setError(null);
    if (!targetInternship || mode === 'chat') return;

    setLoading(true);
    try {
      if (mode === 'explain') {
        const res = await requestExplainInternship(targetInternship, profile);
        setExplainData(res);
      } else if (mode === 'compare') {
        const res = await requestSkillComparison(targetInternship, profile);
        setCompareData(res);
      } else if (mode === 'interview_prep') {
        const res = await requestInterviewPrep(targetInternship, profile);
        setPrepData(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ApplyBuddy request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetInternship || !chatInput.trim() || loading) return;

    const userMsg = chatInput.trim();
    const nextHistory = [...chatHistory, { role: 'user' as const, text: userMsg }];
    setChatHistory(nextHistory);
    setChatInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await requestApplyBuddyChat(
        targetInternship,
        profile,
        userMsg,
        chatHistory
      );
      setChatHistory([...nextHistory, { role: 'assistant', text: res.reply }]);
      setChatDisclaimer(res.disclaimer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ApplyBuddy chat failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="ApplyBuddy AI Assistant"
      className={`rounded-2xl bg-[#E7EFE7]/85 dark:bg-[#1D2B26] border border-[#CEDDCE] dark:border-[#35483E] ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#CDDCCD] dark:border-[#35483E]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              className={`${
                compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
              } font-bold text-[#244235] dark:text-[#F8FAF8]`}
            >
              Meet ApplyBuddy AI
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-white dark:bg-[#263831] text-[#245C45] dark:text-[#B8C8BE] border border-[#B9CCBC] dark:border-[#35483E]">
              <Sparkles className="w-3.5 h-3.5" />
              {aiConfigured === false
                ? 'Server AI Key Not Configured'
                : 'Powered by Google Gemini API'}
            </span>
          </div>
          <p className="mt-1.5 text-sm sm:text-base italic text-[#496356] dark:text-[#B8C8BE]">
            Real server-side Gemini guidance grounded in stored internship details and your profile.
          </p>
        </div>

        {!internship && internships.length > 0 && (
          <div className="w-full md:w-72">
            <label
              htmlFor="applybuddy-role-select"
              className="block text-xs font-semibold text-[#496356] dark:text-[#B8C8BE] mb-1"
            >
              Select a Firestore internship
            </label>
            <select
              id="applybuddy-role-select"
              value={targetInternship?.id || ''}
              onChange={(e) => setSelectedInternshipId(e.target.value)}
              className="w-full px-3 py-2 rounded-[9px] bg-white dark:bg-[#263831] border border-[#B9CCBC] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
            >
              {internships.slice(0, 12).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} — {item.company}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 4 Capability Selector Cards */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          const active = activeMode === cap.id;
          return (
            <button
              key={cap.id}
              type="button"
              onClick={() => void handleRunCapability(cap.id)}
              disabled={!targetInternship}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer disabled:opacity-50 ${
                active
                  ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] border-[#245C45] dark:border-[#789B83] shadow-sm'
                  : 'bg-white dark:bg-[#263831] text-[#244235] dark:text-[#F8FAF8] border-[#D7E3D7] dark:border-[#35483E] hover:border-[#789B83]'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  active
                    ? 'text-white dark:text-[#111C19]'
                    : 'text-[#245C45] dark:text-[#789B83]'
                }`}
              />
              <p className="mt-2.5 text-sm font-bold leading-snug">{cap.title}</p>
              <p
                className={`mt-1 text-xs leading-relaxed ${
                  active
                    ? 'text-[#E7EFE7] dark:text-[#1D2B26]'
                    : 'text-[#567063] dark:text-[#B8C8BE]'
                }`}
              >
                {cap.shortDesc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Output Area */}
      <div className="mt-5 rounded-xl bg-white dark:bg-[#263831] border border-[#D7E3D7] dark:border-[#35483E] p-5 space-y-4">
        {!targetInternship ? (
          <p className="text-sm text-[#496356] dark:text-[#B8C8BE]">
            Publish or seed internships in Firestore to try ApplyBuddy AI on a real listing.
          </p>
        ) : (
          <>
            {error && (
              <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#7F2E27] p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#7F2E27] dark:text-[#F8FAF8]">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">ApplyBuddy AI unavailable</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {loading && activeMode !== 'chat' && (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-[#496356] dark:text-[#B8C8BE]">
                <Loader2 className="w-6 h-6 animate-spin text-[#245C45] dark:text-[#789B83]" />
                <p className="text-sm italic">
                  Analyzing {targetInternship.title} with Gemini...
                </p>
              </div>
            )}

            {/* Mode A: Explain Internship */}
            {!loading && activeMode === 'explain' && (
              explainData ? (
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#244235] dark:text-[#F8FAF8]">
                    {explainData.headline}
                  </h3>
                  <p className="text-sm text-[#355245] dark:text-[#D5E3D9] leading-relaxed">
                    {explainData.plainSummary}
                  </p>
                  <ul className="space-y-2 text-sm text-[#244235] dark:text-[#F8FAF8]">
                    {explainData.keyTakeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#245C45] dark:bg-[#789B83] shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs font-semibold text-[#245C45] dark:text-[#B8C8BE] bg-[#F7F9F5] dark:bg-[#1D2B26] rounded-lg px-3.5 py-2.5">
                    Eligibility Note: {explainData.eligibilityNote}
                  </p>
                  <p className="pt-2 border-t border-[#E7EFE7] dark:border-[#35483E] text-xs italic text-[#567063] dark:text-[#B8C8BE]">
                    {explainData.disclaimer}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                      Plain-Language Breakdown for {targetInternship.title}
                    </h3>
                    <p className="text-xs text-[#567063] dark:text-[#B8C8BE] mt-0.5">
                      Ask Gemini to summarise expectations, eligibility, and key takeaways simply.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRunCapability('explain')}
                    className="px-4 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Explain This Role
                  </button>
                </div>
              )
            )}

            {/* Mode B: Skill Comparison */}
            {!loading && activeMode === 'compare' && (
              compareData ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-bold text-[#244235] dark:text-[#F8FAF8]">
                      {compareData.headline}
                    </h3>
                    <span className="px-3 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] border border-[#B9CCBC] dark:border-[#35483E] text-xs font-bold text-[#245C45] dark:text-[#F8FAF8] tabular-nums">
                      Approx. Skill Match: {compareData.approximateMatchPercent}%
                    </span>
                  </div>

                  <p className="text-sm text-[#355245] dark:text-[#D5E3D9]">
                    {compareData.eligibilitySummary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#E1EAE1] dark:border-[#35483E] p-4 space-y-2">
                      <p className="text-xs font-bold text-[#245C45] dark:text-[#789B83]">
                        Matching Skills ({compareData.matchingSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {compareData.matchingSkills.length > 0 ? (
                          compareData.matchingSkills.map((s) => (
                            <span
                              key={s}
                              className="px-2.5 py-1 rounded-full bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] text-xs font-medium"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs italic text-[#567063] dark:text-[#B8C8BE]">
                            None matched yet — add your skills in Profile.
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#E1EAE1] dark:border-[#35483E] p-4 space-y-2">
                      <p className="text-xs font-bold text-[#496356] dark:text-[#B8C8BE]">
                        Skills to Build ({compareData.missingSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {compareData.missingSkills.length > 0 ? (
                          compareData.missingSkills.map((s) => (
                            <span
                              key={s}
                              className="px-2.5 py-1 rounded-full bg-white dark:bg-[#263831] border border-[#B9CCBC] dark:border-[#35483E] text-[#244235] dark:text-[#F8FAF8] text-xs font-medium"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs italic text-[#567063] dark:text-[#B8C8BE]">
                            No listed skill gaps detected!
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-[#244235] dark:text-[#F8FAF8]">
                      Suggestions for Improvement
                    </p>
                    <ul className="space-y-1.5 text-sm text-[#355245] dark:text-[#D5E3D9]">
                      {compareData.improvementSuggestions.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#245C45] dark:bg-[#789B83] shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="pt-2 border-t border-[#E7EFE7] dark:border-[#35483E] text-xs italic text-[#567063] dark:text-[#B8C8BE]">
                    {compareData.disclaimer}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                      Compare Your Skills with {targetInternship.company}
                    </h3>
                    <p className="text-xs text-[#567063] dark:text-[#B8C8BE] mt-0.5">
                      Uses your saved Firestore profile ({profile?.year ? `Year ${profile.year}` : 'sign in for profile sync'}).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRunCapability('compare')}
                    className="px-4 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Run Skill Match
                  </button>
                </div>
              )
            )}

            {/* Mode C: Interview Preparation */}
            {!loading && activeMode === 'interview_prep' && (
              prepData ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#244235] dark:text-[#F8FAF8]">
                    {prepData.headline}
                  </h3>

                  <div className="space-y-3">
                    <p className="text-xs font-bold text-[#245C45] dark:text-[#789B83]">
                      Practice Questions &amp; Suggested Approach
                    </p>
                    {prepData.questions.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#E1EAE1] dark:border-[#35483E] p-3.5 space-y-1.5"
                      >
                        <p className="text-sm font-bold text-[#244235] dark:text-[#F8FAF8]">
                          Q{idx + 1}. {item.question}
                        </p>
                        <p className="text-xs sm:text-sm text-[#496356] dark:text-[#D5E3D9] leading-relaxed">
                          {item.suggestedAnswer}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-[#244235] dark:text-[#F8FAF8]">
                        Topics to Revise
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {prepData.topicsToRevise.map((t) => (
                          <span
                            key={t}
                            className="px-2.5 py-1 rounded-full bg-[#E7EFE7] dark:bg-[#1D2B26] text-xs font-medium text-[#244235] dark:text-[#F8FAF8]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-[#244235] dark:text-[#F8FAF8]">
                        Preparation Tips
                      </p>
                      <ul className="space-y-1 text-xs sm:text-sm text-[#355245] dark:text-[#D5E3D9]">
                        {prepData.preparationTips.map((tip, idx) => (
                          <li key={idx}>• {tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="pt-2 border-t border-[#E7EFE7] dark:border-[#35483E] text-xs italic text-[#567063] dark:text-[#B8C8BE]">
                    {prepData.disclaimer}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-[#244235] dark:text-[#F8FAF8]">
                      Interview Prep for {targetInternship.title}
                    </h3>
                    <p className="text-xs text-[#567063] dark:text-[#B8C8BE] mt-0.5">
                      Generate practice questions, revision topics, and suggested answers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRunCapability('interview_prep')}
                    className="px-4 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Generate Prep Guide
                  </button>
                </div>
              )
            )}

            {/* Mode D: Interactive AI Chat */}
            {activeMode === 'chat' && (
              <div className="space-y-3">
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {chatHistory.length === 0 ? (
                    <p className="text-sm italic text-[#567063] dark:text-[#B8C8BE]">
                      Ask ApplyBuddy anything about <strong>{targetInternship.title}</strong> —
                      for example, &ldquo;Is this suitable for a 1st-year beginner?&rdquo; or
                      &ldquo;What mini-project should I build before applying?&rdquo;
                    </p>
                  ) : (
                    chatHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#245C45] dark:bg-[#789B83] text-white dark:text-[#111C19] ml-8'
                            : 'bg-[#F7F9F5] dark:bg-[#1D2B26] text-[#244235] dark:text-[#F8FAF8] border border-[#E1EAE1] dark:border-[#35483E] mr-8 whitespace-pre-line'
                        }`}
                      >
                        {msg.text}
                      </div>
                    ))
                  )}
                  {loading && (
                    <div className="inline-flex items-center gap-2 text-xs italic text-[#567063] dark:text-[#B8C8BE] px-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>ApplyBuddy is typing...</span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendChat} className="flex gap-2 pt-2 border-t border-[#E7EFE7] dark:border-[#35483E]">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about skills, eligibility, or preparation..."
                    maxLength={600}
                    className="flex-1 px-3.5 py-2.5 rounded-[9px] bg-[#F7F9F5] dark:bg-[#1D2B26] border border-[#C6D5C8] dark:border-[#35483E] text-sm text-[#244235] dark:text-[#F8FAF8]"
                  />
                  <button
                    type="submit"
                    disabled={loading || !chatInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[9px] bg-[#245C45] hover:bg-[#1B4735] dark:bg-[#789B83] dark:hover:bg-[#668971] text-white dark:text-[#111C19] text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Ask</span>
                  </button>
                </form>

                {chatDisclaimer && (
                  <p className="text-xs italic text-[#567063] dark:text-[#B8C8BE]">
                    {chatDisclaimer}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
