const { default: Groq } = require("groq-sdk");
require("dotenv").config({ path: ".env" });

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const tools = [
  {
    type: "function",
    function: {
      name: "search_packages",
      description: "Search travel packages by destination, category, budget, or duration.",
      parameters: {
        type: "object",
        properties: {
          destination: { type: "string", description: "Destination name" },
          maxBudget: { type: "number", description: "Max budget in INR" },
        }
      },
    },
  }
];

async function main() {
  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "user", content: "Show me packages in Rishikesh under 50000" }
      ],
      tools,
      tool_choice: "auto",
      temperature: 0.4
    });
    console.log("Success! Message choice:", JSON.stringify(completion.choices[0].message));
  } catch (err) {
    console.error("Failed:", err.message);
  }
}

main();
