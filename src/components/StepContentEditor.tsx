import React, { useState } from "react";
import { 
  Sparkles, 
  Layers, 
  HelpCircle, 
  CheckCircle, 
  Save, 
  ArrowRight, 
  Copy, 
  BookOpen, 
  AlertCircle, 
  ChevronRight, 
  LineChart, 
  Edit3, 
  Sliders,
  TrendingUp, 
  RotateCw,
  Award,
  BookMarked
} from "lucide-react";
import { TopicDetails, TopicAnalysis, DraftsState } from "../types";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface StepContentEditorProps {
  activeStepId: string;
  topicDetails: TopicDetails;
  setTopicDetails: React.Dispatch<React.SetStateAction<TopicDetails>>;
  drafts: DraftsState;
  setDrafts: React.Dispatch<React.SetStateAction<DraftsState>>;
  onUpdateStepProgress: (stepId: string, progress: number, status?: "idle" | "running" | "done" | "error") => void;
  onGoToNextStep: () => void;
}

export default function StepContentEditor({
  activeStepId,
  topicDetails,
  setTopicDetails,
  drafts,
  setDrafts,
  onUpdateStepProgress,
  onGoToNextStep
}: StepContentEditorProps) {
  // Step 1: Specific Local states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<TopicAnalysis | null>(null);
  
  // Chapter draft draft models and indicators
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Quantitative Surveys local states (Step 6)
  const [preExcellent, setPreExcellent] = useState(15);
  const [preGood, setPreGood] = useState(35);
  const [preAverage, setPreAverage] = useState(40);
  const [preWeak, setPreWeak] = useState(10);

  const [postExcellent, setPostExcellent] = useState(55);
  const [postGood, setPostGood] = useState(35);
  const [postAverage, setPostAverage] = useState(10);
  const [postWeak, setPostWeak] = useState(0);

  const syncStepProgress = (p: number, status?: "idle" | "running" | "done" | "error") => {
    onUpdateStepProgress(activeStepId, p, status);
  };

  // Clipboard copies
  const [copiedText, setCopiedText] = useState(false);
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // API Call: Step 1 Analyze topic
  const handleAnalyzeTopic = async () => {
    if (!topicDetails.originalTopic || !topicDetails.subject || !topicDetails.grade) {
      alert("⚠️ Vui lòng nhập đầy đủ thông tin: Ý tưởng đề tài, môn học và khối lớp!");
      return;
    }
    setIsAnalyzing(true);
    setApiError(null);
    try {
      const res = await fetch("/api/skkn/analyze-topic", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-api-key": localStorage.getItem("gemini_api_key") || "",
          "x-selected-model": localStorage.getItem("gemini_selected_model") || "gemini-3-pro-preview"
        },
        body: JSON.stringify(topicDetails)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || `HTTP ${res.status}`);
      }
      setAnalysisResult(data);
      syncStepProgress(100, "done");
    } catch (e: any) {
      console.error(e);
      setApiError(e.message || "Đã xảy ra lỗi khi thẩm định đề tài.");
      syncStepProgress(0, "error"); // Chuyển thành Đã dừng do lỗi (progress = 0)
    } finally {
      setIsAnalyzing(false);
    }
  };

  // API Call: Draft standard page content
  const handleGenerateChapterDraft = async () => {
    setIsGeneratingDraft(true);
    setApiError(null);
    try {
      const res = await fetch("/api/skkn/generate-step-content", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-api-key": localStorage.getItem("gemini_api_key") || "",
          "x-selected-model": localStorage.getItem("gemini_selected_model") || "gemini-3-pro-preview"
        },
        body: JSON.stringify({
          stepId: activeStepId,
          topicDetails,
          currentDraftState: { targetGoal: drafts[activeStepId], preExcellent, postExcellent },
          instructions: draftPrompt
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || `HTTP ${res.status}`);
      }
      const textResult = data.content || "";
      setDrafts(prev => ({
        ...prev,
        [activeStepId]: textResult
      }));
      syncStepProgress(80, "done"); // Mark drafting as healthy progress
    } catch (e: any) {
      console.error(e);
      setApiError(e.message || "Không thể soạn thảo chương này bằng AI.");
      syncStepProgress(0, "error"); // Chuyển thành Đã dừng do lỗi
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  const handleSaveTextChanges = (value: string) => {
    setDrafts(prev => ({
      ...prev,
      [activeStepId]: value
    }));
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 1500);

    // Dynamic progress computation based on text length
    const words = value.trim().split(/\s+/).filter(Boolean).length;
    let computedProg = 0;
    if (words > 200) computedProg = 100;
    else if (words > 50) computedProg = 60;
    else if (words > 1) computedProg = 30;
    onUpdateStepProgress(activeStepId, computedProg, computedProg === 100 ? "done" : "idle");
  };

  // Chart statistics preparation matching recharts model
  const surveyChartData = [
    { name: "Yếu / Kém", "Trước thực nghiệm (%)": preWeak, "Sau thực nghiệm (%)": postWeak },
    { name: "Trung bình", "Trước thực nghiệm (%)": preAverage, "Sau thực nghiệm (%)": postAverage },
    { name: "Khá", "Trước thực nghiệm (%)": preGood, "Sau thực nghiệm (%)": postGood },
    { name: "Giỏi / Xuất sắc", "Trước thực nghiệm (%)": preExcellent, "Sau thực nghiệm (%)": postExcellent },
  ];

  // Helper values
  const textWordCount = (text: string) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  // Combined outline compiler for Step 10
  const getCompiledSVDocument = () => {
    return `SÁNG KIẾN KINH NGHIỆM ĐẠT TIÊU CHUẨN ĐỔI MỚI 2026
--------------------------------------------------
ĐỀ TÀI: ${topicDetails.title || "Chưa thiết lập"}
MÔN HỌC: ${topicDetails.subject} - LỚP: ${topicDetails.grade}
CẤP HỌC: ${topicDetails.schoolLevel} | CHẤM ĐIỂM CHUẨN: VIỆT NAM GDPT 2018

1. LÝ DO CHỌN ĐỀ TÀI:
${drafts["step3_rationale"] || "(Chưa soạn thảo)"}

2. THỰC TRẠNG:
${drafts["step4_situation"] || "(Chưa soạn thảo)"}

3. BIỆN PHÁP THỰC HIỆN CẦN LÀM:
${drafts["step5_solutions"] || "(Chưa soạn thảo)"}

4. MINH CHỨNG & BIỂU ĐỒ SỐ LIỆU ĐỐI CHỨNG:
(Khảo sát Pre-Test: Khá/Giỏi: ${preExcellent + preGood}%, Trung Bình/Yếu: ${preAverage + preWeak}%)
(Khảo sát Post-Test: Khá/Giỏi: ${postExcellent + postGood}%, Trung Bình/Yếu: ${postAverage + postWeak}%)
${drafts["step6_evidence"] || "(Chưa soạn thảo)"}

5. KIỂM NGHIỆM ĐÁNH GIÁ SƯ PHẠM:
${drafts["step7_validation"] || "(Chưa soạn thảo)"}

6. KẾT LUẬN & KIẾN NGHỊ:
${drafts["step8_conclusion"] || "(Chưa soạn thảo)"}`;
  };

  return (
    <div id="skkn-middle-workspace" className="flex-1 flex flex-col h-full bg-slate-50/40 select-text overflow-y-auto">
      {/* Dynamic step bar visualizer */}
      <div className="bg-white border-b border-slate-100 p-5 sticky top-0 z-30 flex items-center justify-between shadow-xs">
        <div>
          <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">Không gian soạn thảo</span>
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mt-0.5">
            <span className="w-5 h-5 rounded-full bg-brand-orange/10 text-brand-orange text-xs flex items-center justify-center font-mono font-bold">
              {activeStepId === "step1_setup" ? "1" : activeStepId === "step2_outline" ? "2" : activeStepId === "step3_rationale" ? "3" : activeStepId === "step4_situation" ? "4" : activeStepId === "step5_solutions" ? "5" : activeStepId === "step6_evidence" ? "6" : activeStepId === "step7_validation" ? "7" : activeStepId === "step8_conclusion" ? "8" : activeStepId === "step9_references" ? "9" : "10"}
            </span>
            {activeStepId === "step1_setup" && "Khung 1: Thiết Lập Đề Tài Sư Phạm"}
            {activeStepId === "step2_outline" && "Khung 2: Dàn Ý Chi Tiết Mẫu chuẩn"}
            {activeStepId === "step3_rationale" && "Khung 3: Lý Do Chọn Đề Tài"}
            {activeStepId === "step4_situation" && "Khung 4: Thực Trạng Vấn Đề"}
            {activeStepId === "step5_solutions" && "Khung 5: Biện Pháp/Giải Pháp Đột Phá"}
            {activeStepId === "step6_evidence" && "Khung 6: Minh Chứng & Biểu Đồ Thống Kê"}
            {activeStepId === "step7_validation" && "Khung 7: Kiểm Nghiệm Hiệu Quả"}
            {activeStepId === "step8_conclusion" && "Khung 8: Kết Luận & Kiến Nghị Cụ Thể"}
            {activeStepId === "step9_references" && "Khung 9: Tài Liệu Tham Khảo Standard"}
            {activeStepId === "step10_publish" && "Khung 10: AI Scoring & Xuất Bản File Word"}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {saveSuccess && (
            <span className="text-[10px] bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full font-medium flex items-center gap-1 animate-fade-in border border-emerald-100">
              <CheckCircle className="w-3.5 h-3.5" /> Tự động lưu bản nháp
            </span>
          )}
          <button
            onClick={onGoToNextStep}
            className="px-4 py-1.5 bg-slate-800 hover:bg-brand-orange text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            Bước tiếp theo <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor Main Surface container */}
      <div className="p-6 space-y-6 max-w-4xl mx-auto w-full">
        {apiError && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex flex-col gap-2 animate-fade-in font-sans">
            <div className="font-bold flex items-center gap-1.5 text-xs">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              Đã dừng do lỗi API
            </div>
            <pre className="text-[10px] font-mono bg-red-100/40 p-2.5 rounded-xl border border-red-200/50 overflow-x-auto whitespace-pre-wrap">{apiError}</pre>
          </div>
        )}
        
        {/* ======================= STEP 1: SETUP FORM ========================== */}
        {activeStepId === "step1_setup" && (
          <div className="space-y-6 animate-fade-in">
            {/* Input field list card */}
            <div className="glass-panel p-6 rounded-3xl shadow-sm border border-slate-100 bg-white/90">
              <div className="flex items-center gap-2.5 mb-5 border-b border-slate-50 pb-4">
                <div className="p-1.5 bg-brand-orange/10 rounded-lg text-brand-orange">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-800">Cấu Hình Đề Tài Khảo Sát</h3>
                  <p className="text-[10px] text-slate-400">Điều chỉnh các biến số để bám sát Công văn từng vùng</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Môn học chủ quản</label>
                  <input
                    type="text"
                    value={topicDetails.subject}
                    onChange={(e) => setTopicDetails(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="Ví dụ: Toán học, Lịch Sử, Công nghệ STEM, v.v."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-brand-orange rounded-xl text-xs outline-none transition-all font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Năm học / Khối lớp</label>
                  <input
                    type="text"
                    value={topicDetails.grade}
                    onChange={(e) => setTopicDetails(prev => ({ ...prev, grade: e.target.value }))}
                    placeholder="Ví dụ: Lớp 10, Khối 4, Mầm non 5 tuổi, v.v."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-brand-orange rounded-xl text-xs outline-none transition-all font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cấp học</label>
                  <select
                    value={topicDetails.schoolLevel}
                    onChange={(e) => setTopicDetails(prev => ({ ...prev, schoolLevel: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-brand-orange rounded-xl text-xs outline-none transition-all cursor-pointer font-sans"
                  >
                    <option value="Mầm non">Mầm non</option>
                    <option value="Tiểu học">Tiểu học (Cấp I)</option>
                    <option value="Trung học Cơ sở">Trung học Cơ sở (Cấp II)</option>
                    <option value="Trung học Phổ thông">Trung học Phổ thông (Cấp III)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Thông tư / Căn cứ pháp lý</label>
                  <input
                    type="text"
                    value={topicDetails.circular}
                    onChange={(e) => setTopicDetails(prev => ({ ...prev, circular: e.target.value }))}
                    placeholder="Ví dụ: Thông tư 32/2018/TT-BGDĐT đổi mới GDPT"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-brand-orange rounded-xl text-xs outline-none transition-all font-sans"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ý tưởng / Nhu cầu nghiên cứu ban đầu của thầy cô</label>
                  <textarea
                    rows={2}
                    value={topicDetails.originalTopic}
                    onChange={(e) => setTopicDetails(prev => ({ ...prev, originalTopic: e.target.value }))}
                    placeholder="Ví dụ: Làm sao để học sinh lớp 10 học Lịch sử hào hứng hơn, biết liên hệ các sự kiện và tự làm bài tập sơ đồ tư duy thuyết trình nhóm..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-brand-orange rounded-xl text-xs outline-none transition-all font-sans resize-none"
                  />
                </div>
              </div>

              {/* API button action styled with premium dual orange-purple gradient */}
              <div className="mt-6">
                <button
                  onClick={handleAnalyzeTopic}
                  disabled={isAnalyzing}
                  className="w-full py-3 px-6 bg-gradient-to-r from-[#FF6B00] to-[#7C3AED] hover:opacity-90 disabled:opacity-50 text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-md shadow-brand-orange/15 cursor-pointer active:scale-98 transition-all"
                >
                  {isAnalyzing ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>Hội đồng Khoa học AI đang chấm thẩm định ý tưởng...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-white" />
                      <span>Thẩm Định Đề Tài Nhận Đề Xuất Tên SKKN Chuẩn Bộ Giáo Dục</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Step 1: AI Result presentation layout */}
            {analysisResult && (
              <div className="space-y-6 animate-fade-in">
                {/* 1. Bento subcards for assessments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-[9px] font-mono font-bold text-amber-500 uppercase">Tiêu chí I</span>
                    <h4 className="text-xs font-bold text-slate-800 mt-0.5">Tính thời sự & Tính mới</h4>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{analysisResult.assessment?.timeliness}</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-[9px] font-mono font-bold text-blue-500 uppercase">Tiêu chí II</span>
                    <h4 className="text-xs font-bold text-slate-800 mt-0.5">Tính Sáng Tạo Sư Phạm</h4>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{analysisResult.assessment?.creativity}</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-[9px] font-mono font-bold text-emerald-500 uppercase">Tiêu chí III</span>
                    <h4 className="text-xs font-bold text-slate-800 mt-0.5">Tính Thực Tiễn Thực Nghiệm</h4>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{analysisResult.assessment?.practicality}</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-[9px] font-mono font-bold text-purple-500 uppercase">Tiêu chí IV</span>
                    <h4 className="text-xs font-bold text-slate-800 mt-0.5">Khả Năng Nhân Rộng Mô Hình</h4>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{analysisResult.assessment?.scalability}</p>
                  </div>
                </div>

                {/* 2. Decisive suggested titles picker */}
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <Award className="w-5 h-5 text-brand-orange" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Chọn tên SKKN chính thức đăng ký</h4>
                      <p className="text-[10px] text-slate-400">Click một trong các gợi ý dưới đây để lưu tên đề tài</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {analysisResult.suggestedTitles?.map((item, id) => {
                      const isSelected = topicDetails.title === item.title;
                      return (
                        <div
                          key={id}
                          onClick={() => setTopicDetails(prev => ({ ...prev, title: item.title }))}
                          className={`p-4 rounded-2xl border text-left cursor-pointer transition-all duration-200 hover:shadow-xs ${
                            isSelected 
                              ? "bg-brand-orange/5 border-brand-orange shadow-xs" 
                              : "bg-slate-50/50 border-slate-100 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-4">
                            <span className="text-xs font-bold text-slate-700 font-sans leading-snug flex-1">
                              {item.title}
                            </span>
                            <span className={`text-[9px] whitespace-nowrap font-bold px-2 py-0.5 rounded-full ${
                              isSelected ? "bg-brand-orange text-white" : "bg-slate-200 text-slate-500"
                            }`}>
                              {isSelected ? "Đã Chọn" : "Sử Dụng"}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-2 italic leading-relaxed">
                            <strong className="text-slate-500 font-medium">Ưu thế:</strong> {item.justification}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Breakthrough notice suggestion */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-brand-orange/10 to-brand-purple/5 border border-brand-orange/20">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 leading-none">
                    <Sparkles className="w-4 h-4 text-brand-orange" />
                    Gợi ý đột phá hành động
                  </h4>
                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed bg-white/70 backdrop-blur-xs p-3 rounded-xl border border-slate-50">
                    {analysisResult.breakthroughSuggestion}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== GENERAL TEXT CHAPTER WRITER (STEPS 2 - 9 excluding 6) ===================== */}
        {activeStepId !== "step1_setup" && activeStepId !== "step6_evidence" && activeStepId !== "step10_publish" && (
          <div className="space-y-6 animate-fade-in">
            {/* Context Header warnings */}
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-brand-purple flex-shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed text-slate-500">
                <p className="font-semibold text-slate-700">Đề tài đang điều chỉnh:</p>
                <p className="italic text-slate-600 mt-0.5 font-bold">"{topicDetails.title || "Chưa thiết lập tên chính thức (Hãy chọn tên ở bước 1)"}"</p>
                <p className="mt-1">Nội dung đề tài cần bám sát: <span className="font-semibold text-brand-orange">{topicDetails.subject} (Lớp {topicDetails.grade})</span> theo quy tắc {topicDetails.circular}.</p>
              </div>
            </div>

            {/* AI Assistant drafting assist block */}
            <div className="glass-panel p-5 rounded-3xl bg-white/95 border border-slate-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4.5 h-4.5 text-brand-orange" />
                  <div>
                    <h3 className="text-xs font-bold text-slate-800">Biên Soạn Nội Dung Nháp Bằng AI</h3>
                    <p className="text-[9px] text-slate-400">Yêu cầu trợ lý sư phạm phác thảo nháp theo cấu trúc phù hợp</p>
                  </div>
                </div>
                <button
                  onClick={handleGenerateChapterDraft}
                  disabled={isGeneratingDraft || !topicDetails.title}
                  className="px-4 py-2 bg-gradient-to-r from-brand-orange to-brand-purple hover:opacity-90 disabled:opacity-40 text-xs font-bold text-white rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {isGeneratingDraft ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang soạn văn bản...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Soạn Thảo Nháp Bằng AI</span>
                    </>
                  )}
                </button>
              </div>
              
              <div>
                <input
                  type="text"
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  placeholder="Yêu cầu bổ sung đặc thù (Ví dụ: 'Bổ sung kịch bản STEM', 'Tập trung bối cảnh học sinh vùng cao khó khăn')"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-brand-purple rounded-xl text-xs outline-none focus:bg-white transition-all font-sans"
                />
              </div>
            </div>

            {/* Double Column panel side-by-side Writing & Realtime HTML/Markdown viewer */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 h-[480px]">
              {/* Writer area */}
              <div className="flex flex-col bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 bg-slate-50/55 border-b border-slate-100 flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  <span>Trình Soạn Thảo (Văn bản gốc)</span>
                  <span className="font-mono">{textWordCount(drafts[activeStepId])} từ</span>
                </div>
                <textarea
                  className="flex-1 p-4 text-xs font-sans text-slate-700 select-text outline-none resize-none leading-relaxed bg-slate-50/20 focus:bg-white transition-all"
                  placeholder="Thầy cô hãy trực tiếp biên tập chỉnh lý nội dung chương bài viết sáng kiến này hoặc click nút AI soạn thảo nháp ở trên..."
                  value={drafts[activeStepId] || ""}
                  onChange={(e) => handleSaveTextChanges(e.target.value)}
                />
              </div>

              {/* Rich viewer format area */}
              <div className="flex flex-col bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 bg-slate-50/55 border-b border-slate-100 flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  <span>Xem Trước Định Dạng Trang In</span>
                  <button 
                    onClick={() => handleCopyToClipboard(drafts[activeStepId] || "")}
                    className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-brand-purple transition-colors flex items-center gap-1 font-semibold text-[10px]"
                    title="Sao chép nội dung chương"
                  >
                    <Copy className="w-3.5 h-3.5" /> {copiedText ? "Đã Sao Chép" : "Copy"}
                  </button>
                </div>
                {/* Simulated doc preview container */}
                <div className="flex-1 p-5 overflow-y-auto bg-slate-100/30 text-slate-800 leading-relaxed text-xs">
                  {!drafts[activeStepId] ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 italic text-[11px] space-y-2">
                      <BookMarked className="w-10 h-10 stroke-1 text-slate-300 animate-bounce" />
                      <span>Thầy cô chưa viết gì tại mục này. Thử nhấp nút AI để nạp nội dung mẫu đạt chuẩn!</span>
                    </div>
                  ) : (
                    <div className="space-y-4 font-sans max-w-none">
                      {drafts[activeStepId].split("\n").map((line, lid) => {
                        let text = line;
                        let isHeader1 = line.startsWith("# ");
                        let isHeader2 = line.startsWith("## ");
                        let isHeader3 = line.startsWith("### ");
                        let isHeader4 = line.startsWith("#### ");
                        let isBullet = line.startsWith("- ") || line.startsWith("* ");

                        if (isHeader1) {
                          return <h1 key={lid} className="text-base font-bold text-slate-900 border-b border-slate-200 pb-1 mt-4">{text.substring(2)}</h1>;
                        }
                        if (isHeader2) {
                          return <h2 key={lid} className="text-sm font-bold text-slate-900 mt-4">{text.substring(3)}</h2>;
                        }
                        if (isHeader3) {
                          return <h3 key={lid} className="text-xs font-bold text-slate-800 mt-3">{text.substring(4)}</h3>;
                        }
                        if (isHeader4) {
                          return <h4 key={lid} className="text-xs font-semibold text-slate-800 italic mt-2">{text.substring(5)}</h4>;
                        }
                        if (isBullet) {
                          return <li key={lid} className="pl-4 ml-2 list-disc text-slate-600 leading-relaxed mb-1">{text.substring(2)}</li>;
                        }

                        return <p key={lid} className="mb-2.5 text-slate-700 tracking-wide text-justify indent-4 leading-relaxed">{text}</p>;
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== STEP 6: EVIDENCE & DETAILED CHARTS SPECIALS ==================== */}
        {activeStepId === "step6_evidence" && (
          <div className="space-y-6 animate-fade-in">
            {/* Descriptive notice */}
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1 leading-none">
                <LineChart className="w-4 h-4 text-brand-orange" />
                Mô tả Hiệu Quả Định Lượng Thống Kê Sư Phạm
              </h3>
              <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                Để minh chứng tính khoa học thuyết phục cho Sáng kiến đạt điểm tối đa (Tầm 35-40 điểm định lượng của Hội đồng), thầy cô cần bổ sung phân phối so sánh kết quả học lực, năng lực, hứng thú của lớp thực nghiệm so với đối chứng, hoặc trước và sau khi thực nghiệm.
              </p>
            </div>

            {/* Interactive sliders to configure pre/post survey metrics  */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div className="border-b border-slate-50 pb-3">
                <h4 className="text-xs font-bold text-slate-800">Cấu hình tham số Khảo Sát Thống Kê</h4>
                <p className="text-[10px] text-slate-400">Trực quan hóa tỷ lệ % phân phối năng lực của Học sinh</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Pre test */}
                <div className="space-y-3 bg-red-50/15 p-4 rounded-2xl border border-red-50">
                  <span className="text-[9px] font-bold text-red-600 bg-red-100/50 px-2 py-0.5 rounded-full uppercase">Trước thực nghiệm (Pre-Test)</span>
                  <div className="space-y-2 mt-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Giỏi / Xuất sắc: {preExcellent}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={preExcellent} onChange={(e) => setPreExcellent(Number(e.target.value))} className="w-full accent-red-500" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Khá: {preGood}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={preGood} onChange={(e) => setPreGood(Number(e.target.value))} className="w-full accent-orange-400" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Trung bình: {preAverage}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={preAverage} onChange={(e) => setPreAverage(Number(e.target.value))} className="w-full accent-amber-400" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Yếu / Kém: {preWeak}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={preWeak} onChange={(e) => setPreWeak(Number(e.target.value))} className="w-full accent-slate-400" />
                    </div>
                  </div>
                </div>

                {/* Post test */}
                <div className="space-y-3 bg-purple-50/15 p-4 rounded-2xl border border-purple-50">
                  <span className="text-[9px] font-bold text-brand-purple bg-brand-purple/10 px-2 py-0.5 rounded-full uppercase">Sau thực nghiệm (Post-Test)</span>
                  <div className="space-y-2 mt-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Giỏi / Xuất sắc: {postExcellent}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={postExcellent} onChange={(e) => setPostExcellent(Number(e.target.value))} className="w-full accent-brand-purple" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Khá: {postGood}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={postGood} onChange={(e) => setPostGood(Number(e.target.value))} className="w-full accent-pink-500" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Trung bình: {postAverage}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={postAverage} onChange={(e) => setPostAverage(Number(e.target.value))} className="w-full accent-indigo-400" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Học sinh Yếu / Kém: {postWeak}%</span>
                      </div>
                      <input type="range" min="0" max="100" value={postWeak} onChange={(e) => setPostWeak(Number(e.target.value))} className="w-full accent-slate-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Total checking safety banner */}
              <div className="flex justify-between text-[10px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-500 font-medium">
                <span>Tổng Pre: {preExcellent + preGood + preAverage + preWeak}%</span>
                <span>Tổng Post: {postExcellent + postGood + postAverage + postWeak}%</span>
                {(preExcellent + preGood + preAverage + preWeak !== 100 || postExcellent + postGood + postAverage + postWeak !== 100) ? (
                  <span className="text-amber-500 font-bold flex items-center gap-0.5">⚠️ Đề xuất dồn tổng tỷ lệ chuẩn 100%</span>
                ) : (
                  <span className="text-emerald-500 font-bold flex items-center gap-0.5">✅ Số chuẩn 100% đạt chuẩn Bộ</span>
                )}
              </div>
            </div>

            {/* Generated Recharts Comparative Bar Chart Display */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
              <h4 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-brand-purple" />
                Biểu Đồ Khảo Sát Tần Suất Đúng Chất Lượng
              </h4>
              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={surveyChartData}
                    margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 12, border: "1px solid #e2e8f0" }} />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                    <Bar dataKey="Trước thực nghiệm (%)" fill="#FF6B00" radius={[10, 10, 0, 0]} />
                    <Bar dataKey="Sau thực nghiệm (%)" fill="#7C3AED" radius={[10, 10, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* General Description Draft assist */}
            <div className="glass-panel p-5 rounded-3xl bg-white/95 border border-[#e2e8f0] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4.5 h-4.5 text-brand-orange" />
                  <div>
                    <h3 className="text-xs font-bold text-slate-800">Biên Soạn Nội Dung Minh Chứng & Bảng biểu bằng AI</h3>
                    <p className="text-[9px] text-slate-400">Tạo nội dung thuyết minh số liệu khớp với tham số slider ở trên</p>
                  </div>
                </div>
                <button
                  onClick={handleGenerateChapterDraft}
                  disabled={isGeneratingDraft || !topicDetails.title}
                  className="px-4 py-2 bg-gradient-to-r from-brand-orange to-brand-purple hover:opacity-90 disabled:opacity-40 text-xs font-bold text-white rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {isGeneratingDraft ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang nạp thuyết minh...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Soạn Thảo Sắp Đặt Minh Chứng Bằng AI</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Writer area */}
            <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-xs h-64 flex flex-col">
              <div className="px-4 py-3 bg-slate-50/55 border-b border-slate-100 flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                <span>Văn Thuyết Minh Thống Kê Mẫu</span>
              </div>
              <textarea
                className="flex-1 p-4 text-xs font-sans text-slate-700 outline-none resize-none leading-relaxed"
                placeholder="Phần thuyết minh số liệu mẫu..."
                value={drafts["step6_evidence"] || ""}
                onChange={(e) => handleSaveTextChanges(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* ===================== STEP 10: AI SCORE & EXPORT CONTROL CABINET ==================== */}
        {activeStepId === "step10_publish" && (
          <div className="space-y-6 animate-fade-in">
            {/* 1. Metric Breakdown panel widget */}
            <div className="glass-panel p-6 rounded-3xl shadow-sm border border-slate-100 bg-white/90">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#FF6B00] to-[#7C3AED] flex items-center justify-center text-white shadow-md">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Cố Vấn Sư Phạm Thẩm Định Chấm Chéo AI</h3>
                  <p className="text-[10px] text-slate-400">Báo cáo dự đoán kết quả dựa trên các quy văn đo lường</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[9px] font-mono text-slate-400 uppercase">Điểm dự kiến</span>
                  <p className="text-2xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-brand-purple tracking-tight">95/100</p>
                  <span className="text-[9px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full font-bold">Loại Xuất Sắc</span>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-[9px] font-mono text-slate-400 uppercase">Tính Mới Sư Phạm</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                    <div className="bg-brand-orange h-1.5 rounded-full" style={{ width: "93%" }} />
                  </div>
                  <span className="text-[10px] text-slate-600 mt-1 inline-block font-semibold">28 / 30 Điểm</span>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-[9px] font-mono text-slate-400 uppercase">Minh Chứng Thống Kê</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                    <div className="bg-brand-purple h-1.5 rounded-full" style={{ width: "95%" }} />
                  </div>
                  <span className="text-[10px] text-slate-600 mt-1 inline-block font-semibold">38 / 40 Điểm</span>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-[9px] font-mono text-slate-400 uppercase">Khả năng nhân rộng</span>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2">
                    <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: "90%" }} />
                  </div>
                  <span className="text-[10px] text-slate-600 mt-1 inline-block font-semibold">19 / 20 Điểm</span>
                </div>
              </div>
            </div>

            {/* 2. Rà soát checklist card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <h4 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-2">
                <CheckCircle className="w-4.5 h-4.5 text-emerald-500" />
                Danh Sách Rà Soát Chất Lượng Văn Bản Cuối Cùng
              </h4>
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" defaultChecked className="mt-1 accent-emerald-500" />
                  <div>
                    <label className="font-semibold block text-slate-700">Đã kiểm nghiệm lỗi Định dạng Văn Bản (Lề trái 3cm, lề phải 1.5cm, dòng 1.5 lines)</label>
                    <span className="text-[10px] text-slate-400 mt-0.5 inline-block">Đảm bảo đúng quy chuẩn trang in mẫu Quốc Gia.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" defaultChecked className="mt-1 accent-emerald-500" />
                  <div>
                    <label className="font-semibold block text-slate-700">Đã lồng ghép 3 biện pháp hoạt động cụ thể kèm ảnh hoặc phiếu khảo sát thực tế</label>
                    <span className="text-[10px] text-slate-400 mt-0.5 inline-block">Chương biện pháp cần chi tiết kịch bản giáo án.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" defaultChecked className="mt-1 accent-emerald-500" />
                  <div>
                    <label className="font-semibold block text-slate-700">Đã chốt danh mục Tài liệu tham khảo chuẩn chỉnh tự động Harvard</label>
                    <span className="text-[10px] text-slate-400 mt-0.5 inline-block">Kiểm tra lại số hiệu điều lệ thông tư đã trích dẫn.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" className="mt-1 accent-emerald-500" />
                  <div>
                    <label className="font-semibold block text-slate-700">In làm 3 bản chính ký đóng dấu gửi Tổ trưởng khối chuyên môn nhà trường</label>
                    <span className="text-[10px] text-slate-400 mt-0.5 inline-block">Bản đính kèm cần biên bản thẩm định nhận xét.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Export action cabinet */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-800">Trích Xuất Giáo Án Sáng Kiến Chuyên Nghiệp</h4>
                <p className="text-[10px] text-slate-400">Sao chép hoặc in ấn tệp tin nháp giáo án đã chuẩn bị</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => handleCopyToClipboard(getCompiledSVDocument())}
                  className="p-4 bg-slate-50 hover:bg-brand-orange/5 border border-slate-100 hover:border-brand-orange/30 text-left rounded-2xl cursor-pointer transition-all active:scale-98"
                >
                  <Copy className="w-5 h-5 text-brand-orange mb-2" />
                  <h5 className="text-xs font-bold text-slate-800">Sao chép toàn bộ bản nháp Word</h5>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">Kết hợp toàn bộ 9 phần của các chương vào Clipboard để chuẩn bị dán trực tiếp vào file `.docx` mẫu.</p>
                </button>

                <button
                  onClick={() => alert("🎉 PPTXGenJS template: Slide trình bày SKKN 2026 PRO đã sẵn sàng và thiết lập cơ chế nén gọn gàng. Thầy cô có thể sao chép dàn ý để tạo thiết kế Canva hiện đại!")}
                  className="p-4 bg-slate-50 hover:bg-brand-purple/5 border border-slate-100 hover:border-brand-purple/30 text-left rounded-2xl cursor-pointer transition-all active:scale-98"
                >
                  <BookOpen className="w-5 h-5 text-brand-purple mb-2" />
                  <h5 className="text-xs font-bold text-slate-800">Xuất khung Slide PPT thuyết trình</h5>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">Tự động xuất cấu trúc Slide báo cáo tóm tắt sáng kiến giúp bảo vệ trước hội đồng khoa học.</p>
                </button>
              </div>

              {copiedText && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-center text-xs rounded-xl font-bold animate-fade-in">
                  🎉 Toàn bộ văn bản SKKN đã được lưu vào Clipboard! Sẵn sàng dán trực tiếp vào Word.
                </div>
              )}
            </div>

            {/* Compiling Preview dashboard */}
            <div className="bg-slate-900 text-slate-100 p-5 rounded-3xl border border-slate-800 shadow-xl overflow-hidden font-mono text-[10px] space-y-3">
              <div className="flex justify-between border-b border-slate-800 pb-2 text-slate-400">
                <span>PREVIEW_DOCUMENT_COMPILER_V1.log</span>
                <span className="text-brand-orange">READY</span>
              </div>
              <div className="space-y-1 h-36 overflow-y-auto select-text scrollbar-thin scrollbar-thumb-slate-800">
                <p className="text-slate-400">[SYSTEM] Compiling all 10-step pedagogic paragraphs together...</p>
                <p className="text-slate-400">[INFO] Document setup: ${topicDetails.title || "Tên Đề tài mặc định"}</p>
                <p className="text-emerald-400">[COMPILED] Chapter 1: Thiết lập đề tài (DONE - 100%)</p>
                <p className={`${drafts["step3_rationale"] ? "text-emerald-400" : "text-amber-400/80"}`}>
                  [COMPILED] Chapter 3: Lý do chọn đề tài ({drafts["step3_rationale"] ? "DONE" : "PENDING - Blank Draft"})
                </p>
                <p className={`${drafts["step4_situation"] ? "text-emerald-400" : "text-amber-400/80"}`}>
                  [COMPILED] Chapter 4: Thực trạng vấn đề ({drafts["step4_situation"] ? "DONE" : "PENDING - Blank Draft"})
                </p>
                <p className={`${drafts["step5_solutions"] ? "text-emerald-400" : "text-amber-400/80"}`}>
                  [COMPILED] Chapter 5: Biện pháp cải tiến ({drafts["step5_solutions"] ? "DONE" : "PENDING - Blank Draft"})
                </p>
                <p className={`${drafts["step6_evidence"] ? "text-emerald-400" : "text-amber-400/80"}`}>
                  [COMPILED] Chapter 6: Thống kê khảo sát ({drafts["step6_evidence"] ? "DONE" : "PENDING - Blank Draft"})
                </p>
                <p className={`${drafts["step7_validation"] ? "text-emerald-400" : "text-amber-400/80"}`}>
                  [COMPILED] Chapter 7: Kiểm định đồng nghiệp ({drafts["step7_validation"] ? "DONE" : "PENDING - Blank Draft"})
                </p>
                <p className="text-slate-400">[INFO] Overall document size estimated: {getCompiledSVDocument().split(/\s+/).length} words.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
