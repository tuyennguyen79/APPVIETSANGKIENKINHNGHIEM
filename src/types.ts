export interface TopicDetails {
  title: string;
  subject: string;
  grade: string;
  schoolLevel: string;
  circular: string;
  originalTopic: string;
}

export interface SuggestedTitle {
  title: string;
  justification: string;
}

export interface TopicAnalysis {
  assessment: {
    timeliness: string;
    creativity: string;
    practicality: string;
    scalability: string;
  };
  suggestedTitles: SuggestedTitle[];
  breakthroughSuggestion: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
}

export interface StepItem {
  id: string;
  num: number;
  label: string;
  description: string;
  duration: string;
  icon: string;
  progress: number; // 0 to 100
  status?: "idle" | "running" | "done" | "error";
}

export interface DraftsState {
  [stepId: string]: string; // markdown content written or edited by teacher
}
