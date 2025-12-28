import "dotenv/config";
import express from "express";
import cors from "cors";
import { Ollama } from "ollama";

const app = express();
app.use(cors());
app.use(express.json());

const ollama = new Ollama({ host: "http://localhost:11434" });

app.post("/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) {
    console.log("No message provided");
    return res.status(400).json({ error: "Message required" });
  }

  try {
    const prompt = `You are a tuition assistant. Classify the user's intent into: check_tuition, pay_tuition, or invalid. Extract term and payment_amount only if relevant. Output JSON: {"intent": "...", "term": "...", "payment_amount": "..."}.

Examples:
- Message: "What's my tuition balance for Fall 2023?" Intent: check_tuition, term: "Fall 2023"
- Message: "I want to pay $500 for Spring 2024." Intent: pay_tuition, payment_amount: "$500", term: "Spring 2024"
- Message: "What's the weather today?" Intent: invalid
- Message: "What would you like on breakfast?" Intent: invalid
- Message: "Put me through a real human" Intent: invalid

Message: ${message}`;

    // console.log('Sending prompt to Ollama:', prompt);
    const ollamaResponse = await ollama.chat({
      model: "llama3.2:3b",
      messages: [{ role: "user", content: prompt }],
      format: "json",
    });

    // console.log('Ollama response:', ollamaResponse);
    const data = JSON.parse(ollamaResponse.message.content);
    // console.log('Parsed data:', data);
    const { intent, term, payment_amount } = data;

    if (intent === "invalid") {
      // console.log('Intent is invalid, responding with error');
      return res.json({ response: "Invalid intent" });
    }

    let apiResponse;
    if (intent === "check_tuition") {
      // console.log('Processing check_tuition');
      const url = new URL(process.env.API_BASE + "/api/v2/banking/tuition");
      url.searchParams.set("student_no", process.env.STUDENT_NO);
      url.searchParams.set("active_term", term.replace(/\s+/g, ""));
      // console.log('Calling API URL:', url.toString());
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.JWT_TOKEN}`,
        },
      });
      // console.log('API response status:', response.status);
      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }
      apiResponse = await response.json();
      // console.log('API response data:', apiResponse);
    } else if (intent === "pay_tuition") {
      // console.log('Processing pay_tuition');
      const url = new URL(process.env.API_BASE + "/api/v2/banking/pay");
      url.searchParams.set("student_no", process.env.STUDENT_NO);
      url.searchParams.set("term", term.replace(/\s+/g, ""));
      url.searchParams.set("amount", payment_amount.replace(/\$/g, ""));
      // console.log('Calling API URL:', url.toString());
      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.JWT_TOKEN}`,
        },
      });
      // console.log('API response status:', response.status);
      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }
      apiResponse = await response.json();
      console.log("API response data:", apiResponse);
    }

    // Parse to readable
    let readable;
    if (intent === "check_tuition") {
      const { TuitionTotal, Balance } = apiResponse;
      readable = `For ${term} you paid ${Balance} of total $${TuitionTotal}`;
    } else {
      readable = `Payment of $${payment_amount} for ${term} processed successfully`;
    }

    res.json({ response: readable });
  } catch (error) {
    // console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(3001, () => console.log("Backend running on port 3001"));
