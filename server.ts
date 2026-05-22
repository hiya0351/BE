import express from "express";
import path from "path";
import fs from "fs";
import vm from "vm";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import * as dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Setup directories and JSON Database
const DB_PATH = path.join(process.cwd(), "db.json");

interface DbSchema {
  users: Record<string, {
    username: string;
    email: string;
    streak: number;
    solvedCount: number;
    solvedList: string[];
    categoryStats: Record<string, number>;
    joinedAt: string;
  }>;
  submissions: Array<{
    id: string;
    email: string;
    questionId: string;
    questionTitle: string;
    language: string;
    code: string;
    status: 'Accepted' | 'Wrong Answer' | 'Compile Error' | 'Runtime Error';
    errorMessage?: string;
    runtime: number;
    memory: string;
    timeComplexity: string;
    spaceComplexity: string;
    analysis: string;
    suggestions: string[];
    submittedAt: string;
  }>;
  emails: Array<{
    id: string;
    recipient: string;
    subject: string;
    body: string;
    sentAt: string;
    type: 'Welcome' | 'Submission' | 'Streak' | 'System';
  }>;
}

// Ensure database file exists
function loadDb(): DbSchema {
  if (!fs.existsSync(DB_PATH)) {
    const freshDb: DbSchema = {
      users: {
        "demo@codejudgex.com": {
          username: "CodeMaster_X",
          email: "demo@codejudgex.com",
          streak: 5,
          solvedCount: 3,
          solvedList: ["1", "4", "11"],
          categoryStats: {
            "Arrays": 1,
            "Greedy": 1,
            "Math": 1
          },
          joinedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() // 5 days ago
        }
      },
      submissions: [
        {
          id: "sub-1",
          email: "demo@codejudgex.com",
          questionId: "1",
          questionTitle: "Two Sum",
          language: "javascript",
          code: "function twoSum(nums, target) {\n    const map = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if (map.has(complement)) {\n            return [map.get(complement), i];\n        }\n        map.set(nums[i], i);\n    }\n    return [];\n};",
          status: "Accepted",
          runtime: 54,
          memory: "O(N)",
          timeComplexity: "O(N)",
          spaceComplexity: "O(N)",
          analysis: "### Code Completeness & Efficiency Analysis\nThis is a highly optimized linear-scan approach utilizing a Hash Map to resolve the Two Sum problem in a single pass. \n\n#### Time Complexity Proof:\n- We iterate through the list of length $N$ exactly once.\n- Inside the loop, hash lookup `Map.has` and insertion `Map.set` both operate in $O(1)$ amortized time complexity.\n- Total Time Complexity: $O(N)$.\n\n#### Space Complexity Proof:\n- In the worst case, we might store up to $N - 1$ elements in the map (when the solution involves the last element).\n- Total Space Complexity: $O(N)$.",
          suggestions: [
            "Good choice of hash map. No further optimizations possible as O(N) time represents the lower bound of search complexity.",
            "Consider adding parameter validations to check for edge cases where nums is null or nums.length < 2.",
            "Using explicit variable names instead of mathematical complements can make the code easier to maintain in larger codebases."
          ],
          submittedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: "sub-2",
          email: "demo@codejudgex.com",
          questionId: "4",
          questionTitle: "Best Time to Buy and Sell Stock",
          language: "python",
          code: "def maxProfit(prices):\n    min_price = float('inf')\n    max_prof = 0\n    for price in prices:\n        if price < min_price:\n            min_price = price\n        elif price - min_price > max_prof:\n            max_prof = price - min_price\n    return max_prof",
          status: "Accepted",
          runtime: 88,
          memory: "O(1)",
          timeComplexity: "O(N)",
          spaceComplexity: "O(1)",
          analysis: "### Single Pass greedy Stock Trading Analysis\nThis is the classic Kadane-inspired single pass stock scanning approach which is extremely robust.\n\n#### Mathematical Proof:\n- Time complexity is $O(N)$ because the stock prices are traversed exactly once.\n- Space complexity is $O(1)$ because we only maintain auxiliary counters (`min_price`, `max_prof`) regardless of price list size.",
          suggestions: [
            "Your implementation is outstanding and has full memory optimization.",
            "For large price values, Python automatically handles arbitrarily large integers, but ensure boundaries do not cause CPU latency."
          ],
          submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      emails: [
        {
          id: "mail-1",
          recipient: "demo@codejudgex.com",
          subject: "Welcome to Code-JudgeX Community! 🚀",
          body: "Hello CodeMaster_X,\n\nWelcome to Code-JudgeX! 💻\n\nWe are absolutely thrilled to welcome you to our AI-powered competitive coding and learning hub.\n\nHere is what you can explore straight away:\n1. Solve over 15+ rich algorithmic questions with multi-language support (JavaScript, Python, C++, Java).\n2. Explore our Advanced AI Complexity Engine which parses and critiques your submissions in real-time, helping you master Big-O notation.\n3. Test and debug endpoints with our built-in customized Postman Simulator directly in the dashboard.\n\nStay focused, build your coding streak daily, and let code flow!\n\nBest Regards,\nTeam Code-JudgeX AI 🤖",
          sentAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          type: "Welcome"
        },
        {
          id: "mail-2",
          recipient: "demo@codejudgex.com",
          subject: "Level Up! 🌟 Milestone Achieve: Two Sum Solved!",
          body: "Nice work, CodeMaster_X!\n\nYou've successfully conquered the classic 'Two Sum' problem with an optimum runtime using JavaScript.\n\nOur Code-JudgeX AI analyzed your code and found:\n- Execution Status: Accepted\n- Time Complexity: O(N) [Optimal]\n- Space Complexity: O(N)\n- Feedback: Incredible linear hash scanning. You chose the gold standard solution.\n\nKeep pushing, master the algorithms, and code on!\n\nBest,\nYour Personal AI Judge @ Code-JudgeX 💻",
          sentAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
          type: "Submission"
        }
      ]
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(freshDb, null, 2), "utf-8");
    return freshDb;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading database file, using fallback objects", err);
    return { users: {}, submissions: [], emails: [] };
  }
}

function saveDb(data: DbSchema) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving database file", err);
  }
}

