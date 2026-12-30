import { describe, expect, it, vi } from "vitest";

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{ message: { content: "اقترح تحديد أهداف البحث ومحاوره أولًا." } }],
  }),
}));

import { appRouter } from "./routers";
import { invokeLLM } from "./_core/llm";

const ctx = {
  user: null,
  req: {} as any,
  res: {} as any,
};

describe("research.chat", () => {
  it("returns an Arabic research assistant response", async () => {
    const caller = appRouter.createCaller(ctx);
    const result = await caller.research.chat({
      messages: [{ role: "user", content: "أريد بحثًا عن التواصل الداخلي في المدرسة." }],
      stage: "ثانوي",
      pages: "10 صفحات",
      references: "مراجع عربية",
    });

    expect(result.content).toContain("أهداف البحث");
    expect(invokeLLM).toHaveBeenCalledOnce();
    expect(invokeLLM).toHaveBeenCalledWith(expect.objectContaining({ messages: expect.any(Array) }));
  });
});
