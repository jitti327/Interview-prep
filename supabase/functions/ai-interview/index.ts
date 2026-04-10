import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface Question {
  question_text: string;
  difficulty: "Easy" | "Medium" | "Hard";
  category: string;
}

interface Feedback {
  score: number;
  strengths: string[];
  improvements: string[];
  idealAnswer: string;
  overallComment: string;
}

const QUESTION_BANKS: Record<string, Question[]> = {
  "React": [
    { question_text: "Explain the difference between controlled and uncontrolled components in React. When would you use each?", difficulty: "Medium", category: "React" },
    { question_text: "How does React's reconciliation algorithm work? What is the Virtual DOM and what problem does it solve?", difficulty: "Medium", category: "React" },
    { question_text: "Explain React hooks in depth. What are the rules of hooks and why do they exist?", difficulty: "Medium", category: "React" },
    { question_text: "What is the Context API? When would you use it over Redux or Zustand?", difficulty: "Medium", category: "React" },
    { question_text: "Explain useCallback and useMemo. What is referential equality and when do these hooks matter?", difficulty: "Hard", category: "React" },
    { question_text: "What is React Suspense and Concurrent Mode? How do they improve user experience?", difficulty: "Hard", category: "React" },
    { question_text: "Explain code splitting in React. How would you implement lazy loading of components?", difficulty: "Medium", category: "React" },
    { question_text: "What are React portals? Provide a real-world use case where portals are necessary.", difficulty: "Medium", category: "React" },
    { question_text: "Describe the React component lifecycle. How do hooks map to class lifecycle methods?", difficulty: "Easy", category: "React" },
    { question_text: "What is server-side rendering in React? Compare SSR, SSG, and CSR approaches.", difficulty: "Hard", category: "React" },
    { question_text: "How would you optimize a React application that is rendering slowly? Walk me through your debugging approach.", difficulty: "Hard", category: "React" },
    { question_text: "Explain the concept of prop drilling and how to solve it without Context API.", difficulty: "Medium", category: "React" },
    { question_text: "What are React error boundaries? How do you implement them and what do they not catch?", difficulty: "Medium", category: "React" },
    { question_text: "Describe how you would implement infinite scrolling in React.", difficulty: "Medium", category: "React" },
    { question_text: "What is the difference between React.memo, PureComponent, and shouldComponentUpdate?", difficulty: "Hard", category: "React" },
  ],
  "Angular": [
    { question_text: "Explain Angular's change detection mechanism. What is the difference between Default and OnPush strategies?", difficulty: "Hard", category: "Angular" },
    { question_text: "What is dependency injection in Angular? How does the injector hierarchy work?", difficulty: "Hard", category: "Angular" },
    { question_text: "Explain the difference between Observables and Promises. When would you use each in Angular?", difficulty: "Medium", category: "Angular" },
    { question_text: "What are Angular directives? Explain the difference between structural and attribute directives.", difficulty: "Medium", category: "Angular" },
    { question_text: "How does Angular routing work? Explain lazy loading and route guards.", difficulty: "Medium", category: "Angular" },
    { question_text: "What are Angular signals? How do they differ from traditional reactive programming with RxJS?", difficulty: "Hard", category: "Angular" },
    { question_text: "Explain Angular modules vs standalone components. What are the trade-offs?", difficulty: "Medium", category: "Angular" },
    { question_text: "How does Angular's forms module work? Compare template-driven vs reactive forms.", difficulty: "Medium", category: "Angular" },
    { question_text: "What is the Angular lifecycle? Walk through each hook and its use case.", difficulty: "Easy", category: "Angular" },
    { question_text: "How would you handle state management in a large Angular application?", difficulty: "Hard", category: "Angular" },
    { question_text: "Explain Angular pipes - built-in, custom, pure and impure. When would you make a pipe impure?", difficulty: "Medium", category: "Angular" },
    { question_text: "What is Content Projection in Angular? Explain ng-content and multi-slot projection.", difficulty: "Medium", category: "Angular" },
  ],
  "Vue": [
    { question_text: "Explain the Vue 3 Composition API. How does it differ from the Options API?", difficulty: "Medium", category: "Vue" },
    { question_text: "What is Vue's reactivity system? How does Vue 3's Proxy-based reactivity work under the hood?", difficulty: "Hard", category: "Vue" },
    { question_text: "Explain Vuex vs Pinia for state management. What led to Pinia replacing Vuex?", difficulty: "Medium", category: "Vue" },
    { question_text: "What are Vue composables? How do they compare to React hooks?", difficulty: "Medium", category: "Vue" },
    { question_text: "How does Vue Router handle navigation guards? Provide a real-world example.", difficulty: "Medium", category: "Vue" },
    { question_text: "Explain Vue's component lifecycle in Vue 3 Composition API.", difficulty: "Easy", category: "Vue" },
    { question_text: "What is the Teleport component in Vue 3? When would you use it?", difficulty: "Medium", category: "Vue" },
    { question_text: "How does Vue handle performance optimization? When would you use v-memo?", difficulty: "Hard", category: "Vue" },
  ],
  "Node.js": [
    { question_text: "Explain the Node.js event loop in detail. What are the phases and what happens in each?", difficulty: "Hard", category: "Node.js" },
    { question_text: "What is the difference between setImmediate, setTimeout, and process.nextTick? In what order do they execute?", difficulty: "Hard", category: "Node.js" },
    { question_text: "How does Node.js handle concurrency despite being single-threaded?", difficulty: "Hard", category: "Node.js" },
    { question_text: "Explain streams in Node.js. What are the four types and when would you use streaming vs buffering?", difficulty: "Hard", category: "Node.js" },
    { question_text: "What is the Node.js cluster module? How does it help with multi-core systems?", difficulty: "Hard", category: "Node.js" },
    { question_text: "Explain Node.js module system: CommonJS vs ES Modules. What are the key differences?", difficulty: "Medium", category: "Node.js" },
    { question_text: "How would you handle memory leaks in a Node.js application? What tools would you use?", difficulty: "Hard", category: "Node.js" },
    { question_text: "What is middleware in Express.js? How does the middleware chain work?", difficulty: "Easy", category: "Node.js" },
    { question_text: "How would you build a rate limiter for a Node.js API?", difficulty: "Hard", category: "Node.js" },
    { question_text: "Explain async/await and Promises in Node.js. What are common pitfalls?", difficulty: "Medium", category: "Node.js" },
  ],
  "Python": [
    { question_text: "Explain Python's GIL (Global Interpreter Lock). How does it affect multi-threading and concurrency?", difficulty: "Hard", category: "Python" },
    { question_text: "What are Python generators and iterators? Explain the difference and use cases for each.", difficulty: "Medium", category: "Python" },
    { question_text: "Explain Python decorators in depth. How would you write a parameterized decorator?", difficulty: "Hard", category: "Python" },
    { question_text: "What is the difference between deepcopy and shallow copy in Python? When does it matter?", difficulty: "Medium", category: "Python" },
    { question_text: "Explain Python's memory management and garbage collection mechanism.", difficulty: "Hard", category: "Python" },
    { question_text: "What are context managers in Python? Implement one from scratch using __enter__ and __exit__.", difficulty: "Medium", category: "Python" },
    { question_text: "Explain metaclasses in Python. What problem do they solve and when would you use them?", difficulty: "Hard", category: "Python" },
    { question_text: "What are Python descriptors? How do @property, @classmethod work under the hood?", difficulty: "Hard", category: "Python" },
    { question_text: "Describe list comprehensions vs generator expressions. When would you prefer one over the other?", difficulty: "Easy", category: "Python" },
    { question_text: "How does asyncio work in Python? Explain the event loop, coroutines, and tasks.", difficulty: "Hard", category: "Python" },
  ],
  "TypeScript": [
    { question_text: "Explain TypeScript's structural type system vs nominal typing. What are the implications?", difficulty: "Hard", category: "TypeScript" },
    { question_text: "What are TypeScript mapped types and conditional types? Give a practical example of each.", difficulty: "Hard", category: "TypeScript" },
    { question_text: "Explain TypeScript generics in depth. What are constraints and how do they work?", difficulty: "Medium", category: "TypeScript" },
    { question_text: "What is the difference between type and interface in TypeScript? When would you use each?", difficulty: "Medium", category: "TypeScript" },
    { question_text: "Explain TypeScript utility types: Partial, Required, Readonly, Pick, Omit, Record. Give use cases.", difficulty: "Medium", category: "TypeScript" },
    { question_text: "What are TypeScript decorators? How are they different in TypeScript 5.0?", difficulty: "Hard", category: "TypeScript" },
    { question_text: "Explain the unknown vs any type in TypeScript. Why is unknown safer?", difficulty: "Medium", category: "TypeScript" },
    { question_text: "What is declaration merging in TypeScript? Give an example of augmenting a module.", difficulty: "Hard", category: "TypeScript" },
  ],
  "System Design": [
    { question_text: "Design a URL shortening service like bit.ly. Walk through the system design from scratch.", difficulty: "Hard", category: "System Design" },
    { question_text: "How would you design a real-time chat application that scales to millions of users?", difficulty: "Hard", category: "System Design" },
    { question_text: "Explain CAP theorem. How would you make trade-offs when designing a distributed system?", difficulty: "Hard", category: "System Design" },
    { question_text: "Design a notification system for a large social media platform. Consider scalability.", difficulty: "Hard", category: "System Design" },
    { question_text: "What is consistent hashing? How is it used in distributed caches?", difficulty: "Hard", category: "System Design" },
    { question_text: "Explain the differences between SQL and NoSQL databases. When would you choose one over the other?", difficulty: "Medium", category: "System Design" },
    { question_text: "How would you design an API rate limiter? Discuss algorithms like token bucket and sliding window.", difficulty: "Hard", category: "System Design" },
    { question_text: "Design a distributed job scheduler that can handle millions of scheduled tasks.", difficulty: "Hard", category: "System Design" },
  ],
  "Data Structures": [
    { question_text: "Explain the difference between BFS and DFS. When would you use one over the other?", difficulty: "Medium", category: "Data Structures" },
    { question_text: "What is a red-black tree? How does it maintain balance and what are its time complexities?", difficulty: "Hard", category: "Data Structures" },
    { question_text: "Explain dynamic programming. What are the key indicators that a problem requires DP?", difficulty: "Hard", category: "Data Structures" },
    { question_text: "What is a hash table? Explain collision resolution strategies and their trade-offs.", difficulty: "Medium", category: "Data Structures" },
    { question_text: "Explain the concept of amortized time complexity with an example.", difficulty: "Hard", category: "Data Structures" },
    { question_text: "What are the trade-offs between a linked list and an array? When would you choose each?", difficulty: "Easy", category: "Data Structures" },
    { question_text: "Explain Dijkstra's algorithm. What is its time complexity and when does it fail?", difficulty: "Hard", category: "Data Structures" },
  ],
  "Docker": [
    { question_text: "Explain Docker's layered filesystem. How do layers work and how does this affect image size?", difficulty: "Medium", category: "Docker" },
    { question_text: "What is the difference between a Docker image and a container? Explain the lifecycle.", difficulty: "Easy", category: "Docker" },
    { question_text: "Explain Docker networking modes: bridge, host, overlay, and none. When would you use each?", difficulty: "Hard", category: "Docker" },
    { question_text: "What are Docker volumes? Explain the difference between volumes, bind mounts, and tmpfs.", difficulty: "Medium", category: "Docker" },
    { question_text: "How does Docker Compose work? Explain service dependencies and health checks.", difficulty: "Medium", category: "Docker" },
    { question_text: "What are Docker multi-stage builds? How do they help reduce image size?", difficulty: "Hard", category: "Docker" },
    { question_text: "Explain Docker security best practices. What are the risks of running containers as root?", difficulty: "Hard", category: "Docker" },
  ],
  "PostgreSQL": [
    { question_text: "Explain PostgreSQL's MVCC (Multi-Version Concurrency Control). How does it handle concurrent transactions?", difficulty: "Hard", category: "PostgreSQL" },
    { question_text: "What is EXPLAIN ANALYZE in PostgreSQL? How would you use it to optimize a slow query?", difficulty: "Hard", category: "PostgreSQL" },
    { question_text: "Explain PostgreSQL index types: B-tree, Hash, GIN, GiST. When would you use each?", difficulty: "Hard", category: "PostgreSQL" },
    { question_text: "What are window functions in PostgreSQL? Give a practical example.", difficulty: "Hard", category: "PostgreSQL" },
    { question_text: "Explain the difference between INNER JOIN, LEFT JOIN, RIGHT JOIN, and FULL OUTER JOIN.", difficulty: "Easy", category: "PostgreSQL" },
    { question_text: "What are CTEs (Common Table Expressions) and when would you use them over subqueries?", difficulty: "Medium", category: "PostgreSQL" },
    { question_text: "Explain PostgreSQL partitioning. What types exist and when would you partition a table?", difficulty: "Hard", category: "PostgreSQL" },
  ],
};