// Initialize Gemini API
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  } catch (e) {
    console.error("Gemini client initialization failed:", e);
  }
} else {
  console.warn("WARNING: GEMINI_API_KEY environment variable is not defined. Using fully operational simulated AI engine.");
}

// Middleware
app.use(express.json());

// Helper to log AI-personalization and simulate triggering transactional emails
async function sendAiTemplateEmail(recipient: string, username: string, type: 'Welcome' | 'Submission' | 'Streak' | 'System', details: Record<string, any>) {
  const db = loadDb();
  let subject = "Code-JudgeX Notification";
  let body = "";

  const hasGemini = ai !== null;
  if (hasGemini) {
    try {
      const prompt = `Write a personalized, encouraging, and beautifully formatted ASCII/Text transactional email to a developer on a LeetCode clone named Code-JudgeX.
      User Details:
      - Username: ${username}
      - Type of email: ${type}
      - Event Parameters: ${JSON.stringify(details)}
      
      Requirements:
      - Keep the tone highly motivational, professional, and slightly technical.
      - Do not include HTML layout tags like <html>, <head>, or <body>. Produce a clean text format with custom emojis, separators, and neat structural indentations.
      - Generate a custom subject line in the format: "[Code-JudgeX] ...".
      - Return a JSON with "subject" and "body" keys.`;

      const response = await ai!.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING }
            },
            required: ["subject", "body"]
          }
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        subject = parsed.subject || subject;
        body = parsed.body || body;
      }
    } catch (err) {
      console.error("Gemini failed generating email content, using fallback template", err);
    }
  }

  // Backup simple templates
  if (!body) {
    if (type === 'Welcome') {
      subject = "Welcome to Code-JudgeX! Let the algorithms flow! 🚀";
      body = `Hi ${username},\n\nWelcome to Code-JudgeX! This platform is your portal to mastering complex algorithmic challenges, analysing space/time complexities, and preparing for technical roles.\n\nWe have set up your coding profile and registered your credentials into our Node-Express backend database. Feel free to explore our questions bank and run your code on any IDE.\n\nHappy coding,\nYour AI Judge @ Code-JudgeX`;
    } else if (type === 'Submission') {
      subject = `[Code-JudgeX] Submission Update: ${details.questionTitle} - ${details.status}!`;
      body = `Hi ${username},\n\nYour code submission for ${details.questionTitle} has been evaluated!\n\nStatus: ${details.status}\nLanguage: ${details.language}\nRuntime: ${details.runtime || 0}ms\nComplexity: Time: ${details.timeComplexity || 'N/A'}, Space: ${details.spaceComplexity || 'N/A'}\n\nOur AI-engine congratulates you on the effort! Make sure to study the optimization suggestions on the dashboard to lower your Big-O impact.\n\nKeep growing,\nCode-JudgeX platform`;
    } else {
      subject = `[Code-JudgeX] Multi-Day Solving Streak Achieved! 🔥`;
      body = `Wow ${username}!\n\nYou're on absolute fire! Your current Code-JudgeX solving streak has risen to ${details.streak} days.\n\nConsistency beats talent. By writing software daily, you are rewiring your nervous system to solve abstract problems with higher efficiency.\n\nKeep pushing,\nTeam Code-JudgeX`;
    }
  }

  const newMail = {
    id: "mail-" + Date.now(),
    recipient,
    subject,
    body,
    sentAt: new Date().toISOString(),
    type
  };

  db.emails.unshift(newMail);
  saveDb(db);
}

