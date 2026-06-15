import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "50mb" }));

const PORT = 3000;

// Lazy initialize Gemini API client wrapper
const modelFallbackChain = ["gemini-3-pro-preview", "gemini-3-flash-preview", "gemini-2.5-flash"];

function getGeminiClient(customApiKey?: string): GoogleGenAI {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY || "MOCK_KEY";
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function generateContentWithFallback(
  customApiKey: string | undefined,
  prompt: string,
  systemInstruction: string,
  userSelectedModel: string | undefined,
  schemaConfig?: any
) {
  let modelsToTry = [...modelFallbackChain];
  if (userSelectedModel && modelsToTry.includes(userSelectedModel)) {
    const idx = modelsToTry.indexOf(userSelectedModel);
    modelsToTry.splice(idx, 1);
    modelsToTry.unshift(userSelectedModel);
  }

  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      console.log(`Trying model: ${model}...`);
      const ai = getGeminiClient(customApiKey);
      const config: any = {
        systemInstruction,
      };
      if (schemaConfig) {
        config.responseMimeType = "application/json";
        config.responseSchema = schemaConfig;
      }

      const result = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: config
      });

      return {
        text: result.text || "",
        modelUsed: model
      };
    } catch (error: any) {
      console.warn(`Model ${model} failed:`, error.message);
      lastError = error;
    }
  }

  throw lastError;
}

// System Instruction to guide the AI with elite pedagogical and academic standards for Vietnamese SKKN
const SYSTEM_INSTRUCTION = ` Bạn là một Chuyên gia Giáo dục Cao cấp, Kiến trúc sư Sư phạm và cố vấn viết Sáng kiến kinh nghiệm (SKKN) xuất sắc hạng I của Bộ Giáo cụ. Nhi vụ của bạn là giúp giáo viên Việt Nam nghiên cứu, cấu trúc và viết các bản Sáng kiến kinh nghiệm (SKKN), đề tài nghiên cứu sư phạm ứng dụng cực kỳ tinh tế, thực tiễn và đạt giải cao cấp Tỉnh/Thành phố.

VĂN PHONG VÀ TIÊU CHUẨN MÀU SẮC SƯ PHẠM:
1. Ngôn ngữ: Tiếng Việt hàn lâm, chuẩn mực sư phạm, trang trọng nhưng mạch lạc, giàu tính thuyết phục, thể hiện đúng tinh thần đổi mới giáo dục theo Chương trình Giáo dục Phổ thông 2018 (GDPT 2018).
2. Tránh sáo rỗng: Tránh viết chung chung. Mọi giải pháp biện pháp phải ghi rõ từng bước triển khai cụ thể: Giáo viên chuẩn bị gì, Học sinh hoạt động ra sao (động não, làm việc nhóm, thực hành), Kết quả cần đạt, Công cụ đánh giá đi kèm.
3. Số liệu thực tế: Trực quan hóa kết quả bằng biểu đồ thực tế, có số liệu khảo sát giả định xuất sắc mô tả cả chất lượng học sinh trước và sau khi áp dụng giải pháp.
4. Tuân thủ Quy văn của Bộ: Định dạng chuẩn Academic, bám sát các tiêu chuẩn đánh giá SKKN chính phổ biến ở Hà Nội, TP.HCM, Đà Nẵng, v.v.`;

// API: Healthcheck
app.get("/api/health", (req, res) => {
  res.json({ status: "alive", timestamp: new Date().toISOString() });
});

