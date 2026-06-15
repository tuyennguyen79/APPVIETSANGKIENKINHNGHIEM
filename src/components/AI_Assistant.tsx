import React, { useState, useEffect, useRef } from "react";
import { Sparkles, Send, Bot, User, CornerDownLeft, HelpCircle, Loader2, RefreshCw } from "lucide-react";
import { ChatMessage, TopicDetails } from "../types";

interface AIAssistantProps {
  topicDetails: TopicDetails;
  activeStepId: string;
  activeStepName: string;
}

export default function AIAssistant({ topicDetails, activeStepId, activeStepName }: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Suggested pre-built queries based on active steps
  const getStepSuggestions = (stepId: string) => {
    switch (stepId) {
      case "step1_setup":
        return [
          "Lợi ích của GDPT 2018 áp dụng vào đề tài?",
          "Làm thế nào để đặt tên đề tài ngắn gọn hơn?",
          "Hướng dẫn cách chọn phụ lục minh chứng.",
        ];
      case "step2_outline":
        return [
          "Cấu trúc Chương I, II, III chuẩn là gì?",
          "Làm sao để liên kết các phần chặt chẽ?",
          "Mẹo viết tóm tắt SKKN đạt điểm tối đa.",
        ];
      case "step3_rationale":
        return [
          "Mở đầu sao cho chạm cảm xúc hội đồng chấm?",
          "Nêu bối cảnh xã hội có cần số liệu không?",
          "Cách viết mâu thuẫn thực nghiệm thuyết phục.",
        ];
      case "step4_situation":
        return [
          "Gợi ý 3 câu hỏi trắc nghiệm đo lường hứng thú.",
          "Mô tả khó khăn của học sinh trước giải pháp.",
          "Cách viết nguyên nhân chủ quan của giáo viên.",
        ];
      case "step5_solutions":
        return [
          "Cách lập kịch bản sư phạm cho 1 trò chơi.",
          "Gợi ý biện pháp ứng dụng sơ đồ tư duy.",
          "Sản phẩm thu hoạch của học sinh là gì?",
        ];
      case "step6_evidence":
        return [
          "Làm cách nào để thuyết minh chất lượng so sánh?",
          "Lớp đối chứng và lớp thực nghiệm quy ước ra sao?",
          "Cách xử lý toán học thống kê đơn giản.",
        ];
      case "step7_validation":
        return [
          "Mẫu biên bản dự giờ sinh hoạt chuyên môn.",
          "Đồng nghiệp nên nhận xét ưu nhược điểm như thế nào?",
          "Cách phỏng vấn ngắn học sinh sau tiết học mẫu.",
        ];
      case "step8_conclusion":
        return [
          "Khác biệt giữa kết luận và đề xuất?",
          "Kiến nghị gửi Phòng GD&ĐT nên viết thế nào?",
          "Tổng kết bài học kinh nghiệm sâu sắc nhất.",
        ];
      case "step9_references":
        return [
          "Định dạng kiểu trích dẫn APA 7th chuẩn.",
          "Tên cuốn sách lý luận sư phạm nổi tiếng dạy học?",
          "Danh mục công văn chính thức của Bộ GD&ĐT.",
        ];
      case "step10_publish":
        return [
          "Rà soát lỗi hình thức nào dễ bị trừ điểm?",
          "Cần nộp mấy bản in và kèm đính kèm file gì?",
          "Hội đồng duyệt cấp cơ sở gồm những ai?",
        ];
      default:
        return [
          "Làm sao để đạt giải A cấp Tỉnh?",
          "Phong cách viết chuẩn khoa học giáo dục.",
          "Lệnh viết lại văn bản sang ngôn ngữ sư phạm.",
        ];
    }
  };

  const suggestions = getStepSuggestions(activeStepId);

  // Scroll to bottom on updates
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Initial greeting based on active step
  useEffect(() => {
    const greetingMsg: ChatMessage = {
      id: "initial",
      role: "model",
      content: `Chào thầy cô! Tôi là **Trợ lý Sư phạm AI**. 
Tôi đã đồng bộ bối cảnh với đề tài **"${topicDetails.title || "Chưa xác định đề tài chính thức"}"** và đang hỗ trợ thầy cô tại bước **"${activeStepName}"**.

Thầy cô cần tôi hướng dẫn hay soạn thảo khung nội dung gì tại chương này? Hãy chọn các câu hỏi nhanh bên dưới hoặc tự nhập yêu cầu nhé!`,
      timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages([greetingMsg]);
  }, [activeStepId, topicDetails.title]);

  const handleSendMessage = async (queryText: string) => {
    if (!queryText.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      content: queryText,
      timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsLoading(true);

    try {
      const updatedHistory = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/skkn/chat-assistant", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-api-key": localStorage.getItem("gemini_api_key") || "",
          "x-selected-model": localStorage.getItem("gemini_selected_model") || "gemini-3-pro-preview"
        },
        body: JSON.stringify({
          messages: updatedHistory,
          topicDetails,
          currentStep: activeStepName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || `HTTP ${res.status}`);
      }
      const aiReply = data.reply || "Xin lỗi thầy cô, tôi không nhận được dữ liệu.";

      const modelMsg: ChatMessage = {
        id: Math.random().toString(),
        role: "model",
        content: aiReply,
        timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: "error",
        role: "model",
        content: "⚠️ Đã xảy ra lỗi khi kết nối với máy chủ AI. Thầy cô vui lòng kiểm tra kết nối mạng hoặc thử lại.",
        timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    const greetingMsg: ChatMessage = {
      id: "initial-reset",
      role: "model",
      content: `Đã làm sạch lịch sử trò chuyện. Đang đồng bộ bước **"${activeStepName}"**. Hãy đặt câu hỏi bất kỳ để tôi hỗ trợ nhé!`,
      timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages([greetingMsg]);
  };

  return (
    <div id="ai-assistant-panel" className="w-[340px] flex-shrink-0 flex flex-col bg-slate-50 border-l border-slate-100 h-full overflow-hidden">
      {/* Dynamic Header */}
      <div className="p-4 border-b border-slate-100 bg-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-orange to-brand-purple flex items-center justify-center text-white">
            <Sparkles className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-800 leading-none">Cố Vấn Sư Phạm AI</h2>
            <span className="text-[10px] text-slate-400 mt-0.5 inline-block font-sans">Gemini 3.5 Flash Active</span>
          </div>
        </div>
        <button 
          onClick={handleClearChat}
          title="Lịch sử chat mới" 
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Suggested prompting bubble cards */}
      <div className="p-3 bg-white/50 border-b border-slate-100 overflow-x-auto whitespace-nowrap flex gap-2">
        <HelpCircle className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 self-center" />
        {suggestions.map((sug, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(sug)}
            className="inline-block px-2.5 py-1 text-[10px] bg-white hover:bg-brand-orange/5 text-slate-600 hover:text-slate-800 border border-slate-100 hover:border-brand-orange/30 rounded-full cursor-pointer transition-all duration-150 active:scale-95 truncate max-w-[200px]"
            title={sug}
          >
            {sug}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isAI = msg.role === "model";
          return (
            <div 
              key={msg.id} 
              className={`flex gap-2.5 max-w-[90%] ${isAI ? "" : "ml-auto flex-row-reverse"}`}
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-white ${
                isAI ? "bg-gradient-to-tr from-slate-700 to-slate-900" : "bg-gradient-to-tr from-indigo-500 to-purple-600 font-bold text-xs"
              }`}>
                {isAI ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className="space-y-1">
                <div className={`p-3 rounded-2xl text-[11px] leading-relaxed shadow-xs ${
                  isAI 
                    ? "bg-white text-slate-700 border border-slate-100" 
                    : "bg-gradient-to-r from-brand-orange to-brand-purple text-white font-medium"
                }`}>
                  {/* Rich formatting simple translation of bolding & line breaks */}
                  {msg.content.split("\n").map((line, idx) => {
                    // Quick parsing of bullet points & bold markdown
                    let formattedLine = line;
                    const isBullet = line.startsWith("- ") || line.startsWith("* ");
                    if (isBullet) {
                      formattedLine = "• " + line.substring(2);
                    }
                    
                    // Simple replacement for **bold** text
                    const boldRegex = /\*\*(.*?)\*\*/g;
                    const parts = [];
                    let lastIdx = 0;
                    let match;
                    while ((match = boldRegex.exec(formattedLine)) !== null) {
                      if (match.index > lastIdx) {
                        parts.push(formattedLine.substring(lastIdx, match.index));
                      }
                      parts.push(<strong key={match.index} className="font-bold underline decoration-brand-orange/40">{match[1]}</strong>);
                      lastIdx = boldRegex.lastIndex;
                    }
                    if (lastIdx < formattedLine.length) {
                      parts.push(formattedLine.substring(lastIdx));
                    }

                    return (
                      <p key={idx} className={`${isBullet ? "pl-2 mb-1.5" : "mb-2"} last:mb-0`}>
                        {parts.length > 0 ? parts : formattedLine}
                      </p>
                    );
                  })}
                </div>
                <div className={`text-[9px] text-slate-400 font-mono tracking-wider ${isAI ? "" : "text-right"}`}>
                  {msg.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-2.5 max-w-[80%]">
            <div className="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center text-white flex-shrink-0 animate-pulse">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-100 p-3 rounded-2xl flex items-center gap-2 text-[11px] text-slate-400 italic">
              <Loader2 className="w-4 h-4 text-brand-orange animate-spin" />
              Sư phạm AI đang tư duy giải pháp...
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input interaction bar */}
      <div className="p-3 bg-white border-t border-slate-100 flex-shrink-0">
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputValue);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={`Chuyện gì tại "${activeStepName}"?`}
            className="flex-1 px-3 py-2 border border-slate-200 focus:border-brand-purple rounded-xl text-xs outline-none bg-slate-50 focus:bg-white placeholder-slate-400 transition-all font-sans"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-brand-orange disabled:bg-slate-200 text-white flex items-center justify-center transition-all cursor-pointer active:scale-95 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <div className="flex items-center justify-between text-[9px] text-slate-400 font-medium px-1 mt-1">
          <span>Hãy chuẩn mực và chính xác</span>
          <span className="flex items-center gap-0.5">
            <CornerDownLeft className="w-2.5 h-2.5" /> Enter gửi
          </span>
        </div>
      </div>
    </div>
  );
}