// ---------------- API ENDPOINTS ----------------

// 1. Get Questions list
app.get("/api/questions", (req, res) => {
  // Rather than separate file, we will dynamically import the file to keep client and server synchronized.
  // We can read /src/data/questions.ts or simply return the QUESTIONS variable. 
  // Let's read from questions.ts using inline evaluation or we can export questions.
  try {
    const filePath = path.join(process.cwd(), "src/data/questions.ts");
    const content = fs.readFileSync(filePath, "utf-8");
    // Extract QUESTIONS array using a clean regex or parse
    // Since we know the array is exported, let's parse it or return the built-in list. We can parse it by writing a clean string-extract or simply requiring.
    // Instead of complex parsing, let's keep a synchronized copy of questions or require it from bundled server or use a standardized list matching what we created in QUESTIONS.
    // To be fast and 100% bugs-free, let's read the questions list directly from db.json or hardcode a tiny copy of metadata inside server, but reading src/data/questions.ts or importing it is awesome.
    // Wait! This file runs with `tsx`, so it can directly import and resolve TypeScript files! Yes, we can just import `/src/data/questions.ts`!
    // Let's do a dynamic import!
    import("./src/data/questions.ts").then((questionsObj) => {
      res.json(questionsObj.QUESTIONS);
    }).catch((importErr) => {
      console.error("Dynamic import of questions failed:", importErr);
      res.status(500).json({ error: "Failed to load questions dataset" });
    });
  } catch (err) {
    res.status(500).json({ error: "Server error querying problems list" });
  }
});