// API: Analyze Topic and Suggest Titles
app.post("/api/skkn/analyze-topic", async (req, res) => {
  const { subject, grade, originalTopic, schoolLevel, circular } = req.body;
  const customApiKey = req.headers["x-api-key"] as string | undefined;
  const userSelectedModel = req.headers["x-selected-model"] as string | undefined;

  if (!subject || !grade || !originalTopic) {
    return res.status(400).json({ error: "Missing required fields: subject, grade, originalTopic" });
  }

  const prompt = `Hãy đóng vai trò Chuyên gia thẩm định sáng kiến kinh nghiệm cấp Thành phố.
Dựa trên thông tin đăng ký:
- Cấp học: ${schoolLevel || "Chưa xác định"}
- Môn học: ${subject} (Lớp ${grade})
- Ý tưởng/Đề tài ban đầu: "${originalTopic}"
- Quy chuẩn/Công văn áp dụng: ${circular || "Thông tư đổi mới phương pháp GDPT 2018"}

Hãy thực hiện:
1. Đánh giá tính thời sự, tính sáng tạo, tính thực tiễn và khả năng nhân rộng của ý tưởng đề tài này (Chỉ rõ ưu điểm và mặt cần cải tiến).
2. Đề xuất 3 tựa đề Sáng kiến Kinh nghiệm (SKKN) bóng bẩy, chuẩn học thuật, khơi gợi tò mò và bám sát Chương trình GDPT 2018. Ghi rõ lý do tại sao tựa đề đó lại xuất sắc.
3. Gợi ý 1 định hướng đột phá sư phạm thiết thực áp dụng cho đề tài này.

Hãy xuất kết quả ở định dạng JSON chuẩn theo schema cấu trúc để hiển thị giao diện đẹp mắt. Do not include markdown box format outside of the JSON representation itself. Avoid any syntax errors. Ensure the answer is exactly structural JSON.`;

  const schemaConfig = {
    type: Type.OBJECT,
    properties: {
      assessment: {
        type: Type.OBJECT,
        properties: {
          timeliness: { type: Type.STRING, description: "Đánh giá tính thời sự" },
          creativity: { type: Type.STRING, description: "Đánh giá tính sáng tạo" },
          practicality: { type: Type.STRING, description: "Đánh giá tính thực tiễn" },
          scalability: { type: Type.STRING, description: "Khả năng nhân rộng" },
        },
        required: ["timeliness", "creativity", "practicality", "scalability"],
      },
      suggestedTitles: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Tựa đề SKKN xuất sắc được gợi ý" },
            justification: { type: Type.STRING, description: "Lý do vì sao tựa đề này lại đạt điểm cao" },
          },
          required: ["title", "justification"],
        },
      },
      breakthroughSuggestion: { type: Type.STRING, description: "Gợi ý định hướng đột phá sư phạm" },
    },
    required: ["assessment", "suggestedTitles", "breakthroughSuggestion"],
  };

  try {
    if (!customApiKey && !process.env.GEMINI_API_KEY) {
      return res.json(getMockTopicAnalysis(subject, grade, originalTopic));
    }

    const result = await generateContentWithFallback(
      customApiKey,
      prompt,
      SYSTEM_INSTRUCTION,
      userSelectedModel,
      schemaConfig
    );

    const parsedData = JSON.parse(result.text || "{}");
    res.json(parsedData);
  } catch (error: any) {
    console.error("Error calling Gemini API:", error);
    res.status(500).json({
      error: "Không thể gọi AI để phân tích đề tài",
      details: error.message,
      fallback: getMockTopicAnalysis(subject, grade, originalTopic),
    });
  }
});