function getQuestionsForStacks(techStacks: string[], count: number): Question[] {
  const allQuestions: Question[] = [];
  const seen = new Set<string>();

  for (const stack of techStacks) {
    const stackQuestions = QUESTION_BANKS[stack] || [];
    for (const q of stackQuestions) {
      if (!seen.has(q.question_text)) {
        seen.add(q.question_text);
        allQuestions.push(q);
      }
    }
  }

  const shuffled = allQuestions.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function generateMockFeedback(question: string, answer: string, techStack: string): Feedback {
  const answerWords = answer.trim().split(/\s+/).length;
  const answerLength = answer.trim().length;

  let score = 5.0;
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (answerLength > 300) {
    score += 1.5;
    strengths.push("Provided a thorough and detailed explanation");
  } else if (answerLength > 150) {
    score += 0.8;
    strengths.push("Gave a reasonably detailed response");
  } else if (answerLength < 50) {
    score -= 2.0;
    improvements.push("The answer is too brief — expand with specific details, examples, and context");
  }

  if (answerWords > 80) {
    score += 0.5;
  }

  const technicalKeywords = [
    "performance", "memory", "algorithm", "complexity", "optimize", "pattern",
    "architecture", "async", "sync", "state", "type", "interface", "class",
    "function", "method", "component", "module", "service", "event", "callback",
    "promise", "observable", "stream", "cache", "index", "query", "transaction",
    "concurrency", "thread", "process", "container", "image", "layer", "network"
  ];

  const usedKeywords = technicalKeywords.filter(kw => answer.toLowerCase().includes(kw));
  if (usedKeywords.length >= 5) {
    score += 1.5;
    strengths.push("Demonstrated strong technical vocabulary and domain knowledge");
  } else if (usedKeywords.length >= 3) {
    score += 0.8;
    strengths.push("Used relevant technical terminology");
  } else {
    improvements.push("Incorporate more technical terminology specific to " + techStack);
  }

  if (answer.includes("example") || answer.includes("for instance") || answer.includes("e.g.") || answer.includes("such as")) {
    score += 1.0;
    strengths.push("Supported the answer with concrete examples");
  } else {
    improvements.push("Include concrete real-world examples to demonstrate practical understanding");
  }

  if (answer.includes("trade-off") || answer.includes("trade off") || answer.includes("however") || answer.includes("on the other hand") || answer.includes("alternatively")) {
    score += 0.8;
    strengths.push("Showed awareness of trade-offs and alternative approaches");
  } else {
    improvements.push("Discuss trade-offs or alternative approaches to show deeper thinking");
  }

  if (answer.includes("because") || answer.includes("therefore") || answer.includes("which means") || answer.includes("this is important")) {
    score += 0.5;
    strengths.push("Explained the 'why' behind concepts, not just the 'what'");
  } else {
    improvements.push("Explain the reasoning behind your statements — why does this matter?");
  }

  if (answerLength < 30) {
    improvements.push("A one-sentence answer is insufficient for an interview — elaborate significantly");
    improvements.push("Show your thought process and depth of understanding");
    score = Math.max(1.0, score - 2.0);
  }

  score = Math.max(1.0, Math.min(10.0, score));

  const stackIdealAnswers: Record<string, string> = {
    "React": "A strong answer covers the core concept, explains the underlying mechanism, discusses when to use it with real examples, mentions performance implications, and compares trade-offs with alternatives.",
    "Angular": "An excellent answer demonstrates understanding of Angular's architecture, explains the concept in context of the framework, shows awareness of best practices, and provides practical use cases.",
    "Node.js": "A top-tier answer explains the concept from first principles, covers edge cases and gotchas, shows understanding of the event loop and async nature of Node.js, and provides production-level context.",
    "Python": "The best answers show deep understanding of Python internals, explain the concept clearly with examples, and connect it to practical Python patterns and idioms.",
    "TypeScript": "Strong answers demonstrate understanding of the type system at a deep level, show practical usage patterns, and explain how the feature helps catch bugs at compile time.",
    "System Design": "An excellent system design answer follows a structured approach: clarify requirements, estimate scale, design data model, propose API, design architecture with diagrams, discuss trade-offs, and address failure scenarios.",
    "Docker": "A strong answer shows understanding of container internals, not just CLI commands. Explain the 'why' behind Docker concepts and connect them to real production scenarios.",
    "PostgreSQL": "The best answers show deep database knowledge — understanding the query planner, index selection, transaction isolation, and performance characteristics.",
  };

  const idealAnswer = stackIdealAnswers[techStack] || "A strong answer clearly explains the concept, demonstrates practical experience, uses appropriate technical terminology, provides concrete examples, and discusses trade-offs. Show that you understand not just what, but why.";

  const comments = [
    score >= 8.5 ? "Exceptional answer! You demonstrated mastery of this concept with clear explanations, solid examples, and thoughtful analysis." :
    score >= 7.0 ? "Good answer with solid foundational understanding. A few more specific examples and discussing trade-offs would push this to excellent." :
    score >= 5.5 ? "Decent start, but there's significant room to go deeper. In a real interview, you'd need more technical depth and concrete examples." :
    score >= 3.5 ? "This answer shows surface-level understanding. You need to study this topic more deeply — an interviewer would press you on every vague statement." :
    "This answer is insufficient for a technical interview. The concept needs much deeper understanding. Study the fundamentals and practice explaining them clearly."
  ];

  return {
    score: Math.round(score * 10) / 10,
    strengths: strengths.length > 0 ? strengths : ["Attempted to address the question"],
    improvements: improvements.length > 0 ? improvements : ["Work on providing more structured and detailed responses"],
    idealAnswer,
    overallComment: comments[0],
  };
}

async function callGemini(prompt: string): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 2048 },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function generateQuestionsWithGemini(techStacks: string[], count: number, customTopic?: string): Promise<Question[]> {
  const topicStr = customTopic ? ` Focus specifically on: ${customTopic}.` : "";
  const prompt = `You are a senior technical interviewer at a top tech company.
Generate exactly ${count} unique, challenging interview questions for these technologies: ${techStacks.join(", ")}.${topicStr}

Rules:
- Each question must be specific, technical, and require deep knowledge to answer well
- Mix difficulty levels (Easy 20%, Medium 50%, Hard 30%)
- Questions should NOT be trivial — they should separate strong candidates from average ones
- Include questions that require candidates to explain trade-offs, give examples, or solve problems
- Do NOT repeat common basic questions like "What is React?" — be more specific

Return ONLY a valid JSON array with this exact structure:
[
  {
    "question_text": "question here",
    "difficulty": "Easy|Medium|Hard",
    "category": "one of the tech stacks"
  }
]`;

  const text = await callGemini(prompt);
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("No JSON array found in Gemini response");

  const questions = JSON.parse(jsonMatch[0]) as Question[];
  return questions.slice(0, count);
}