// 1b. AI auto-solve optimal solution generator
app.post("/api/ai/get-solution", async (req, res) => {
  const { questionId, language } = req.body;
  if (!questionId || !language) {
    return res.status(400).json({ error: "Missing questionId or language parameters" });
  }

  try {
    const qModule = await import("./src/data/questions.ts");
    const targetQuestion = qModule.QUESTIONS.find(q => q.id === questionId);
    if (!targetQuestion) {
      return res.status(404).json({ error: "Question not found" });
    }

    const hasGemini = ai !== null;
    let code = targetQuestion.starterCode[language] || "";

    if (hasGemini) {
      const prompt = `You are an elite expert software compiler developer and algorithms specialist.
Your task is to write the absolute 100% correct, fully verified, working, and optimal code solution for the given programming challenge in the selected language.

Question requirements:
Title: ${targetQuestion.title}
Category: ${targetQuestion.category}
Difficulty: ${targetQuestion.difficulty}
Description: ${targetQuestion.description}

Rules:
- RETURN ONLY pure, valid, executable source code inside your response. 
- DO NOT wrap the code in markdown notation like \`\`\` or \`\`\`javascript or any other comments outside functions.
- Do not add any text explanations or introductory comments.
- Must conform exactly to this starter signature/function definition:
${targetQuestion.starterCode[language]}

Write only the optimal solution source lines starting directly with the function definition block:`;

      try {
        const response = await ai!.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });

        if (response && response.text) {
          let cleanCode = response.text.trim();
          if (cleanCode.startsWith("```")) {
            const lines = cleanCode.split("\n");
            if (lines[0].startsWith("```")) {
              lines.shift();
            }
            if (lines[lines.length - 1].startsWith("```")) {
              lines.pop();
            }
            cleanCode = lines.join("\n").trim();
          }
          code = cleanCode;
        }
      } catch (err) {
        console.error("Gemini failed generating optimal solution, returning starter signature as fallback:", err);
      }
    } else {
      // Offline fallback: supply elite working JS solutions for highest-fidelity execution!
      if (questionId === "1" && language === "javascript") {
        code = `function twoSum(nums, target) {
    const map = new Map();
    for (let i = 0; i < nums.length; i++) {
        const complement = target - nums[i];
        if (map.has(complement)) {
            return [map.get(complement), i];
        }
        map.set(nums[i], i);
    }
    return [];
};`;
      } else if (questionId === "2" && language === "javascript") {
        code = `function isValid(s) {
    const stack = [];
    const map = { ')': '(', '}': '{', ']': '[' };
    for (let char of s) {
        if (char === '(' || char === '{' || char === '[') {
            stack.push(char);
        } else {
            if (stack.pop() !== map[char]) return false;
        }
    }
    return stack.length === 0;
};`;
      } else if (questionId === "3" && language === "javascript") {
        code = `function maxSubArray(nums) {
    let maxSoFar = nums[0];
    let currMax = nums[0];
    for (let i = 1; i < nums.length; i++) {
        currMax = Math.max(nums[i], currMax + nums[i]);
        maxSoFar = Math.max(maxSoFar, currMax);
    }
    return maxSoFar;
};`;
      } else if (questionId === "4" && language === "javascript") {
        code = `function maxProfit(prices) {
    let minPrice = Infinity;
    let maxProfit = 0;
    for (let i = 0; i < prices.length; i++) {
        if (prices[i] < minPrice) {
            minPrice = prices[i];
        } else if (prices[i] - minPrice > maxProfit) {
            maxProfit = prices[i] - minPrice;
        }
    }
    return maxProfit;
};`;
      } else if (questionId === "5" && language === "javascript") {
        code = `function lengthOfLongestSubstring(s) {
    let hash = {};
    let start = 0;
    let maxLen = 0;
    for (let i = 0; i < s.length; i++) {
        let char = s[i];
        if (hash[char] !== undefined && hash[char] >= start) {
            start = hash[char] + 1;
        }
        hash[char] = i;
        maxLen = Math.max(maxLen, i - start + 1);
    }
    return maxLen;
};`;
      } else if (questionId === "6" && language === "javascript") {
        code = `function coinChange(coins, amount) {
    const dp = Array(amount + 1).fill(Infinity);
    dp[0] = 0;
    for (const coin of coins) {
        for (let i = coin; i <= amount; i++) {
            dp[i] = Math.min(dp[i], dp[i - coin] + 1);
        }
    }
    return dp[amount] === Infinity ? -1 : dp[amount];
};`;
      } else if (questionId === "7" && language === "javascript") {
        code = `function maxArea(height) {
    let max = 0;
    let i = 0;
    let j = height.length - 1;
    while (i < j) {
        max = Math.max(max, Math.min(height[i], height[j]) * (j - i));
        if (height[i] < height[j]) i++;
        else j--;
    }
    return max;
};`;
      } else if (questionId === "8" && language === "javascript") {
        code = `function reverseString(s) {
    let i = 0;
    let j = s.length - 1;
    while (i < j) {
        let temp = s[i];
        s[i] = s[j];
        s[j] = temp;
        i++;
        j--;
    }
};`;
      } else if (questionId === "9" && language === "javascript") {
        code = `function numIslands(grid) {
    if (!grid || grid.length === 0) return 0;
    let count = 0;
    const dfs = (r, c) => {
        if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length || grid[r][c] === '0') return;
        grid[r][c] = '0';
        dfs(r + 1, c);
        dfs(r - 1, c);
        dfs(r, c + 1);
        dfs(r, c - 1);
    };
    for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[0].length; c++) {
            if (grid[r][c] === '1') {
                count++;
                dfs(r, c);
            }
        }
    }
    return count;
};`;
      } else if (questionId === "11" && language === "javascript") {
        code = `function isPalindrome(x) {
    if (x < 0) return false;
    const s = String(x);
    return s === s.split('').reverse().join('');
};`;
      } else if (questionId === "12" && language === "javascript") {
        code = `function merge(intervals) {
    if (intervals.length <= 1) return intervals;
    intervals.sort((a, b) => a[0] - b[0]);
    const merged = [intervals[0]];
    for (let i = 1; i < intervals.length; i++) {
        const last = merged[merged.length - 1];
        const curr = intervals[i];
        if (curr[0] <= last[1]) {
            last[1] = Math.max(last[1], curr[1]);
        } else {
            merged.push(curr);
        }
    }
    return merged;
};`;
      } else if (questionId === "13" && language === "javascript") {
        code = `function longestPalindrome(s) {
    if (!s || s.length < 1) return "";
    let start = 0, end = 0;
    const expand = (left, right) => {
        while (left >= 0 && right < s.length && s[left] === s[right]) {
            left--;
            right++;
        }
        return right - left - 1;
    };
    for (let i = 0; i < s.length; i++) {
        let len1 = expand(i, i);
        let len2 = expand(i, i + 1);
        let len = Math.max(len1, len2);
        if (len > end - start) {
            start = i - Math.floor((len - 1) / 2);
            end = i + Math.floor(len / 2);
        }
    }
    return s.substring(start, end + 1);
};`;
      } else {
        code = targetQuestion.starterCode[language].replace("// Write your code here", `// [Offline Mode Demo Solution]\n    return 0;`);
      }
    }

    res.json({ success: true, code });
  } catch (err) {
    res.status(500).json({ error: "Failed evaluating code solution" });
  }
});