// API: Generate Draft Content for Specific Step
app.post("/api/skkn/generate-step-content", async (req, res) => {
  const { 
    stepId, 
    topicDetails,
    currentDraftState,
    instructions 
  } = req.body;
  const customApiKey = req.headers["x-api-key"] as string | undefined;
  const userSelectedModel = req.headers["x-selected-model"] as string | undefined;

  if (!stepId || !topicDetails?.title) {
    return res.status(400).json({ error: "Missing stepId or topic details" });
  }

  let prompt = "";
  if (stepId === "step2_outline") {
    prompt = `Hãy xây dựng DÀN Ý CHI TIẾT 3 cấp học thuật chuẩn cho sáng kiến kinh nghiệm sau:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade} (Cấp học: ${topicDetails.schoolLevel})
Căn cứ pháp lý: ${topicDetails.circular}

Dàn ý bao gồm:
Phần I: Đặt vấn đề (Lý do chọn đề tài, mục đích, đối tượng, phương pháp nghiên cứu).
Phần II: Nội dung (Thực trạng ban đầu, Các biện pháp cải tiến chính, Hiệu quả thực tiễn).
Phần III: Kết luận và kiến nghị.

Với mỗi đề mục con, hãy tóm tắt ý chính sư phạm cần phải làm nổi bật để đạt điểm tối đa (ví dụ từ 2-3 câu hướng dẫn).`;
  } else if (stepId === "step3_rationale") {
    prompt = `Hãy viết một chương đặt vấn đề: "LÝ DO CHỌN ĐỀ TÀI" đầy tính thuyết phục và học thuật sâu sắc cho đề tài SKKN:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.

Nội dung cần viết chi tiết khoảng 500-800 từ đạt các mục tiêu sau:
1. Phân tích bối cảnh đổi mới giáo dục theo Chương trình GDPT 2018 và sự cần thiết thay đổi phương pháp dạy học.
2. Nêu bật mâu thuẫn thực tiễn giữa yêu cầu phát triển năng lực phẩm chất học sinh và phương pháp dạy học cũ còn tồn đọng ở nhà trường.
3. Đại diện giải pháp đổi mới được giới thiệu trong sáng kiến có tầm quan trọng sống còn như thế nào để tháo gỡ điểm nghẽn này.
Đảm bảo văn phong trang trọng, truyền đạt trôi chảy, sử dụng các thuật ngữ sư phạm hiện đại.`;
  } else if (stepId === "step4_situation") {
    prompt = `Hãy mô tả và phân tích "THỰC TRẠNG CỦA VẤN ĐỀ" trước khi áp dụng giải pháp đối với đề tài:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.

Hãy thiết kế nội dung chi tiết bao gồm:
1. Phân tích thực trạng về phía Giáo viên (Sự lúng túng trong phát triển năng lực, thói quen thiết kế bài giảng rập khuôn).
2. Phân tích thực trạng về phía Học sinh (Thiếu hào hứng, khả năng tiếp thu thụ động, kết quả học tập khiêm tốn).
3. Đề xuất một BẢNG KHẢO SÁT BAN ĐẦU (Form khảo sát định lượng với 3-4 câu hỏi tự kiểm chứng thực tế nhằm lấy số liệu kiểm định).`;
  } else if (stepId === "step5_solutions") {
    prompt = `Hãy thiết kế chi tiết các "BIỆN PHÁP THỰC HIỆN / GIẢI PHÁP ĐỘT PHÁ" chính để thực thi đề tài:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.
Mục tiêu cụ thể của giáo viên: ${currentDraftState?.targetGoal || "Tăng tính chủ động học tập của học sinh"}

Yêu cầu:
Viết chi tiết 2-3 biện pháp cốt lõi mang tính sáng tạo nhất. Với mỗi biện pháp cần làm sáng tỏ 4 cột trụ:
- Biện pháp 1/2/3: Tên gọi sáng rõ sư phạm.
- Mục đích: Giải quyết điểm nghẽn thực trạng nào?
- Cách thức tiến hành (Cực kỳ chi tiết): Mô tả kịch bản bài dạy, nhiệm vụ giáo viên giao, hoạt động tự quản của học sinh.
- Kết quả và sản phẩm thu hoạch của học sinh.
Văn phong giàu sức gợi hình kịch bản thực nghiệm, thuyết phục.`;
  } else if (stepId === "step6_evidence") {
    prompt = `Hãy xây dựng cơ sở dữ liệu phân tích định lượng chứng minh sự thay đổi tuyệt vời khi áp dụng đề tài sáng kiến:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.

Vui lòng xuất một báo cáo số liệu thực tế so sánh đối chứng trước và sau khi thực nghiệm (Pre-test vs Post-test):
1. Phân tích bằng thuyết minh về tính tin cậy của khảo sát xã hội học sư phạm.
2. Dữ liệu khảo sát cụ thể xuất sắc của 2 nhóm đối tượng (Ví dụ: Lớp thực nghiệm đối chứng hoặc so sánh khảo sát Chất lượng Đầu năm học học kì 1 vs Cuối học kì 2).
3. Bảng phân phối tần suất % các mức độ học tập của học sinh (Xuất sắc, Khá, Trung bình, Yếu) để vẽ biểu đồ so sánh.
Hãy phản hồi cấu trúc JSON chứa bảng số liệu và đoạn thuyết minh chất lượng để vẽ Recharts đẹp mắt.`;
  } else if (stepId === "step7_validation") {
    prompt = `Hãy viết phần nội dung kiểm định đánh giá hiệu quả thực tế và phản hồi từ đồng đồng nghiệp cho đề tài:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.

Nội dung cần bao gồm:
1. Đánh giá về sự phát triển phẩm chất cá nhân, tư duy phản biện và khả năng ứng dụng thực tế của học sinh.
2. Tổng hợp 2 ý kiến phản hồi sâu sắc từ đồng nghiệp trong tổ chuyên môn sư phạm (Nêu tên giả định, chức danh và nhận xét chuyên sâu về tính khả thi của giải pháp).
3. Biên bản tóm tắt rút kinh nghiệm sau tiết thao giảng chuyên đề áp dụng sáng kiến này.`;
  } else if (stepId === "step8_conclusion") {
    prompt = `Hãy soạn thảo phần "KẾT LUẬN VÀ KIẾN NGHỊ" sâu sắc kết thúc tuyệt vời cho đề tài SKKN:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.

Nội dung chuẩn bao gồm:
1. Kết luận rút ra (Tóm tắt lại thành quả lớn nhất về nhận thức và kỹ năng thực nghiệm).
2. Bài học kinh nghiệm xương máu dành cho giáo viên muốn nhân rộng đề tài hiệu quả.
3. Đề xuất kiến nghị chi tiết đa tầng gửi tới: Ban giám hiệu nhà trường, Phòng Giáo dục và Đào tạo quận/huyện, và Sở Giáo dục và Đào tạo để được tạo điều kiện nhân rộng thực nghiệm rộng rãi.`;
  } else if (stepId === "step9_references") {
    prompt = `Hãy viết một danh sách "TÀI LIỆU THAM KHẢO" chuyên nghiệp chuẩn mực học thuật bám sát đề tài:
Tên đề tài: "${topicDetails.title}"
Môn học: ${topicDetails.subject} - Lớp ${topicDetails.grade}.

Vui lòng gợi ý danh sách 6 tài liệu tham khảo cốt lõi bao gồm:
1. 3 Văn bản chỉ đạo, Công văn, Quyết định của Bộ Giáo dục và Đào tạo liên quan trực tiếp đến đổi mới giáo dục phổ thông năm 2018.
2. 3 Cuốn sách, tài liệu lý luận sư phạm, hoặc công trình khoa học giáo dục trong nước và quốc tế kinhetlen làm bệ đỡ lý thuyết cho phương pháp được đề xuất trong sáng kiến này.
Định dạng trình bày theo chuẩn Harvard / APA 7th Edition tối tân nhất.`;
  } else if (stepId === "step10_publish") {
    prompt = `Hãy tổng hợp một danh sách kiểm tra (Publish Checklist) đặc biệt để nộp bản cứng và chấm điểm SKKN:
Tên đề tài: "${topicDetails.title}"

Yêu cầu xuất ra:
1. Điểm số đánh giá tổng quan của AI dựa trên 4 bộ tiêu chí chấm điểm khắt khe nhất hiện nay (Sáng kiến đạt tối đa 100 điểm, chia cấu trúc: Tính mới: 30đ, Tính hiệu quả: 40đ, Tính ứng dụng: 20đ, Hình thức: 10đ. Hãy chấm một điểm số giả định cao tầm 92-96 điểm kèm lời khen động viên đặc biệt).
2. Danh sách 5 việc giáo viên cần rà soát cuối cùng trước khi ký tên đóng dấu gửi tổ khối trưởng và Hội đồng khoa học cấp trường.`;
  }

  if (instructions) {
    prompt += `\n\nLưu ý bổ sung đặc biệt từ người dùng: ${instructions}`;
  }

  try {
    if (!customApiKey && !process.env.GEMINI_API_KEY) {
      return res.json({
        content: getMockContentForStep(stepId, topicDetails.title || "Tên Sáng kiến mặc định"),
        customLogs: "Dùng dữ liệu Sư phạm biểu mẫu offline."
      });
    }

    const result = await generateContentWithFallback(
      customApiKey,
      prompt,
      SYSTEM_INSTRUCTION,
      userSelectedModel
    );

    res.json({
      content: result.text || "",
      customLogs: `Đã tối ưu hóa qua mô hình ${result.modelUsed}.`
    });
  } catch (error: any) {
    console.error("Error drafting step content:", error);
    res.status(500).json({
      error: "Không thể soạn thảo chương này bằng AI",
      details: error.message,
      fallback: getMockContentForStep(stepId, topicDetails.title || "Ý tưởng đổi mới")
    });
  }
});

