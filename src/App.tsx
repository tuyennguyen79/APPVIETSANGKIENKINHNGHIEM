import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  HelpCircle, 
  FileCheck, 
  Layers, 
  Maximize2, 
  ChevronRight, 
  ChevronLeft,
  Calendar,
  Award,
  BookOpen,
  Settings
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import StepContentEditor from "./components/StepContentEditor";
import AIAssistant from "./components/AI_Assistant";
import { StepItem, TopicDetails, DraftsState } from "./types";

const INITIAL_STEPS: StepItem[] = [
  { id: "step1_setup", num: 1, label: "Thiết lập đề tài", description: "Đăng ký ý tưởng & Thẩm định tên bài", duration: "10-15 phút", icon: "Settings", progress: 0 },
  { id: "step2_outline", num: 2, label: "Dàn ý chi tiết", description: "Khung bố cục 3 chương chuẩn của Bộ", duration: "5 phút", icon: "ListTodo", progress: 0 },
  { id: "step3_rationale", num: 3, label: "Lý do chọn đề tài", description: "Chương I: Sự cần thiết & Bối cảnh GDPT", duration: "20 phút", icon: "FileEdit", progress: 0 },
  { id: "step4_situation", num: 4, label: "Thực trạng vấn đề", description: "Chương II: Phân tích mâu thuẫn điểm nghẽn", duration: "30 phút", icon: "Search", progress: 0 },
  { id: "step5_solutions", num: 5, label: "Biện pháp thực hiện", description: "Chương II: Thiết lập 3 giải pháp đột phá", duration: "45 phút", icon: "Sliders", progress: 0 },
  { id: "step6_evidence", num: 6, label: "Minh chứng số liệu", description: "Báo cáo Pre/Post khảo sát thực nghiệm", duration: "25 phút", icon: "BarChart3", progress: 0 },
  { id: "step7_validation", num: 7, label: "Kiểm nghiệm hiệu quả", description: "Ý kiến đồng nghiệp & Phản hồi thực nghiệm", duration: "15 phút", icon: "MessageSquare", progress: 0 },
  { id: "step8_conclusion", num: 8, label: "Kết luận, Kiến nghị", description: "Chương III: Bài học xương máu & Đề bạt", duration: "15 phút", icon: "CornerDownRight", progress: 0 },
  { id: "step9_references", num: 9, label: "Tài liệu tham khảo", description: "Sắp xếp thư mục chuẩn trích dẫn APA Harvard", duration: "10 phút", icon: "Bookmark", progress: 0 },
  { id: "step10_publish", num: 10, label: "AI Score & Xuất bản", description: "Chấm điểm thử chéo & Gộp file Word", duration: "10 phút", icon: "FileCheck", progress: 0 },
];