async function evaluateAnswerWithGemini(question: string, answer: string, techStack: string): Promise<Feedback> {
  if (!answer.trim()) {
    return {
      score: 0,
      strengths: [],
      improvements: ["No answer was provided", "In a real interview, silence or blank answers immediately disqualify you"],
      idealAnswer: "A complete, well-structured answer demonstrating deep technical knowledge with examples.",
      overallComment: "No answer provided. This would be an immediate red flag in any technical interview.",
    };
  }

  const prompt = `You are a brutal but fair senior technical interviewer at Google/Meta/Amazon.
You are evaluating a candidate's answer to a ${techStack} interview question.

QUESTION: ${question}

CANDIDATE'S ANSWER: ${answer}

Evaluate this answer critically. Be harsh but constructive — your job is to identify gaps and help the candidate improve.
Give credit where it's due but don't inflate scores. Average answers should score 5-6, not 7-8.

Return ONLY valid JSON with this exact structure:
{
  "score": <number 1-10, one decimal place>,
  "strengths": [<2-3 specific things the candidate did well, or empty array if none>],
  "improvements": [<3-5 specific, actionable improvements they need to make>],
  "idealAnswer": "<A 2-3 sentence description of what a perfect 10/10 answer would cover>",
  "overallComment": "<1-2 sentences of direct, blunt feedback — the kind a real interviewer would think>",
  "grillQuestion": "<A follow-up question to press the candidate on their weakest point>"
}`;

  try {
    const text = await callGemini(prompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found");

    const feedback = JSON.parse(jsonMatch[0]);
    return {
      score: Math.max(1, Math.min(10, feedback.score)),
      strengths: feedback.strengths || [],
      improvements: feedback.improvements || [],
      idealAnswer: feedback.idealAnswer || "",
      overallComment: feedback.overallComment || "",
    };
  } catch {
    return generateMockFeedback(question, answer, techStack);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace("/ai-interview", "");

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    if (req.method === "POST" && path === "/generate-questions") {
      const body = await req.json();
      const { techStacks, customTopic, count = 5, sessionKey } = body;

      if (!techStacks?.length || !sessionKey) {
        return new Response(JSON.stringify({ error: "Missing techStacks or sessionKey" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let questions: Question[];

      try {
        questions = await generateQuestionsWithGemini(techStacks, count, customTopic);
      } catch {
        questions = getQuestionsForStacks(techStacks, count);
        if (questions.length === 0) {
          questions = getQuestionsForStacks(["TypeScript", "System Design", "Data Structures"], count);
        }
      }

      const { data: session, error: sessionError } = await supabase
        .from("interview_sessions")
        .insert({
          session_key: sessionKey,
          tech_stacks: techStacks,
          custom_topic: customTopic || null,
          total_questions: questions.length,
          completed: false,
        })
        .select()
        .single();

      if (sessionError) {
        return new Response(JSON.stringify({ error: sessionError.message }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const questionRecords = questions.map((q, i) => ({
        session_id: session.id,
        question_index: i,
        question_text: q.question_text,
        difficulty: q.difficulty,
        category: q.category,
      }));

      const { data: savedQuestions, error: questionsError } = await supabase
        .from("interview_questions")
        .insert(questionRecords)
        .select();

      if (questionsError) {
        return new Response(JSON.stringify({ error: questionsError.message }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ sessionId: session.id, questions: savedQuestions }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/evaluate-answers") {
      const body = await req.json();
      const { sessionId, answers, sessionKey } = body;

      if (!sessionId || !answers || !sessionKey) {
        return new Response(JSON.stringify({ error: "Missing required fields" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: session } = await supabase
        .from("interview_sessions")
        .select()
        .eq("id", sessionId)
        .eq("session_key", sessionKey)
        .maybeSingle();

      if (!session) {
        return new Response(JSON.stringify({ error: "Session not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: questions } = await supabase
        .from("interview_questions")
        .select()
        .eq("session_id", sessionId)
        .order("question_index");

      if (!questions?.length) {
        return new Response(JSON.stringify({ error: "No questions found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const feedbackResults = [];
      let totalScore = 0;

      for (const question of questions) {
        const answerText = answers[question.id] || "";
        const feedback = await evaluateAnswerWithGemini(
          question.question_text,
          answerText,
          question.category
        );

        await supabase
          .from("interview_questions")
          .update({
            user_answer: answerText,
            score: feedback.score,
            feedback_strengths: feedback.strengths,
            feedback_improvements: feedback.improvements,
            ideal_answer: feedback.idealAnswer,
            overall_comment: feedback.overallComment,
          })
          .eq("id", question.id);

        totalScore += feedback.score;
        feedbackResults.push({ questionId: question.id, feedback });
      }

      const overallScore = totalScore / questions.length;

      await supabase
        .from("interview_sessions")
        .update({
          overall_score: Math.round(overallScore * 100) / 100,
          completed: true,
          completed_at: new Date().toISOString(),
        })
        .eq("id", sessionId);

      return new Response(JSON.stringify({ overallScore, feedbackResults }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "GET" && path === "/sessions") {
      const sessionKey = url.searchParams.get("sessionKey");
      if (!sessionKey) {
        return new Response(JSON.stringify({ error: "Missing sessionKey" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: sessions } = await supabase
        .from("interview_sessions")
        .select()
        .eq("session_key", sessionKey)
        .eq("completed", true)
        .order("created_at", { ascending: false });

      return new Response(JSON.stringify({ sessions: sessions || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "GET" && path.startsWith("/session/")) {
      const sessionId = path.replace("/session/", "");
      const sessionKey = url.searchParams.get("sessionKey");

      if (!sessionKey) {
        return new Response(JSON.stringify({ error: "Missing sessionKey" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: session } = await supabase
        .from("interview_sessions")
        .select()
        .eq("id", sessionId)
        .eq("session_key", sessionKey)
        .maybeSingle();

      if (!session) {
        return new Response(JSON.stringify({ error: "Session not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: questions } = await supabase
        .from("interview_questions")
        .select()
        .eq("session_id", sessionId)
        .order("question_index");

      return new Response(JSON.stringify({ session, questions: questions || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