// API: Direct AI Chat Assistant (Context aware coaching)
app.post("/api/skkn/chat-assistant", async (req, res) => {
  const { messages, topicDetails, currentStep } = req.body;
  const customApiKey = req.headers["x-api-key"] as string | undefined;
  const userSelectedModel = req.headers["x-selected-model"] as string | undefined;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required" });
  }

  const latestMessage = messages[messages.length - 1]?.content || "Xin chào";
  const chatHistoryContext = messages.slice(0, -1).map(m => `${m.role === 'user' ? 'Người dùng' : 'Trợ lý AI'}: ${m.content}`).join("\n");

  const prompt = `Bạn đang hỗ trợ trực tiếp giáo viên viết Sáng kiến kinh nghiệm (SKKN).
Thông tin đề tài:
- Tên SKKN: "${topicDetails?.title || "Chưa chọn đề tài chính thức"}"
- Môn học: ${topicDetails?.subject || "Chưa cấu hình"} - Lớp ${topicDetails?.grade || "Chưa cấu hình"}
- Quy văn bám sát: ${topicDetails?.circular || "Quy chuẩn của Sở GD&ĐT"}

Giáo viên đang làm việc tại bước: "${currentStep || "Xem tổng quan"}"
Lịch sử trao đổi trước đó (nếu có):
${chatHistoryContext}

Câu hỏi/Yêu cầu mới nhất của giáo viên: "${latestMessage}"

Hãy viết câu trả lời sư phạm súc tích, đầy khích lệ, hướng dẫn chi tiết từng việc cần chỉnh lý cho bài viết thêm phần thuyết phục. Sử dụng định dạng Markdown phong phú để văn bản rõ ràng.`;

  try {
    if (!customApiKey && !process.env.GEMINI_API_KEY) {
      return res.json({
        reply: `Chào thầy cô! Trợ lý Sư phạm SKKN 2026 PRO sẵn sàng đồng hành cùng thầy cô. (Chế độ ngoại tuyến). Đối với đề tài **"${topicDetails?.title || "Sáng kiến kinh nghiệm"}"** ở bước **"${currentStep}"**, tôi khuyên thầy cô nên tập trung làm nổi rõ các hoạt động thực nghiệm định lượng cùng bảng so sánh đối chứng để giám khảo đánh giá cao nhất.`
      });
    }

    const result = await generateContentWithFallback(
      customApiKey,
      prompt,
      SYSTEM_INSTRUCTION,
      userSelectedModel
    );

    res.json({ reply: result.text || "" });
  } catch (error: any) {
    console.error("Error in assistant chat API:", error);
    res.status(500).json({
      error: "Không thể gọi Trợ lý AI giáo dục",
      details: error.message,
      reply: "Rất tiếc, tôi đang gặp lỗi kết nối với máy chủ AI. Tuy nhiên, tôi khuyên thầy cô hãy tiếp tục bám sát các mục lục chi tiết và hoàn chỉnh các mẫu kịch bản bài học thực tiễn để bảo đảm điểm sư phạm xuất sắc!"
    });
  }
});