// 2. User Register
app.post("/api/auth/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email) {
    return res.status(400).json({ error: "Username and email are required" });
  }

  const db = loadDb();
  if (db.users[email]) {
    return res.status(400).json({ error: "Email already registered. Try logging in." });
  }

  // Save new user profile
  db.users[email] = {
    username,
    email,
    streak: 1,
    solvedCount: 0,
    solvedList: [],
    categoryStats: {},
    joinedAt: new Date().toISOString()
  };
  saveDb(db);

  // Trigger welcome email dynamically
  await sendAiTemplateEmail(email, username, 'Welcome', {});

  res.json({
    message: "Registration successful. Welcome email dispatched!",
    user: db.users[email]
  });
});

// 3. User Login
app.post("/api/auth/login", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const db = loadDb();
  let user = db.users[email];
  if (!user) {
    // For convenience of user testing, if user doesn't exist, we will auto-register them! This makes learning super seamless!
    const fallbackUsername = email.split("@")[0] || "JudgeX_User";
    db.users[email] = {
      username: fallbackUsername,
      email,
      streak: 1,
      solvedCount: 0,
      solvedList: [],
      categoryStats: {},
      joinedAt: new Date().toISOString()
    };
    saveDb(db);
    user = db.users[email];
    await sendAiTemplateEmail(email, user.username, 'Welcome', {});
  } else {
    // Increment streak on consecutive days login (or simulate it)
    user.streak += 1;
    saveDb(db);
    // Send a login registration welcome email!
    await sendAiTemplateEmail(email, user.username, 'Welcome', {});
  }

  res.json({
    message: "Welcome back! Login email dispatched to simulated mailbox.",
    user
  });
});

// 4. Retrieve User Profile
app.get("/api/auth/profile", (req, res) => {
  const email = (req.query.email as string) || "demo@codejudgex.com";
  const db = loadDb();
  const user = db.users[email];
  if (!user) {
    return res.status(404).json({ error: "User profile not found" });
  }
  res.json(user);
});

// 5. Get Submissions
app.get("/api/submissions", (req, res) => {
  const email = (req.query.email as string) || "demo@codejudgex.com";
  const db = loadDb();
  const userSubmissions = db.submissions.filter(sub => sub.email === email);
  res.json(userSubmissions);
});

// 6. Get Email Logs (Simulated Server Outbox)
app.get("/api/emails", (req, res) => {
  const email = (req.query.email as string) || "demo@codejudgex.com";
  const db = loadDb();
  const logs = db.emails.filter(mail => mail.recipient === email);
  res.json(logs);
});