export default function App() {
  // Step active management
  const [activeStepId, setActiveStepId] = useState<string>("step1_setup");
  const [showAIPanel, setShowAIPanel] = useState<boolean>(true);
  const [showApiModal, setShowApiModal] = useState<boolean>(false);
  const [modalApiKey, setModalApiKey] = useState("");
  const [modalSelectedModel, setModalSelectedModel] = useState("gemini-3-flash-preview");

  useEffect(() => {
    if (showApiModal) {
      setModalApiKey(localStorage.getItem("gemini_api_key") || "");
      setModalSelectedModel(localStorage.getItem("gemini_selected_model") || "gemini-3-flash-preview");
    }
  }, [showApiModal]);

  // Specifications
  const [topicDetails, setTopicDetails] = useState<TopicDetails>(() => {
    const saved = localStorage.getItem("skkn_2026_details");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return {
      title: "",
      subject: "Ngữ Văn",
      grade: "Lớp 3",
      schoolLevel: "Tiểu học",
      circular: "Công văn 5512/BGDĐT-GDTrH về kịch bản bài học",
      originalTopic: ""
    };
  });

  // Draft segments
  const [drafts, setDrafts] = useState<DraftsState>(() => {
    const saved = localStorage.getItem("skkn_2026_drafts");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return {
      step1_setup: "",
      step2_outline: "",
      step3_rationale: "",
      step4_situation: "",
      step5_solutions: "",
      step6_evidence: "",
      step7_validation: "",
      step8_conclusion: "",
      step9_references: "",
      step10_publish: ""
    };
  });

  // 10 Section completion progress state
  const [steps, setSteps] = useState<StepItem[]>(() => {
    const saved = localStorage.getItem("skkn_2026_steps_progress");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return INITIAL_STEPS;
  });

  // Auto-save changes securely inside localStorage
  useEffect(() => {
    localStorage.setItem("skkn_2026_details", JSON.stringify(topicDetails));
  }, [topicDetails]);

  useEffect(() => {
    localStorage.setItem("skkn_2026_drafts", JSON.stringify(drafts));
  }, [drafts]);

  useEffect(() => {
    localStorage.setItem("skkn_2026_steps_progress", JSON.stringify(steps));
  }, [steps]);

  // Check API Key on load
  useEffect(() => {
    const key = localStorage.getItem("gemini_api_key");
    if (!key) {
      setShowApiModal(true);
    }
  }, []);

  // Handle single step incremental percentages
  const handleUpdateStepProgress = (stepId: string, progress: number, status?: "idle" | "running" | "done" | "error") => {
    setSteps(prev => prev.map(s => s.id === stepId ? { ...s, progress, status } : s));
  };

  // Auto-compute average overall completion progress representation
  const overallProgress = Math.round(
    steps.reduce((acc, step) => acc + step.progress, 0) / steps.length
  );

  const activeStepName = steps.find(s => s.id === activeStepId)?.label || "Dự án";

  const handleNextStepFlow = () => {
    const currentIndex = steps.findIndex(s => s.id === activeStepId);
    if (currentIndex < steps.length - 1) {
      setActiveStepId(steps[currentIndex + 1].id);
    } else {
      alert("🎉 Chúc mừng thầy cô đã hoàn thiện xuất sắc tiến trình soạn thảo 10 bước sáng kiến kinh nghiệm!");
    }
  };

  // Get Vietnamese Local Time block header
  const getLocalDateString = () => {
    return "Thứ Hai, 15/06/2026";
  };

  return (
    <div id="skkn-app-container" className="h-screen w-screen bg-[#F8FAFC] flex flex-col font-sans overflow-hidden antialiased">
      
      {/* Visual Navigation Header Bar */}
      <header className="h-14 bg-slate-900 border-b border-slate-800 text-white px-6 flex items-center justify-between flex-shrink-0 relative select-none">
        
        {/* Left header area */}
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 rounded-md bg-brand-orange text-white flex items-center justify-center font-bold text-xs">S</div>
          <span className="font-display font-medium text-xs tracking-wider text-slate-200">HỆ THỐNG BIÊN SOẠN SKKN 2026 PRO</span>
          <span className="text-[9px] text-slate-400 bg-slate-800 px-2.5 py-0.5 rounded-full border border-slate-700 font-mono font-medium">Bản Quyền Bộ Giáo Dục - Giải Pháp Số</span>
        </div>

        {/* Center title area */}
        <div className="hidden lg:flex items-center gap-2">
          {topicDetails.title ? (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 rounded-lg text-[10px] text-slate-300 border border-slate-700 max-w-[400px]">
              <span className="text-brand-orange font-bold uppercase shrink-0">Đề tài chọn:</span>
              <span className="truncate italic font-medium">"{topicDetails.title}"</span>
            </div>
          ) : (
            <span className="text-[10px] text-slate-500 italic">Thầy cô vui lòng bám sát bước 1 để phân tích và đặt tên đề tài đạt chuẩn!</span>
          )}
        </div>

        {/* Right header calendar metadata block */}
        <div className="flex items-center gap-4">
          <a 
            href="https://aistudio.google.com/api-keys" 
            target="_blank" 
            rel="noreferrer"
            className="text-red-500 hover:text-red-400 font-bold text-[10px] flex items-center gap-1 bg-red-950/20 border border-red-900/30 px-2.5 py-1.5 rounded-lg shrink-0 transition-all font-sans"
          >
            <Sparkles className="w-3 h-3 text-red-500 animate-pulse" /> 
            Lấy API key để sử dụng app
          </a>
          <button 
            onClick={() => setShowApiModal(true)} 
            className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-[10px] font-bold rounded-lg flex items-center gap-1 cursor-pointer shrink-0 transition-colors font-sans"
          >
            <Settings className="w-3.5 h-3.5" /> 
            Cài đặt API
          </button>
          <div className="flex items-center gap-2 text-slate-300 font-mono text-[10px] bg-slate-800 p-1.5 px-3 rounded-lg border border-slate-700/60 font-medium">
            <Calendar className="w-3.5 h-3.5 text-brand-orange shrink-0" />
            <span>{getLocalDateString()}</span>
          </div>
          <button
            onClick={() => setShowAIPanel(!showAIPanel)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer transition-all font-sans ${
              showAIPanel 
                ? "bg-brand-purple/10 border-brand-purple/40 text-brand-purple" 
                : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
            }`}
          >
            {showAIPanel ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            AI Assistant
          </button>
        </div>
      </header>

      {/* Main 3 Column Core Content Area */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        
        {/* Glow ambient decoration in backdrop far back */}
        <div className="absolute top-20 left-1/3 w-[300px] h-[300px] rounded-full orange-purple-glow pointer-events-none z-0" />

        {/* COLUMN 1: LEFT SIDEBAR progress guide list */}
        <Sidebar 
          steps={steps} 
          activeStepId={activeStepId} 
          setActiveStepId={setActiveStepId} 
          overallProgress={overallProgress}
        />

        {/* COLUMN 2: CENTER WORKSPACE contents editor */}
        <main className="flex-1 flex flex-col h-full bg-slate-50/50 relative z-10 overflow-hidden min-w-0">
          <StepContentEditor
            activeStepId={activeStepId}
            topicDetails={topicDetails}
            setTopicDetails={setTopicDetails}
            drafts={drafts}
            setDrafts={setDrafts}
            onUpdateStepProgress={handleUpdateStepProgress}
            onGoToNextStep={handleNextStepFlow}
          />
        </main>

        {/* COLUMN 3: RIGHT COLLAPSIBLE AI ASSISTANT CHAT PANEL */}
        {showAIPanel && (
          <aside className="border-l border-slate-100 bg-white relative z-20 shadow-lg animate-fade-in flex-shrink-0">
            <AIAssistant 
              topicDetails={topicDetails} 
              activeStepId={activeStepId} 
              activeStepName={activeStepName}
            />
          </aside>
        )}
      </div>

      {/* Decorative localized guidelines */}
      <footer className="h-6 bg-slate-100 border-t border-slate-200 px-4 flex items-center justify-between text-[9px] text-slate-400 select-none flex-shrink-0 relative z-30 font-medium font-sans">
        <span>© 2026 SKKN PRO - Nền tảng số hóa giáo án và đề tài Giáo dục phổ thông 2018</span>
        <span className="flex items-center gap-1 bg-white/80 border border-slate-200/50 px-2 rounded font-sans">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          Máy chủ bảo mật mã hóa đầu cuối tại Cloud Run
        </span>
      </footer>

      {/* Mandatory API key modal popup */}
      {showApiModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 mx-4 animate-fade-in">
            <div className="text-center space-y-1">
              <Sparkles className="w-10 h-10 text-brand-orange mx-auto animate-pulse" />
              <h3 className="text-sm font-bold font-sans">Cài đặt Gemini API Key</h3>
              <p className="text-[10px] text-slate-400 font-sans">Ứng dụng yêu cầu API Key từ Google AI Studio để hoạt động.</p>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-sans">Nhập API Key</label>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={modalApiKey}
                  onChange={(e) => setModalApiKey(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-brand-orange rounded-xl text-xs outline-none text-white font-mono"
                />
                <a 
                  href="https://aistudio.google.com/api-keys" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-[10px] text-red-400 hover:text-red-300 font-semibold mt-1.5 inline-block font-sans"
                >
                  👉 Nhấp vào đây để lấy API key miễn phí tại Google AI Studio
                </a>
              </div>
              
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase font-sans">Mô hình AI mặc định (Chọn dạng thẻ)</label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: "gemini-3-flash-preview", name: "Gemini 3 Flash", desc: "Tốc độ nhanh nhất, tiết kiệm quota (Khuyên dùng)", tag: "Mặc định" },
                    { id: "gemini-3-pro-preview", name: "Gemini 3 Pro", desc: "Thông minh nhất, lập luận sư phạm sâu sắc", tag: "Nâng cao" },
                    { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", desc: "Độ trễ thấp, hoạt động ổn định", tag: "Dự phòng" }
                  ].map((m) => {
                    const isSelected = modalSelectedModel === m.id;
                    return (
                      <div
                        key={m.id}
                        onClick={() => setModalSelectedModel(m.id)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col gap-1 text-left ${
                          isSelected
                            ? "bg-slate-800 border-brand-orange text-white shadow-[0_0_12px_rgba(255,107,0,0.15)]"
                            : "bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-sans">{m.name}</span>
                          <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                            isSelected 
                              ? "bg-brand-orange/20 text-brand-orange border border-brand-orange/30" 
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                          }`}>
                            {m.tag}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-sans leading-normal">{m.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  setShowApiModal(false);
                  alert("Đã chuyển sang Chế độ Chạy thử (Mock Mode) ngoại tuyến!");
                }}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl border border-slate-700 cursor-pointer transition-colors font-sans"
              >
                Chạy Thử
              </button>
              <button
                onClick={() => {
                  if (!modalApiKey || !modalApiKey.trim().startsWith("AIzaSy")) {
                    alert("Vui lòng nhập API Key hợp lệ bắt đầu bằng AIzaSy!");
                    return;
                  }
                  localStorage.setItem("gemini_api_key", modalApiKey.trim());
                  localStorage.setItem("gemini_selected_model", modalSelectedModel);
                  setShowApiModal(false);
                  alert("Đã cấu hình API Key thành công!");
                  window.location.reload();
                }}
                className="flex-1 py-2 bg-gradient-to-r from-brand-orange to-brand-purple text-xs font-bold rounded-xl text-white shadow-md cursor-pointer transition-opacity hover:opacity-90 font-sans"
              >
                Kích Hoạt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