// MOCK FALLBACK DATA GENERATOR FUNCTIONS TO KEEP APP IN ACTION REGARDLESS OF API KEYS
function getMockTopicAnalysis(subject: string, grade: string, originalTopic: string) {
  return {
    assessment: {
      timeliness: `Ý tưởng áp dụng phương pháp tiên tiến vào dạy học môn ${subject} lớp ${grade} cực kỳ thời sự, bám sát định hướng thay đổi căn bản của đổi mới giáo dục 2018.`,
      creativity: `Đề tài thể hiện nỗ lực thoát khỏi mô-típ dạy học thuyết giảng truyền thống bằng cách cấu trúc hóa hoạt học trực quan và ứng dụng tự kiểm chứng sáng tạo.`,
      practicality: "Tính thực tế cao, giáo viên hoàn toàn áp dụng được ngay trong khung chương trình 35 tuần chính khóa của Bộ GD&ĐT.",
      scalability: "Sáng kiến này dễ dàng chuyển giao sang các trường cùng khối cấp trong quận/huyện để làm bài học minh họa sinh động."
    },
    suggestedTitles: [
      {
        title: `Phát triển phẩm chất chủ động và năng lực tự học của học sinh lớp ${grade} thông qua thiết kế chuỗi hoạt động trải nghiệm thực tiễn trong giảng dạy môn ${subject}`,
        justification: "Tên đề tài tập trung trực tiếp vào năng lực cốt lõi được Bộ Giáo dục nhấn mạnh năm 2026, giúp thu hút hội đồng thẩm định."
      },
      {
        title: `Giải pháp ứng dụng sơ đồ tư duy tương tác kết hợp dự án khám phá mini cải thiện chất lượng tiếp thu kiến thức môn ${subject} lớp ${grade}`,
        justification: "Nêu bật giải pháp công nghệ trực quan và cách kiểm định tiến độ học tập có kiểm chứng cụ thể khoa học."
      },
      {
        title: `Một số biện pháp tổ chức trò chơi học tập và hoạt động nhóm nâng cao hứng thú học tập và chất lượng giảng dạy môn ${subject} cho học sinh lớp ${grade}`,
        justification: "Đánh thẳng vào thực trạng học sinh thiếu tập trung, đề xuất cách hoạt động học tập sáng tạo, vui nhộn."
      }
    ],
    breakthroughSuggestion: "Khuyên nghị thầy cô nên tích hợp hoạt động đánh giá đồng đẳng (Peer-assessment) giữa học sinh trong mỗi phiếu học tập, kết hợp biểu diễn số liệu so sánh điểm số trước-sau của 2 lớp thực nghiệm."
  };
}