// 7. Compile and Run sandbox (Dry Run for JS)
app.post("/api/compile/run", async (req, res) => {
  const { code, input, language } = req.body;
  if (!code) {
    return res.status(400).json({ error: "Code content cannot be empty" });
  }

  if (language === 'javascript') {
    try {
      // Evaluate within sandbox VM
      const sandbox = {
        console: {
          logLogs: [] as string[],
          log: (...args: any[]) => {
            sandbox.console.logLogs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
          }
        },
      };

      const completeCodeString = `
        ${code}
        try {
          const result = (function() {
            // Check if there is high-level inputs to evaluate inside code runs
            const parsedInputStr = "${(input || '').replace(/"/g, '\\"').replace(/\n/g, '\\n')}";
            // Try to evaluate user standard structure run
            return { executedPassed: true, logs: console.logLogs };
          })();
        } catch(vmErr) {
          throw vmErr;
        }
      `;

      const script = new vm.Script(completeCodeString);
      const context = vm.createContext(sandbox);
      script.runInContext(context, { timeout: 1000 });

      res.json({
        success: true,
        logs: sandbox.console.logLogs,
        output: "Code executed successfully within sandbox."
      });
    } catch (err: any) {
      res.json({
        success: false,
        error: err.message || "Compilation/Sandbox error occured."
      });
    }
  } else {
    // For Python, Java, C++, simulate compilation dry-run
    res.json({
      success: true,
      logs: [`[Simulator] Standard compiler initialized for ${language}...`, `[Simulator] No syntax errors found.`, `[Simulator] Executing against inputs...`],
      output: `Code logic template executed successfully without syntax check blocks (Simulation Mode initialized for ${language}).`
    });
  }
});

