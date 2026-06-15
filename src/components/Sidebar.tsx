import React from "react";
import { 
  Settings, 
  ListTodo, 
  FileEdit, 
  Search, 
  Sliders, 
  BarChart3, 
  MessageSquare, 
  CornerDownRight, 
  Bookmark, 
  FileCheck,
  Award,
  Sparkles
} from "lucide-react";
import { StepItem } from "../types";

interface SidebarProps {
  steps: StepItem[];
  activeStepId: string;
  setActiveStepId: (id: string) => void;
  overallProgress: number;
}

export default function Sidebar({ steps, activeStepId, setActiveStepId, overallProgress }: SidebarProps) {
  // Map step IDs to Lucide Icons
  const getStepIcon = (iconName: string) => {
    switch (iconName) {
      case "Settings": return <Settings className="w-5 h-5" />;
      case "ListTodo": return <ListTodo className="w-5 h-5" />;
      case "FileEdit": return <FileEdit className="w-5 h-5" />;
      case "Search": return <Search className="w-5 h-5" />;
      case "Sliders": return <Sliders className="w-5 h-5" />;
      case "BarChart3": return <BarChart3 className="w-5 h-5" />;
      case "MessageSquare": return <MessageSquare className="w-5 h-5" />;
      case "CornerDownRight": return <CornerDownRight className="w-5 h-5" />;
      case "Bookmark": return <Bookmark className="w-5 h-5" />;
      case "FileCheck": return <FileCheck className="w-5 h-5" />;
      default: return <Sparkles className="w-5 h-5" />;
    }
  };

  return (
    <aside id="skkn-sidebar" className="w-80 flex-shrink-0 flex flex-col border-r border-slate-100 bg-white h-full overflow-hidden select-none">
      {/* Title logo block with standard layout style and premium gradient outline */}
      <div className="p-6 border-b border-slate-50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-orange to-brand-purple flex items-center justify-center text-white shadow-md shadow-brand-orange/20">
            <Award className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl tracking-tight text-slate-800 flex items-center gap-1.5 leading-none">
              SKKN <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-brand-purple">2026</span>
              <span className="text-xs bg-brand-orange/10 text-brand-orange px-1.5 py-0.5 rounded-full font-semibold font-sans">PRO</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase mt-1">Trợ Lý Số Hóa Sư Phạm</p>
          </div>
        </div>

        {/* Global document completion progress visualization */}
        <div className="mt-6 bg-slate-50 border border-slate-100 rounded-2xl p-4">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-600 mb-1.5">
            <span>Tiến độ hoàn thành</span>
            <span className="text-brand-purple font-mono bg-brand-purple/5 px-2 py-0.5 rounded-full">{overallProgress}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden p-[2px]">
            <div 
              style={{ width: `${overallProgress}%` }}
              className="h-full rounded-full bg-gradient-to-r from-brand-orange to-brand-purple transition-all duration-700 ease-out"
            />
          </div>
          <p className="text-[10px] text-slate-400 mt-2 font-medium text-center">Bám sát thông tư đổi mới của Bộ GD&ĐT</p>
        </div>
      </div>

      {/* 10 Step menu directory list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5">
        <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          Quản Lý Tiến Trình (10 Báo Cáo)
        </div>
        
        {steps.map((step) => {
          const isActive = step.id === activeStepId;
          const isDone = step.progress === 100;

          return (
            <button
              key={step.id}
              onClick={() => setActiveStepId(step.id)}
              className={`w-full text-left flex items-center gap-3 px-3.5 py-3 rounded-2xl transition-all duration-200 group relative ${
                isActive 
                  ? "bg-gradient-to-r from-brand-orange/10 to-brand-purple/5 border border-brand-orange/20 text-slate-800 font-medium shadow-sm" 
                  : "hover:bg-slate-50 border border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {/* Highlight bar inside button */}
              {isActive && (
                <div className="absolute left-0 top-1/4 h-1/2 w-1.5 rounded-r-full bg-brand-orange" />
              )}

              {/* Icon area */}
              <div className={`p-2 rounded-xl transition-all duration-200 flex-shrink-0 ${
                isActive 
                  ? "bg-gradient-to-tr from-brand-orange to-brand-purple text-white shadow-sm" 
                  : "bg-slate-50 text-slate-400 group-hover:bg-slate-100 group-hover:text-slate-600"
              }`}>
                {getStepIcon(step.icon)}
              </div>

              {/* Labels */}
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-1">
                  <span className="font-mono text-[10px] opacity-60">Bước {step.num}</span>
                  {isDone && step.status !== "error" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </div>
                <h3 className="text-xs font-semibold text-slate-700 truncate group-hover:text-slate-900 group-hover:translate-x-0.5 transition-transform duration-200">
                  {step.label}
                </h3>
              </div>

              {/* Individual step progress badge */}
              <div className="flex-shrink-0">
                {step.status === "error" ? (
                  <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded-md font-semibold border border-red-100">
                    Đã dừng do lỗi
                  </span>
                ) : (
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md font-semibold ${
                    isDone 
                      ? "bg-emerald-50 text-emerald-600" 
                      : step.progress > 0 
                        ? "bg-amber-50 text-amber-600"
                        : "bg-slate-100 text-slate-400"
                  }`}>
                    {step.progress}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Decorative localized guidelines */}
      <div className="p-4 border-t border-slate-50 bg-slate-50/50 flex-shrink-0 text-center">
        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 bg-white border border-slate-100 rounded-full shadow-xs text-[10px] text-slate-500 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-brand-orange animate-spin" />
          Giáo dục Phổ thông 2018
        </span>
      </div>
    </aside>
  );
}