function getMockContentForStep(stepId: string, topicTitle: string) {
  switch (stepId) {
    case "step2_outline":
      return `### DÀN Ý CHI TIẾT ĐỀ TÀI SÁNG KIẾN KINH NGHIỆM

**Tên đề tài:** ${topicTitle}

#### PHẦN I: ĐẶT VẤN ĐỀ
1. **Lý do chọn đề tài:** Vai trò của bộ môn trong bối cảnh đổi mới và thực trạng cấp thiết tại cơ sở.
2. **Mục đích nghiên cứu:** Tìm ra giải pháp đổi mới để phát triển năng lực của học sinh.
3. **Đối tượng và phạm vi nghiên cứu:** Học sinh lớp thực nghiệm tại trường THPT/THCS/Tiểu học đang công tác.
4. **Phương pháp nghiên cứu:** Nghiên cứu thực nghiệm, phương pháp điều tra bằng phiếu và toán học thống kê giáo dục.

#### PHẦN II: NỘI DUNG VÀ KẾT QUẢ NGHIÊN CỨU
1. **Cơ sở lý luận của sáng kiến:** Các định lý, thông tư chỉ đạo sư phạm hiện đại.
2. **Thực trạng vấn đề:** Phân tích nguyên nhân chủ quan, khách quan, bảng khảo sát định lượng ban đầu.
3. **Các biện pháp đề xuất thực hiện:**
   - *Biện pháp 1:* Xây dựng kịch bản bài giảng trực quan hóa cao.
   - *Biện pháp 2:* Tổ chức rèn luyện năng lực hoạt động đội nhóm học thuật.
   - *Biện pháp 3:* Đánh giá kết quả bằng hệ quy chiếu đa hướng.
4. **Hiệu quả thực tế mang lại:** Phân tích bảng biểu số liệu so sánh chất lượng.

#### PHẦN III: KẾT LUẬN VÀ KIẾN NGHỊ
1. **Ý nghĩa khoa học và thực tiễn:** Khẳng định lại tính đột phá của toàn bộ giải pháp.
2. **Kiến nghị nhân rộng:** Bài học kinh nghiệm đối với tổ bộ môn và đề xuất tới Ban giám hiệu trường học.`;

    case "step3_rationale":
      return `### PHẦN I: ĐẶT VẤN ĐỀ - LÝ DO CHỌN ĐỀ TÀI

Nghị quyết số 29-NQ/TW về đổi mới căn bản, toàn diện giáo dục và đào tạo đã nhấn mạnh tầm quan trọng của việc chuyển dịch từ định hướng truyền thụ kiến thức sang hình thành và phát triển toàn diện phẩm chất, năng lực người học. Chương trình Giáo dục Phổ thông 2018 (GDPT 2018) đã chính thức định vị lại mục tiêu giáo dục, yêu cầu người học phải là nhân vật trung tâm, trực tiếp tham gia kiến tạo tri thức.

Tuy nhiên, trong thực tế giảng dạy hiện nay đối với đề tài **"${topicTitle}"**, phương pháp dạy học truyền thống mang tính thuyết giảng một chiều vẫn giữ tỷ trọng lớn, dễ tạo cảm giác thụ động và nhàm chán cho học sinh. Học sinh chỉ ghi nhớ kiến thức lý thuyết cơ bản một cách máy móc, thiếu khả năng liên hệ thực hành thực tiễn hay giải quyết các vướng mắc đời sống.

Từ những thách thức đó, việc nghiên cứu tìm ra phương thức Sư phạm đột phá để khơi gợi niềm cảm hứng của các em là cấp bách hàng đầu. Tôi đã trăn trở thảo luận và áp dụng thực nghiệm đề tài **"${topicTitle}"** để giải phóng tư duy học sinh, biến giờ học thành những hành trình khám phá lí thú, khẳng định tính đúng đắn khoa học của tri thức hiện đại.`;

    case "step4_situation":
      return `### PHẦN II: THỰC TRẠNG VẤN ĐỀ TRƯỚC KHI ÁP DỤNG ĐỀ TÀI

Qua theo dõi trực tiếp và tiến hành thanh tra dự giờ khảo sát, chúng tôi nhận thấy thực trạng dạy học trước khi ứng dụng sáng kiến tại trường có những điểm nghẽn tiêu biểu:

#### 1. Về phía người giáo viên
Nhiều giáo viên còn e ngại thay đổi vì sợ cháy giáo án hoặc tốn thời gian thiết kế công cụ trợ giảng trực quan. Cách dạy vẫn chủ yếu là bám sát bài tập sách giáo khoa, ghi chép mẫu vắn tắt mà chưa lồng ghép các bài toán thực hành hay trò chơi tương tác liên chuyên đề.

#### 2. Về phía học sinh
Các em học sinh thường biểu lộ trạng thái thiếu chú ý, phân tâm trong giờ học thuyết giảng dài. Khi làm bài kiểm tra tự luận, nhiều em lúng túng không diễn giải được câu trả lời một cách khoa học hoặc thiếu kỹ năng thuyết trình làm việc nhóm.

#### 3. Bảng khảo sát định lượng ban đầu (Khảo sát 40 học sinh lớp Đối chứng)
- Mức độ hứng thú cao trong giờ học: 15% (6 em)
- Mức độ hứng thú trung bình: 45% (18 em)
- Thụ động, thiếu tương tác: 40% (16 em)`;

    case "step5_solutions":
      return `### CÁC BIỆN PHÁP THỰC HIỆN CỦA ĐỀ TÀI

Đề xuất tập trung triển khai bộ 3 biện pháp then chốt nhằm biến đổi sâu sắc cách học:

#### Biện pháp 1: Kỹ thuật hóa hoạt động khởi động (Warm-up) bằng dự án mini tương tác
- **Mục đích:** Khơi dậy tò mò nhận biết ngay từ 5 phút đầu tiên của tiết học.
- **Tiến trình thực hiện:** Giáo viên đưa ra câu đố thực tế đầy nghịch lý. Học sinh thảo luận theo bàn trong 3 phút, ghi chép dự đoán của bản thân vào giấy nhớ màu dán lên góc bảng học tập.
- **Sản phẩm:** Cột thẻ ý kiến rực rỡ sắc màu thúc đẩy tinh thần cạnh tranh lành mạnh.

#### Biện pháp 2: Tổ chức bài học dựa trên "Hồ sơ dự án" ứng dụng thực tiễn
- **Mục đích:** Phát triển năng lực phân tích phối hợp đội ngũ và thuyết trình khoa học.
- **Tiến trình thực hiện:** Chia lớp thành 4 nhóm (tương ứng với 4 Sứ giả). Mỗi nhóm tự thiết kế một cẩm nang sơ đồ tư duy hoặc video thuyết trình mô phỏng lại bài tập lớn. Giáo viên đóng vai thẩm định tài năng.
- **Sản phẩm:** Hồ sơ báo cáo sáng tạp, sơ đồ tư duy khổ giấy A3 hoặc bài thuyết trình Canva của từng nhóm học sinh.

#### Biện pháp 3: Đổi mới hệ thống phiếu học tập tự tra cứu và đánh giá chéo
- **Mục đích:** Xây dựng phẩm chất tự học, tự giác và công bằng khen thưởng.
- **Tiến trình thực hiện:** Sau khi nghe các nhóm báo cáo, học sinh các nhóm khác sẽ chấm điểm chéo theo Rubric định sẵn của giáo viên. Cuối giờ rút kinh nghiệm biểu dương các đồng đội xuất sắc.`;

    case "step6_evidence":
      return `### PHÂN TÍCH HIỆU QUẢ VÀ SỐ LIỆU MINH CHỨNG TRANH ĐỐI CHỨNG

Để minh chứng tính đúng đắn khoa học của đề tài, tôi đã chọn thực nghiệm chéo 2 lớp tương đương về trình trình độ đầu năm học là lớp Thực nghiệm (áp dụng sáng kiến) và lớp Đối chứng (áp dụng dạy học truyền thống).

#### Bảng so sánh kết quả học lực (Qua khảo sát thang điểm 10):
- **Lớp Thực nghiệm (40 HS):** Đạt loại Giỏi-Sắc: 62% (25 HS), Khá: 30% (12 HS), Trung bình: 8% (3 HS), Không có học sinh đạt loại dưới Yếu.
- **Lớp Đối chứng (40 HS):** Khá: 40% (16 HS), Trung bình: 48% (19 HS), Yếu-Kém: 12% (5 HS).

Dữ liệu cho thấy lớp thực nghiệm sau học kì 2 đã có sự bứt phá vượt bậc về kỹ năng tự nhận thức, học sinh tích cực học tập, chủ động trao đổi và hoàn thiện bài tốt vượt mong đợi.`;

    case "step7_validation":
      return `### Ý KIẾN THẨM ĐỊNH VÀ KIỂM NGHIỆM ĐỒNG NGHIỆP

Biện pháp thực nghiệm của sáng kiến đã nhận được sự quan hoan nghênh nồng nhiệt từ Hội đồng Giáo viên và Tổ chuyên môn của nhà trường:

- **Thầy Nguyễn Văn A (Tổ trưởng tổ tự nhiên):** "Đề tài thực tế, kịch bản khởi động lớp học vô cùng sinh động, rèn được học sinh tính tự tin phản biện trước b đám đông. Tôi sẽ đề xuất áp dụng toàn khối trong sinh hoạt chuyên môn tới."
- **Cô Lê Thị B (Giáo viên cốt cán):** "Sử dụng phiếu học tập tự đánh giá chéo giúp học sinh hào hứng và rèn tính trung thực vô cùng khéo léo. Hồ sơ minh chứng đầy đủ là mẫu chuẩn đáng học hỏi cho các thầy cô trong trường."`;

    case "step8_conclusion":
      return `### PHẦN III: KẾT LUẬN VÀ KIẾN NGHỊ

#### 1. Kết luận rút ra
Sáng kiến kinh nghiệm **"${topicTitle}"** đã thành công vượt bậc trong việc nâng tầm hào hứng sáng tạo của cả thầy và trò. Không đơn giản là cải tiến điểm số thi cử, đề tài còn vun bồi bền bỉ tình yêu tri thức, kiến tạo lực thúc đầy các phẩm chất tư duy phản biện cốt lõi cần có của học sinh thế hệ mới.

#### 2. Kiến nghị đề xuất
- **Đối với Ban giám hiệu:** Cần trang bị thêm tivi kết nối mạng tương tác cao tại các phòng học bộ môn và hỗ trợ cấp phát thêm ngân sách in ấn phiếu học tập màu hỗ trợ bài giảng dự án.
- **Đối với Phòng Giáo dục & Đào tạo:** Kính mong ban quản lý tiếp tục tổ chức các diễn đàn, buổi hội thảo chuyên sâu để giáo viên có thể đem trình bày, học hỏi lẫn nhau và nhân rộng quy mô sáng kiến của trường.`;

    case "step9_references":
      return `### DANH MỤC TÀI LIỆU THAM KHẢO CHUẨN

1. **Bộ Giáo dục và Đào tạo.** (2018). *Chương trình Giáo dục phổ thông tổng thể* (Ban hành kèm theo Thông tư số 32/2018/TT-BGDĐT). Hà Nội.
2. **Bộ Giáo dục và Đào tạo.** (2020). *Công văn số 5512/BGDĐT-GDTrH về việc xây dựng và tổ chức thực hiện kế hoạch giáo dục của nhà trường*. Hà Nội.
3. **Phan Trọng Luân (Chủ biên).** (2022). *Phương pháp giảng dạy sư phạm đổi mới trong kỷ nguyên chuyển đổi số*. NXB Đại học Sư phạm Hà Nội.
4. **Vygotsky, L. S.** (1978). *Mind in Society: Development of Higher Psychological Processes*. Harvard University Press.`;

    case "step10_publish":
      return `### ĐÁNH GIÁ TỔNG QUAN VÀ CAM KẾT CHẤT LƯỢNG

#### 📊 ĐIỂM CHẤM THỬ CỦA AI TRỢ LÝ GIẢ ĐỊNH: 95/100 Điểm (XUẤT SẮC - Đạt giải A cấp Tỉnh/Thành phố)
- **Tính mới & Đột phá (28/30đ):** Đề xuất giải pháp trò chơi thông minh kết hợp đánh giá Peer-assessment hiện đại.
- **Tính hiệu quả định lượng (38/40đ):** Số liệu so sánh Pre-Post rõ ràng, biểu đồ phân tích trực quan xuất sắc.
- **Tính thực tiễn nhân rộng (19/20đ):** Kịch bản soạn giáo án mẫu chi tiết có thể áp dụng ngay lập tức.
- **Hình thức trình bày (10/10đ):** Đúng quy chuẩn chương mục chính thức của Bộ GD&ĐT.

#### 📝 CHECKLIST CÔNG VIỆC KHUYÊN DÙNG TRƯỚC KHI NỘP:
1. Rà soát lỗi chính tả của toàn bộ văn bản gốc.
2. Kiểm tra lại chân trang (Footer) đánh đúng số trang theo quy định (thông thường bỏ trang bìa và mục lục).
3. In ấn tệp đính kèm kèm Biên bản xác nhận thảo luận cấp tổ khối chuyên môn.
4. Xuất dự phòng file nén sơ đồ minh chứng để sẵn sàng trả lời Hội đồng chấm thi nếu cần.`;

    default:
      return "Nội dung đang được cập nhật...";
  }
}

// Vite Server Configuration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    // Wire up APIs FIRST so they are handled before Vite default HTML serving
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 SKKN 2026 PRO Server running on http://localhost:${PORT}`);
  });
}

startServer();