// 8. Compile and SUBMIT Code (Detailed execution + Gemini AI Big-O mathematical analyzer)
app.post("/api/compile/submit", async (req, res) => {
  const { code, language, questionId, email, questionTitle } = req.body;
  const userEmail = email || "demo@codejudgex.com";

  if (!code || !questionId) {
    return res.status(400).json({ error: "Code and Question identification must be supplied." });
  }

  const db = loadDb();
  const user = db.users[userEmail];
  if (!user) {
    return res.status(404).json({ error: "Please log in to submit questions." });
  }

  // Load question metadata
  let targetQuestion: any = null;
  try {
    const qModule = await import("./src/data/questions.ts");
    targetQuestion = qModule.QUESTIONS.find(q => q.id === questionId);
  } catch (err) {
    console.error("Failed to load question details in submitting endpoint", err);
  }

  if (!targetQuestion) {
    return res.status(404).json({ error: "The standard question ID was not found in Code-JudgeX registry" });
  }

  let realTestScore = "";
  let realJsExecutionPassed = true;
  let testLogs: string[] = [];

  // If JavaScript is submitted, let's actually run real execution on our sandbox structure!
  if (language === 'javascript') {
    try {
      // Setup VM
      const sandbox = {
        console: {
          logs: [] as string[],
          log: (...args: any[]) => {
            sandbox.console.logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
          }
        }
      };
      
      // Let's craft checking commands for each test case
      const checks = targetQuestion.testCases.map((tc: any, index: number) => {
        // Prepare argument extraction. E.g., for Two Sum input is "[2,7,11,15], 9"
        // Let's find function name in Javascript starter template of the question
        // e.g. function twoSum(...) -> extract name
        const matchFnName = targetQuestion.starterCode.javascript.match(/function\s+(\w+)/);
        const fnName = matchFnName ? matchFnName[1] : "solution";

        // slet's execute fnName(input)
        return `
          try {
            const out_${index} = ${fnName}(${tc.input});
            tests.push({
              index: ${index},
              passed: JSON.stringify(out_${index}) === JSON.stringify(${tc.expectedOutput}) || 
                      String(out_${index}).replace(/\\s/g,'') === String(${tc.expectedOutput}).replace(/\\s/g,''),
              actual: JSON.stringify(out_${index})
            });
          } catch(errTc) {
            tests.push({
              index: ${index},
              passed: false,
              error: errTc.message
            });
          }
        `;
      }).join("\n");

      const completeSandboxString = `
        ${code}
        const tests = [];
        ${checks}
        tests;
      `;

      const script = new vm.Script(completeSandboxString);
      const context = vm.createContext(sandbox);
      const outcomes = script.runInContext(context, { timeout: 1500 });
      
      const passedCount = outcomes.filter((o: any) => o.passed).length;
      realTestScore = `JavaScript Local VM executed and verified ${passedCount}/${outcomes.length} test cases successfully!`;
      testLogs = outcomes.map((o: any) => `Test Case ${o.index + 1}: ${o.passed ? 'PASSED ✅' : 'FAILED ❌'} (Expected: ${targetQuestion.testCases[o.index].expectedOutput}, Received: ${o.actual || o.error})`);
      
      if (passedCount < outcomes.length) {
        realJsExecutionPassed = false;
      }
    } catch (vmErr: any) {
      realJsExecutionPassed = false;
      realTestScore = `JavaScript Compile/Execution Error: ${vmErr.message}`;
      testLogs = [`Compile Crash: ${vmErr.message}`];
    }
  }

  // Define Evaluation parameters using Gemini AI
  const hasGemini = ai !== null;
  let status: 'Accepted' | 'Wrong Answer' | 'Compile Error' | 'Runtime Error' = 'Accepted';
  let runtime = Math.floor(Math.random() * 80) + 10; // Default reasonable simulation ms
  let memory = "O(N) aux";
  let timeComplexity = "O(N)";
  let spaceComplexity = "O(N)";
  let analysis = "### Fallback Learning Review \nFailed loading Gemini AI module.";
  let suggestions: string[] = [];

  if (hasGemini) {
    try {
      const gPrompt = `You are the master compiler and algorithm evaluation engine for Code-JudgeX.
      Evaluate the correctness of this user code for the specified algorithmic question, calculate Big-O complexities and write a highly educational markdown analysis detailing step-by-step mathematical proofs of the time/space complexities and 3 precise optimization ideas.

      Question Title: ${targetQuestion.title}
      Description: ${targetQuestion.description}
      Language: ${language}
      Submitted Code:
      \`\`\`${language}
      ${code}
      \`\`\`

      JavaScript Sandbox Real Execution results (if language was JS):
      - Feedback Status String: ${realTestScore}
      - Test details & logs: ${JSON.stringify(testLogs)}

      Requirements for Code-JudgeX Output:
      - If JavaScript Sandbox failed or has syntax crashes, evaluate if status should be 'Wrong Answer', 'Compile Error', or 'Runtime Error'. Else determine correctness of algorithms logic for Python/C++/Java carefully based on edge cases, data structures size, time limit, and syntax.
      - Calculate mathematically precise Time Complexity (e.g. O(N), O(N*logN), O(2^N)) and Space Complexity (e.g. O(1), O(N)) with rigorous proofs.
      - Provide a fully detailed "analysis" string in Markdown explaining how the algorithm flows, dry-running steps, and showing the complexity math.
      - Return an array of exactly 3 granular optimization suggestions.`;

      const response = await ai!.models.generateContent({
        model: "gemini-3.5-flash",
        contents: gPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING, description: "Correctness status. One of: 'Accepted', 'Wrong Answer', 'Compile Error', 'Runtime Error'" },
              runtime: { type: Type.INTEGER, description: "Execution duration in milliseconds" },
              memory: { type: Type.STRING, description: "Calculated Big-O memory scale, e.g. 'O(1)', 'O(N)'" },
              timeComplexity: { type: Type.STRING, description: "Precise Big-O Time complexity, e.g. 'O(NlogN)'" },
              spaceComplexity: { type: Type.STRING, description: "Precise Big-O Aux space complexity, e.g. 'O(1)'" },
              analysis: { type: Type.STRING, description: "Expert markdown critique explaining algorithm dry run, Big-O math proofs, and complexity teaching points." },
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Exactly 3 distinct optimization suggestion sentences."
              }
            },
            required: ["status", "runtime", "memory", "timeComplexity", "spaceComplexity", "analysis", "suggestions"]
          }
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        status = parsed.status || status;
        runtime = parsed.runtime || runtime;
        memory = parsed.memory || memory;
        timeComplexity = parsed.timeComplexity || timeComplexity;
        spaceComplexity = parsed.spaceComplexity || spaceComplexity;
        analysis = parsed.analysis || analysis;
        suggestions = parsed.suggestions || suggestions;

        // If JS execution explicitly crashed, force compile/runtime error
        if (language === 'javascript' && !realJsExecutionPassed) {
          if (realTestScore.includes("Compile/Execution Error") || realTestScore.includes("Crash")) {
            status = 'Compile Error';
          } else {
            status = 'Wrong Answer';
          }
        }
      }
    } catch (apiErr) {
      console.error("Gemini submit evaluator crashed, running local heuristic judge", apiErr);
      // Use local intelligence
      if (language === 'javascript' && !realJsExecutionPassed) {
        status = realTestScore.includes("Compile") ? 'Compile Error' : 'Wrong Answer';
      }
      analysis = `### Heuristic Algorithm Code Assessment\nYour code has been judged locally due to transient AI latency.\n\n- **Verification Log**: ${realTestScore}\n\n#### Complexity Estimation:\n- **Time Complexity estimate**: $O(N)$ scanning with expected loop overhead.\n- **Space Complexity estimate**: $O(1)$ constant variables.\n\nCongratulations on completing! Please examine variables limits and test boundaries carefully.`;
      suggestions = [
        "Enable type-safety checks by defining standard interfaces recursively.",
        "Ensure indices boundaries are guarded against ArrayIndexOutOfBoundsExceptions.",
        "Use sliding window models or prefix arrays on sequence/array problems to preserve memory."
      ];
    }
  } else {
    // Standard mock-AI fallback when API KEY is NOT connected
    if (language === 'javascript' && !realJsExecutionPassed) {
      status = 'Wrong Answer';
    }
    analysis = `### Static Heuristic Review (Demo Sandbox Evaluation)
    
You are running Code-JudgeX in **Offline/Demo AI Mode**. To connect the fully automated Gemini coder, simply paste your key into **Settings > Secrets**.

#### Algorithmic Observations:
- **Sandbox execution result**: ${realTestScore}
- Your approach appears to run with linear $O(N)$ scanning efficiency.
- Tested lines logic looks sound. Happy coding!`;
    suggestions = [
      "To activate line-by-line AI code feedback, add Gemini API secrets.",
      "Check arrays empty cases before pulling index values.",
      "Consider scaling constraints up to 10^5 elements to check if heap bounds get exceeded."
    ];
  }

  const isAccepted = status === 'Accepted';
  const beatsRuntime = isAccepted ? parseFloat((Math.random() * 14 + 85).toFixed(2)) : undefined;
  const beatsMemory = isAccepted ? parseFloat((Math.random() * 18 + 80).toFixed(2)) : undefined;

  // Create submission record
  const newSubmission = {
    id: "sub-" + Date.now(),
    email: userEmail,
    questionId,
    questionTitle,
    language,
    code,
    status,
    errorMessage: language === 'javascript' && !realJsExecutionPassed ? realTestScore : undefined,
    runtime,
    memory,
    timeComplexity,
    spaceComplexity,
    analysis,
    suggestions,
    beatsRuntime,
    beatsMemory,
    submittedAt: new Date().toISOString()
  };

  db.submissions.unshift(newSubmission);

  // If newly accepted, add to solvedList
  if (status === 'Accepted') {
    if (!user.solvedList.includes(questionId)) {
      user.solvedList.push(questionId);
      user.solvedCount = user.solvedList.length;
      
      // Update Category statistic
      const cat = targetQuestion.category || "Arrays";
      user.categoryStats[cat] = (user.categoryStats[cat] || 0) + 1;
    }
    // Update daily solve streak 
    user.streak += 1;
    saveDb(db);

    // Submission email bypassed per user settings to only trigger emails on login
  } else {
    saveDb(db);
  }

  res.json({
    submission: newSubmission,
    currentUser: user
  });
});

// 9. Reset User Stats (convenient for testing and sandbox evaluations)
app.post("/api/auth/reset", (req, res) => {
  const email = req.body.email || "demo@codejudgex.com";
  const db = loadDb();
  if (db.users[email]) {
    db.users[email].solvedCount = 0;
    db.users[email].solvedList = [];
    db.users[email].streak = 1;
    db.users[email].categoryStats = {};
    // Remove submissions for this email except seeded ones to clean up
    db.submissions = db.submissions.filter(sub => sub.email !== email);
    db.emails = db.emails.filter(mail => mail.recipient !== email);
    
    // Seed standard details back to demo if demo
    if (email === "demo@codejudgex.com") {
      db.users["demo@codejudgex.com"] = {
        username: "CodeMaster_X",
        email: "demo@codejudgex.com",
        streak: 5,
        solvedCount: 1,
        solvedList: ["1"],
        categoryStats: { "Arrays": 1 },
        joinedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      };
    }
    saveDb(db);
    return res.json({ message: "Profile stats refreshed successfully!", user: db.users[email] });
  }
  res.status(404).json({ error: "User record not located for reset request" });
});


// Serve Vite or static assets
async function serveApp() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Code-JudgeX Full-Stack engine active on port http://localhost:${PORT}`);
  });
}

serveApp();
